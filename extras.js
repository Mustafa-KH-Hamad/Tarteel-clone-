"use strict";
/* Tilawa Checker — Prayer times, Qibla direction and Azkar.
   Everything is calculated on the device (no internet needed once the page is loaded). */

/* ---------- Prayer time calculation (standard astronomical method) ---------- */
// fajr / isha: sun angle below the horizon (degrees), or isha as minutes after maghrib ("90min").
// maghrib: minutes after sunset, or an angle (Shia methods).
const METHODS = {
  MWL:       { n: "Muslim World League", fajr: 18, isha: 17 },
  ISNA:      { n: "North America (ISNA)", fajr: 15, isha: 15 },
  Egypt:     { n: "Egyptian General Authority", fajr: 19.5, isha: 17.5 },
  Makkah:    { n: "Umm al-Qura, Makkah", fajr: 18.5, ishaMin: 90 },
  Karachi:   { n: "University of Islamic Sciences, Karachi", fajr: 18, isha: 18 },
  Gulf:      { n: "Gulf region", fajr: 19.5, ishaMin: 90 },
  Kuwait:    { n: "Kuwait", fajr: 18, isha: 17.5 },
  Qatar:     { n: "Qatar", fajr: 18, ishaMin: 90 },
  Turkey:    { n: "Diyanet, Turkey", fajr: 18, isha: 17 },
  Tehran:    { n: "Institute of Geophysics, Tehran", fajr: 17.7, isha: 14, maghribAngle: 4.5 },
  Jafari:    { n: "Shia Ithna-Ashari (Jafari)", fajr: 16, isha: 14, maghribAngle: 4 },
  Singapore: { n: "Singapore / Malaysia / Indonesia", fajr: 20, isha: 18 },
  France:    { n: "France (UOIF)", fajr: 12, isha: 12 },
  Russia:    { n: "Russia", fajr: 16, isha: 15 },
};
// Default method per country (ISO code). Anything else uses Muslim World League.
const COUNTRY_METHOD = { SA: "Makkah", YE: "Makkah", AE: "Gulf", OM: "Gulf", BH: "Gulf", KW: "Kuwait", QA: "Qatar",
  EG: "Egypt", SD: "Egypt", LY: "Egypt", SY: "Egypt", LB: "Egypt", JO: "Egypt", PS: "Egypt", DZ: "Egypt", MA: "MWL", TN: "MWL",
  PK: "Karachi", IN: "Karachi", BD: "Karachi", AF: "Karachi", TR: "Turkey", IR: "Tehran", US: "ISNA", CA: "ISNA",
  MY: "Singapore", SG: "Singapore", ID: "Singapore", FR: "France", RU: "Russia" };
