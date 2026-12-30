// Cloudflare Pages Function — /api/insta : publie UNE story sur l'Instagram EuroLeague France (bouton « Publier » de /stories/).
// Secrets Cloudflare (jamais dans ce dépôt, qui est public) : IG_TOKEN = clé Meta du robot, IG_CODE = code choisi par Démian.
// GET  -> {pret} ; GET + en-tête x-code -> {pret, compte, publiees:[clés des 24 h]} (vérifie la clé sans rien publier)
// POST corps image/jpeg 1080x1920 + en-tête x-code -> {ok, id} ou {ok, deja:true} si la même image a déjà été publiée depuis moins de 24 h.
const PAGE = "110960224167051", G = "https://graph.facebook.com/v23.0/", JOUR = 864e5;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async d => hex(await crypto.subtle.digest("SHA-256", typeof d === "string" ? new TextEncoder().encode(d) : d));
const attendre = ms => new Promise(r => setTimeout(r, ms));

async function graph(env, chemin, corps) {
  const o = { headers: { authorization: "Bearer " + env.IG_TOKEN.trim() } };
  if (corps) { o.method = "POST"; o.body = new URLSearchParams(corps); }
  const r = await fetch(G + chemin, o), d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) { const e = d.error || {}; throw new Error("Meta : " + (e.error_user_msg || e.message || "erreur " + r.status) + (e.code ? " (code " + e.code + ")" : "")); }
  return d;
}
async function compte(env) {
  const d = await graph(env, PAGE + "?fields=instagram_business_account{id,username}");
  if (!d.instagram_business_account) throw new Error("La clé n'a pas accès au compte Instagram");
  return d.instagram_business_account;
}
async function tables(DB) {
  await DB.batch([
    DB.prepare("CREATE TABLE IF NOT EXISTS insta (id TEXT PRIMARY KEY, h TEXT UNIQUE NOT NULL, img BLOB, etat TEXT NOT NULL, media TEXT, cle TEXT, ts INTEGER NOT NULL)"),
    DB.prepare("CREATE TABLE IF NOT EXISTS insta_essais (ts INTEGER NOT NULL)")]);
}
// Renvoie null si le code est bon, sinon la réponse d'erreur. 10 codes faux en une heure bloquent tout pendant une heure.
async function refuse(request, env) {
  if (!env.IG_TOKEN || !env.IG_CODE || !env.DB) return J({ error: "La clé n'est pas encore installée" }, 503);
  if (env.IG_CODE.trim().length < 6) return J({ error: "Le code IG_CODE est trop court" }, 503);
  await tables(env.DB);
  const h = Date.now() - 36e5, n = await env.DB.prepare("SELECT COUNT(*) n FROM insta_essais WHERE ts>?").bind(h).first();
  if (n.n >= 10) return J({ error: "Trop de codes faux. Réessaie dans une heure." }, 429);
  let c = ""; try { c = decodeURIComponent(request.headers.get("x-code") || ""); } catch (e) {}
  if (await sha(c.trim()) === await sha(env.IG_CODE.trim())) return null;
  await env.DB.batch([env.DB.prepare("DELETE FROM insta_essais WHERE ts<?").bind(h), env.DB.prepare("INSERT INTO insta_essais (ts) VALUES (?)").bind(Date.now())]);
  return J({ error: "Code incorrect" }, 401);
}

export async function onRequestGet({ request, env }) {
  const pret = !!(env.IG_TOKEN && env.IG_CODE && env.DB);
  if (!request.headers.get("x-code")) return J({ pret });
  const non = await refuse(request, env); if (non) return non;
  try {
    const p = await env.DB.prepare("SELECT cle FROM insta WHERE etat='publiée' AND ts>?").bind(Date.now() - JOUR).all();
    return J({ pret, compte: (await compte(env)).username, publiees: p.results.map(x => x.cle).filter(Boolean) });
  } catch (e) { return J({ error: e.message }, 502); }
}

export async function onRequestPost({ request, env }) {
  const non = await refuse(request, env); if (non) return non;
  const img = await request.arrayBuffer(), o = new Uint8Array(img);
  if (o.length < 5000 || o.length > 1500000 || o[0] !== 0xFF || o[1] !== 0xD8) return J({ error: "Image refusée" }, 400);
  const cle = (request.headers.get("x-cle") || "").replace(/[^\w-]/g, "").slice(0, 80);
  const DB = env.DB, t = Date.now(), h = await sha(img), id = hex(crypto.getRandomValues(new Uint8Array(12)));
  await DB.batch([DB.prepare("DELETE FROM insta WHERE ts<?").bind(t - JOUR), DB.prepare("DELETE FROM insta WHERE h=? AND etat='en cours' AND ts<?").bind(h, t - 18e4)]);
  // La ligne est réservée avant l'appel à Meta : un double appui ne publie qu'une fois.
  const r = await DB.prepare("INSERT OR IGNORE INTO insta (id,h,img,etat,cle,ts) VALUES (?,?,?,'en cours',?,?)").bind(id, h, img, cle, t).run();
  if (!r.meta.changes) {
    const v = await DB.prepare("SELECT etat FROM insta WHERE h=?").bind(h).first();
    if (v && v.etat === "publiée" && cle) await DB.prepare("UPDATE insta SET cle=? WHERE h=?").bind(cle, h).run();
    return v && v.etat === "publiée" ? J({ ok: true, deja: true }) : J({ error: "Cette story est déjà en cours de publication" }, 409);
  }
  let envoi = false;
  try {
    const ig = (await compte(env)).id, url = new URL("/i/" + id + ".jpg", request.url).href;
    const c = (await graph(env, ig + "/media", { image_url: url, media_type: "STORIES" })).id;
    let s = ""; for (let i = 0; i < 20 && s !== "FINISHED"; i++) {
      if (i) await attendre(1500);
      s = (await graph(env, c + "?fields=status_code")).status_code;
      if (s === "ERROR" || s === "EXPIRED") throw new Error("Instagram a refusé l'image");
    }
    if (s !== "FINISHED") throw new Error("Instagram met trop de temps à lire l'image");
    envoi = true;
    const m = (await graph(env, ig + "/media_publish", { creation_id: c })).id;
    await DB.prepare("UPDATE insta SET etat='publiée', media=?, img=NULL WHERE id=?").bind(m, id).run();
    return J({ ok: true, id: m });
  } catch (e) {
    if (!envoi) await DB.prepare("DELETE FROM insta WHERE id=?").bind(id).run();
    return J({ error: e.message + (envoi ? ". Vérifie sur Instagram avant de réessayer." : "") }, 502);
  }
}
