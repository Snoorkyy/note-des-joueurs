// Cloudflare Pages Function — /api/hebdo : envoie L'Hebdo (newsletter) aux abonnés quand Démian appuie sur le bouton de /stories/.
// Secrets Cloudflare (pris en compte au déploiement suivant) : KIT_API_KEY = clé Kit, posée le 02/01/2027 ; IG_CODE = le même code que pour Instagram (voir insta.js, dont les essais faux sont comptés ensemble).
// GET -> {pret, kit:état du brouillon} ; GET + x-code -> {pret, abonnes, envoye} ; POST {id} + x-code -> {ok} ou {ok, deja:true}.
// Le brouillon est fabriqué par robot/newsletter.py ; stories/hebdo.json dit lequel. Une lettre ne part qu'une fois, et seulement à l'étiquette des inscrits volontaires.
import { J, refuse } from "./insta.js";
const ETIQUETTE = "lettre du samedi";

async function kit(env, chemin, corps) {
  const o = { headers: { accept: "application/json", "x-kit-api-key": env.KIT_API_KEY.trim() } };
  if (corps) { o.method = "PUT"; o.headers["content-type"] = "application/json"; o.body = JSON.stringify(corps); }
  const r = await fetch("https://api.kit.com/v4/" + chemin, o), d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Kit : " + ((d.errors || []).join(", ") || "erreur " + r.status));
  return d;
}
const table = DB => DB.prepare("CREATE TABLE IF NOT EXISTS hebdo (id TEXT PRIMARY KEY, kit TEXT NOT NULL, etat TEXT NOT NULL, ts INTEGER NOT NULL)").run();
const fiche = async (env, request) => (await env.ASSETS.fetch(new URL("/stories/hebdo.json", request.url))).json();
async function etiquette(env) {
  const t = ((await kit(env, "tags?per_page=500")).tags || []).find(x => x.name.trim().toLowerCase() === ETIQUETTE);
  if (!t) throw new Error("L'étiquette des abonnés est introuvable dans Kit");
  return t.id;
}

// Contrôle sans code : la clé ouvre-t-elle bien le compte qui contient le brouillon ? Aucun détail rendu ; relu toutes les 10 minutes au plus.
async function liaison(env, request) {
  const c = typeof caches === "undefined" ? null : caches.default, u = new URL("/api/hebdo-liaison", request.url).href, v = c && await c.match(u);
  if (v) return v.text();
  const t = await fiche(env, request).then(async f => { await etiquette(env); return f.kit ? (await kit(env, "broadcasts/" + Number(f.kit))).broadcast.status : "sans brouillon"; }).catch(() => "erreur");
  if (c && t !== "erreur") await c.put(u, new Response(t, { headers: { "cache-control": "max-age=600" } }));
  return t;
}

export async function onRequestGet({ request, env }) {
  const pret = !!(env.KIT_API_KEY && env.IG_CODE && env.DB);
  if (!pret) return J({ pret });
  if (!request.headers.get("x-code")) return J({ pret, kit: await liaison(env, request) });
  const non = await refuse(request, env); if (non) return non;
  try {
    await table(env.DB);
    const f = await fiche(env, request), e = await env.DB.prepare("SELECT id FROM hebdo WHERE id=? AND etat='envoyée'").bind(f.id).first();
    const a = await kit(env, "tags/" + await etiquette(env) + "/subscribers?status=active&per_page=1&include_total_count=true");
    return J({ pret, envoye: e ? e.id : null, abonnes: (a.pagination || {}).total_count });
  } catch (e) { return J({ pret, error: e.message }, 502); }
}

async function envoyer({ request, env }) {
  if (!env.KIT_API_KEY) return J({ error: "Le bouton d'envoi n'est pas encore relié à Kit" }, 503);
  const non = await refuse(request, env); if (non) return non;
  const q = await request.json().catch(() => ({})), f = await fiche(env, request), DB = env.DB;
  if (!f.kit || q.id !== f.id) return J({ error: "Cette lettre n'est plus la dernière. Recharge la page." }, 409);
  await table(DB);
  // Réservée avant l'appel à Kit : un double appui n'envoie qu'une fois.
  await DB.prepare("DELETE FROM hebdo WHERE id=? AND etat='en cours' AND ts<?").bind(f.id, Date.now() - 12e4).run();
  const r = await DB.prepare("INSERT OR IGNORE INTO hebdo (id,kit,etat,ts) VALUES (?,?,'en cours',?)").bind(f.id, String(f.kit), Date.now()).run();
  if (!r.meta.changes) {
    const e = await DB.prepare("SELECT etat FROM hebdo WHERE id=?").bind(f.id).first();
    return e && e.etat === "envoyée" ? J({ ok: true, deja: true }) : J({ error: "Envoi déjà en cours. Réessaie dans deux minutes." }, 409);
  }
  const fait = () => DB.prepare("UPDATE hebdo SET etat='envoyée' WHERE id=?").bind(f.id).run();
  let demande = false;
  try {
    const tag = await etiquette(env), chemin = "broadcasts/" + Number(f.kit), b = (await kit(env, chemin)).broadcast;
    if (b.send_at || b.status !== "draft") { await fait(); return J({ ok: true, deja: true }); }
    const garde = { email_template_id: b.email_template.id, email_address: b.email_address, content: b.content, description: b.description, public: false, published_at: b.published_at,
      thumbnail_alt: b.thumbnail_alt, thumbnail_url: b.thumbnail_url, preview_text: b.preview_text, subject: b.subject, subscriber_filter: [{ all: [{ type: "tag", ids: [tag] }] }] };
    demande = true;
    const n = (await kit(env, chemin, { ...garde, send_at: new Date(Date.now() + 6e4).toISOString() })).broadcast;
    if (!n.send_at) throw new Error("Kit n'a pas programmé l'envoi");
    await fait(); return J({ ok: true });
  } catch (e) {
    // Réponse perdue après la demande : on regarde ce que Kit a retenu avant d'autoriser un nouvel essai.
    if (demande) { const b = await kit(env, "broadcasts/" + Number(f.kit)).then(x => x.broadcast, () => null); if (!b) return J({ error: "Kit ne répond pas. Réessaie dans deux minutes, il n'y aura pas de doublon." }, 504); if (b.send_at || b.status !== "draft") { await fait(); return J({ ok: true }); } }
    await DB.prepare("DELETE FROM hebdo WHERE id=? AND etat='en cours'").bind(f.id).run();
    return J({ error: "Pas envoyé. " + e.message }, 502);
  }
}
export async function onRequestPost(ctx) { const p = envoyer(ctx).catch(e => J({ error: "Pas envoyé. " + e.message }, 502)); ctx.waitUntil(p); return p; }
