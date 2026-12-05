// Collects free-licensed photos (Wikimedia Commons) for non-person matchup contenders and writes wiki.json.
// Only freely licensed images are used (pilicense=free); credit and license are stored and shown in the app.
// No photos of people: person categories (villains, henchmen, Bond girls, allies, Bonds) are deliberately absent.
import { writeFileSync } from "node:fs";
const MAP = {
  car: {"Aston Martin DB5":"Aston Martin DB5","Toyota 2000GT":"Toyota 2000GT","Ford Mustang Mach 1":"Ford Mustang (first generation)","AMC Hornet":"AMC Hornet","Lotus Esprit S1":"Lotus Esprit","Citroën 2CV":"Citroën 2CV","Aston Martin V8 Vantage":"Aston Martin V8 Vantage (1977)","BMW Z3":"BMW Z3","T-55 tank":"T-54/T-55","BMW 750iL":"BMW 7 Series (E38)","BMW Z8":"BMW Z8","Aston Martin Vanquish":"Aston Martin Vanquish","Aston Martin DBS V12":"Aston Martin DBS V12","Aston Martin DB10":"Aston Martin DB10"},
  gadget: {"Geiger counter":"Geiger counter","Aston Martin DB5 ejector seat":"Aston Martin DB5","Bell rocket belt jetpack":"Bell Rocket Belt","Little Nellie autogyro":"Wallis WA-116 Agile","Magnetic Rolex":"Rolex Submariner","AMC Hornet corkscrew jump car":"AMC Hornet","Lotus Esprit submarine":"Lotus Esprit","Lotus Esprit Turbo":"Lotus Esprit","Acrostar mini jet":"Bede BD-5","Aston Martin V8 Vantage":"Aston Martin V8 Vantage (1977)","Laser Omega watch":"Omega Seamaster","Remote-control BMW 750iL":"BMW 7 Series (E38)","Invisible Aston Martin Vanquish":"Aston Martin Vanquish","Palm-print Walther PPK/S":"Walther PPK","Aston Martin DB10":"Aston Martin DB10","DB5 with miniguns":"Aston Martin DB5"},
  location: {"Jamaica":"Dunn's River Falls","Istanbul":"Hagia Sophia","Japan":"Himeji Castle","Swiss Alps":"Schilthorn","Las Vegas":"Las Vegas Strip","New Orleans bayou":"Bayou","Phang Nga Bay":"Ao Phang Nga National Park","Egypt":"Giza pyramid complex","Venice":"Grand Canal (Venice)","Meteora":"Meteora","Udaipur":"City Palace, Udaipur","San Francisco":"Golden Gate Bridge","Tangier":"Tangier","Key West":"Key West","St. Petersburg":"Saint Isaac's Cathedral","Vietnam":"Hạ Long Bay","Iceland":"Jökulsárlón","Montenegro":"Grandhotel Pupp","Siena":"Piazza del Campo","Shanghai":"Pudong","Mexico City":"Zócalo","Matera":"Matera"},
  lair: {"Piz Gloria":"Piz Gloria","Scaramanga's island":"Khao Phing Kan","St. Cyril's monastery":"Holy Trinity Monastery, Meteora","Octopussy's floating palace":"Lake Palace","Cuban satellite dish":"Arecibo Telescope","Silva's dead island":"Hashima Island"},
  stunt: {"Jetpack escape":"Bell Rocket Belt","Little Nellie dogfight":"Wallis WA-116 Agile","Bobsled chase":"Bobsleigh","Two-wheel Mustang alley escape":"Ford Mustang (first generation)","Bayou speedboat chase":"Bayou","Corkscrew car jump":"AMC Hornet","Union Jack parachute ski jump":"Mount Asgard","Cable car fight":"Sugarloaf Mountain","Meteora cliff climb":"Meteora","Acrostar jet through the hangar":"Bede BD-5","Golden Gate Bridge fight":"Golden Gate Bridge","Dam bungee jump":"Verzasca Dam","Tank chase through St. Petersburg":"T-54/T-55","Iceland ice chase":"Jökulsárlón","Siena rooftop chase":"Piazza del Campo","Mexico City helicopter fight":"Zócalo","Matera motorbike jump":"Matera"}
};
const UA = { "User-Agent": "BondDossier/1.0 (https://github.com/leetswou/bond-journal)" };
const api = async (host, params) => { const r = await fetch(`https://${host}/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params }), { headers: UA }); if (!r.ok) throw new Error(host + " HTTP " + r.status); return r.json(); };
const strip = h => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
const titles = [...new Set(Object.values(MAP).flatMap(m => Object.values(m)))];
const byTitle = {};
for (let i = 0; i < titles.length; i += 40) {
  const j = await api("en.wikipedia.org", { action: "query", prop: "pageimages", piprop: "name", pilicense: "free", redirects: "1", titles: titles.slice(i, i + 40).join("|") });
  const norm = {}; for (const n of j.query.normalized || []) norm[n.to] = n.from; for (const n of j.query.redirects || []) norm[n.to] = norm[n.from] || n.from;
  for (const p of j.query.pages || []) if (p.pageimage) byTitle[norm[p.title] || p.title] = { file: p.pageimage, page: p.title };
}
const files = [...new Set(Object.values(byTitle).map(x => x.file))], info = {};
for (let i = 0; i < files.length; i += 40) {
  const j = await api("commons.wikimedia.org", { action: "query", prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: "640", titles: files.slice(i, i + 40).map(f => "File:" + f).join("|") });
  for (const p of j.query.pages || []) {
    const ii = p.imageinfo && p.imageinfo[0]; if (!ii || !/^image\/(jpeg|png|webp)$/.test(ii.mime)) continue;
    const m = ii.extmetadata || {}; const lic = strip(m.LicenseShortName && m.LicenseShortName.value);
    if (!/^(CC|Public domain|PD)/i.test(lic)) continue;
    info[p.title.replace(/^File:/, "").replace(/ /g, "_")] = { src: ii.thumburl, page: ii.descriptionurl, artist: strip(m.Artist && m.Artist.value) || "Unknown", license: lic };
  }
}
const out = {};
let n = 0;
for (const [cat, m] of Object.entries(MAP)) { out[cat] = {}; for (const [name, t] of Object.entries(m)) { const b = byTitle[t]; const i = b && info[b.file.replace(/ /g, "_")]; if (i) { out[cat][name] = { ...i, article: b.page }; n++; } } }
writeFileSync("wiki.json", JSON.stringify({ source: "Wikimedia Commons", updated: new Date().toISOString().slice(0, 10), items: out }, null, 1) + "\n");
console.log("Wrote wiki.json with", n, "images");
