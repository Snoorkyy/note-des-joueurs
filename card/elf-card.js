/* EuroLeague France \u2014 moteur de carte joueur UNIQUE (carte \u00e9cusson \u00ab FUT \u00bb).
   Utilis\u00e9 partout : appli des notes, Fantasy, Jeux, accueil et articles du site.
   Une seule source : toute modification de la carte se fait ici.

   API
   ELFCard.draw(canvas, spec, {scale})  -> dessine la carte d\u00e9tour\u00e9e (908 \u00d7 1220 \u00e0 l'\u00e9chelle 1)
   ELFCard.match(D, row)                -> spec d'une carte de match (row = [pid, match, club, min, \u00e9val, +/-, note])
   ELFCard.season(D, pid, {mode})       -> spec d'une carte de saison ; mode "note" (d\u00e9faut), "eval" ou "fantasy" ({cr, fpt})
   ELFCard.locked(code)                 -> spec du dos \u00ab \u00c0 d\u00e9bloquer \u00bb (Jeux)
   ELFCard.canvas(spec, widthPx)        -> <canvas> pr\u00eat \u00e0 ins\u00e9rer, net sur \u00e9cran Retina
   ELFCard.tier(note)                   -> "legende" | "or" | "argent" | "bronze"
*/
(function () {
  if (window.ELFCard) return;
  var cur = document.currentScript && document.currentScript.src;
  var BASE = cur ? cur.replace(/card\/elf-card\.js.*$/, "") : "https://note-des-joueurs.pages.dev/";

  var FD = '"Saira Condensed","Arial Narrow",Arial,sans-serif';
  var CT = {
    legende: { lab: "\u00c9LITE", metal: ["#FFF6CF", "#E9C46A", "#A8781F", "#FFE9A6", "#C8962E"], body: ["#2A1450", "#140A33", "#07041A"], acc: "#F5D06F", glow: "rgba(245,208,111,.45)" },
    or: { lab: "OR", metal: ["#FFF3C4", "#E2B651", "#9C6B12", "#F6D27A", "#B9871F"], body: ["#2A1450", "#140A33", "#07041A"], acc: "#F2C75C", glow: "rgba(242,199,92,.35)" },
    argent: { lab: "ARGENT", metal: ["#FFFFFF", "#C9D2E3", "#7D879C", "#EEF2FA", "#A3ADC2"], body: ["#26324F", "#151D33", "#0A0F1E"], acc: "#D6DEEE", glow: "rgba(214,222,238,.28)" },
    bronze: { lab: "BRONZE", metal: ["#FFE1C8", "#D08C55", "#7A4220", "#F0B184", "#A9622F"], body: ["#3B2216", "#21120B", "#100805"], acc: "#E6A06B", glow: "rgba(230,160,107,.3)" },
    lock: { lab: "", metal: ["#5A6480", "#2C3550", "#151B2E", "#47506B", "#252D45"], body: ["#1A2238", "#10162A", "#080C18"], acc: "rgba(255,255,255,.55)", glow: "rgba(0,0,0,0)" }
  };
  var tier = function (n) { return n >= 8.5 ? "legende" : n >= 7 ? "or" : n >= 5 ? "argent" : "bronze"; };
  var fr1 = function (n) { return (Math.round(n * 10) / 10).toFixed(1).replace(".", ","); };

  /* polices */
  var fontsP = null;
  function fonts() {
    if (fontsP) return fontsP;
    if (!document.querySelector('link[href*="Saira+Condensed"]')) {
      var l = document.createElement("link"); l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@500;700;800&family=Source+Sans+3:wght@400;600;700&display=swap";
      document.head.appendChild(l);
    }
    fontsP = Promise.all(['800 40px "Saira Condensed"', '700 40px "Saira Condensed"'].map(function (f) { return document.fonts.load(f).catch(function () {}); }))
      .then(function () { return Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })]); }).catch(function () {});
    fontsP = Promise.race([fontsP, new Promise(function (r) { setTimeout(r, 2500); })]);
    return fontsP;
  }
  /* images (mises en cache) */
  var IMG = {};
  function img(src) {
    var u = /^https?:/.test(src) ? src : BASE + src;
    return IMG[u] || (IMG[u] = new Promise(function (ok) { var i = new Image(); i.crossOrigin = "anonymous"; i.decoding = "async"; var t = setTimeout(function () { ok(null); }, 8000); i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = u; }));
  }
  var HD = null;
  function hdList() { return HD || (HD = Promise.race([fetch(BASE + "photos-hd/index.json", { cache: "no-cache" }), new Promise(function (r, j) { setTimeout(function () { j(new Error("délai")); }, 6000); })]).then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { return new Set(a); }).catch(function () { return new Set(); })); }

  /* dessin */
  function shield(x, X0, Y0, X1, Y1, c, t) { x.beginPath(); x.moveTo(X0 + c, Y0); x.lineTo(X1 - c, Y0); x.lineTo(X1, Y0 + c); x.lineTo(X1, Y1 - t); x.lineTo((X0 + X1) / 2, Y1); x.lineTo(X0, Y1 - t); x.lineTo(X0, Y0 + c); x.closePath(); }
  function metal(x, cols, y0, y1) { var g = x.createLinearGradient(0, y0, 0, y1); cols.forEach(function (c, i) { g.addColorStop(i / (cols.length - 1), c); }); return g; }
  function rr(x, X, y, w, h, r) { x.beginPath(); x.moveTo(X + r, y); x.arcTo(X + w, y, X + w, y + h, r); x.arcTo(X + w, y + h, X, y + h, r); x.arcTo(X, y + h, X, y, r); x.arcTo(X, y, X + w, y, r); x.closePath(); }
  function contain(x, im, cx, cy, w, h) { if (!im) return; var k = Math.min(w / im.width, h / im.height); x.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k); }
  function txt(x, t, X, Y, o) {
    var w = o.w || 700, z = o.s; x.letterSpacing = (o.ls || 0) + "px"; x.font = w + " " + z + "px " + FD;
    if (o.max) while (z > 10 && x.measureText(t).width > o.max) { z--; x.font = w + " " + z + "px " + FD; }
    x.fillStyle = o.c || "#fff"; x.textAlign = o.a || "left"; x.textBaseline = "alphabetic"; x.fillText(t, X, Y); x.letterSpacing = "0px";
  }
  function flagFR(x, X, Y, w, h) { x.save(); rr(x, X, Y, w, h, 4); x.clip(); x.fillStyle = "#002395"; x.fillRect(X, Y, w / 3, h); x.fillStyle = "#fff"; x.fillRect(X + w / 3, Y, w / 3, h); x.fillStyle = "#ED2939"; x.fillRect(X + 2 * w / 3, Y, w / 3 + 1, h); x.restore(); }

  async function draw(out, sp, opt) {
    opt = opt || {};
    var S = opt.scale || 1, W = 1080, H = 1350, X0 = 86, Y0 = 30, X1 = 994, Y1 = 1250;
    var cv = document.createElement("canvas"); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    var x = cv.getContext("2d"); x.scale(S, S);
    await fonts();
    var tk = sp.lock ? "lock" : (sp.tier || tier(sp.note != null ? sp.note : sp.big)), T = CT[tk], CC = sp.color || "#002395", g;
    // cadre m\u00e9tal + filet + corps
    shield(x, X0, Y0, X1, Y1, 80, 128); x.fillStyle = metal(x, T.metal, Y0, Y1); x.fill();
    shield(x, X0 + 10, Y0 + 10, X1 - 10, Y1 - 14, 74, 122); x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.55)"; x.stroke();
    shield(x, X0 + 20, Y0 + 20, X1 - 20, Y1 - 28, 70, 116);
    g = x.createLinearGradient(0, Y0, 0, Y1); g.addColorStop(0, T.body[0]); g.addColorStop(.55, T.body[1]); g.addColorStop(1, T.body[2]); x.fillStyle = g; x.fill();
    x.save(); shield(x, X0 + 20, Y0 + 20, X1 - 20, Y1 - 28, 70, 116); x.clip();
    if (sp.lock) {
      x.save(); x.translate(540, 250); for (var i = 0; i < 14; i++) { x.rotate(Math.PI / 7); x.beginPath(); x.moveTo(0, 0); x.lineTo(900, -60); x.lineTo(900, 60); x.closePath(); x.fillStyle = i % 2 ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.012)"; x.fill(); } x.restore();
      x.restore();
      x.setLineDash([22, 18]); x.lineWidth = 7; x.strokeStyle = "rgba(255,255,255,.28)"; x.beginPath(); x.arc(540, 470, 230, 0, 7); x.stroke(); x.setLineDash([]);
      txt(x, "?", 540, 560, { s: 260, w: 800, c: "rgba(255,255,255,.55)", a: "center" });
      txt(x, "\u00c0 D\u00c9BLOQUER", 540, 860, { s: 52, w: 800, c: "rgba(255,255,255,.62)", a: "center", ls: 8 });
      if (sp.code) txt(x, sp.code, 540, 1090, { s: 40, w: 700, c: "rgba(255,255,255,.4)", a: "center", ls: 5 });
      var lg0 = await img("logo_white.png"); if (lg0) { var lh0 = 46, lw0 = lg0.width * lh0 / lg0.height; x.save(); x.globalAlpha = .5; x.drawImage(lg0, 540 - lw0 / 2, 1146, lw0, lh0); x.restore(); }
      return finish(out, cv, S, X0, Y0, X1, Y1);
    }
    // halo couleur club + rayons + trame
    g = x.createRadialGradient(700, 330, 20, 700, 330, 620); g.addColorStop(0, CC + "cc"); g.addColorStop(.55, CC + "33"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    x.save(); x.translate(700, 250); for (var j = 0; j < 14; j++) { x.rotate(Math.PI / 7); x.beginPath(); x.moveTo(0, 0); x.lineTo(900, -60); x.lineTo(900, 60); x.closePath(); x.fillStyle = j % 2 ? "rgba(255,255,255,.035)" : "rgba(255,255,255,.015)"; x.fill(); } x.restore();
    x.fillStyle = "rgba(255,255,255,.06)"; for (var yy = Y0 + 30; yy < 820; yy += 22) for (var xx = X0 + 30 + (yy / 22 % 2) * 11; xx < X1; xx += 22) { var k = 1 - (yy - Y0) / 820; if (k > 0) { x.beginPath(); x.arc(xx, yy, 1.6 * k, 0, 7); x.fill(); } }
    var cl = await img("logos/" + sp.club + ".webp"); if (cl) { x.save(); x.globalAlpha = .10; contain(x, cl, 700, 420, 620, 620); x.restore(); }
    if (tk === "legende") { var sd = String(sp.pid).split("").reduce(function (a, ch) { return a * 31 + ch.charCodeAt(0) >>> 0; }, 7); var r = function () { return (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296; }; for (var q = 0; q < 90; q++) { x.fillStyle = "rgba(255,226,140," + (.25 + .55 * r()) + ")"; x.beginPath(); x.arc(X0 + 30 + (X1 - X0 - 60) * r(), Y0 + 30 + 780 * r(), .8 + 3 * r(), 0, 7); x.fill(); } }
    // joueur : d\u00e9tourage HD, sinon photo ronde, sinon logo
    var hd = (await hdList()).has(sp.pid) ? await img("photos-hd/" + sp.pid + ".webp") : null;
    if (hd) { var w = 640, h = hd.height * w / hd.width; x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 40; x.drawImage(hd, 1000 - w + 10, 70, w, h); x.restore(); }
    else {
      var ph = await img("photos-c/" + sp.pid + ".webp") || await img("photos/" + sp.pid + ".webp");
      x.save(); x.beginPath(); x.arc(690, 410, 215, 0, 7); x.fillStyle = "#E8EFF8"; x.fill(); x.clip();
      if (ph) { var kk = Math.max(430 / ph.width, 430 / ph.height); x.drawImage(ph, 690 - ph.width * kk / 2, 410 - ph.height * kk / 2, ph.width * kk, ph.height * kk); }
      else { x.fillStyle = "#fff"; x.fillRect(475, 195, 430, 430); contain(x, cl, 690, 410, 300, 300); }
      x.restore(); x.beginPath(); x.arc(690, 410, 215, 0, 7); x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.22)"; x.stroke();
    }
    g = x.createLinearGradient(0, 700, 0, 900); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.45, T.body[2] + "e6"); g.addColorStop(1, T.body[2]); x.fillStyle = g; x.fillRect(X0, 700, X1 - X0, 560);
    x.restore();
    // chiffre g\u00e9ant en m\u00e9tal (note, note moyenne ou \u00e9valuation)
    var NX = 300, big = sp.bigText || fr1(sp.big); x.save(); var z = 250; x.font = "800 250px " + FD; while (z > 120 && x.measureText(big).width > 270) { z -= 6; x.font = "800 " + z + "px " + FD; }
    x.textAlign = "center"; x.shadowColor = T.glow; x.shadowBlur = 40; x.fillStyle = metal(x, T.metal, 90, 330); x.fillText(big, NX, 322); x.restore();
    var pill = sp.label || T.lab; x.save(); x.font = "800 24px " + FD; x.letterSpacing = "4px"; var pw = Math.max(150, x.measureText(pill).width + 40); x.restore();
    rr(x, NX - pw / 2, 374, pw, 40, 20); x.fillStyle = metal(x, T.metal, 374, 414); x.fill(); txt(x, pill, NX, 403, { s: 24, w: 800, c: "#1A1206", a: "center", ls: 4 });
    // \u00e9cusson du club
    var cr = await img("logos-hd/" + sp.club + ".webp") || cl;
    if (cr) { g = x.createRadialGradient(NX, 540, 10, NX, 540, 120); g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(NX - 130, 420, 260, 250); x.save(); x.globalAlpha = .88; x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 18; contain(x, cr, NX, 540, 160, 160); x.restore(); }
    if (sp.fr) flagFR(x, NX - 36, 640, 72, 44);
    // MVP
    if (sp.mvp) { x.save(); x.translate(NX, 735); x.rotate(-.08); x.font = "800 84px " + FD; x.letterSpacing = "6px"; x.textAlign = "center";
      x.fillStyle = "rgba(0,0,0,.65)"; x.fillText("MVP", 7, 5); x.fillStyle = "rgba(255,244,214,.35)"; x.fillText("MVP", 1.5, -1.5);
      x.shadowColor = "rgba(245,208,111,.55)"; x.shadowBlur = 26; x.fillStyle = metal(x, CT.legende.metal, -64, 4); x.fillText("MVP", 3, 0); x.shadowBlur = 0;
      x.lineWidth = 1.2; x.strokeStyle = "rgba(90,60,10,.55)"; x.strokeText("MVP", 3, 0); x.letterSpacing = "0px"; x.restore(); }
    // nom
    var nm = String(sp.name || "").split(", "), last = nm[0], first = nm[1];
    if (first) txt(x, first.toUpperCase(), 540, 808, { s: 42, w: 700, c: T.acc, a: "center", ls: 8, max: 760 });
    txt(x, (last || "").toUpperCase(), 540, 900, { s: 112, w: 800, c: "#fff", a: "center", max: 780 });
    g = x.createLinearGradient(150, 0, 930, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.5, T.acc); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(150, 926, 780, 4);
    // tuiles de stats
    var ST = sp.stats || [], gap = 14, tw = (800 - gap * (ST.length - 1)) / Math.max(1, ST.length);
    ST.forEach(function (s, i) { var tx = 140 + i * (tw + gap); rr(x, tx, 952, tw, 124, 18); x.fillStyle = "rgba(255,255,255,.07)"; x.fill(); x.lineWidth = 1.5; x.strokeStyle = "rgba(255,255,255,.14)"; x.stroke();
      txt(x, String(s[1]), tx + tw / 2, 1032, { s: 76, w: 800, c: "#fff", a: "center", max: tw - 16 }); txt(x, s[0], tx + tw / 2, 1064, { s: 24, w: 800, c: T.acc, a: "center", ls: 4 }); });
    // ligne de contexte (match ou saison)
    if (sp.footer) {
      txt(x, sp.footer, 540, 1120, { s: 26, w: 700, c: T.acc, a: "center", ls: 5, max: 640 });
      x.save(); x.letterSpacing = "5px"; x.font = "700 26px " + FD; var mw = Math.min(640, x.measureText(sp.footer).width); x.restore();
      [[540 - mw / 2 - 90, 540 - mw / 2 - 24], [540 + mw / 2 + 24, 540 + mw / 2 + 90]].forEach(function (uv, i) { var gg = x.createLinearGradient(uv[0], 0, uv[1], 0); gg.addColorStop(i ? 0 : 1, T.acc); gg.addColorStop(i ? 1 : 0, "rgba(0,0,0,0)"); x.fillStyle = gg; x.fillRect(uv[0], 1111, uv[1] - uv[0], 2); });
    }
    var lg = await img("logo_white.png"); if (lg) { var lh = 46, lw = lg.width * lh / lg.height; x.save(); x.globalAlpha = .92; x.drawImage(lg, 540 - lw / 2, 1146, lw, lh); x.restore(); }
    return finish(out, cv, S, X0, Y0, X1, Y1);
  }
  function finish(out, cv, S, X0, Y0, X1, Y1) {
    out.width = Math.round((X1 - X0) * S); out.height = Math.round((Y1 - Y0) * S);
    var o = out.getContext("2d"); o.clearRect(0, 0, out.width, out.height); o.drawImage(cv, -X0 * S, -Y0 * S);
    cv.width = 0; cv.height = 0; // libère la mémoire tout de suite (iPhone : plafond de mémoire des canvas)
    return out;
  }

  /* donn\u00e9es -> spec */
  function clubOf(D, c) { return (D.clubs && D.clubs[c]) || { name: c }; }
  function isFR(D, pid) { if (!D._frset) D._frset = new Set(D.fr || []); return D._frset.has(pid); }
  function match(D, n) {
    var pid = n[0], mid = n[1], c = n[2], min = n[3], ev = n[4], pm = n[5], note = n[6];
    var m = (D.matches || []).find(function (z) { return z.id === mid; }) || {};
    var best = Math.max.apply(null, D.notes.filter(function (q) { return q[1] === mid; }).map(function (q) { return q[6]; }));
    var pts = ((D.elpts || {})[pid] || {})[String(mid).split("-")[1]];
    var st = [["MIN", String(Math.round(min))]]; if (pts != null) st.push(["PTS", String(pts)]); st.push(["\u00c9VAL", String(ev)], ["+/-", (pm > 0 ? "+" : "") + pm]);
    var foot = m.round ? "J" + m.round + "   " + clubOf(D, m.home).name.toUpperCase() + "  " + m.hs + " \u2013 " + m.as + "  " + clubOf(D, m.away).name.toUpperCase() : "";
    return { pid: pid, name: (D.players[pid] || {}).name, club: c, color: clubOf(D, c).color, big: note, note: note, mvp: note === best, stats: st, footer: foot, fr: isFR(D, pid) };
  }
  function seasonStats(D, pid) {
    var rows = D.notes.filter(function (r) { return r[0] === pid; }), n = rows.length;
    if (!n) return null;
    var s = { n: n, note: 0, ev: 0, min: 0, club: rows[n - 1][2] };
    rows.forEach(function (r) { s.note += r[6]; s.ev += r[4]; s.min += r[3]; });
    s.note /= n; s.ev /= n; s.min /= n;
    var p = D.pts && D.pts[pid] ? Object.values(D.pts[pid]) : [];
    s.ppg = p.length ? p.reduce(function (a, b) { return a + b; }, 0) / p.length : null;
    return s;
  }
  function season(D, pid, o) {
    o = o || {}; var s = o.stats || seasonStats(D, pid); if (!s) return null;
    var pl = D.players[pid] || {}, club = pl.club || s.club, rounds = (D.matches || []).filter(function (m) { return m.hs != null; }).map(function (m) { return m.round; });
    var foot = "SAISON " + (D.season || "") + (rounds.length ? "  \u00b7  J1 \u00c0 J" + Math.max.apply(null, rounds) : "");
    var ppg = s.ppg != null ? [["PTS", fr1(s.ppg)]] : [];
    if (o.mode === "fantasy") return { pid: pid, name: pl.name, club: club, color: clubOf(D, club).color, big: s.ev, note: s.note, tier: o.tier, label: "\u00c9VAL MOY.", stats: [["CR\u00c9DITS", o.cr != null ? fr1(o.cr) : "\u2013"], ["PTS FANT.", o.fpt != null ? fr1(o.fpt) : "\u2013"], ["NOTE", fr1(s.note)], ["MIN", String(Math.round(s.min))]], footer: "FANTASY  \u00b7  " + foot, fr: isFR(D, pid) };
    if (o.mode === "eval") return { pid: pid, name: pl.name, club: club, color: clubOf(D, club).color, big: s.ev, note: s.note, tier: o.tier, label: "\u00c9VAL MOY.", stats: [["MATCHS", String(s.n)]].concat(ppg, [["NOTE", fr1(s.note)], ["MIN", String(Math.round(s.min))]]), footer: foot, fr: isFR(D, pid) };
    return { pid: pid, name: pl.name, club: club, color: clubOf(D, club).color, big: s.note, note: s.note, tier: o.tier, label: o.label, stats: [["MATCHS", String(s.n)]].concat(ppg, [["\u00c9VAL", fr1(s.ev)], ["MIN", String(Math.round(s.min))]]), footer: foot, fr: isFR(D, pid) };
  }
  function canvas(spec, w, o) {
    var c = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1);
    c.style.width = w + "px"; c.style.height = Math.round(w * 1220 / 908) + "px"; c.className = "elf-card";
    var scale = Math.min(1, (w * dpr) / 908);
    draw(c, spec, { scale: scale }).then(function () { c.style.width = w + "px"; c.style.height = "auto"; });
    return c;
  }
  window.ELFCard = { draw: draw, match: match, season: season, seasonStats: seasonStats, locked: function (code) { return { lock: true, code: code || "" }; }, canvas: canvas, tier: tier, tiers: CT, base: BASE, ratio: 1220 / 908 };
})();
