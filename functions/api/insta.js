// Cloudflare Pages Function — /api/insta : publie UNE story sur l'Instagram EuroLeague France (bouton « Publier » de /stories/).
// Secrets Cloudflare (jamais dans ce dépôt, qui est public) : IG_TOKEN = clé Meta du robot, IG_CODE = code choisi par Démian.
// GET  -> {pret} ; GET + en-tête x-code -> {pret, compte, publiees:[clés des 24 h]} (vérifie la clé sans rien publier)
// POST corps JSON {carrousel, images:[numéros], legende} + x-code -> publie UN carrousel préparé dans stories/pret.json (30/12/2026) ; même réponse, un carrousel ne sort qu'une fois.
// POST corps image/jpeg + x-depot : garde une image de carrousel (24 h) et rend {depot:id} ; le JSON du carrousel cite alors {depots:[ids], identifies}.
// POST corps image/jpeg 1080x1920 + en-tête x-code -> {ok, id} ou {ok, deja:true} si la même image a déjà été publiée depuis moins de 24 h.
const PAGE = "110960224167051", G = "https://graph.facebook.com/v23.0/", JOUR = 864e5;
export const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async d => hex(await crypto.subtle.digest("SHA-256", typeof d === "string" ? new TextEncoder().encode(d) : d));
const attendre = ms => new Promise(r => setTimeout(r, ms));

// Les ratés passagers de Meta (codes 1 et 2, erreurs 500) sont retentés, sauf media_publish : finir() vérifie d'abord que rien n'est sorti.
async function graph(env, chemin, corps, etape) {
  const essais = /media_publish$/.test(chemin) ? 1 : 3;
  for (let i = 1; ; i++) {
    try { return await appel(env, chemin, corps); }
    catch (e) {
      if (i < essais && e.passager) { await attendre(2500 * i); continue; }
      if (etape) e.message += " [" + etape + "]";
      throw e;
    }
  }
}
async function appel(env, chemin, corps) {
  const o = { headers: { authorization: "Bearer " + env.IG_TOKEN.trim() } };
  if (corps) { o.method = "POST"; o.body = new URLSearchParams(corps); }
  const r = await fetch(G + chemin, o), d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) { const e = d.error || {}; const x = new Error("Meta : " + (e.error_user_msg || e.message || "erreur " + r.status) + (e.code ? " (code " + e.code + ")" : "")); x.passager = !!e.is_transient || e.code === 1 || e.code === 2 || (!e.code && r.status >= 500); throw x; }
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
export async function refuse(request, env) {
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
    const p = await env.DB.prepare("SELECT cle FROM insta WHERE etat='publiée' AND (ts>? OR cle LIKE 'carrousel-%')").bind(Date.now() - JOUR).all();
    return J({ pret, compte: (await compte(env)).username, publiees: p.results.map(x => x.cle).filter(Boolean) });
  } catch (e) { return J({ error: e.message }, 502); }
}

// Publie un conteneur Meta déjà créé. Un conteneur ne peut sortir qu'une fois : reprendre un envoi interrompu ne crée jamais de doublon.
async function finir(env, c, id) {
  const etat = async () => (await graph(env, c + "?fields=status_code")).status_code;
  const ok = async m => { await env.DB.prepare("UPDATE insta SET etat='publiée', media=?, img=NULL WHERE id=?").bind(m || "", id).run(); return m || true; };
  let s = "", err = null;
  for (let i = 0; i < 16; i++) {
    if (i) await attendre(1500);
    s = await etat();
    if (s === "PUBLISHED") return ok();
    if (s === "ERROR" || s === "EXPIRED") throw new Error("Instagram a refusé l'envoi");
    if (s === "FINISHED") break;
  }
  if (s !== "FINISHED") throw new Error("Instagram met trop de temps à lire l'image");
  const ig = (await compte(env)).id;
  for (let i = 0; i < 3; i++) {
    try { return await ok((await graph(env, ig + "/media_publish", { creation_id: c })).id); }
    catch (e) { err = e; await attendre(2500); if (await etat().catch(() => "") === "PUBLISHED") return ok(); }
  }
  err.message += " [publication]";
  throw err;
}
// Filet anti-doublon : Meta affiche parfois une erreur alors que le post est sorti. On cherche la même légende dans les derniers posts du compte.
async function dejaSorti(env, ig, legende) {
  if (!legende) return null;
  const net = t => String(t || "").replace(/\s+/g, " ").trim();
  const d = await graph(env, ig + "/media?fields=id,caption,timestamp&limit=8", null, "derniers posts").catch(e => { if (e.passager) throw e; return {}; });
  const m = (d.data || []).find(x => net(x.caption) === net(legende) && Date.now() - Date.parse(String(x.timestamp).replace(/([+-]\d\d)(\d\d)$/, "$1:$2")) < 2 * JOUR);
  return m ? m.id : null;
}

