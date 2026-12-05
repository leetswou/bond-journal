// Fetches poster paths and a few facts from TMDB and writes tmdb.json for the site.
// Runs in GitHub Actions with the TMDB_TOKEN repository secret. The key is never written to the repo. Triggered by push, weekly schedule, or manually.
import { writeFileSync } from "node:fs";
const FILMS = [["dr-no",646],["from-russia-with-love",657],["goldfinger",658],["thunderball",660],["you-only-live-twice",667],["on-her-majestys-secret-service",668],["diamonds-are-forever",681],["live-and-let-die",253],["the-man-with-the-golden-gun",682],["the-spy-who-loved-me",691],["moonraker",698],["for-your-eyes-only",699],["octopussy",700],["a-view-to-a-kill",707],["the-living-daylights",708],["licence-to-kill",709],["goldeneye",710],["tomorrow-never-dies",714],["the-world-is-not-enough",36643],["die-another-day",36669],["casino-royale",36557],["quantum-of-solace",10764],["skyfall",37724],["spectre",206647],["no-time-to-die",370172]];
const key = (process.env.TMDB_TOKEN || "").trim();
if (!key) { console.log("::warning::TMDB_TOKEN secret is not set; skipping."); process.exit(0); }
const bearer = key.startsWith("eyJ");
async function get(path) {
  const url = "https://api.themoviedb.org/3" + path + (bearer ? "" : (path.includes("?") ? "&" : "?") + "api_key=" + encodeURIComponent(key));
  const r = await fetch(url, { headers: bearer ? { Authorization: "Bearer " + key, accept: "application/json" } : { accept: "application/json" } });
  if (!r.ok) throw new Error(path + " -> HTTP " + r.status);
  return r.json();
}
const rel = (rd, cc) => { const c = (rd && rd.results || []).find(x => x.iso_3166_1 === cc); if (!c) return ""; return (c.release_dates || []).filter(x => x.type === 3 || x.type === 2).map(x => String(x.release_date).slice(0, 10)).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort()[0] || ""; };
const films = {};
for (const [id, tmdb] of FILMS) {
  const j = await get(`/movie/${tmdb}?append_to_response=release_dates&language=en-US`);
  films[id] = { p: typeof j.poster_path === "string" ? j.poster_path : "", rt: +j.runtime || 0, ov: typeof j.overview === "string" ? j.overview : "", gb: rel(j.release_dates, "GB"), us: rel(j.release_dates, "US") };
}
writeFileSync("tmdb.json", JSON.stringify({ source: "TMDB", note: "This product uses the TMDB API but is not endorsed or certified by TMDB.", updated: new Date().toISOString().slice(0, 10), films }, null, 1) + "\n");
console.log("Wrote tmdb.json for", Object.keys(films).length, "films");
