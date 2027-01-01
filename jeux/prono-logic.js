// Prono MVP de la journée : règles du jeu (utilisé par functions/api/prono.js). Aucune dépendance, testable seul.
// Règle : ton joueur te rapporte sa note de la journée, +5 points s'il est le MVP : meilleure note de la journée,
// 15 minutes de jeu au moins, l'évaluation départage (même définition que l'accueil et la lettre du samedi).
// Pas deux journées de suite le même joueur. Un joueur qui ne joue pas rapporte 0.
export const DEBUT = 21;      // première journée comptée au classement (saison 2026-27)
export const BONUS = 5;
const H = 36e5, r1 = x => Math.round(x * 10) / 10;

// « 2027-01-06 », « 20:30 » (heure de Paris) -> millisecondes UTC
export function paris(date, time) {
  const utc = Date.parse(date + "T" + time + ":00Z");
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(utc)).map(x => [x.type, x.value]));
  return utc - (Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - utc);
}
const fixtures = (d, r) => (d.fixtures || []).filter(f => f[0] === r);
const start = f => paris(f[1], f[4] || "17:00");       // heure inconnue : 17 h, pour ne jamais fermer trop tard
// verrou : coup d'envoi du premier match de la journée
export function lockTime(d, r) { const t = fixtures(d, r).map(start); return t.length ? Math.min(...t) : 0; }

// Journée terminée : tous les matchs sont joués, sauf ceux qui ont été reportés (date passée depuis 36 h, ou éloignée de plus de 6 jours).
export function complete(d, r, now) {
  const fx = fixtures(d, r), done = new Set(d.matches.filter(m => m.round === r && m.hs != null).map(m => m.home + m.away));
  if (!fx.length || !done.size) return false;
  const first = lockTime(d, r);
  return fx.every(f => done.has(f[2] + f[3]) || start(f) + 36 * H < now || start(f) > first + 144 * H);
}
// Journées ouvertes au prono ou en cours : la première qui n'est pas terminée, puis celles qui commencent dans les 6 jours (semaines doubles)
export function rounds(d, now) {
  const c = current(d, now); if (!c) return [];
  return [...new Set(d.fixtures.map(f => f[0]))].sort((a, b) => a - b).filter(r => r === c || (r > c && !complete(d, r, now) && lockTime(d, r) < now + 144 * H));
}
export const lastComplete = (d, now) => Math.max(0, ...[...new Set((d.fixtures || []).map(f => f[0]))].filter(r => complete(d, r, now)));
// Première journée qui n'est pas terminée
export function current(d, now) {
  return [...new Set((d.fixtures || []).map(f => f[0]))].sort((a, b) => a - b).find(r => r >= DEBUT && !complete(d, r, now)) || null;
}
// Notes d'une journée : {n:{pid:note}, mvp:[pid], top}
export function result(d, r) {
  const ids = new Set(d.matches.filter(m => m.round === r && m.hs != null).map(m => m.id)), n = {};
  let best = [];
  for (const x of d.notes) if (ids.has(x[1])) {
    n[x[0]] = x[6]; if (x[3] < 15) continue;
    const c = best.length ? x[6] - best[0][6] || x[4] - best[0][4] : 1;
    if (c > 0) best = [x]; else if (c === 0) best.push(x);
  }
  return { n, top: best.length ? best[0][6] : 0, mvp: best.map(x => x[0]) };
}
export const points = (res, pid) => r1((res.n[pid] || 0) + (res.mvp.includes(pid) ? BONUS : 0));

// rows = [{r, dev, pid}] -> classement général et de la dernière journée terminée, triés, avec rang (ex æquo au même rang)
export function ranking(d, rows, now) {
  const R = {}, acc = {}; let last = null;
  for (const r of new Set((d.fixtures || []).map(f => f[0]))) if (r >= DEBUT && complete(d, r, now)) { R[r] = result(d, r); last = Math.max(last || 0, r); }
  const day = [];
  for (const x of rows) {
    const res = R[x.r]; if (!res) continue;
    const pts = points(res, x.pid), mvp = res.mvp.includes(x.pid) ? 1 : 0, a = acc[x.dev] || (acc[x.dev] = { dev: x.dev, pts: 0, mvp: 0, n: 0 });
    a.pts = r1(a.pts + pts); a.mvp += mvp; a.n++;
    if (x.r === last) day.push({ dev: x.dev, pts, mvp, n: 1, pid: x.pid });
  }
  const order = L => {
    L.sort((a, b) => b.pts - a.pts || b.mvp - a.mvp || (a.dev < b.dev ? -1 : 1));
    L.forEach((x, i) => { const p = L[i - 1]; x.rang = p && p.pts === x.pts && p.mvp === x.mvp ? p.rang : i + 1; });
    return L;
  };
  return { last, res: last ? R[last] : null, general: order(Object.values(acc)), day: order(day) };
}
// Favoris : meilleures moyennes de la saison parmi les joueurs de la journée qui ont joué l'une des deux dernières journées de leur club
export function favorites(d, r, k) {
  const clubs = new Set(fixtures(d, r).flatMap(f => [f[2], f[3]])), S = {}, recent = {};
  const rnd = Object.fromEntries(d.matches.map(m => [m.id, m.round])), by = {};
  for (const m of d.matches) if (m.hs != null) for (const c of [m.home, m.away]) (by[c] = by[c] || []).push(m.round);
  for (const c in by) recent[c] = by[c].sort((a, b) => b - a)[1] || 0;
  for (const x of d.notes) { const s = S[x[0]] || (S[x[0]] = { t: 0, n: 0, last: 0 }); s.t += x[6]; s.n++; s.last = Math.max(s.last, rnd[x[1]] || 0); }
  return Object.keys(S).filter(p => { const c = (d.players[p] || {}).club; return clubs.has(c) && S[p].n >= 8 && S[p].last >= recent[c]; })
    .map(p => ({ pid: p, nom: d.players[p].name.split(", ").reverse().join(" "), club: d.players[p].club, moy: r1(S[p].t / S[p].n), x: S[p].t / S[p].n }))
    .sort((a, b) => b.x - a.x).slice(0, k).map(({ x, ...o }) => o);
}