// Réserve la ligne h, crée le conteneur Meta avec creer(id), publie, et reprend un envoi interrompu sans doublon.
async function mener(env, h, cle, img, creer, patience) {
  const DB = env.DB, oublier = id => DB.prepare("DELETE FROM insta WHERE id=? AND etat='en cours'").bind(id).run();
  await DB.prepare("ALTER TABLE insta ADD COLUMN cont TEXT").run().catch(() => {});
  await DB.prepare("DELETE FROM insta WHERE ts<? AND NOT (etat='publiée' AND cle LIKE 'carrousel-%' AND ts>?)").bind(Date.now() - JOUR, Date.now() - 40 * JOUR).run();
  const fin = Date.now() + 28e3 + patience;
  while (Date.now() < fin) {
    const id = hex(crypto.getRandomValues(new Uint8Array(12)));
    // La ligne est réservée avant l'appel à Meta : un double appui ne publie qu'une fois.
    const r = await DB.prepare("INSERT OR IGNORE INTO insta (id,h,img,etat,cle,ts) VALUES (?,?,?,'en cours',?,?)").bind(id, h, img, cle, Date.now()).run();
    if (r.meta.changes) {
      try {
        const x = await creer(id);
        if (x.sorti) { await DB.prepare("UPDATE insta SET etat='publiée', media=?, img=NULL WHERE id=?").bind(x.sorti, id).run(); return J({ ok: true, deja: true }); }
        const u = await DB.prepare("UPDATE insta SET cont=? WHERE id=?").bind(x.c, id).run();
        if (!u.meta.changes) continue;               // un autre appel a repris la main : on suit son résultat
        return J({ ok: true, id: await finir(env, x.c, id), note: x.note });
      } catch (e) { await oublier(id); return J({ error: "Pas publié. " + e.message }, 502); }
    }
    // Envoi déjà commencé (page quittée, réseau coupé, double appui) : on attend son résultat, puis on le reprend où il en était.
    const v = await DB.prepare("SELECT id,etat,cont,ts FROM insta WHERE h=?").bind(h).first();
    if (!v) continue;
    if (v.etat === "publiée") { if (cle) await DB.prepare("UPDATE insta SET cle=? WHERE h=?").bind(cle, h).run(); return J({ ok: true, deja: true }); }
    const age = Date.now() - v.ts;
    if (v.cont && age > 12e3 + patience / 2) {
      try { return J({ ok: true, id: await finir(env, v.cont, v.id) }); }
      catch (e) { await oublier(v.id); return J({ error: "Pas publié. " + e.message }, 502); }
    }
    if (!v.cont && age > 25e3 + patience) { await oublier(v.id); continue; }
    await attendre(2000);
  }
  return J({ error: "Instagram ne répond pas. Réessaie dans une minute, il n'y aura pas de doublon." }, 504);
}