const HANAFI = new Set(["PK", "IN", "BD", "AF"]);
// name, Arabic name, country, lat, lng, time zone
const CITIES = [
  ["Erbil", "أربيل / هەولێر", "IQ", 36.191, 44.009, "Asia/Baghdad"], ["Sulaymaniyah", "السليمانية / سلێمانی", "IQ", 35.557, 45.435, "Asia/Baghdad"],
  ["Duhok", "دهوك / دهۆک", "IQ", 36.867, 42.988, "Asia/Baghdad"], ["Kirkuk", "كركوك / کەرکووک", "IQ", 35.468, 44.392, "Asia/Baghdad"],
  ["Halabja", "حلبجة / هەڵەبجە", "IQ", 35.178, 45.986, "Asia/Baghdad"], ["Baghdad", "بغداد", "IQ", 33.315, 44.366, "Asia/Baghdad"],
  ["Mosul", "الموصل", "IQ", 36.340, 43.130, "Asia/Baghdad"], ["Basra", "البصرة", "IQ", 30.508, 47.783, "Asia/Baghdad"],
  ["Makkah", "مكة المكرمة", "SA", 21.4225, 39.8262, "Asia/Riyadh"], ["Madinah", "المدينة المنورة", "SA", 24.467, 39.611, "Asia/Riyadh"],
  ["Riyadh", "الرياض", "SA", 24.713, 46.675, "Asia/Riyadh"], ["Jeddah", "جدة", "SA", 21.543, 39.173, "Asia/Riyadh"],
  ["Dubai", "دبي", "AE", 25.205, 55.271, "Asia/Dubai"], ["Abu Dhabi", "أبو ظبي", "AE", 24.454, 54.377, "Asia/Dubai"],
  ["Doha", "الدوحة", "QA", 25.285, 51.531, "Asia/Qatar"], ["Kuwait City", "الكويت", "KW", 29.376, 47.977, "Asia/Kuwait"],
  ["Manama", "المنامة", "BH", 26.228, 50.586, "Asia/Bahrain"], ["Muscat", "مسقط", "OM", 23.588, 58.383, "Asia/Muscat"],
  ["Sana'a", "صنعاء", "YE", 15.369, 44.191, "Asia/Aden"], ["Amman", "عمّان", "JO", 31.954, 35.911, "Asia/Amman"],
  ["Damascus", "دمشق", "SY", 33.513, 36.292, "Asia/Damascus"], ["Beirut", "بيروت", "LB", 33.894, 35.502, "Asia/Beirut"],
  ["Jerusalem", "القدس", "PS", 31.778, 35.235, "Asia/Jerusalem"], ["Cairo", "القاهرة", "EG", 30.044, 31.236, "Africa/Cairo"],
  ["Khartoum", "الخرطوم", "SD", 15.501, 32.559, "Africa/Khartoum"], ["Tripoli", "طرابلس", "LY", 32.887, 13.191, "Africa/Tripoli"],
  ["Tunis", "تونس", "TN", 36.806, 10.181, "Africa/Tunis"], ["Algiers", "الجزائر", "DZ", 36.754, 3.059, "Africa/Algiers"],
  ["Casablanca", "الدار البيضاء", "MA", 33.573, -7.590, "Africa/Casablanca"], ["Mogadishu", "مقديشو", "SO", 2.047, 45.318, "Africa/Mogadishu"],
  ["Istanbul", "إسطنبول", "TR", 41.008, 28.978, "Europe/Istanbul"], ["Ankara", "أنقرة", "TR", 39.934, 32.860, "Europe/Istanbul"],
  ["Tehran", "طهران", "IR", 35.689, 51.389, "Asia/Tehran"], ["Kabul", "كابل", "AF", 34.555, 69.207, "Asia/Kabul"],
  ["Karachi", "كراتشي", "PK", 24.861, 67.010, "Asia/Karachi"], ["Islamabad", "إسلام آباد", "PK", 33.684, 73.048, "Asia/Karachi"],
  ["Delhi", "دلهي", "IN", 28.614, 77.209, "Asia/Kolkata"], ["Dhaka", "دكا", "BD", 23.810, 90.413, "Asia/Dhaka"],
  ["Kuala Lumpur", "كوالالمبور", "MY", 3.139, 101.687, "Asia/Kuala_Lumpur"], ["Jakarta", "جاكرتا", "ID", -6.208, 106.846, "Asia/Jakarta"],
  ["Singapore", "سنغافورة", "SG", 1.352, 103.820, "Asia/Singapore"], ["Lagos", "لاغوس", "NG", 6.524, 3.379, "Africa/Lagos"],
  ["London", "لندن", "GB", 51.507, -0.128, "Europe/London"], ["Birmingham", "برمنغهام", "GB", 52.486, -1.890, "Europe/London"],
  ["Paris", "باريس", "FR", 48.857, 2.352, "Europe/Paris"], ["Berlin", "برلين", "DE", 52.520, 13.405, "Europe/Berlin"],
  ["Amsterdam", "أمستردام", "NL", 52.368, 4.904, "Europe/Amsterdam"], ["Brussels", "بروكسل", "BE", 50.850, 4.352, "Europe/Brussels"],
  ["Stockholm", "ستوكهولم", "SE", 59.329, 18.069, "Europe/Stockholm"], ["Oslo", "أوسلو", "NO", 59.914, 10.752, "Europe/Oslo"],
  ["Copenhagen", "كوبنهاغن", "DK", 55.676, 12.568, "Europe/Copenhagen"], ["Vienna", "فيينا", "AT", 48.208, 16.374, "Europe/Vienna"],
  ["Moscow", "موسكو", "RU", 55.756, 37.617, "Europe/Moscow"], ["New York", "نيويورك", "US", 40.713, -74.006, "America/New_York"],
  ["Chicago", "شيكاغو", "US", 41.878, -87.630, "America/Chicago"], ["Los Angeles", "لوس أنجلوس", "US", 34.052, -118.244, "America/Los_Angeles"],
  ["Toronto", "تورونتو", "CA", 43.653, -79.383, "America/Toronto"], ["Sydney", "سيدني", "AU", -33.869, 151.209, "Australia/Sydney"],
];
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
// Sun declination and equation of time for a Julian day.
function sunPos(jd) {
  const D = jd - 2451545.0, g = rad((357.529 + 0.98560028 * D) % 360), q = (280.459 + 0.98564736 * D) % 360;
  const L = rad((q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) % 360), e = rad(23.439 - 0.00000036 * D);
  const RA = deg(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))) / 15;
  let eqt = q / 15 - ((RA % 24) + 24) % 24; eqt -= 24 * Math.round(eqt / 24);
  return { decl: Math.asin(Math.sin(e) * Math.sin(L)), eqt };
}
// Returns prayer times as hours after UTC midnight of the given date (y, m 1-12, d).
function prayerTimes(y, m, d, lat, lng, mt, hanafi) {
  const jd = Date.UTC(y, m - 1, d) / 86400000 + 2440587.5;
  const at = h => sunPos(jd + h / 24);            // sun position at that UTC hour
  const noon = h => 12 - at(h).eqt - lng / 15;
  const dhuhr = noon(12 - lng / 15);
  const P = rad(lat);
  // hours from noon until the sun is `a` degrees below the horizon (NaN if it never gets there)
  const T = (a, h) => { const dc = at(h).decl; return deg(Math.acos((-Math.sin(rad(a)) - Math.sin(P) * Math.sin(dc)) / (Math.cos(P) * Math.cos(dc)))) / 15; };
  const asrT = h => { const dc = at(h).decl, f = hanafi ? 2 : 1, alt = Math.atan(1 / (f + Math.tan(Math.abs(P - dc))));
    return deg(Math.acos((Math.sin(alt) - Math.sin(P) * Math.sin(dc)) / (Math.cos(P) * Math.cos(dc)))) / 15; };
  const sunrise = dhuhr - T(0.833, dhuhr - 6), sunset = dhuhr + T(0.833, dhuhr + 6);
  const night = 24 - (sunset - sunrise);
  // High latitudes: if the sun never reaches the angle, use the "angle/60 of the night" rule.
  const safe = (v, a, base, dir) => { const lim = a / 60 * night; return isNaN(v) || Math.abs(v - base) > lim ? base + dir * lim : v; };
  let fajr = safe(dhuhr - T(mt.fajr, dhuhr - 9), mt.fajr, sunrise, -1);
  const maghrib = mt.maghribAngle ? safe(dhuhr + T(mt.maghribAngle, dhuhr + 6), mt.maghribAngle, sunset, 1) : sunset;
  const isha = mt.ishaMin ? maghrib + mt.ishaMin / 60 : safe(dhuhr + T(mt.isha, dhuhr + 8), mt.isha, sunset, 1);
  return { fajr, sunrise, dhuhr, asr: dhuhr + asrT(dhuhr + 3), maghrib, isha };
}
// Qibla: bearing (degrees from true north) from a place to the Kaaba.
function qiblaBearing(lat, lng) {
  const k = [rad(21.4225), rad(39.8262)], p = rad(lat), dl = k[1] - rad(lng);
  return (deg(Math.atan2(Math.sin(dl), Math.cos(p) * Math.tan(k[0]) - Math.sin(p) * Math.cos(dl))) + 360) % 360;
}
const kaabaKm = (lat, lng) => {
  const a = rad(lat), b = rad(21.4225), dl = rad(39.8262 - lng);
  return Math.round(6371 * Math.acos(Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dl))));
};

