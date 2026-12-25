const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const err = (message, status = 400) => json({error: message}, status);
const randomToken = () => { const b = new Uint8Array(32); crypto.getRandomValues(b); return [...b].map(x=>x.toString(16).padStart(2,'0')).join(''); };
const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
// Cloudflare Workers PBKDF2 üçün 100 000-dən çox təkrarı qəbul etmir.
const PBKDF2_ITERATIONS = 100000;
// Cədvəl yoxdursa yaradılır; mövcud cədvəllərə toxunulmur (tam sxem: schema.sql).
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, display_name TEXT NOT NULL, password_salt TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','user')), height TEXT NOT NULL DEFAULT '', weight TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES users(username) ON UPDATE CASCADE ON DELETE CASCADE, expires_at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_username ON sessions(username)",
  "CREATE TABLE IF NOT EXISTS shared_data (id INTEGER PRIMARY KEY CHECK(id=1), shared_json TEXT NOT NULL DEFAULT '{}', updated_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS shared_app_state (id INTEGER PRIMARY KEY CHECK(id=1), state_json TEXT NOT NULL DEFAULT '{}', updated_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS approved_users (username TEXT PRIMARY KEY REFERENCES users(username) ON UPDATE CASCADE ON DELETE CASCADE, approved_at INTEGER NOT NULL)"
];
let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) schemaReady = env.DB.batch(SCHEMA.map(q => env.DB.prepare(q))).catch(e => { schemaReady = null; throw e; });
  return schemaReady;
}
const isApproved = async (env, row) => row.role === 'admin' || !!(await env.DB.prepare('SELECT 1 AS ok FROM approved_users WHERE username=?').bind(row.username).first());
async function hashPassword(password, saltHex, iterations = PBKDF2_ITERATIONS) {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g).map(x=>parseInt(x,16)));
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,256));
}
// Əvvəlki versiyada (210 000 təkrar) yaradılmış hesab varsa, o da daxil ola bilsin.
async function checkPassword(password, row) {
  if (await hashPassword(password,row.password_salt)===row.password_hash) return true;
  try { return await hashPassword(password,row.password_salt,210000)===row.password_hash; } catch { return false; }
}
async function body(req) { try { return await req.json(); } catch { return {}; } }
async function auth(req, env) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i,'') || '';
  if (!token) return null;
  return await env.DB.prepare('SELECT u.username,u.display_name,u.role,u.height,u.weight FROM sessions s JOIN users u ON u.username=s.username WHERE s.token=? AND s.expires_at>?').bind(token, Date.now()).first();
}
async function api(req, env) {
  if (!env.DB) return err('D1 verilənlər bazası DB adı ilə qoşulmayıb.', 500);
  await ensureSchema(env);
  const url = new URL(req.url), path = url.pathname.replace(/^\/api\/?/, ''), method = req.method;
  if (method === 'POST' && path === 'register') {
    const d = await body(req), username=String(d.username||'').trim().toLowerCase(), password=String(d.password||''), name=String(d.name||username);
    if (!/^[a-z0-9_.əöüğışç]{3,20}$/.test(username)) return err('İstifadəçi adı 3–20 simvol olmalıdır.');
    if (password.length < 4) return err('Parol ən azı 4 simvol olmalıdır.');
    const exists=await env.DB.prepare('SELECT username FROM users WHERE username=?').bind(username).first();
    if (exists) return err('Bu istifadəçi adı artıq mövcuddur.',409);
    const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
    const role=count.n===0?'admin':'user', salt=randomToken().slice(0,32), password_hash=await hashPassword(password,salt), now=Date.now();
    const q=[env.DB.prepare('INSERT INTO users(username,display_name,password_salt,password_hash,role,height,weight,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(username,name,salt,password_hash,role,'','',now)];
    try { await env.DB.batch(q); } catch(e) { return err('Qeydiyyat alınmadı. Login artıq istifadə oluna bilər.',409); }
    // Əməkdaş siyahılarını yalnız adminin təsdiqlədiyi hesablar görə bilər.
    return json({username,role,pending:role!=='admin'});
  }
  if (method === 'POST' && path === 'login') {
    const d=await body(req), username=String(d.username||'').trim().toLowerCase(), password=String(d.password||''), row=await env.DB.prepare('SELECT * FROM users WHERE username=?').bind(username).first();
    if (!row || !await checkPassword(password,row)) return err('Login və ya parol səhvdir.',401);
    if (!await isApproved(env,row)) return err('Hesabın hələ təsdiqlənməyib. Admin təsdiq edəndən sonra daxil ola bilərsən.',403);
    const token=randomToken(), now=Date.now();
    await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now),env.DB.prepare('INSERT INTO sessions(token,username,expires_at) VALUES(?,?,?)').bind(token,username,now+30*24*60*60*1000)]);
    return json({token,username,role:row.role,profile:{name:row.display_name,height:row.height||'',weight:row.weight||''}});
  }
  const user=await auth(req,env);
  if (method==='POST' && path==='logout') { const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'')||''; await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(token).run(); return json({ok:true}); }
  if (!user) return err('Sessiya bitib. Yenidən daxil ol.',401);
  if (!await isApproved(env,user)) return err('Hesabın hələ təsdiqlənməyib.',401);
  if (path==='me' && method==='GET') return json({username:user.username,role:user.role,profile:{name:user.display_name,height:user.height||'',weight:user.weight||''}});
  if (path==='state' && method==='GET') { const r=await env.DB.prepare('SELECT state_json FROM shared_app_state WHERE id=1').first(); let state={}; try{state=r?JSON.parse(r.state_json):{};}catch{} return json({state}); }
  if (path==='state' && method==='POST') { const d=await body(req), value=JSON.stringify(d.state||{}); await env.DB.prepare('INSERT INTO shared_app_state(id,state_json,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET state_json=excluded.state_json,updated_at=excluded.updated_at').bind(value,Date.now()).run(); return json({ok:true}); }
  if (path==='shared' && method==='GET') { const r=await env.DB.prepare('SELECT shared_json FROM shared_data WHERE id=1').first(); let shared={}; try{shared=r?JSON.parse(r.shared_json):{};}catch{} return json({shared}); }
  if (path==='shared' && method==='POST') { if(user.role!=='admin') return err('Yalnız admin dəyişiklik edə bilər.',403); const d=await body(req); await env.DB.prepare('INSERT INTO shared_data(id,shared_json,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET shared_json=excluded.shared_json,updated_at=excluded.updated_at').bind(JSON.stringify(d.shared||{}),Date.now()).run(); return json({ok:true}); }
  if (path==='profile' && method==='POST') {
    const d=await body(req), name=String(d.name||'').trim(), login=String(d.login||user.username).trim().toLowerCase(), height=String(d.height||''), weight=String(d.weight||''), next=String(d.newPassword||'');
    if(!name) return err('Ad və soyadı daxil et.');
    if(login!==user.username && !/^[a-z0-9_.əöüğışç]{3,20}$/.test(login)) return err('Yeni login 3–20 simvol olmalıdır.');
    if(login!==user.username && await env.DB.prepare('SELECT username FROM users WHERE username=?').bind(login).first()) return err('Bu login artıq istifadə olunur.',409);
    const updates=[env.DB.prepare('UPDATE users SET username=?,display_name=?,height=?,weight=? WHERE username=?').bind(login,name,height,weight,user.username)];
    if(next){ const row=await env.DB.prepare('SELECT password_salt,password_hash FROM users WHERE username=?').bind(user.username).first(); if(!await checkPassword(String(d.currentPassword||''),row))return err('Hazırkı parol düzgün deyil.',401); if(next.length<4)return err('Yeni parol ən azı 4 simvol olmalıdır.'); if(next!==String(d.confirmPassword||''))return err('Yeni parollar uyğun gəlmir.'); const salt=randomToken().slice(0,32), hash=await hashPassword(next,salt); updates.push(env.DB.prepare('UPDATE users SET password_salt=?,password_hash=? WHERE username=?').bind(salt,hash,login)); }
    if(login!==user.username) updates.push(env.DB.prepare('UPDATE sessions SET username=? WHERE username=?').bind(login,user.username));
    await env.DB.batch(updates); return json({ok:true,username:login});
  }
  if(path==='admin/users' && method==='GET') { if(user.role!=='admin')return err('İcazə yoxdur.',403); const r=await env.DB.prepare("SELECT u.username,u.display_name,u.role,(u.role='admin' OR a.username IS NOT NULL) AS approved FROM users u LEFT JOIN approved_users a ON a.username=u.username ORDER BY approved,u.created_at").all(); return json({users:(r.results||[]).map(x=>({...x,approved:!!x.approved}))}); }
  if((path==='admin/approve' || path==='admin/remove') && method==='POST') {
    if(user.role!=='admin')return err('İcazə yoxdur.',403);
    const d=await body(req), target=await env.DB.prepare('SELECT username,role FROM users WHERE username=?').bind(String(d.username||'')).first();
    if(!target)return err('İstifadəçi tapılmadı.',404);
    if(target.role==='admin')return err('Admin hesabı dəyişdirilə bilməz.');
    if(path==='admin/approve') await env.DB.prepare('INSERT OR IGNORE INTO approved_users(username,approved_at) VALUES(?,?)').bind(target.username,Date.now()).run();
    else await env.DB.batch(['sessions','approved_users','users'].map(t=>env.DB.prepare('DELETE FROM '+t+' WHERE username=?').bind(target.username)));
    return json({ok:true});
  }
  return err('Bu əməliyyat dəstəklənmir.',404);
}
export default { async fetch(request, env) { const url=new URL(request.url); if(url.pathname.startsWith('/api/')) { if(request.method==='OPTIONS') return new Response(null,{headers:{'access-control-allow-origin':url.origin,'access-control-allow-headers':'content-type,authorization','access-control-allow-methods':'GET,POST,OPTIONS'}}); try{return await api(request,env);}catch(e){return err('Server xətası: '+(e?.message||'naməlum'),500);} } return env.ASSETS.fetch(request); } };
