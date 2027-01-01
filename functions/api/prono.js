// Cloudflare Pages Function — prono « MVP de la journée » (base D1 liée sous le nom DB). Règles : jeux/prono-logic.js.
// GET  /api/prono?dev=X[&r=21]     -> {r, lock, locked, mine, pris, journees, n, favoris, c, precedent}   (r absent : première journée ouverte sans prono ; c : répartition, visible une fois fermé)
// GET  /api/prono?classement=1[&dev=X] -> {apres, n, rows:[{rang,nom,pts,mvp,j}], moi, journee:[{rang,nom,pts,joueur}]}   (utilisé aussi par la lettre du samedi)
// POST /api/prono {r, dev, pid[, mail, news]} -> adresse mail obligatoire au premier prono (403 + besoin:"mail" sinon) ; une adresse déjà connue rouvre son compte (champ dev de la réponse).
//      Les adresses restent dans la table « mails » : aucune réponse ne les renvoie. news = accord séparé pour la lettre du samedi. Enregistre ou remplace le prono tant que la journée n'a pas commencé
import { DEBUT, lockTime, rounds, lastComplete, result, points, ranking, favorites } from "../../jeux/prono-logic.js";
const H = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "cache-control": "no-store" };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
const DEV = /^[A-Za-z0-9-]{16,64}$/;
let ready = false;
async function init(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS pronos (r INTEGER NOT NULL, dev TEXT NOT NULL, pid TEXT NOT NULL, ip TEXT, ts INTEGER, PRIMARY KEY (r, dev))"),
    db.prepare("CREATE INDEX IF NOT EXISTS pronos_ip ON pronos (r, ip)"),
    db.prepare("CREATE TABLE IF NOT EXISTS joueurs (dev TEXT PRIMARY KEY, pseudo TEXT, ip TEXT, ts INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS mails (mail TEXT PRIMARY KEY, dev TEXT NOT NULL UNIQUE, news INTEGER NOT NULL DEFAULT 0, news_ts INTEGER, ts INTEGER)"),
  ]);
  ready = true;
}
const hex = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => (await hex(s)).slice(0, 20);
const autoPseudo = async dev => "Fan " + (parseInt((await hex(dev + "|pseudo")).slice(0, 6), 16) % 9000 + 1000);   // même calcul que scores.js
async function data(request, env) { return (await env.ASSETS.fetch(new URL("/data.json", request.url))).json(); }
const nomDe = (d, p) => d.players[p] ? d.players[p].name.split(", ").reverse().join(" ") : "";