/* ---------- Prayer tab ---------- */
const PRAYERS = [["fajr", "Fajr", "الفجر", "بەیانی"], ["sunrise", "Sunrise", "الشروق", "خۆرهەڵاتن"], ["dhuhr", "Dhuhr", "الظهر", "نیوەڕۆ"],
  ["asr", "Asr", "العصر", "عەسر"], ["maghrib", "Maghrib", "المغرب", "ئێوارە"], ["isha", "Isha", "العشاء", "خەوتنان"]];
const prayerName = p => settings.lang === "ar" ? p[2] : settings.lang === "ckb" ? p[3] : p[1];
let loc = store.get("prayerLoc", null);   // {name, lat, lng, tz, cc, method, hanafi, adj:{fajr:0,...}}
let prayTimer = null;
const tzNow = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
function ymdIn(tz, date = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(date).split("-");
  return p.map(Number);
}
function todayTimes(dayOffset = 0) {
  const [y, m, d] = ymdIn(loc.tz, new Date(Date.now() + dayOffset * 86400000));
  const t = prayerTimes(y, m, d, loc.lat, loc.lng, METHODS[loc.method] || METHODS.MWL, loc.hanafi);
  const base = Date.UTC(y, m - 1, d), out = {};
  for (const [k] of PRAYERS) out[k] = new Date(base + (t[k] * 60 + ((loc.adj || {})[k] || 0)) * 60000);
  return out;
}
const fmtTime = dt => new Intl.DateTimeFormat(settings.lang === "ar" ? "ar-EG" : "en-GB", { timeZone: loc.tz, hour: "2-digit", minute: "2-digit", hour12: !!settings.h12 }).format(dt);
function renderPrayer() {
  $("prayNoLoc").style.display = loc ? "none" : "";
  $("prayBox").style.display = loc ? "" : "none";
  if (!loc) return;
  $("prayCity").textContent = loc.name;
  $("prayMethod").value = loc.method; $("prayAsr").value = loc.hanafi ? "1" : "0"; $("pray12").value = settings.h12 ? "1" : "0";
  const t = todayTimes(), now = new Date();
  let next = PRAYERS.find(([k]) => k !== "sunrise" && t[k] > now), nextT;
  if (next) nextT = t[next[0]]; else { next = PRAYERS[0]; nextT = todayTimes(1).fajr; }
  $("prayDate").textContent = new Intl.DateTimeFormat(settings.lang === "ar" ? "ar-SA-u-ca-islamic-umalqura" : "en-u-ca-islamic-umalqura", { timeZone: loc.tz, day: "numeric", month: "long", year: "numeric" }).format(now)
    + " · " + new Intl.DateTimeFormat(settings.lang === "ar" ? "ar-EG" : "en-GB", { timeZone: loc.tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  $("prayList").innerHTML = PRAYERS.map(p => `<div class="pt${p === next ? " next" : ""}${p[0] === "sunrise" ? " sun" : ""}">
      <span>${prayerName(p)}</span><b>${fmtTime(t[p[0]])}</b>
      <span class="adj"><button data-adj="${p[0]},-1" aria-label="-1 min">−</button><small>${((loc.adj || {})[p[0]] || 0) > 0 ? "+" : ""}${(loc.adj || {})[p[0]] || 0}</small><button data-adj="${p[0]},1" aria-label="+1 min">+</button></span></div>`).join("");
  const s = Math.max(0, Math.round((nextT - now) / 1000));
  $("prayNext").innerHTML = `${T("pNext")}: <b>${prayerName(next)}</b> ${T("pIn")} <b>${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}</b>`;
  // Qibla
  const q = qiblaBearing(loc.lat, loc.lng);
  $("qiblaDeg").textContent = `${q.toFixed(1)}° ${T("qFromNorth")} · ${kaabaKm(loc.lat, loc.lng).toLocaleString()} km`;
  $("qiblaNeedle").style.transform = `rotate(${q - heading}deg)`;
  $("qiblaRose").style.transform = `rotate(${-heading}deg)`;
  $("qiblaOk").style.visibility = compassOn && Math.abs(((q - heading + 540) % 360) - 180) < 5 ? "visible" : "hidden";
}
function setLoc(l) {
  loc = Object.assign({ method: COUNTRY_METHOD[l.cc] || "MWL", hanafi: HANAFI.has(l.cc), adj: {} }, l);
  store.set("prayerLoc", loc); renderPrayer();
}
function guessCountry() {   // best guess of the country from the device's time zone (for the default method)
  const tz = tzNow(), c = CITIES.find(x => x[5] === tz); return c ? c[2] : "";
}
let heading = 0, compassOn = false;
function startCompass() {
  const on = e => {
    let h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute || e.type === "deviceorientationabsolute" ? 360 - e.alpha : null;
    if (h == null || isNaN(h)) return;
    compassOn = true; heading = (h + 360) % 360; $("qiblaHint").textContent = T("qHold"); renderQibla();
  };
  const go = () => {
    if ("ondeviceorientationabsolute" in window) window.addEventListener("deviceorientationabsolute", on);
    else window.addEventListener("deviceorientation", on);
    setTimeout(() => { if (!compassOn) $("qiblaHint").textContent = T("qNoCompass"); }, 2500);
  };
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function")
    DeviceOrientationEvent.requestPermission().then(r => r === "granted" ? go() : $("qiblaHint").textContent = T("qNoCompass")).catch(() => $("qiblaHint").textContent = T("qNoCompass"));
  else if (window.DeviceOrientationEvent) go();
  else $("qiblaHint").textContent = T("qNoCompass");
}
function renderQibla() {
  if (!loc) return;
  const q = qiblaBearing(loc.lat, loc.lng);
  $("qiblaNeedle").style.transform = `rotate(${q - heading}deg)`;
  $("qiblaRose").style.transform = `rotate(${-heading}deg)`;
  $("qiblaOk").style.visibility = compassOn && Math.abs(((q - heading + 540) % 360) - 180) < 5 ? "visible" : "hidden";
}
function bindPrayer() {
  $("prayCitySel").innerHTML = `<option value="">—</option>` + CITIES.map((c, i) => `<option value="${i}">${c[0]} — ${c[1]}</option>`).join("");
  $("prayMethod").innerHTML = Object.entries(METHODS).map(([k, m]) => `<option value="${k}">${m.n}</option>`).join("");
  $("prayCitySel").onchange = e => { const c = CITIES[+e.target.value]; if (c) setLoc({ name: `${c[0]} — ${c[1]}`, cc: c[2], lat: c[3], lng: c[4], tz: c[5] }); };
  $("prayGps").onclick = () => {
    if (!navigator.geolocation) { alert(T("pNoGps")); return; }
    $("prayGps").disabled = true;
    navigator.geolocation.getCurrentPosition(p => {
      $("prayGps").disabled = false;
      const { latitude: lat, longitude: lng } = p.coords;
      setLoc({ name: `${T("pMyLoc")} (${lat.toFixed(3)}, ${lng.toFixed(3)})`, cc: guessCountry(), lat, lng, tz: tzNow() });
    }, () => { $("prayGps").disabled = false; alert(T("pNoGps")); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 });
  };
  $("prayMethod").onchange = e => { loc.method = e.target.value; store.set("prayerLoc", loc); renderPrayer(); };
  $("prayAsr").onchange = e => { loc.hanafi = e.target.value === "1"; store.set("prayerLoc", loc); renderPrayer(); };
  $("pray12").onchange = e => { settings.h12 = e.target.value === "1"; saveSettings(); renderPrayer(); };
  $("prayChange").onclick = () => { $("prayNoLoc").style.display = ""; };
  $("prayList").onclick = e => { const b = e.target.closest("[data-adj]"); if (!b) return;
    const [k, v] = b.dataset.adj.split(","); loc.adj = loc.adj || {}; loc.adj[k] = (loc.adj[k] || 0) + +v; store.set("prayerLoc", loc); renderPrayer(); };
  $("qiblaStart").onclick = () => { $("qiblaStart").style.display = "none"; $("qiblaHint").textContent = T("qWait"); startCompass(); };
}

/* ---------- Azkar ---------- */
// Texts follow "Hisn al-Muslim" (Fortress of the Muslim, Sa'id al-Qahtani). q: [surah, from, to] = taken from the Quran text.
// only: "m" morning only, "e" evening only. Evening versions of a few azkar change a word: [morning text, evening text].
const BASMALA = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
const AZKAR = {
  morning: [
    { q: [2, 255, 255], n: 1, src: "An-Nasa'i, Al-Hakim" },
    { q: [112], n: 3, src: "Abu Dawud, At-Tirmidhi" }, { q: [113], n: 3, src: "Abu Dawud, At-Tirmidhi" }, { q: [114], n: 3, src: "Abu Dawud, At-Tirmidhi" },
    { t: ["أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ",
          "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ"], n: 1, src: "Muslim" },
    { t: ["اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
          "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ"], n: 1, src: "At-Tirmidhi" },
    { t: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ", n: 1, src: "Al-Bukhari (Sayyid al-Istighfar)" },
    { t: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَٰهَ إِلَّا أَنْتَ", n: 3, src: "Abu Dawud" },
    { t: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي، وَعَنْ يَمِينِي وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي", n: 1, src: "Abu Dawud, Ibn Majah" },
    { t: "اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَىٰ نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَىٰ مُسْلِمٍ", n: 1, src: "At-Tirmidhi, Abu Dawud" },
    { t: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", n: 3, src: "Abu Dawud, At-Tirmidhi" },
    { t: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", n: 3, src: "Abu Dawud, At-Tirmidhi" },
    { t: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ", n: 1, src: "Al-Hakim" },
    { t: ["أَصْبَحْنَا عَلَىٰ فِطْرَةِ الْإِسْلَامِ، وَعَلَىٰ كَلِمَةِ الْإِخْلَاصِ، وَعَلَىٰ دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَىٰ مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ",
          "أَمْسَيْنَا عَلَىٰ فِطْرَةِ الْإِسْلَامِ، وَعَلَىٰ كَلِمَةِ الْإِخْلَاصِ، وَعَلَىٰ دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَىٰ مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ"], n: 1, src: "Ahmad" },
    { t: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", n: 7, src: "Abu Dawud" },
    { t: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ", n: 3, only: "e", src: "Muslim" },
    { t: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ", n: 3, only: "m", src: "Muslim" },
    { t: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ", n: 10, src: "At-Tabarani" },
    { t: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", n: 10, src: "An-Nasa'i (100 times in the morning: Al-Bukhari, Muslim)" },
    { t: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", n: 100, src: "Muslim" },
    { t: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", n: 100, only: "m", src: "Al-Bukhari, Muslim" },
  ],
  prayer: [
    { t: "أَسْتَغْفِرُ اللَّهَ", n: 3, src: "Muslim" },
    { t: "اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", n: 1, src: "Muslim" },
    { t: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ", n: 1, src: "Al-Bukhari, Muslim" },
    { t: "سُبْحَانَ اللَّهِ", n: 33, src: "Muslim" }, { t: "الْحَمْدُ لِلَّهِ", n: 33, src: "Muslim" }, { t: "اللَّهُ أَكْبَرُ", n: 33, src: "Muslim" },
    { t: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", n: 1, src: "Muslim (to complete 100)" },
    { q: [2, 255, 255], n: 1, src: "An-Nasa'i" },
    { q: [112], n: 1, src: "Abu Dawud (3 times after Fajr and Maghrib)" }, { q: [113], n: 1, src: "Abu Dawud" }, { q: [114], n: 1, src: "Abu Dawud" },
  ],
  sleep: [
    { t: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", n: 1, src: "Al-Bukhari" },
    { q: [2, 255, 255], n: 1, src: "Al-Bukhari" },
    { q: [2, 285, 286], n: 1, src: "Al-Bukhari, Muslim" },
    { q: [112], n: 3, src: "Al-Bukhari (blow into the hands and wipe the body)" }, { q: [113], n: 3, src: "Al-Bukhari" }, { q: [114], n: 3, src: "Al-Bukhari" },
    { t: "سُبْحَانَ اللَّهِ", n: 33, src: "Al-Bukhari, Muslim" }, { t: "الْحَمْدُ لِلَّهِ", n: 33, src: "Al-Bukhari, Muslim" }, { t: "اللَّهُ أَكْبَرُ", n: 34, src: "Al-Bukhari, Muslim" },
  ],
  wake: [
    { t: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", n: 1, src: "Al-Bukhari" },
  ],
  misc: [
    { h: "aLeaveHome", t: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", n: 1, src: "Abu Dawud, At-Tirmidhi" },
    { h: "aEnterMosque", t: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ", n: 1, src: "Muslim" },
    { h: "aLeaveMosque", t: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ", n: 1, src: "Muslim" },
    { h: "aBeforeEat", t: "بِسْمِ اللَّهِ", n: 1, src: "Abu Dawud, At-Tirmidhi" },
    { h: "aAfterEat", t: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَٰذَا، وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ", n: 1, src: "Abu Dawud, At-Tirmidhi" },
    { h: "aToilet", t: "بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ", n: 1, src: "Al-Bukhari, Muslim" },
    { h: "aAfterWudu", t: "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ", n: 1, src: "Muslim" },
    { h: "aTravel", t: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَىٰ رَبِّنَا لَمُنْقَلِبُونَ", n: 1, src: "Muslim (Az-Zukhruf 13–14)" },
    { h: "aDistress", t: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", n: 1, src: "At-Tirmidhi (Dua of Yunus)" },
  ],
};
let azCat = "morning";
const azKey = () => `azkar-${azCat}-${new Date().toDateString()}`;
function azText(z, evening) {
  if (z.q) {
    const [s, a1, a2 = a1] = z.q, sur = QURAN[s - 1];
    const num = (v, n) => `${v[0]} ﴿${arNum(n)}﴾`;
    if (z.q.length === 1) return BASMALA + "\n" + sur.v.map((v, i) => num(v, i + 1)).join(" ");
    return sur.v.slice(a1 - 1, a2).map((v, i) => num(v, a1 + i)).join(" ");
  }
  return Array.isArray(z.t) ? z.t[evening ? 1 : 0] : z.t;
}
function azList() {
  if (azCat === "morning" || azCat === "evening") return AZKAR.morning.filter(z => !z.only || z.only === azCat[0]);
  return AZKAR[azCat];
}
function renderAzkar() {
  if (!QURAN) return;
  document.querySelectorAll("#azTabs button").forEach(b => b.classList.toggle("active", b.dataset.cat === azCat));
  const done = store.get(azKey(), {}), list = azList(), ev = azCat === "evening";
  const qName = z => z.q ? `${QURAN[z.q[0] - 1].t}${z.q.length > 1 ? ` ${z.q[1]}${z.q[2] > z.q[1] ? "–" + z.q[2] : ""}` : ""}` : "";
  $("azList").innerHTML = list.map((z, i) => {
    const c = done[i] || 0, fin = c >= z.n;
    return `<div class="zk${fin ? " fin" : ""}" data-i="${i}">
      ${z.h ? `<div class="zk-h">${T(z.h)}</div>` : ""}
      ${z.q ? `<div class="zk-h">${qName(z)}</div>` : ""}
      <p class="zk-t" dir="rtl">${azText(z, ev).replace(/\n/g, "<br>")}</p>
      <div class="zk-f"><small class="muted">${z.src}</small>
        <button class="zk-c" data-i="${i}">${fin ? "✓" : `${c} / ${z.n}`}</button></div></div>`;
  }).join("");
  const total = list.length, fin = list.filter((z, i) => (done[i] || 0) >= z.n).length;
  $("azProg").textContent = `${fin} / ${total}`;
  $("azBar").style.width = (fin / total * 100) + "%";
}
function bindAzkar() {
  $("azTabs").onclick = e => { const b = e.target.closest("button"); if (b) { azCat = b.dataset.cat; renderAzkar(); } };
  $("azList").onclick = e => {
    const card = e.target.closest(".zk"); if (!card) return;
    const i = +card.dataset.i, z = azList()[i], done = store.get(azKey(), {});
    if ((done[i] || 0) >= z.n) return;
    done[i] = (done[i] || 0) + 1; store.set(azKey(), done);
    if (navigator.vibrate && settings.vibrate) navigator.vibrate(done[i] >= z.n ? [40, 60, 40] : 15);
    renderAzkar();
    if (done[i] >= z.n) { const nx = $("azList").querySelector(`.zk[data-i="${i + 1}"]`); if (nx) nx.scrollIntoView({ behavior: "smooth", block: "center" }); }
  };
  $("azReset").onclick = () => { store.set(azKey(), {}); renderAzkar(); };
  const h = new Date().getHours(); azCat = h >= 12 && h < 22 ? "evening" : h >= 22 || h < 3 ? "sleep" : "morning";
}

/* ---------- Texts in Arabic / Kurdish ---------- */
Object.assign(EN, { pNext: "Next prayer", pIn: "in", pMyLoc: "My location", pNoGps: "Could not get your location. Please choose your city from the list.",
  qFromNorth: "from North", qHold: "Hold the phone flat. Turn until the arrow points up and turns green.", qWait: "Starting the compass…",
  qNoCompass: "No compass on this device. Use the angle above: the Qibla is that many degrees clockwise from North." });
Object.assign(I18N.ar, { tabPrayer: "الصلاة", tabAzkar: "الأذكار", prayTitle: "مواقيت الصلاة", pickCity: "اختر مدينتك", useGps: "📍 استخدم موقعي",
  pMethod: "طريقة الحساب", pAsr: "العصر", asrStd: "الجمهور (شافعي، مالكي، حنبلي)", asrHan: "الحنفي", pClock: "الساعة", change: "تغيير المدينة",
  pAdjNote: "يمكنك ضبط كل وقت بالدقائق (− / +) ليطابق مسجدك.", qiblaTitle: "اتجاه القبلة", qStart: "🧭 تشغيل البوصلة",
  pNext: "الصلاة القادمة", pIn: "بعد", pMyLoc: "موقعي", pNoGps: "تعذّر تحديد موقعك. اختر مدينتك من القائمة.", qFromNorth: "من الشمال",
  qHold: "ضع الهاتف مستوياً ثم استدر حتى يشير السهم إلى الأعلى ويصبح أخضر.", qWait: "جارٍ تشغيل البوصلة…",
  qNoCompass: "لا توجد بوصلة في هذا الجهاز. استخدم الزاوية أعلاه: القبلة بهذا العدد من الدرجات باتجاه عقارب الساعة من الشمال.",
  azTitle: "الأذكار", azMorning: "أذكار الصباح", azEvening: "أذكار المساء", azPrayer: "بعد الصلاة", azSleep: "النوم", azWake: "الاستيقاظ", azMisc: "أذكار متنوعة",
  azNote: "اضغط على الذكر لعدّه. يُحفظ تقدّمك لليوم.", azResetBtn: "إعادة العدّ", aLeaveHome: "الخروج من المنزل", aEnterMosque: "دخول المسجد",
  aLeaveMosque: "الخروج من المسجد", aBeforeEat: "قبل الطعام", aAfterEat: "بعد الطعام", aToilet: "دخول الخلاء", aAfterWudu: "بعد الوضوء", aTravel: "دعاء السفر / الركوب", aDistress: "عند الكرب" });
Object.assign(I18N.ckb, { tabPrayer: "نوێژ", tabAzkar: "زیکرەکان", prayTitle: "کاتەکانی نوێژ", pickCity: "شارەکەت هەڵبژێرە", useGps: "📍 شوێنەکەم بەکاربهێنە",
  pMethod: "شێوازی ژماردن", pAsr: "عەسر", asrStd: "زۆرینە (شافیعی، مالیکی، حەنبەلی)", asrHan: "حەنەفی", pClock: "کاتژمێر", change: "گۆڕینی شار",
  pAdjNote: "دەتوانیت هەر کاتێک بە خولەک ڕێکبخەیت (− / +) تا لەگەڵ مزگەوتەکەت یەک بگرێتەوە.", qiblaTitle: "ئاراستەی قیبلە", qStart: "🧭 قیبلەنما دابگیرسێنە",
  pNext: "نوێژی داهاتوو", pIn: "دوای", pMyLoc: "شوێنەکەم", pNoGps: "نەتوانرا شوێنەکەت بدۆزرێتەوە. شارەکەت لە لیستەکە هەڵبژێرە.", qFromNorth: "لە باکوورەوە",
  qHold: "مۆبایلەکە ڕاست دابنێ و بسووڕێوە تا تیرەکە بەرەو سەرەوە دەبێت و سەوز دەبێت.", qWait: "قیبلەنما دەگیرسێت…",
  qNoCompass: "ئەم ئامێرە قیبلەنمای نییە. گۆشەی سەرەوە بەکاربهێنە: قیبلە ئەوەندە پلە بە ئاراستەی میلی کاتژمێر لە باکوورەوەیە.",
  azTitle: "زیکرەکان", azMorning: "زیکری بەیانیان", azEvening: "زیکری ئێواران", azPrayer: "دوای نوێژ", azSleep: "خەوتن", azWake: "لە خەو هەستان", azMisc: "زیکری جۆراوجۆر",
  azNote: "کرتە لەسەر زیکرەکە بکە بۆ ژماردن. پێشکەوتنەکەت بۆ ئەمڕۆ پاشەکەوت دەکرێت.", azResetBtn: "سفرکردنەوە", aLeaveHome: "دەرچوون لە ماڵ", aEnterMosque: "چوونە ناو مزگەوت",
  aLeaveMosque: "دەرچوون لە مزگەوت", aBeforeEat: "پێش خواردن", aAfterEat: "دوای خواردن", aToilet: "چوونە ئاودەست", aAfterWudu: "دوای دەستنوێژ", aTravel: "دوعای سەفەر / سواربوون", aDistress: "لە کاتی تەنگانەدا" });

/* ---------- Start ---------- */
bindPrayer(); bindAzkar(); applyLang();
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  clearInterval(prayTimer);
  if (b.dataset.view === "prayer") { renderPrayer(); prayTimer = setInterval(() => { renderPrayer(); }, 1000); }
  if (b.dataset.view === "azkar") renderAzkar();
}));
$("langSel").addEventListener("change", () => { renderPrayer(); renderAzkar(); });
