const $ = id => document.getElementById(id);
const all = sel => document.querySelectorAll(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon = name => '<svg class="ic" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const pad = n => String(n).padStart(2, "0");
const ds = (y, m, d) => y + "-" + pad(m + 1) + "-" + pad(d);
const dayKey = t => ds(t.getFullYear(), t.getMonth(), t.getDate());
const todayStr = () => dayKey(new Date());

const MONTHS = ["Yanvar","Fevral","Mart","Aprel","May","İyun","İyul","Avqust","Sentyabr","Oktyabr","Noyabr","Dekabr"];
const WD = ["B.e","Ç.a","Çər","C.a","Cüm","Şən","Baz"];
const WEEKDAYS = ["Bazar ertəsi","Çərşənbə axşamı","Çərşənbə","Cümə axşamı","Cümə","Şənbə","Bazar"];
const SERVICE = {duty: "Xidmət günü", after: "Naryaddan sonrakı gün", sport: "İdman günü"};
const TOKEN_KEY = "mtt-api-token";

let apiToken = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
let role = "user", me = "", profile = {}, state = {}, shared = {}, view = "home";
let stateSignature = "", sharedSignature = "", polling = false, pendingSaves = 0;
let cur = Object.keys(PLAN)[0], curG = null, delAsk = null, removeAsk = null;
let shift = 1, leaveMonth = MONTHS[new Date().getMonth()];
const calMonth = {y: new Date().getFullYear(), m: new Date().getMonth()};
const serviceMonth = {...calMonth};
const opened = new Set();

/* ---------- Server ---------- */
async function api(path, method = "GET", data = null) {
  const headers = {"content-type": "application/json"};
  if (apiToken) headers.authorization = "Bearer " + apiToken;
  let response, result;
  try { response = await fetch("/api/" + path, {method, headers, ...(data ? {body: JSON.stringify(data)} : {})}); }
  catch { throw new Error("Serverlə əlaqə yoxdur. İnterneti yoxla."); }
  try { result = await response.json(); } catch { throw new Error("Serverdən düzgün cavab alınmadı."); }
  if (!response.ok) { const e = new Error(result.error || "Server xətası."); e.status = response.status; throw e; }
  return result;
}
function setToken(token, remember) {
  apiToken = token;
  localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);
  if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}
let toastTimer;
function toast(text) {
  $("toast").textContent = text; $("toast").classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 5000);
}
const isAdmin = () => role === "admin";

function save() {
  stateSignature = JSON.stringify(state);
  pendingSaves++;
  api("state", "POST", {state}).catch(e => toast("Yadda saxlanmadı: " + e.message)).finally(() => pendingSaves--);
}
function setShared(next) {
  shared = next || {}; sharedSignature = JSON.stringify(shared);
  $("global-notice").textContent = shared.notice || "";
  $("global-notice").classList.toggle("hidden", !shared.notice);
}
async function publishShared(changes) {
  const next = {...shared, ...changes};
  await api("shared", "POST", {shared: next});
  setShared(next);
}
async function poll() {
  if (!apiToken || !me || polling || document.hidden) return;
  polling = true;
  try {
    const [sh, st] = await Promise.all([api("shared"), api("state")]);
    let changed = false;
    if (JSON.stringify(sh.shared || {}) !== sharedSignature) { setShared(sh.shared); changed = true; }
    const sig = JSON.stringify(st.state || {});
    if (!pendingSaves && sig !== stateSignature) { state = st.state || {}; stateSignature = sig; changed = true; }
    // Profil və admin formalarında yazılan mətn itməsin deyə onlar yenilənmir.
    if (changed && view !== "profile" && view !== "admin") renderView();
  } catch (e) { if (e.status === 401) { signOut(); $("err").textContent = e.message; } }
  finally { polling = false; }
}
setInterval(poll, 20000);
document.addEventListener("visibilitychange", poll);

/* ---------- Giriş ---------- */
function message(id, text, ok) { $(id).textContent = text; $(id).classList.toggle("ok", !!ok); }
function showTab(tab) {
  const reg = tab === "reg";
  $("fin").classList.toggle("hidden", reg); $("freg").classList.toggle("hidden", !reg);
  $("tin").classList.toggle("on", !reg); $("treg").classList.toggle("on", reg);
  message("err", ""); message("err2", "");
}
async function busy(button, work) { button.disabled = true; try { await work(); } finally { button.disabled = false; } }