async function classement(env, d, dev) {
  const { results } = await env.DB.prepare("SELECT r, dev, pid FROM pronos WHERE r>=?").bind(DEBUT).all();
  const k = ranking(d, results, Date.now()), top = k.general.slice(0, 10), day = k.day.slice(0, 10), me = dev && k.general.find(x => x.dev === dev);
  const devs = [...new Set([...top, ...day, ...(me ? [me] : [])].map(x => x.dev))], nm = {};
  if (devs.length) for (const x of (await env.DB.prepare(`SELECT dev, pseudo FROM joueurs WHERE dev IN (${devs.map(() => "?").join(",")})`).bind(...devs).all()).results) nm[x.dev] = x.pseudo;
  for (const x of devs) nm[x] = nm[x] || await autoPseudo(x);
  const row = x => ({ rang: x.rang, nom: nm[x.dev], pts: x.pts, mvp: x.mvp, j: x.n, ...(x.dev === dev ? { moi: true } : {}) });   // jamais l'identifiant de l'appareil
  return J({ apres: k.last, n: k.general.length, rows: top.map(row), moi: me ? row(me) : null, journee: day.map(x => ({ ...row(x), joueur: nomDe(d, x.pid) })) });
}
export async function onRequestOptions() { return new Response(null, { headers: H }); }
export async function onRequestGet({ request, env }) {
  if (!env.DB) return J({ error: "base non liée" }, 503);
  await init(env.DB);
  const u = new URL(request.url), dev = DEV.test(u.searchParams.get("dev") || "") ? u.searchParams.get("dev") : "", now = Date.now();
  const d = await data(request, env);
  if (u.searchParams.get("classement")) return classement(env, d, dev);
  const P = {}; if (dev) for (const x of (await env.DB.prepare("SELECT r, pid FROM pronos WHERE dev=?").bind(dev).all()).results) P[x.r] = x.pid;
  const J_ = rounds(d, now).map(r => ({ r, lock: lockTime(d, r), locked: now >= lockTime(d, r), mine: P[r] || null }));
  const open = J_.filter(x => !x.locked), auto = open.find(x => !x.mine) || open[0] || J_[0];   // par défaut : la première journée ouverte sans prono
  const r = parseInt(u.searchParams.get("r") || "0", 10) || (auto && auto.r);
  if (!r) return J({ r: null });
  if (!(r >= 1 && r <= 60)) return J({ error: "journée" }, 400);
  const lock = lockTime(d, r), locked = now >= lock, c = {}, pris = {};
  for (const q of [r - 1, r + 1]) if (q >= DEBUT && P[q]) pris[P[q]] = q;                        // pas deux journées de suite le même joueur
  const tot = await env.DB.prepare("SELECT COUNT(*) n FROM pronos WHERE r=?").bind(r).first();
  if (locked) for (const x of (await env.DB.prepare("SELECT pid, COUNT(*) n FROM pronos WHERE r=? GROUP BY pid").bind(r).all()).results) c[x.pid] = x.n;
  let precedent = null; const L = lastComplete(d, now);
  if (L) { const res = result(d, L); precedent = { r: L, mvp: res.mvp, noms: res.mvp.map(p => nomDe(d, p)), note: res.top, pts: L >= DEBUT && P[L] ? points(res, P[L]) : null }; }
  const compte = !!(dev && await env.DB.prepare("SELECT 1 x FROM mails WHERE dev=?").bind(dev).first());
  return J({ r, lock, locked, compte, mine: P[r] || null, pris, journees: J_, debut: DEBUT, n: tot.n, favoris: favorites(d, r, 12), c, precedent });
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return J({ error: "base non liée" }, 503);
  await init(env.DB);
  let b; try { b = await request.json(); } catch (e) { return J({ error: "json" }, 400); }
  const { r, pid } = b || {}; let dev = (b || {}).dev;
  if (!Number.isInteger(r) || !DEV.test(dev || "") || !/^P\d{6}$/.test(pid || "")) return J({ error: "requête" }, 400);
  const d = await data(request, env), now = Date.now();
  if (!rounds(d, now).includes(r) || now >= lockTime(d, r)) return J({ error: "Les pronos sont fermés pour cette journée" }, 409);
  const clubs = new Set(d.fixtures.filter(f => f[0] === r).flatMap(f => [f[2], f[3]])), pl = d.players[pid];
  if (!pl || !clubs.has(pl.club)) return J({ error: "Ce joueur n'est pas au programme de la journée" }, 400);
  let mail = "", connu = await env.DB.prepare("SELECT 1 x FROM mails WHERE dev=?").bind(dev).first();
  if (!connu) {
    mail = typeof b.mail === "string" ? b.mail.trim().toLowerCase() : "";
    if (!mail) return J({ error: "Il faut ton adresse mail pour jouer", besoin: "mail" }, 403);
    if (mail.length > 120 || !/^[^\s@<>"',;]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(mail)) return J({ error: "Cette adresse mail ne semble pas correcte", besoin: "mail" }, 400);
    connu = await env.DB.prepare("SELECT dev FROM mails WHERE mail=?").bind(mail).first();
    if (connu) dev = connu.dev;                       // autre appareil, ou navigateur vidé : on retrouve le compte
  }
  const deja = await env.DB.prepare("SELECT r FROM pronos WHERE dev=? AND pid=? AND r>=? AND (r=? OR r=?)").bind(dev, pid, DEBUT, r - 1, r + 1).first();
  if (deja) return J({ error: "Tu l'as déjà pris pour la J" + deja.r + ". Pas deux journées de suite le même joueur." }, 409);
  const ip = await sha((request.headers.get("cf-connecting-ip") || "") + "|elf");
  const c = await env.DB.prepare("SELECT COUNT(*) n FROM pronos WHERE r=? AND ip=? AND dev<>?").bind(r, ip, dev).first();
  if (c.n >= 6) return J({ error: "Trop de pronos depuis cette connexion" }, 429);
  if (mail) {
    await env.DB.prepare("INSERT OR IGNORE INTO mails (mail, dev, news, ts) VALUES (?,?,0,?)").bind(mail, dev, now).run();
    if (b.news === true) await env.DB.prepare("UPDATE mails SET news=1, news_ts=? WHERE mail=? AND news=0").bind(now, mail).run();
  }
  await env.DB.prepare("INSERT OR REPLACE INTO pronos (r, dev, pid, ip, ts) VALUES (?,?,?,?,?)").bind(r, dev, pid, ip, now).run();
  const rep = await (await onRequestGet({ request: new Request(new URL(`/api/prono?r=${r}&dev=${dev}`, request.url)), env })).json();
  return J(mail ? { ...rep, dev } : rep);
}
