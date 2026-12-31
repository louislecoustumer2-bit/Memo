// Ourodoris → Google Drive : la fonction serveur que le programme Google (Apps Script) de Louis interroge.
// Elle vérifie la clé de sauvegarde personnelle, puis lit (sans rien modifier) les données de son propriétaire.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });

const TABLES = {
  decks: "id,app,lang,access,title,descr,created,touched,updated_at",
  cards: "id,app,deck,data,deleted,updated_at",
  articles: "id,data,deleted,updated_at",
  vsets: "id,lang,access,title,descr,created,touched,updated_at",
  clips: "id,vset,data,deleted,updated_at",
} as const;

async function lignes(table: keyof typeof TABLES, uid: string) {
  const out: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const q = sb.from(table).select(TABLES[table]).eq("user_id", uid);
    // Une carte dans la corbeille est « deleted » mais garde son contenu : on la sauvegarde aussi.
    const { data, error } = await (table === "decks" || table === "vsets"
      ? q.eq("deleted", false)
      : q.or("deleted.eq.false,data.not.is.null")).order("id").range(from, from + 999);
    if (error) throw new Error(table + " : " + error.message);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

// Par pages de 1000 : Supabase coupe toute réponse plus longue sans le signaler.
async function medias(uid: string) {
  const out: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.rpc("ourodoris_medias", { p_uid: uid })
      .order("bucket").order("nom").range(from, from + 999);
    if (error) throw new Error("medias : " + error.message);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ erreur: "Utilise POST." }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ erreur: "Corps JSON attendu." }, 400); }
  const cle = String(body.cle ?? "");
  if (!/^[0-9a-f]{64}$/.test(cle)) return json({ erreur: "Clé de sauvegarde invalide." }, 401);
  const { data: uid, error: e1 } = await sb.rpc("ourodoris_utilisateur_de_cle", { p_cle: cle });
  if (e1) return json({ erreur: "Serveur indisponible." }, 503);
  if (!uid) return json({ erreur: "Clé de sauvegarde inconnue ou remplacée : recopie le script depuis Memoris." }, 401);

  try {
    switch (body.action) {
      case "etat": {
        const { data, error } = await sb.rpc("ourodoris_empreinte", { p_uid: uid });
        if (error) throw error;
        // Le suffixe change avec le contenu de la sauvegarde, pour refaire une copie complète.
        return json({ ...data, donnees: data.donnees + "-v8" });
      }
      case "donnees": {
        const [decks, cards, articles, vsets, clips] = await Promise.all(
          (Object.keys(TABLES) as (keyof typeof TABLES)[]).map((t) => lignes(t, uid)),
        );
        const { data: etats, error: e2 } = await sb.from("app_state").select("app,data,updated_at").eq("user_id", uid);
        if (e2) throw new Error("app_state : " + e2.message);
        return json({ exporte: new Date().toISOString(), decks, cards, articles, vsets, clips, applis: etats });
      }
      case "medias":
        return json({ medias: await medias(uid) });
      case "liens": {  // adresses de téléchargement valables 1 h, pour 50 fichiers au plus
        const demandes = Array.isArray(body.fichiers) ? body.fichiers.slice(0, 50) : [];
        const parSeau: Record<string, string[]> = { images: [], videos: [] };
        for (const f of demandes as { bucket?: string; nom?: string }[]) {
          if ((f.bucket === "images" || f.bucket === "videos") && typeof f.nom === "string" &&
              f.nom.startsWith(uid + "/") && !f.nom.includes("..")) parSeau[f.bucket].push(f.nom);
        }
        const liens: { bucket: string; nom: string; url: string }[] = [];
        for (const [bucket, noms] of Object.entries(parSeau)) {
          if (!noms.length) continue;
          const { data, error } = await sb.storage.from(bucket).createSignedUrls(noms, 3600);
          if (error) throw error;
          for (const d of data) if (d.signedUrl && d.path) liens.push({ bucket, nom: d.path, url: d.signedUrl });
        }
        return json({ liens });
      }
      case "fini": {
        const { error } = await sb.rpc("ourodoris_note_sauvegarde", { p_uid: uid });
        if (error) throw error;
        return json({ ok: true });
      }
      default:
        return json({ erreur: "Action inconnue." }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ erreur: "Erreur pendant la lecture des données." }, 500);
  }
});