async function register() {
  const u = $("ru").value.trim().toLowerCase(), p = $("rp").value;
  if (!/^[a-z0-9_.əöüğışç]{3,20}$/.test(u)) return message("err2", "İstifadəçi adı 3–20 simvol olmalıdır; boşluq istifadə etmə.");
  if (p.length < 4) return message("err2", "Parol ən azı 4 simvol olmalıdır.");
  if (p !== $("rp2").value) return message("err2", "Parollar uyğun gəlmir.");
  try {
    const r = await api("register", "POST", {username: u, password: p, name: u});
    $("freg").reset(); showTab("in"); $("u").value = u;
    message("err", r.pending ? "Qeydiyyat uğurludur. Admin təsdiq edəndən sonra daxil ola bilərsən." : "Admin hesabı yaradıldı. İndi daxil ola bilərsən.", true);
  } catch (e) { message("err2", e.message); }
}
async function openSession(r) {
  const [st, sh] = await Promise.all([api("state"), api("shared")]);
  me = r.username; role = r.role; profile = r.profile || {};
  state = st.state || {}; stateSignature = JSON.stringify(state); setShared(sh.shared);
  opened.clear(); delAsk = null;
  $("admin-menu").classList.toggle("hidden", !isAdmin());
  $("service-edit").classList.toggle("hidden", !isAdmin());
  renderWho();
  $("login").classList.add("hidden"); $("app").classList.remove("hidden");
  show("home");
}
async function login() {
  message("err", "");
  try {
    const r = await api("login", "POST", {username: $("u").value.trim().toLowerCase(), password: $("p").value});
    setToken(r.token, $("rem").checked);
    await openSession(r);
    $("fin").reset();
  } catch (e) { message("err", e.message); }
}
function signOut() {
  setToken(""); me = ""; role = "user"; state = {}; profile = {}; setShared({});
  $("app").classList.add("hidden"); $("login").classList.remove("hidden"); closeDrawer(); showTab("in");
}
async function logout() { try { await api("logout", "POST", {}); } catch {} signOut(); }
function renderWho() {
  const name = profile.name || me;
  $("home-who").textContent = name;
  $("profile-open").textContent = name.split(/\s+/).slice(0, 2).map(x => x[0] || "").join("").toLocaleUpperCase("az");
}

/* ---------- Keçidlər ---------- */
const VIEWS = {home: "Ana səhifə", service: "Xidmət planı", shifts: "Xidmət qrafiki", leave: "Məzuniyyət qrafiki", work: "Məşq proqramı", cal: "Məşq təqvimi", notes: "Qeydlər", profile: "Profil", admin: "Admin paneli"};
const RENDER = {home: renderHome, service: renderService, shifts: renderShifts, leave: renderLeave, work: renderWork, cal: renderCal, notes: renderNotes, profile: renderProfile, admin: renderAdmin};
function renderView() { view.startsWith("g:") ? renderGroup() : RENDER[view](); }
function show(v) {
  view = v;
  const group = v.startsWith("g:");
  if (group) curG = v.slice(2);
  for (const k in VIEWS) $("v-" + k).classList.toggle("hidden", k !== v);
  $("v-grp").classList.toggle("hidden", !group);
  $("vt").textContent = group ? GROUPS[curG][0] : VIEWS[v];
  all(".drawer-btn").forEach(b => b.classList.toggle("active", b.dataset.v === v));
  all(".bottom button").forEach(b => b.classList.toggle("on", b.dataset.home === v));
  renderView(); window.scrollTo(0, 0);
}
function openDrawer() { $("menu").classList.add("open"); $("drawer-shade").classList.remove("hidden"); }
function closeDrawer() { $("menu").classList.remove("open"); $("drawer-shade").classList.add("hidden"); }