async function carrousel(request, env, q) {
  const id = String(q.carrousel || ""); let images, tags, legende = q.legende;
  if (!/^carrousel-[\w-]{1,60}$/.test(id)) return J({ error: "Ce carrousel n'est plus disponible" }, 404);
  const lien = u => new URL(u, request.url).href;
  if (Array.isArray(q.depots)) {                    // images dessinées sur le téléphone, déposées juste avant
    const D = q.depots.slice(0, 10).filter(d => /^[0-9a-f]{24}$/.test(d));
    const n = await env.DB.prepare("SELECT COUNT(*) n FROM insta WHERE etat='depot' AND id IN (" + D.map(() => "?").join(",") + ")").bind(...D).first().catch(() => ({ n: 0 }));
    // Déjà publié : les dépôts ont été effacés, la ligne du carrousel répond « déjà » dans mener().
    if (n.n !== D.length && !await env.DB.prepare("SELECT id FROM insta WHERE h=?").bind(await sha("carrousel:" + id)).first()) return J({ error: "Images perdues en route. Réessaie." }, 409);
    images = D.map(d => lien("/i/" + d + ".jpg")); tags = q.identifies;
  } else {
    const lu = await env.ASSETS.fetch(new URL("/stories/pret.json", request.url)), p = (await lu.json()).find(x => x.id === id && x.type === "carrousel" && x.images);
    if (!p) return J({ error: "Ce carrousel n'est plus disponible" }, 404);
    const N = [...new Set((Array.isArray(q.images) ? q.images : p.images.map((_, i) => i)).map(Number))].filter(i => p.images[i]).sort((a, b) => a - b).slice(0, 10);
    images = N.map(i => lien("/stories/" + p.images[i].src)); tags = (p.identifies || []).filter(t => N.includes(t.image)).map(t => ({ ...t, image: N.indexOf(t.image) }));
    if (typeof legende !== "string") legende = p.legende;
  }
  legende = String(legende || "").trim();
  tags = (Array.isArray(tags) ? tags : []).filter(t => t && /^[\w.]{1,30}$/.test(t.compte)).slice(0, 10);
  if (images.length < 2) return J({ error: "Il faut au moins 2 images pour un carrousel" }, 400);
  if (legende.length > 2200) return J({ error: "Légende trop longue (2 200 caractères maximum)" }, 400);
  const rep = await mener(env, await sha("carrousel:" + id), id, null, async () => {
    const ig = (await compte(env)).id; let note;
    const sorti = await dejaSorti(env, ig, legende); if (sorti) return { sorti };
    const creer = async (u, i) => {
      const o = { image_url: u, is_carousel_item: "true" }, T = tags.filter(t => t.image === i).map(t => ({ username: t.compte, x: +t.x || .5, y: +t.y || .3 }));
      if (T.length) try { return (await graph(env, ig + "/media", { ...o, user_tags: JSON.stringify(T) }, "image " + (i + 1))).id; } catch (e) { if (e.passager) throw e; note = "L'identification sur la photo a été refusée par Instagram : ajoute-la à la main (Modifier, Identifier)."; }
      return (await graph(env, ig + "/media", o, "image " + (i + 1))).id;
    };
    const enfants = [];                                // deux par deux : Meta supporte mal les rafales
    for (let i = 0; i < images.length; i += 2) enfants.push(...await Promise.all(images.slice(i, i + 2).map((u, k) => creer(u, i + k))));
    let reste = enfants;                               // Cloudflare limite à 50 appels par envoi : 2 tours au plus, puis Meta tranche à la création du carrousel
    for (let i = 0; i < 2 && reste.length; i++) {
      await attendre(1500 * (i + 1));
      const E = await Promise.all(reste.map(c => graph(env, c + "?fields=status_code").then(x => x.status_code, () => "?")));
      const k = E.findIndex(s => s === "ERROR" || s === "EXPIRED");
      if (k >= 0) throw new Error("Instagram a refusé l'image " + (enfants.indexOf(reste[k]) + 1));
      reste = reste.filter((_, j) => E[j] !== "FINISHED");
    }
    if (reste.length) await attendre(4000);
    return { c: (await graph(env, ig + "/media", { media_type: "CAROUSEL", children: enfants.join(","), caption: legende }, "assemblage")).id, note };
  }, 3e4);
  if (rep.status === 200) await env.DB.prepare("DELETE FROM insta WHERE etat='depot'").run().catch(() => {});
  return rep;
}

async function publier({ request, env }) {
  const non = await refuse(request, env); if (non) return non;
  if ((request.headers.get("content-type") || "").startsWith("application/json")) {
    const q = await request.json().catch(() => ({}));
    try { return await carrousel(request, env, q); } catch (e) { return J({ error: "Pas publié. " + e.message }, 502); }
  }
  const img = await request.arrayBuffer(), o = new Uint8Array(img);
  if (o.length < 5000 || o.length > 1500000 || o[0] !== 0xFF || o[1] !== 0xD8) return J({ error: "Image refusée" }, 400);
  if (request.headers.get("x-depot")) {
    const id = hex(crypto.getRandomValues(new Uint8Array(12)));
    await env.DB.prepare("DELETE FROM insta WHERE etat='depot' AND ts<?").bind(Date.now() - JOUR).run();
    await env.DB.prepare("INSERT INTO insta (id,h,img,etat,cle,ts) VALUES (?,?,?,'depot','',?)").bind(id, "depot:" + id, img, Date.now()).run();
    return J({ ok: true, depot: id });
  }
  const cle = (request.headers.get("x-cle") || "").replace(/[^\w-]/g, "").slice(0, 80);
  return mener(env, await sha(img), cle, img, async id => {
    const ig = (await compte(env)).id, url = new URL("/i/" + id + ".jpg", request.url).href;
    return { c: (await graph(env, ig + "/media", { image_url: url, media_type: "STORIES" })).id };
  }, 0);
}
// waitUntil : l'envoi va au bout même si le téléphone se verrouille ou quitte la page.
export async function onRequestPost(ctx) { const p = publier(ctx); ctx.waitUntil(p.catch(() => {})); return p; }
