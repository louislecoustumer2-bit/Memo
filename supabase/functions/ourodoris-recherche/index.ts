// Ourodoris : recherches faites pour l'appli, qui ne peut pas interroger ces services directement depuis la page.
//   GET ?type=youtube&q=…    → vidéos YouTube (titre, chaîne, durée)
//   GET ?type=spotify&q=…    → morceaux sur Spotify (titre, artiste, pochette), si l’accès Spotify est configuré
// Rien n'est enregistré ; aucune donnée personnelle n'est demandée.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200, cache = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "content-type": "application/json; charset=utf-8", "cache-control": cache ? `public, max-age=${cache}` : "no-store" },
  });
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

// deno-lint-ignore no-explicit-any
type J = any;
const txt = (x: J): string => !x ? "" : typeof x.simpleText === "string" ? x.simpleText : Array.isArray(x.runs) ? x.runs.map((r: J) => r.text || "").join("") : "";

function videos(root: J, out: J[] = [], seen = new Set<string>()): J[] {
  if (!root || typeof root !== "object" || out.length >= 15) return out;
  if (Array.isArray(root)) { for (const x of root) videos(x, out, seen); return out; }
  const v = root.videoRenderer;
  if (v && typeof v.videoId === "string" && /^[A-Za-z0-9_-]{11}$/.test(v.videoId) && !seen.has(v.videoId)) {
    seen.add(v.videoId);
    const live = JSON.stringify(v.badges || []).includes("LIVE");
    out.push({
      id: v.videoId,
      titre: txt(v.title).slice(0, 200),
      chaine: txt(v.ownerText || v.longBylineText).slice(0, 100),
      duree: live ? "en direct" : txt(v.lengthText),
      vues: txt(v.shortViewCountText || v.viewCountText),
      date: txt(v.publishedTimeText),
    });
  }
  for (const k in root) if (k !== "videoRenderer") videos(root[k], out, seen);
  return out;
}

async function youtube(q: string) {
  // 1) l'interface interne de YouTube (sans clé) ; 2) à défaut, la page de résultats
  try {
    const r = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": UA, "accept-language": "fr-FR,fr;q=0.9", origin: "https://www.youtube.com" },
      body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20241210.01.00", hl: "fr", gl: "FR" } }, query: q, params: "EgIQAQ==" }),
      signal: AbortSignal.timeout(9000),
    });
    if (r.ok) { const v = videos(await r.json()); if (v.length) return v; }
  } catch (_) { /* on essaie la page */ }
  const r = await fetch("https://www.youtube.com/results?hl=fr&gl=FR&sp=EgIQAQ%253D%253D&search_query=" + encodeURIComponent(q), {
    headers: { "user-agent": UA, "accept-language": "fr-FR,fr;q=0.9", cookie: "SOCS=CAI; CONSENT=YES+cb" },
    signal: AbortSignal.timeout(9000),
  });
  if (!r.ok) throw new Error("YouTube ne répond pas (" + r.status + ")");
  const html = await r.text();
  const m = /var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s.exec(html) || /ytInitialData"\]\s*=\s*(\{.+?\});/s.exec(html);
  if (!m) throw new Error("Résultats YouTube illisibles");
  return videos(JSON.parse(m[1]));
}

// Spotify : depuis février 2026, sa recherche n'est ouverte qu'aux applications déclarées par un compte Premium.
// Si les deux secrets SPOTIFY_CLIENT_ID et SPOTIFY_CLIENT_SECRET sont enregistrés dans Supabase, on l'utilise ;
// sinon on répond « non configuré » et l'appli propose de coller un lien Spotify.
let jeton = { v: "", fin: 0 };
async function jetonSpotify() {
  const id = (Deno.env.get("SPOTIFY_CLIENT_ID") || "").replace(/[\s"']/g, ""), secret = (Deno.env.get("SPOTIFY_CLIENT_SECRET") || "").replace(/[\s"']/g, "");
  if (!id || !secret) return "";
  if (jeton.v && Date.now() < jeton.fin) return jeton.v;
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", authorization: "Basic " + btoa(id + ":" + secret) },
    body: "grant_type=client_credentials", signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) {
    let why = "";
    try { const e = await r.json(); why = String(e.error || "") + (e.error_description ? " : " + e.error_description : ""); } catch (_) { /* rien */ }
    const conseil = !/^[0-9a-f]{32}$/i.test(id) || !/^[0-9a-f]{32}$/i.test(secret)
      ? " — un des deux codes n’a pas la forme attendue (32 caractères 0-9 a-f) : vérifie qu’ils ne sont pas inversés ou tronqués"
      : "";
    throw new Error("Spotify refuse la connexion (" + r.status + (why ? ", " + why : "") + ")" + conseil);
  }
  const j = await r.json();
  jeton = { v: j.access_token, fin: Date.now() + (Number(j.expires_in) - 60) * 1000 };
  return jeton.v;
}
async function chercheSpotify(q: string) {
  const t = await jetonSpotify();
  if (!t) return null;
  const r = await fetch("https://api.spotify.com/v1/search?type=track&market=FR&limit=10&q=" + encodeURIComponent(q), {
    headers: { authorization: "Bearer " + t }, signal: AbortSignal.timeout(9000),
  });
  if (!r.ok) throw new Error("Spotify ne répond pas (" + r.status + ")");
  const j = await r.json();
  return (j.tracks?.items || []).map((x: J) => ({
    id: "track/" + x.id,
    titre: String(x.name || "").slice(0, 200),
    artiste: (x.artists || []).map((a: J) => a.name).join(", ").slice(0, 120),
    album: String(x.album?.name || "").slice(0, 160),
    annee: String(x.album?.release_date || "").slice(0, 4),
    image: (x.album?.images || []).slice(-2)[0]?.url || "",
  }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "GET") return json({ erreur: "Utilise GET." }, 405);
  const p = new URL(req.url).searchParams, type = p.get("type") || "", q = (p.get("q") || "").replace(/\s+/g, " ").trim().slice(0, 120);
  try {
    if (type === "youtube") { if (!q) return json({ resultats: [] }); return json({ resultats: await youtube(q) }, 200, 1800); }
    if (type === "spotify") {
      if (!q) return json({ resultats: [] });
      const res = await chercheSpotify(q);
      if (!res) return json({ erreur: "La recherche Spotify n’est pas encore activée.", nonConfigure: true }, 503);
      return json({ resultats: res }, 200, 3600);
    }
    return json({ erreur: "Type de recherche inconnu." }, 400);
  } catch (e) {
    return json({ erreur: e instanceof Error ? e.message : "Recherche impossible" }, 502);
  }
});