/* ---------- Xidmət ---------- */
const serviceStart = () => shared.serviceStart || state.__serviceStart || "";
function serviceStatus(key) {
  const start = serviceStart();
  if (!start) return "";
  const diff = Math.round((Date.parse(key + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000);
  return diff < 0 ? "" : ["duty", "after", "sport"][diff % 3];
}
const niceDate = key => { const [y, m, d] = key.split("-"); return Number(d) + " " + MONTHS[m - 1].toLocaleLowerCase("az") + " " + y; };

function renderHome() {
  const now = new Date(), wd = (now.getDay() + 6) % 7, st = serviceStatus(todayStr());
  $("home-date").textContent = WEEKDAYS[wd] + ", " + niceDate(todayStr());
  $("home-status").textContent = SERVICE[st] || "Xidmət planı təyin olunmayıb";
  const at = i => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
  let next = "";
  for (let i = 1; i <= 3 && st; i++) if (serviceStatus(dayKey(at(i))) === "duty") next = "Növbəti xidmət: " + (i === 1 ? "sabah" : i + " gün sonra, " + WEEKDAYS[(at(i).getDay() + 6) % 7].toLocaleLowerCase("az"));
  $("home-next").textContent = next || (serviceStart() ? "Plan " + niceDate(serviceStart()) + " tarixindən başlayır." : isAdmin() ? "Xidmət planı bölməsində ilk xidmət gününü seç." : "Admin ilk xidmət gününü təyin edəndən sonra görünəcək.");
  $("home-week").innerHTML = WD.map((w, i) => {
    const d = at(i - wd), s = serviceStatus(dayKey(d));
    return '<div class="' + (i === wd ? "now" : "") + '">' + w + '<b class="' + s + '" title="' + (SERVICE[s] || "") + '">' + d.getDate() + "</b></div>";
  }).join("");
  const n = (state.__days || []).filter(k => k.startsWith(todayStr().slice(0, 8))).length;
  $("home-month").textContent = n ? "Bu ay " + n + " məşq günü" : "Bu ay hələ məşq yoxdur";
  const notes = (state.__notes || []).length;
  $("home-notes").textContent = notes ? notes + " qeyd" : "Hələ qeyd yoxdur";
}
function monthCells({y, m}, cell) {
  const first = (new Date(y, m, 1).getDay() + 6) % 7, total = new Date(y, m + 1, 0).getDate();
  return "<i></i>".repeat(first) + Array.from({length: total}, (_, i) => cell(ds(y, m, i + 1), i + 1)).join("");
}
function step(month, by, render) { const d = new Date(month.y, month.m + by, 1); month.y = d.getFullYear(); month.m = d.getMonth(); render(); }
const nowClass = key => key === todayStr() ? " now" : "";

function renderService() {
  const start = serviceStart();
  if (document.activeElement !== $("service-start")) $("service-start").value = start;
  $("smt").textContent = MONTHS[serviceMonth.m] + " " + serviceMonth.y;
  $("scal").innerHTML = monthCells(serviceMonth, (k, d) => { const s = serviceStatus(k); return '<div class="day ' + s + nowClass(k) + '" title="' + (SERVICE[s] || "") + '">' + d + "</div>"; });
  $("service-note").textContent = start ? "Dövr " + niceDate(start) + " tarixindən hesablanır." : "İlk xidmət günü hələ təyin olunmayıb.";
}
async function saveServicePlan() {
  const v = $("service-start").value;
  if (!v) return toast("İlk xidmət gününü seç.");
  try { await publishShared({serviceStart: v}); renderService(); } catch (e) { toast("Yadda saxlanmadı: " + e.message); }
}

const emptyList = () => '<p class="muted">' + (isAdmin() ? "Siyahı hələ əlavə edilməyib. Admin panelində siyahı faylını yüklə." : "Siyahı hələ əlavə edilməyib.") + "</p>";
function renderShifts() {
  const names = (shared.shifts || {})[shift] || [];
  $("shift-list").innerHTML = names.length ? '<ol class="people">' + names.map(n => "<li>" + esc(n) + "</li>").join("") + "</ol>" : emptyList();
  all("[data-shift]").forEach(b => b.classList.toggle("on", Number(b.dataset.shift) === shift));
}
function renderLeave() {
  const lists = shared.leave || {}, list = lists[leaveMonth] || [];
  $("leave-months").innerHTML = MONTHS.map(m => '<button class="' + (m === leaveMonth ? "on" : "") + '" data-month="' + m + '">' + m + "<small>" + (lists[m] || []).length + " əməkdaş</small></button>").join("");
  all("[data-month]").forEach(b => b.onclick = () => { leaveMonth = b.dataset.month; renderLeave(); });
  $("leave-details").innerHTML = "<h2>" + leaveMonth + "</h2>" + (list.length ? '<ol class="people">' + list.map(x => '<li class="' + (x[1] ? "red" : "") + '">' + esc(x[0]) + "</li>").join("") + "</ol>" : emptyList());
}

/* ---------- Məşq ---------- */
// Yalnız hərəkətin özünü göstərən şəkillər; uyğun şəkil yoxdursa, video linki qalır.
const ART = {"Bench Press":1,"Close-Grip Bench Press":1,"Incline Dumbbell Press":2,"Dumbbell Fly":3,"Push-Up":4,"Shoulder Press":5,"Lateral Raises":6,"Front Raise":7,"Rear Delt Fly":8,"Romanian Deadlift":9,"Barbell Curl":10,"Triceps Pushdown":11,"Overhead Triceps Extension":12,"Lat Pulldown":13,"Seated Cable Row":14,"Squat":15,"Plank":16};
function panel(name, d) {
  const p = document.createElement("div"); p.className = "info";
  p.innerHTML = (ART[name] ? '<img src="images/ex-' + pad(ART[name]) + '.webp" alt="' + esc(name) + '" loading="lazy">' : "") +
    '<div class="muted">İşləyən əzələlər: ' + d[0] + "</div><ol>" + d[1].split("|").map(s => "<li>" + s + "</li>").join("") + '</ol><p class="warn">Tez-tez edilən səhv: ' + d[2] + '</p>' +
    '<a class="vid" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(name + " exercise proper form") + '">' + icon("play") + "Videoya bax</a>";
  return p;
}
function exerciseRow(key, name, sets, check) {
  const base = name.replace(/ \(.*\)/, ""), d = DETAIL[name] || DETAIL[base], box = document.createElement("div");
  box.className = "item";
  box.innerHTML = '<div class="ex' + (check && check.done ? " done" : "") + '"><label>' + (check ? '<input type="checkbox"' + (check.done ? " checked" : "") + ">" : "") + "<span>" + esc(name) + '</span></label><span class="sets">' + esc(sets) + "</span></div>";
  if (check) box.querySelector("input").onchange = e => check.set(e.target.checked);
  if (d) {
    const b = document.createElement("button");
    b.className = "how"; b.innerHTML = icon("down");
    b.setAttribute("aria-label", name + ": necə edilir"); b.setAttribute("aria-expanded", opened.has(key));
    b.onclick = () => { opened.has(key) ? opened.delete(key) : opened.add(key); renderView(); };
    box.firstChild.appendChild(b);
    if (opened.has(key)) box.appendChild(panel(base, d));
  }
  return box;
}
function renderWork() {
  $("tabs").innerHTML = Object.keys(PLAN).map(k => '<button class="seg' + (k === cur ? " on" : "") + '">' + k + "</button>").join("");
  [...$("tabs").children].forEach(b => b.onclick = () => { cur = b.textContent; renderWork(); });
  const items = PLAN[cur], done = new Set(state[cur] || []);
  $("ttl").textContent = cur + " günü"; $("cnt").textContent = done.size + " / " + items.length;
  $("fill").style.width = done.size / items.length * 100 + "%";
  $("list").replaceChildren(...items.map((it, i) => exerciseRow(cur + i, it[0], it[2], {
    done: done.has(i),
    set: on => { on ? done.add(i) : done.delete(i); state[cur] = [...done]; save(); renderWork(); }
  })));
}
function renderGroup() {
  const g = GROUPS[curG];
  $("gw").textContent = g[3] || "";
  $("glist").replaceChildren(...g[2].map(([name, sets], i) => exerciseRow(curG + i, name, sets)));
}
function toggleDay(k) {
  if (k > todayStr()) return;
  const set = new Set(state.__days || []);
  set.has(k) ? set.delete(k) : set.add(k);
  state.__days = [...set]; save(); renderCal();
}
function renderCal() {
  const days = new Set(state.__days || []), t = todayStr(), prefix = calMonth.y + "-" + pad(calMonth.m + 1);
  $("mt").textContent = MONTHS[calMonth.m] + " " + calMonth.y;
  $("cal").innerHTML = monthCells(calMonth, (k, d) => '<button class="day' + (days.has(k) ? " on" : "") + nowClass(k) + '" data-k="' + k + '" aria-pressed="' + days.has(k) + '"' + (k > t ? " disabled" : "") + ">" + d + "</button>");
  all("#cal .day").forEach(b => b.onclick = () => toggleDay(b.dataset.k));
  $("cs").textContent = "Bu ay: " + [...days].filter(k => k.startsWith(prefix)).length + " məşq günü. Ümumi: " + days.size + ".";
  $("today").textContent = days.has(t) ? "Bu günün işarəsini sil" : "Bu gün məşq etdim";
  $("today").classList.toggle("quiet", days.has(t));
}

/* ---------- Qeydlər ---------- */
function renderNotes() {
  const arr = (state.__notes || []).slice().sort((a, b) => b.t - a.t);
  $("ncnt").textContent = arr.length ? arr.length + " qeyd" : "Hələ qeyd yoxdur.";
  $("nlist").replaceChildren(...arr.map(n => {
    const c = document.createElement("div"), d = new Date(n.t); c.className = "note";
    c.innerHTML = '<div class="row"><span class="muted num">' + niceDate(dayKey(d)) + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + '</span><button class="small-btn' + (delAsk === n.t ? " no" : "") + '">' + (delAsk === n.t ? "Silməyi təsdiqlə" : "Sil") + '</button></div><div class="nt">' + esc(n.text) + "</div>";
    c.querySelector("button").onclick = () => {
      if (delAsk === n.t) { state.__notes = state.__notes.filter(x => x.t !== n.t); delAsk = null; save(); } else delAsk = n.t;
      renderNotes();
    };
    return c;
  }));
}
function addNote() {
  const text = $("ntext").value.trim(); if (!text) return;
  const arr = state.__notes || []; let t = Date.now();
  while (arr.some(x => x.t === t)) t++;
  state.__notes = [...arr, {t, text}]; save();
  $("ntext").value = ""; renderNotes();
}

/* ---------- Profil ---------- */
function renderProfile() {
  $("pr-name").value = profile.name || me; $("pr-login").value = me;
  $("pr-height").value = profile.height || ""; $("pr-weight").value = profile.weight || "";
  $("pr-current").value = $("pr-newpass").value = $("pr-confirm").value = "";
  message("pr-error", ""); updateBMI();
}
function updateBMI() {
  const h = Number($("pr-height").value) / 100, w = Number($("pr-weight").value);
  $("bmi-view").textContent = h > 0 && w > 0 ? "BKİ: " + (w / (h * h)).toFixed(1) + ". Bu göstərici təkbaşına sağlamlıq diaqnozu deyil." : "Boy və çəki daxil etdikdə BKİ hesablanacaq.";
}
async function saveProfile() {
  const v = id => $(id).value.trim(), name = v("pr-name"), height = v("pr-height"), weight = v("pr-weight");
  if (!name) return message("pr-error", "Ad və soyadı daxil et.");
  if (height && (height < 100 || height > 230)) return message("pr-error", "Boy 100–230 sm aralığında olmalıdır.");
  if (weight && (weight < 30 || weight > 300)) return message("pr-error", "Çəki 30–300 kq aralığında olmalıdır.");
  try {
    const r = await api("profile", "POST", {name, height, weight, login: v("pr-login").toLowerCase(), currentPassword: $("pr-current").value, newPassword: $("pr-newpass").value, confirmPassword: $("pr-confirm").value});
    me = r.username; profile = {name, height, weight}; renderWho(); renderProfile();
    message("pr-error", "Yadda saxlanıldı.", true);
  } catch (e) { message("pr-error", e.message); }
}

/* ---------- Admin ---------- */
async function renderAdmin() {
  if (!isAdmin()) return;
  $("admin-notice").value = shared.notice || "";
  $("admin-shared").value = shared.shifts || shared.leave ? JSON.stringify({shifts: shared.shifts || {}, leave: shared.leave || {}}, null, 1) : "";
  await renderMembers();
}
async function renderMembers() {
  try {
    const {users} = await api("admin/users");
    $("admin-users").replaceChildren(...users.map(x => {
      const c = document.createElement("div"); c.className = "member";
      c.innerHTML = "<div>" + esc(x.display_name) + "<small>@" + esc(x.username) + (x.role === "admin" ? ", admin" : x.approved ? "" : ", təsdiq gözləyir") + "</small></div>";
      const add = (text, cls, fn) => { const b = document.createElement("button"); b.className = "small-btn " + cls; b.textContent = text; b.onclick = fn; c.appendChild(b); };
      const act = async path => { try { await api(path, "POST", {username: x.username}); } catch (e) { toast(e.message); } removeAsk = null; renderMembers(); };
      if (!x.approved) add("Təsdiqlə", "go", () => act("admin/approve"));
      if (x.role !== "admin") add(removeAsk === x.username ? "Silməyi təsdiqlə" : "Sil", "no", () => { if (removeAsk === x.username) act("admin/remove"); else { removeAsk = x.username; renderMembers(); } });
      return c;
    }));
  } catch (e) { $("admin-users").innerHTML = '<p class="muted">' + esc(e.message) + "</p>"; }
}
// Növbələr {1:[…],2:[…],3:[…]} və ya 3 siyahılıq massiv kimi qəbul olunur.
function parseLists(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error("Mətn düzgün JSON deyil."); }
  const s = Array.isArray(d.shifts) ? {1: d.shifts[0], 2: d.shifts[1], 3: d.shifts[2]} : d.shifts;
  if (!s || ![1, 2, 3].every(i => Array.isArray(s[i]))) throw new Error("3 növbə siyahısı (shifts) tapılmadı.");
  if (!d.leave || typeof d.leave !== "object" || !Object.values(d.leave).every(Array.isArray)) throw new Error("Məzuniyyət siyahısı (leave) tapılmadı.");
  return {shifts: {1: s[1], 2: s[2], 3: s[3]}, leave: d.leave};
}
async function saveLists() {
  try { await publishShared(parseLists($("admin-shared").value)); $("admin-shared-status").textContent = "Siyahılar hamı üçün yayımlandı."; }
  catch (e) { $("admin-shared-status").textContent = "Xəta: " + e.message; }
}
async function saveNotice() {
  try { await publishShared({notice: $("admin-notice").value.trim()}); $("admin-status").textContent = "Elan yadda saxlanıldı."; }
  catch (e) { $("admin-status").textContent = "Xəta: " + e.message; }
}

/* ---------- Başlanğıc ---------- */
$("wd").innerHTML = $("swd").innerHTML = WD.map(w => "<span>" + w + "</span>").join("");
$("drawer-groups").innerHTML = Object.keys(GROUPS).map(k => '<button class="drawer-btn" data-v="g:' + k + '">' + GROUPS[k][0] + "</button>").join("");
$("fin").onsubmit = e => { e.preventDefault(); busy($("go"), login); };
$("freg").onsubmit = e => { e.preventDefault(); busy($("reg"), register); };
$("tin").onclick = () => showTab("in"); $("treg").onclick = () => showTab("reg");
all("[data-eye]").forEach(b => b.onclick = () => { const i = $(b.dataset.eye), on = i.type === "password"; i.type = on ? "text" : "password"; b.classList.toggle("on", on); b.setAttribute("aria-label", on ? "Parolu gizlət" : "Parolu göstər"); });
$("bg").onclick = openDrawer; $("drawer-close").onclick = $("drawer-shade").onclick = closeDrawer;
all(".drawer-btn[data-v]").forEach(b => b.onclick = () => { show(b.dataset.v); closeDrawer(); });
all("[data-home]").forEach(b => b.onclick = () => show(b.dataset.home));
all("[data-shift]").forEach(b => b.onclick = () => { shift = Number(b.dataset.shift); renderShifts(); });
$("profile-open").onclick = () => show("profile"); $("out").onclick = logout;
$("pm").onclick = () => step(calMonth, -1, renderCal); $("nm").onclick = () => step(calMonth, 1, renderCal);
$("spm").onclick = () => step(serviceMonth, -1, renderService); $("snm").onclick = () => step(serviceMonth, 1, renderService);
$("today").onclick = () => toggleDay(todayStr());
$("reset").onclick = () => { state[cur] = []; save(); renderWork(); };
$("service-save").onclick = () => busy($("service-save"), saveServicePlan);
$("nsave").onclick = addNote;
$("pr-save").onclick = () => busy($("pr-save"), saveProfile);
["pr-height", "pr-weight"].forEach(id => $(id).addEventListener("input", updateBMI));
$("admin-save").onclick = () => busy($("admin-save"), saveNotice);
$("admin-shared-save").onclick = () => busy($("admin-shared-save"), saveLists);
$("admin-file").onchange = async e => { const f = e.target.files[0]; if (f) { $("admin-shared").value = await f.text(); $("admin-shared-status").textContent = "Fayl oxundu. Yayımlamaq üçün düyməni bas."; } };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });

// iOS Safari: iki barmaqla böyütmə bağlıdır.
["gesturestart", "gesturechange", "gestureend"].forEach(n => document.addEventListener(n, e => e.preventDefault(), {passive: false}));

if (apiToken) api("me").then(openSession).catch(e => { if (e.status === 401) setToken(""); else message("err", e.message); });
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
