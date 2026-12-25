// Məşq proqramı və hərəkətlərin izahı
const PLAN = {
  "Sinə": [
    ["Bench Press", "", "3 × 10"],
    ["Incline Dumbbell Press", "", "3 × 10"],
    ["Shoulder Press", "", "3 × 10"],
    ["Lateral Raises", "", "3 × 12"],
    ["Triceps Pushdown", "", "3 × 12"],
    ["Kardio (qaçış yolu)", "", "15 dəq"]
  ],
  "Çiyin": [
    ["Lat Pulldown", "", "3 × 10"],
    ["Seated Cable Row", "", "3 × 12"],
    ["Dumbbell Row", "", "3 × 10"],
    ["Face Pull", "", "3 × 12"],
    ["Biceps Curl", "", "3 × 12"],
    ["Hammer Curl", "", "3 × 12"],
    ["Kardio", "", "15 dəq"]
  ],
  "Ayaq": [
    ["Leg Press", "", "3 × 12"],
    ["Squat", "", "3 × 10"],
    ["Leg Extension", "", "3 × 12"],
    ["Leg Curl", "", "3 × 12"],
    ["Calf Raises", "", "3 × 15"],
    ["Plank", "", "3 × 30 san."],
    ["Kardio", "", "15 dəq"]
  ]
};
const DETAIL = {
"Bench Press":["Sinə, ön çiyin, triseps","Skamyada uzan, kürək kəmiklərini bir-birinə sıx, ayaqlar yerdə|Ştanqı çiyin enindən bir az geniş tut, sinənin ortasına endir|Sinədən yuxarı itələ, dirsəkləri tam kilidləmə|Enəndə nəfəs al, qalxanda ver","Belin skamyadan qalxması və ştanqın sinədən sıçraması"],
"Incline Dumbbell Press":["Üst sinə","Skamyanı 30–45° maili qur|Hantelləri çiyin hizasında tut, ovuclar irəli|Yuxarı sıx, yuxarıda hantellər bir-birinə yaxınlaşsın|Yavaş endir","Skamyanı çox dik qurmaq (yük çiyinə keçir)"],
"Shoulder Press":["Çiyin","Oturub kürəyi dayağa söykə|Hantelləri qulaq hizasında tut|Başın üstünə düz yuxarı sıx|Nəzarətlə başlanğıca endir","Belin əyilməsi və çox ağır çəki"],
"Lateral Raises":["Orta çiyin","Ayaqda dur, hantellər yanda, dirsək bir az bükülü|Qolları yana, çiyin hizasına qədər qaldır|Yuxarıda 1 saniyə dayan|Yavaş endir","Çəkini yelləyərək qaldırmaq və çiyni qulağa çəkmək"],
"Triceps Pushdown":["Triseps","Kabel qarşısında dur, dirsəkləri bədənə yapışdır|Dəstəyi aşağı itələ, qollar tam düzəlsin|Yavaş geri qaytar, dirsək 90° olana qədər|Yalnız qolun alt hissəsi hərəkət etsin","Dirsəklərin irəli-geri getməsi"],
"Kardio":["Ürək və dözümlülük","2–3 dəq yavaş yeriş ilə qızın|Sürəti rahat qaçış tempinə qaldır, nəfəsin danışa biləcək qədər olsun|Dəstəyə yapışmadan qaç|Son dəqiqədə sürəti yavaşıt","Dəstəyə yapışıb qaçmaq və çox sürətli başlamaq"],
"Lat Pulldown":["Kürək (lat)","Oturub budları yastıqla sabitlə|Dəstəyi çiyindən geniş tut|Çubuğu köksünün yuxarısına çək, dirsəklər aşağıya|Yavaş qaytar","Çubuğu boyun arxasına çəkmək və kürəyi çox arxaya əymək"],
"Seated Cable Row":["Orta kürək","Oturub sinə dik, dizlər azca bükülü|Dəstəyi qarna doğru çək, kürək kəmiklərini sıx|Bir saniyə saxla|Qolları yavaş uzat, bel yuvarlanmasın","Bədəni irəli-geri yelləmək"],
"Dumbbell Row":["Kürək, biseps","Bir əl və dizi skamyaya qoy, bel düz|Hanteli qarın tərəfə, dirsəyi arxaya çək|Yuxarıda kürəyi sıx|Yavaş endir, sonra tərəfi dəyiş","Gövdəni burub hanteli yelləmək"],
"Face Pull":["Arxa çiyin, yuxarı kürək","Kabeli sifət hizasına qur, ip dəstək tut|İpi alnına doğru çək, dirsəklər yuxarıda|Kürək kəmiklərini sıx|Yavaş qaytar","Çox ağır çəki və dirsəklərin aşağı düşməsi"],
"Biceps Curl":["Biseps","Ayaqda dur, hantellər yanda, ovuclar irəli|Dirsəkləri bədənə yapışdır, hanteli çiyinə qaldır|Yuxarıda sıx|Yavaş endir","Bədəni geri yelləmək"],
"Hammer Curl":["Biseps və qol ön hissəsi","Hantellər yanda, ovuclar bir-birinə baxsın|Dirsək sabit, hanteli çiyinə qaldır|Yavaş endir","Çiyinləri qaldırmaq və yelləmək"],
"Leg Press":["Budlar, bud arxası, popo","Arxanı yastığa tam söykə, ayaqlar çiyin eni|Platformanı dizlər 90° olana qədər endir|Daban ilə itələ, dizləri tam kilidləmə","Beli yastıqdan qaldırmaq və dizlərin içəri düşməsi"],
"Squat":["Budlar, popo","Ayaqlar çiyin eni, ayaq ucları azca çölə|Sinə dik, popo geriyə, çömel|Budlar yerə paralel olanda daban ilə qalx|Dizlər ayaq ucuna doğru getsin","Dabanların qalxması, belin yuvarlanması, dizlərin içəri düşməsi"],
"Leg Extension":["Ön budlar","Oturub dizi trenajor oxu ilə eyniləşdir|Ayaqları tam düzəlt, yuxarıda sıx|Yavaş endir","Çəkini sıçradaraq qaldırmaq"],
"Leg Curl":["Arxa budlar","Trenajora yerləş, yastıq topuğun üstündə|Dabanları popoya doğru bük|Yuxarıda sıx, yavaş qaytar","Belin qalxması və tələsmək"],
"Calf Raises":["Baldır","Ayaq uclarını platformaya qoy, daban boşluqda|Mümkün qədər yuxarı qalx|Yuxarıda 1 san. dayan, sonra tam aşağı en","Qısa amplituda və sıçrayış"],
"Plank":["Qarın, bel, bədən sabitliyi","Dirsəklər çiyin altında, yerdə|Bədən başdan daban düz xətt|Qarını və popoyu sıx, normal nəfəs al|30 saniyə saxla","Belin çökməsi və ya popoun qalxması"]
};
const GROUPS = {
  cixin: ["Çiyin", "🏔️", [["Shoulder Press", "4 × 10"], ["Lateral Raises", "4 × 12–15"], ["Front Raise", "3 × 12"], ["Rear Delt Fly", "3 × 15"], ["Face Pull", "3 × 12"]]],
  qol: ["Qol (biseps)", "💪", [["Barbell Curl", "4 × 10"], ["Biceps Curl", "3 × 12"], ["Hammer Curl", "3 × 12"], ["Concentration Curl", "3 × 12"]]],
  triseps: ["Qol arxası (triseps)", "🦾", [["Triceps Pushdown", "4 × 12"], ["Skull Crusher", "3 × 10"], ["Overhead Triceps Extension", "3 × 12"], ["Close-Grip Bench Press", "3 × 10"], ["Bench Dips", "3 × 12"]]],
  bilek: ["Biləy və qol önü", "✊", [["Wrist Curl", "3 × 15"], ["Reverse Wrist Curl", "3 × 15"], ["Farmer's Walk", "3 × 30 san."]]],
  boyun: ["Boyun", "🧣", [["Neck Flexion", "2 × 12"], ["Neck Extension", "2 × 12"], ["Neck Side Raise", "2 × 12"], ["Shrugs", "3 × 12"]], "Boyun çox həssas bölgədir: yalnız yüngül müqavimət, yavaş hərəkət, ani çəkmə yoxdur. Ağrı və ya başgicəllənmə olarsa dərhal dayan."],
  cine: ["Sinə (press)", "🛡️", [["Bench Press", "4 × 8–10"], ["Incline Dumbbell Press", "3 × 10"], ["Dumbbell Fly", "3 × 12"], ["Push-Up", "3 × maks."]]],
  kurek: ["Kürək", "🦅", [["Lat Pulldown", "4 × 10"], ["Seated Cable Row", "3 × 12"], ["Dumbbell Row", "3 × 10"], ["Face Pull", "3 × 12"]]],
  ayaq: ["Ayaq", "🦵", [["Squat", "4 × 8–10"], ["Leg Press", "3 × 12"], ["Romanian Deadlift", "3 × 10"], ["Lunges", "3 × 10"], ["Leg Extension", "3 × 12"], ["Leg Curl", "3 × 12"], ["Calf Raises", "4 × 15"]]],
  qarin: ["Qarın", "🔥", [["Plank", "3 × 30 san."], ["Crunch", "3 × 15"], ["Leg Raise", "3 × 12"], ["Russian Twist", "3 × 20"]]]
};
Object.assign(DETAIL, {
"Front Raise":["Ön çiyin","Hantellər ayaq önündə, ovuclar aşağı|Qolu düz, çiyin hizasına qədər önə qaldır|Yavaş endir","Bədəni yelləmək"],
"Rear Delt Fly":["Arxa çiyin","Bədəni irəli əy, bel düz, hantellər aşağıda|Qolları yana, dirsək azca bükülü qaldır|Kürək kəmiklərini sıx, yavaş endir","Çox ağır çəki"],
"Shrugs":["Trapesiya","Hantelləri yanda tut, ayaqda dur|Çiyinləri qulağa doğru düz yuxarı qaldır|1 san. saxla, yavaş endir","Çiyinləri fırlatmaq"],
"Barbell Curl":["Biseps","Ştanqı çiyin enində tut, ovuclar yuxarı|Dirsək bədənə yapışıq, ştanqı çiyinə qaldır|Yavaş endir","Belin yellənməsi"],
"Concentration Curl":["Biseps zirvəsi","Oturub dirsəyi daxili budun üstünə söykə|Hanteli çiyinə doğru qaldır, yuxarıda sıx|Yavaş endir","Çiyini qaldırmaq"],
"Skull Crusher":["Triseps","Skamyada uzan, ştanq və ya hantel yuxarıda|Yalnız dirsəkdən bükərək alına doğru endir|Dirsəklər sabit, yenidən yuxarı düzəlt","Dirsəklərin yanlara açılması"],
"Overhead Triceps Extension":["Triseps","Hanteli iki əllə başın arxasında tut|Dirsəkləri sabit saxlayıb yuxarı düzəlt|Yavaş endir","Dirsəklərin yana açılması"],
"Close-Grip Bench Press":["Triseps, sinə","Ştanqı çiyin enində, dar tut|Dirsəkləri bədənə yaxın endir|Yuxarı itələ","Çox dar tutmaq (biləyə zərər verir)"],
"Bench Dips":["Triseps","Əlləri skamyada arxada qoy, ayaqlar önə|Dirsəkləri bükərək en, bədən skamyaya yaxın olsun|Yuxarı itələ","Çiyinlərin önə düşməsi"],
"Wrist Curl":["Qol önü (bükücülər)","Qolu dizə söykə, ovuc yuxarı, hantel tut|Biləyi yalnız yuxarı bük|Yavaş endir","Ağır çəki və tələsmək"],
"Reverse Wrist Curl":["Qol önü (açıcılar)","Qolu dizə söykə, ovuc aşağı, yüngül hantel|Biləyi yuxarı qaldır|Yavaş endir","Ağır çəki"],
"Farmer's Walk":["Tutuş gücü, biləy","Hər əldə ağır hantel tut|Dik dayanıb 30 saniyə yeri|Çiyinlər geridə, tutuş bərk","Gövdənin yana əyilməsi"],
"Neck Flexion":["Boyun (ön)","Əlini alnına qoy, yüngül müqavimət ver|Çənəni sinəyə doğru yavaş əy|Yavaş qaytar","Sürətli və güclü hərəkət"],
"Neck Extension":["Boyun (arxa)","Əlləri ənsəyə qoy, yüngül müqavimət ver|Başı yavaş geriyə it|Yavaş qaytar","Çox güclü itələmək"],
"Neck Side Raise":["Boyun (yan)","Əlini başın yan tərəfinə qoy|Qulağı çiyinə doğru yavaş əy, əl yüngül müqavimət versin|Yavaş qaytar","Çiyini qaldırmaq"],
"Dumbbell Fly":["Sinə","Skamyada uzan, hantellər yuxarıda, dirsək azca bükülü|Qolları yana qövslə aç, sinədə dartılma hiss et|Qövslə yuxarı qaytar","Çox ağır çəki, dirsəyi tam düzəltmək"],
"Push-Up":["Sinə, triseps","Əllər çiyindən geniş, bədən düz xətt|Sinəni yerə yaxınlaşdır|Yuxarı itələ","Belin çökməsi"],
"Lunges":["Budlar, popo","Bir ayaqla irəli addım at|Arxa diz yerə yaxınlaşana qədər çömel|Ön daban ilə itələyib qayıt","Ön dizin ayaq ucundan çox keçməsi"],
"Romanian Deadlift":["Arxa budlar, popo","Ştanq bud önündə, dizlər azca bükülü|Popoyu geriyə itələyərək bədəni əy, bel düz|Budlarda dartılma hiss edib qalx","Belin yuvarlanması"],
"Crunch":["Qarın","Arxası üstə uzan, dizlər bükülü|Çiyinləri yerdən azca qaldır, qarını sıx|Yavaş endir","Boynu əllə çəkmək"],
"Leg Raise":["Aşağı qarın","Arxası üstə uzan, ayaqlar düz|Ayaqları 90° olana qədər qaldır|Yavaş endir, bel yerdə qalsın","Belin yerdən qalxması"],
"Russian Twist":["Qarın yanları","Oturub bədəni geri əy, ayaqlar yerdən azca ayrı|Bədəni sağa-sola burub əlləri yana apar|Qarın sıxılı qalsın","Sürətli yellənmə"]
});
