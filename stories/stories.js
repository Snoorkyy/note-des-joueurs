/* EuroLeague France — stories Instagram (1080 x 1920) dessinées à partir de data.json.
   Utilisé par la page /stories/ (téléphone) et par l'assistant. Rien n'est stocké : la story existe dès que la note est publiée.
   ELFStories.match(D, id)  -> [{key, titre, draw(canvas)}]   ELFStories.soir(D, date) / ELFStories.journee(D, n) */
(function () {
  var cur = document.currentScript && document.currentScript.src, B = cur ? cur.replace(/stories\/stories\.js.*$/, "") : "/";
  var W = 1080, H = 1920;
  var LE = { ASV: "la LDLC ASVEL", BAR: "le Barça", BAS: "Baskonia", BES: "le Beşiktaş", DUB: "Dubaï", HTA: "l’Hapoel Tel-Aviv", IST: "l’Anadolu Efes", MAD: "le Real Madrid", MIL: "Milan", MUN: "le Bayern", OLY: "l’Olympiacos", PAM: "Valence", PAN: "le Panathinaïkos", PAR: "le Partizan", PRS: "Paris", RED: "l’Étoile Rouge", TEL: "le Maccabi", ULK: "Fenerbahçe", VIR: "la Virtus Bologne", ZAL: "le Žalgiris" };
  var CO = { ASV: "LDLC ASVEL", BAR: "Barça", BAS: "Baskonia", BES: "Beşiktaş", DUB: "Dubaï", HTA: "Hapoel Tel-Aviv", IST: "Anadolu Efes", MAD: "Real Madrid", MIL: "Milan", MUN: "Bayern", OLY: "Olympiacos", PAM: "Valence", PAN: "Panathinaïkos", PAR: "Partizan", PRS: "Paris", RED: "Étoile Rouge", TEL: "Maccabi", ULK: "Fenerbahçe", VIR: "Virtus Bologne", ZAL: "Žalgiris" };
  var J = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], MO = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var jour = function (d) { var t = new Date(d + "T12:00:00"); return J[t.getDay()] + " " + (t.getDate() === 1 ? "1er" : t.getDate()) + " " + MO[t.getMonth()]; };
  var f1 = function (n) { return (Math.round(n * 10) / 10).toFixed(1).replace(".", ","); };
  var CAP = function (s) { return s.toLocaleUpperCase("fr-FR"); };
  var ready;
  function fonts() {
    return ready || (ready = Promise.all([["ELF Anton", "anton.woff2", "400"], ["ELF Anton", "anton-ext.woff2", "400"], ["ELF Barlow", "barlow.woff2", "700"], ["ELF Barlow", "barlow-ext.woff2", "700"]].map(function (f) {
      var r = /ext/.test(f[1]) ? "U+0100-02BA,U+1E00-1E9F,U+20A0-20C0" : "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212";
      var ff = new FontFace(f[0], "url(" + B + "stories/" + f[1] + ")", { weight: f[2], unicodeRange: r }); document.fonts.add(ff); return ff.load();
    })));
  }
  var IM = {};
  function img(u) { return IM[u] || (IM[u] = new Promise(function (ok) { var i = new Image(); i.crossOrigin = "anonymous"; i.onload = function () { ok(i); }; i.onerror = function () { delete IM[u]; ok(null); }; i.src = B + u; })); }
  function lg(x, g, a, b, c, d, st) { var r = x.createLinearGradient(a, b, c, d); st.forEach(function (s) { r.addColorStop(s[0], s[1]); }); x.fillStyle = r; }
  function rg(x, cx, cy, r, c, sy) { x.save(); x.translate(cx, cy); x.scale(1, sy || 1); var g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }
  async function fond(x, H, dy) {
    H = H || 1920; dy = dy || 0;
    var a = await Promise.all([img("stories/salle.webp"), img("stories/logo.webp"), fonts()]);
    lg(x, 0, 0, 0, W, H, [[0, "#3D1A86"], [.5, "#5A2BB5"], [1, "#3D1A86"]]); x.fillRect(0, 0, W, H);
    rg(x, 640, 960, 900, "rgba(143,98,238,.85)", 1.1);
    if (a[0]) { x.save(); x.globalCompositeOperation = "soft-light"; x.globalAlpha = .75; x.drawImage(a[0], 0, (H - 1920) * .6, W, 1920); x.restore(); }
    lg(x, 0, 0, 0, 0, 420, [[0, "rgba(61,26,134,.75)"], [1, "rgba(61,26,134,0)"]]); x.fillRect(0, 0, W, 420);
    lg(x, 0, 0, H, 0, H - 420, [[0, "rgba(61,26,134,.95)"], [1, "rgba(61,26,134,0)"]]); x.fillRect(0, H - 420, W, 420);
    if (a[1]) x.drawImage(a[1], 60, dy ? 176 + dy : 212, dy ? 330 : 290, (dy ? 330 : 290) * a[1].height / a[1].width);
  }
  function T(x, s, X, Y, z, o) {
    o = o || {}; var f = o.f || "ELF Anton", w = f === "ELF Anton" ? 400 : 700; x.save();
    x.font = w + " " + z + "px '" + f + "'"; while (o.max && z > 18 && x.measureText(s).width > o.max) { z -= 1; x.font = w + " " + z + "px '" + f + "'"; }
    x.textAlign = o.a || "left"; x.textBaseline = "alphabetic";
    if (!o.flat) { x.shadowColor = "rgba(24,6,78,.55)"; x.shadowBlur = z * .1; x.shadowOffsetY = z * .05; }
    if (o.deg) { var g = x.createLinearGradient(0, Y - z * .86, 0, Y + z * .06); g.addColorStop(.05, "#fff"); g.addColorStop(.55, "#cdbcff"); g.addColorStop(1, "#a583f0"); x.fillStyle = g; } else x.fillStyle = o.c || "#fff";
    x.fillText(s, X, Y); var m = x.measureText(s).width; x.restore(); return { w: m, z: z };
  }
  function tete(x, k, a, b, z) { T(x, CAP(k), 60, 366, 46, { c: "#d9c8ff", max: 960 }); var r = T(x, CAP(a), 60, 366 + z * 1.12 + 10, z, { max: 960 }), y = 366 + z * 1.12 + 10; T(x, CAP(b), 60, y + z * 1.12, z, { max: 960, deg: 1 }); return y + z * 1.12; }
  function pied(x, s) { T(x, s || "Toutes les notes sur euroleague-france.com", 60, 1650, 48, { f: "ELF Barlow", max: 960 }); }
  function logo(x, im, cx, cy, s) { if (!im) return; var k = Math.min(s / im.width, s / im.height), w = im.width * k, h = im.height * k; x.save(); x.shadowColor = "rgba(20,5,70,.45)"; x.shadowBlur = 18; x.shadowOffsetY = 6; x.drawImage(im, cx - w / 2, cy - h / 2, w, h); x.restore(); }
  var L = function (c) { return img("stories/logos/" + (c === "ASV" ? "ASV_w" : c) + ".webp"); };
  async function carte(x, spec, cx, top, w, rot) {
    var c = document.createElement("canvas"); await ELFCard.draw(c, spec, { scale: Math.min(1.1, w / 908 * 1.15) }); var h = w * c.height / c.width;
    x.save(); x.translate(cx, top + h / 2); x.rotate((rot || 0) * Math.PI / 180); x.shadowColor = "rgba(20,5,70,.6)"; x.shadowBlur = 40; x.shadowOffsetY = 18; x.drawImage(c, -w / 2, -h / 2, w, h); x.restore(); c.width = c.height = 1; return h;
  }
  async function toile(cv, f) { cv.width = W; cv.height = H; var x = cv.getContext("2d"); await fond(x); await f(x); return cv; }
  var rows = function (D, id) { return D.notes.filter(function (n) { return n[1] === id; }).sort(function (a, b) { return b[6] - a[6] || b[4] - a[4]; }); };
  /* nom court ; initiale ajoutée si deux joueurs du match portent le même nom */
  function nom(D, pid, grp) {
    var p = D.players[pid].name.split(","), n = p[0].trim(), pr = (p[1] || "").trim(); n = n.replace(/ (Iv|Iii|Ii)$/, function (m) { return m.toUpperCase(); });
    var dup = grp && grp.filter(function (r) { return D.players[r[0]].name.split(",")[0].trim() === p[0].trim(); }).length > 1; return dup ? pr[0] + ". " + n : n;
  }
  var COL = function (n) { return n >= 7 ? "#F2C75C" : n >= 5 ? "#ffffff" : "#c3aef5"; };

  async function grille(x, D, R, y0, y1) {               /* 1 à 6 cartes, centrées dans la zone */
    var n = R.length, k = 1220 / 908, z = y1 - y0;
    var L = n === 1 ? [1] : n === 2 ? [2] : n === 3 ? [3] : n === 4 ? [2, 2] : n === 5 ? [3, 2] : [3, 3], c = Math.max.apply(0, L), gap = 18;
    var w = Math.min((1020 - gap * (c - 1)) / c, (z - gap * (L.length - 1)) / L.length / k, 690), h = w * k, y = y0 + (z - L.length * h - (L.length - 1) * gap) / 2, i = 0;
    if (n === 3) { w = 470; h = w * k; y = y0 + (z - h) / 2; await carte(x, ELFCard.match(D, R[1]), 262, y + 60, w * .92, -7); await carte(x, ELFCard.match(D, R[2]), 818, y + 60, w * .92, 7); await carte(x, ELFCard.match(D, R[0]), 540, y - 60, w * 1.26, 0); return; }
    for (var r = 0; r < L.length; r++) { var tw = L[r] * w + (L[r] - 1) * gap; for (var j = 0; j < L[r]; j++) await carte(x, ELFCard.match(D, R[i++]), (W - tw) / 2 + w / 2 + j * (w + gap), y, w); y += h + gap; }
  }

  function match(D, id) {
    var m = D.matches.find(function (q) { return q.id === id; }), R = rows(D, id); if (!m || !R.length) return [];
    var hw = m.hs > m.as, V = hw ? m.home : m.away, P = hw ? m.away : m.home, ec = Math.abs(m.hs - m.as), k = "Journée " + m.round, sc = CO[m.home] + " " + m.hs + "-" + m.as + " " + CO[m.away];
    var FR = R.filter(function (n) { return D.fr.indexOf(n[0]) >= 0 && n[3] >= 8; });
    var S = [{ key: "resultat", titre: "Résultat", draw: function (cv) { return toile(cv, async function (x) {
      var y = tete(x, k, LE[V], (ec >= 20 ? "domine " : "bat ") + LE[P], 118), a = await L(m.home), b = await L(m.away), c = y + 170;
      logo(x, a, 150, c, 176); logo(x, b, 930, c, 176);
      var zs = 170; x.font = "400 170px 'ELF Anton'"; [m.hs, m.as].forEach(function (v) { while (x.measureText(String(v)).width > 224) { zs -= 2; x.font = "400 " + zs + "px 'ELF Anton'"; } }); T(x, "–", 540, c + 42, 100, { a: "center", c: "#d9c8ff" }); T(x, String(m.hs), 490, c + zs * .37, zs, { a: "right", deg: hw, c: "#c3aef5" }); T(x, String(m.as), 590, c + zs * .37, zs, { deg: !hw, c: "#c3aef5" });
      var t = c + 150; await carte(x, ELFCard.match(D, R[0]), 540, t, Math.min(620, (1575 - t) / (1220 / 908))); pied(x); }); } },
    { key: "top3", titre: "Top 3 des notes", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, sc, "Les 3 meilleures", "notes du match", 128); await grille(x, D, R.slice(0, 3), y + 90, 1560); pied(x); }); } },
    { key: "notes", titre: "Toutes les notes", draw: function (cv) { return toile(cv, async function (x) {
      var y = tete(x, k, "Toutes les notes", "du match", 116) + 62, A = [m.home, m.away];
      for (var i = 0; i < 2; i++) {
        var X = i ? 558 : 60, G = R.filter(function (n) { return n[2] === A[i]; }), h = Math.min(74, (1580 - y - 128) / Math.max(1, Math.max(R.filter(function (n) { return n[2] === A[0]; }).length, R.filter(function (n) { return n[2] === A[1]; }).length)));
        logo(x, await L(A[i]), X + 46, y + 46, 92); T(x, CAP(CO[A[i]]), X + 108, y + 62, 42, { max: 230 }); T(x, String(i ? m.as : m.hs), X + 462, y + 68, 60, { a: "right", c: "#d9c8ff" });
        for (var j = 0; j < G.length; j++) {
          var yy = y + 118 + j * h, n = G[j], fr = D.fr.indexOf(n[0]) >= 0; x.fillStyle = "rgba(42,18,102," + (j % 2 ? ".30" : ".52") + ")"; x.fillRect(X, yy, 462, h - 4);
          if (fr) { var fy = yy + (h - 4) / 2 - 13; [["#2a5bd7"], ["#fff"], ["#ef4135"]].forEach(function (q, u) { x.fillStyle = q[0]; x.fillRect(X + 14 + u * 12, fy, 12, 26); }); }
          T(x, nom(D, n[0], R), X + (fr ? 64 : 16), yy + h * .66, 42, { f: "ELF Barlow", max: fr ? 290 : 340, flat: 1 }); T(x, f1(n[6]), X + 446, yy + h * .7, 46, { a: "right", c: COL(n[6]), flat: 1 });
        }
      } pied(x); }); } }];
    if (FR.length) S.push({ key: "francais", titre: FR.length > 1 ? "Les Français du match" : "Le Français du match", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, sc, FR.length > 1 ? "Les Français" : "Le Français", "du match", 140); await grille(x, D, FR.slice(0, 4), y + 40, 1580); pied(x); }); } });
    return S;
  }
  function scores(cv, D, M, k, a, b) { return toile(cv, async function (x) {
    var y = tete(x, k, a, b, 134) + 56, n = M.length, h = Math.min(196, (1580 - y) / n), z = Math.min(1, h / 130);
    for (var i = 0; i < n; i++) {
      var m = M[i], Y = y + i * h, c = Y + (h - 12) / 2, hw = m.hs > m.as; x.fillStyle = "rgba(42,18,102,.5)"; x.fillRect(60, Y, 960, h - 12);
      logo(x, await L(m.home), 122, c, h * .62); logo(x, await L(m.away), 958, c, h * .62);
      T(x, CAP(CO[m.home]), 190, c + 17 * z, 46 * z, { max: 215, c: hw ? "#fff" : "#c3aef5", flat: 1 }); T(x, CAP(CO[m.away]), 890, c + 17 * z, 46 * z, { a: "right", max: 215, c: hw ? "#c3aef5" : "#fff", flat: 1 });
      T(x, String(m.hs), 520, c + 28 * z, 78 * z, { a: "right", c: hw ? "#fff" : "#c3aef5", flat: 1 }); T(x, "–", 540, c + 22 * z, 54 * z, { a: "center", c: "#d9c8ff", flat: 1 }); T(x, String(m.as), 560, c + 28 * z, 78 * z, { c: hw ? "#c3aef5" : "#fff", flat: 1 });
    } pied(x); }); }
  function soir(D, date) {
    var M = D.matches.filter(function (m) { return m.date === date; }), F = D.fixtures.filter(function (f) { return f[1] === date; }); if (!M.length || M.length < F.length || M.length < 2) return [];
    var ids = M.map(function (m) { return m.id; }), R = D.notes.filter(function (n) { return ids.indexOf(n[1]) >= 0; }).sort(function (a, b) { return b[6] - a[6] || b[4] - a[4]; }), k = "Journée " + M[0].round;
    var j = jour(date).split(" "), FR = R.filter(function (n) { return D.fr.indexOf(n[0]) >= 0 && n[3] >= 8; });
    var S = [{ key: "resultats", titre: "Résultats du soir", draw: function (cv) { return scores(cv, D, M, k, "Les résultats", "du " + jour(date)); } },
      { key: "top5", titre: "Top 5 du soir", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, k + ", " + jour(date), "Les 5 meilleures", "notes du soir", 128); await grille(x, D, R.slice(0, 5), y + 36, 1590); pied(x); }); } }];
    if (FR.length > 1) S.push({ key: "francais", titre: "Les Français du soir", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, k + ", " + jour(date), "Les Français", "du soir", 134); await grille(x, D, FR.slice(0, 6), y + 36, 1590); pied(x); }); } });
    return S;
  }
  function journee(D, r) {
    var M = D.matches.filter(function (m) { return m.round === r; }); if (M.length < 10) return [];
    var ids = M.map(function (m) { return m.id; }), R = D.notes.filter(function (n) { return ids.indexOf(n[1]) >= 0; }).sort(function (a, b) { return b[6] - a[6] || b[4] - a[4]; }), k = "Journée " + r, FR = R.filter(function (n) { return D.fr.indexOf(n[0]) >= 0 && n[3] >= 8; });
    M = M.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : +a.id.split("-")[1] - +b.id.split("-")[1]; });
    var S = [{ key: "resultats", titre: "Tous les résultats", draw: function (cv) { return scores(cv, D, M, k, "Tous les résultats", "de la journée"); } },
      { key: "top5", titre: "Top 5 de la journée", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, k, "Les 5 meilleures", "notes de la journée", 128); await grille(x, D, R.slice(0, 5), y + 36, 1590); pied(x); }); } },
      { key: "francais", titre: "Les Français de la journée", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, k, "Les Français", "de la journée", 134); await grille(x, D, FR.slice(0, 6), y + 36, 1590); pied(x); }); } }];
    var s = D.standings; if (s && s.round === r && s.rows.length === 20 && s.rows.every(function (q) { return q[2] === r; })) S.push({ key: "classement", titre: "Classement", draw: function (cv) { return toile(cv, async function (x) {
      var y = tete(x, k, "Le classement", "après " + r + " journées", 112) + 44, h = (1592 - y) / 20;
      for (var i = 0; i < 20; i++) { var q = s.rows[i], Y = y + i * h; x.fillStyle = i < 6 ? "rgba(143,98,238,.75)" : i < 10 ? "rgba(90,43,181,.8)" : "rgba(42,18,102," + (i % 2 ? ".34" : ".5") + ")"; x.fillRect(60, Y, 960, h - 4);
        T(x, String(q[0]), 118, Y + h * .72, h * .66, { a: "center", flat: 1 }); logo(x, await L(q[1]), 192, Y + (h - 4) / 2, h * .82); T(x, CAP(CO[q[1]]), 244, Y + h * .72, h * .64, { max: 420, flat: 1 });
        T(x, q[3] + "-" + q[4], 800, Y + h * .72, h * .66, { a: "center", flat: 1 }); T(x, String(q[5]).replace("-", "−"), 990, Y + h * .72, h * .6, { a: "right", c: "#d9c8ff", flat: 1, f: "ELF Barlow" }); }
      T(x, "1 à 6 : quarts de finale   ·   7 à 10 : play-in", 60, 1650, 44, { f: "ELF Barlow", max: 960 }); }); } });
    return S;
  }
  /* accents des joueurs français, absents des feuilles officielles (affichage seulement) */
  var ACC = { "Cavaliere, Leopold": "Cavalière, Léopold", "Maledon, Theo": "Maledon, Théo", "Okobo, Elie": "Okobo, Élie", "Frisch, Clement": "Frisch, Clément", "Luwawu-Cabarrot, Timothe": "Luwawu-Cabarrot, Timothé" };
  function accents(D) { Object.keys(D.players).forEach(function (k) { var n = ACC[D.players[k].name]; if (n) D.players[k].name = n; }); return D; }
  /* ---- présentation de la journée : 3 images de carrousel (1080 x 1350) et stories ----
     spec = {round, dates:"du 6 au 8 janvier", choc:["MAD","OLY"], absents:[ids], joueurs:[3 ids, facultatif],
             soir:true (facultatif : annonce du jour même, titres « Ce soir »), games:[{home, away, date:"2027-01-07", time:"19h", lieu:"Žalgirio Arena, Kaunas", bein:true, text:"phrase vérifiée"}]}  (heures françaises) */
  var PLX;
  async function detoure(pid) { PLX = PLX || await fetch(B + "stories/pl/index.json").then(function (r) { return r.json(); }).catch(function () { return []; }); return img(PLX.indexOf(pid) >= 0 ? "stories/pl/" + pid + ".webp" : "photos-hd/" + pid + ".webp"); }
  function vedette(D, club, abs) {
    var g = {}; D.notes.forEach(function (n) { (g[n[0]] = g[n[0]] || []).push(n); });
    var l = Object.keys(g).filter(function (p) { var v = g[p], z = v[v.length - 1]; return D.players[p].club === club && v.length >= 5 && abs.indexOf(p) < 0 && +z[1].split("-")[1] > +D.matches[D.matches.length - 1].id.split("-")[1] - 45; });
    var m = function (p) { return g[p].reduce(function (a, n) { return a + n[6]; }, 0) / g[p].length; }; return l.sort(function (a, b) { return m(b) - m(a); })[0];
  }
  function joueur(x, im, cx, top, h) { if (!im) return; var w = im.width * h / im.height; x.save(); x.shadowColor = "rgba(24,6,78,.6)"; x.shadowBlur = 50; x.drawImage(im, cx - w / 2, top, w, h); x.restore(); }
  function bas(x, H, y0, y1) { var g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(74,28,150,0)"); g.addColorStop(.62, "rgba(74,28,150,.94)"); g.addColorStop(1, "#4A1C96"); x.fillStyle = g; x.fillRect(0, y0, W, H - y0); }
  async function tv(x, X, y, h, bein) { var a = await img("stories/tv/eltv.webp"), b = bein && await img("stories/tv/bein.webp"), w = h * a.width / a.height; x.drawImage(a, X, y, w, h); if (b) { var hb = h * .62, wb = hb * b.width / b.height; x.drawImage(b, X + w + 44, y + (h - hb) / 2 - h * .06, wb, hb); } }
  function lignes(x, s, X, y, z, max, lh) { x.font = "700 " + z + "px 'ELF Barlow'"; var l = "", n = 0; s.split(" ").forEach(function (m) { var t = l ? l + " " + m : m; if (x.measureText(t).width > max && l) { T(x, l, X, y + n++ * lh, z, { f: "ELF Barlow" }); x.font = "700 " + z + "px 'ELF Barlow'"; l = m; } else l = t; }); if (l) T(x, l, X, y + n++ * lh, z, { f: "ELF Barlow" }); return y + n * lh; }
  async function toileP(cv, h, dy, f) { cv.width = W; cv.height = h; var x = cv.getContext("2d"); await fond(x, h, dy); x.save(); await f(x); x.restore(); return cv; }
  async function programme(x, D, S, y, yMax) {
    var J = []; S.games.forEach(function (g) { if (J.indexOf(g.date) < 0) J.push(g.date); }); J.sort(); var n = S.games.length, th = 58, h = Math.min(S.soir ? 158 : 104, (yMax - y - J.length * th) / n), z = Math.min(S.soir ? 1.2 : 1, h / 88);
    for (var d = 0; d < J.length; d++) { T(x, CAP(jour(J[d])), 60, y + 42, 38, { c: "#d9c8ff" }); y += th; var G = S.games.filter(function (g) { return g.date === J[d]; }).sort(function (a, b) { return heure(a.time) - heure(b.time); });
      for (var i = 0; i < G.length; i++, y += h) { var g = G[i], c = y + (h - 8) / 2, ch = S.choc && g.home === S.choc[0] && g.away === S.choc[1], f = ["PRS", "ASV"].indexOf(g.home) >= 0 || ["PRS", "ASV"].indexOf(g.away) >= 0; x.fillStyle = ch || f ? "rgba(143,98,238,.85)" : "rgba(42,18,102,.5)"; x.fillRect(60, y, 960, h - 8);
        logo(x, await L(g.home), 116, c, Math.min(82, h * .7)); logo(x, await L(g.away), 964, c, Math.min(82, h * .7)); T(x, CAP(CO[g.home]), 178, c + 16 * z, 44 * z, { max: 255, flat: 1 }); T(x, CAP(CO[g.away]), 902, c + 16 * z, 44 * z, { a: "right", max: 255, flat: 1 }); T(x, g.time, 540, c + 19 * z, 52 * z, { a: "center", flat: 1 }); } }
    return y;
  }
  var heure = function (t) { var m = String(t).split("h"); return +m[0] * 60 + (+m[1] || 0); };
  function presentation(D, S) {
    var abs = S.absents || [], k = "Journée " + S.round, fr = S.games.filter(function (g) { return ["PRS", "ASV"].some(function (c) { return g.home === c || g.away === c; }); }).sort(function (a, b) { return (b.home === "PRS" || b.away === "PRS") - (a.home === "PRS" || a.away === "PRS"); });
    var cg = S.choc && S.games.find(function (g) { return g.home === S.choc[0] && g.away === S.choc[1]; }), out = [];
    out.push({ key: "carrousel-1-couverture", titre: "Couverture", draw: function (cv) { return toileP(cv, 1350, -110, async function (x) {
      var P = S.joueurs || []; if (!P.length) { var cl = []; fr.forEach(function (g) { cl.push(g.home === "PRS" || g.home === "ASV" ? g.home : g.away); }); if (cg) cl = [cg.home, cl[0] || "PRS", cg.away]; P = cl.slice(0, 3).map(function (c) { return vedette(D, c, abs); }); }
      var I = await Promise.all(P.map(detoure)); joueur(x, I[0], 215, 255, 1080); joueur(x, I[2], 865, 255, 1080); joueur(x, I[1], 540, 165, 1200); bas(x, 1350, 640, 1080);
      T(x, CAP(k), 540, 1022, 52, { a: "center", c: "#d9c8ff" }); T(x, "LE PROGRAMME", 540, 1160, 138, { a: "center", max: 980 }); T(x, CAP(S.dates), 540, 1296, 116, { a: "center", max: 980, deg: 1 }); }); } });
    out.push({ key: "carrousel-2-programme", titre: "Programme", draw: function (cv) { return toileP(cv, 1350, -110, async function (x) { x.translate(0, -96); T(x, CAP(k), 60, 334, 44, { c: "#d9c8ff" }); T(x, "TOUS LES MATCHS", 60, 446, 104, { max: 960, deg: 1 }); await programme(x, D, S, 478, 1318); T(x, "En direct sur", 60, 1392, 40, { f: "ELF Barlow" }); await tv(x, 270, 1344, 84, false); }); } });
    if (fr.length) out.push({ key: "carrousel-3-francais", titre: "Les clubs français", draw: function (cv) { return toileP(cv, 1350, -110, async function (x) { x.translate(0, -96); T(x, CAP(k), 60, 334, 44, { c: "#d9c8ff" }); T(x, fr.length > 1 ? "NOS CLUBS FRANÇAIS" : "NOTRE CLUB FRANÇAIS", 60, 446, 104, { max: 960, deg: 1 });
      var y = 484, h = (1420 - y) / fr.length - 20; h = Math.min(h, 640); for (var i = 0; i < fr.length; i++) { var g = fr[i], Y = y + i * (h + 20); x.fillStyle = "rgba(42,18,102,.55)"; x.fillRect(60, Y, 960, h);
        logo(x, await L(g.home), 158, Y + 104, 138); logo(x, await L(g.away), 922, Y + 104, 138); T(x, g.time, 540, Y + 98, 84, { a: "center", deg: 1 }); T(x, CAP(CO[g.home]) + " – " + CAP(CO[g.away]), 540, Y + 180, 56, { a: "center", max: 600 }); T(x, jour(g.date) + " · " + g.lieu, 540, Y + 226, 36, { a: "center", f: "ELF Barlow", c: "#d9c8ff", max: 880 });
        if (g.text) lignes(x, g.text, 100, Y + 284, 38, 880, 42); await tv(x, 100, Y + h - 78, 62, g.bein); } }); } });
    out.push({ key: "story-1-programme", titre: "Programme", draw: function (cv) { return toile(cv, async function (x) { var y = tete(x, k, "Le programme", S.dates, 126); await programme(x, D, S, y + 34, 1566); T(x, "En direct sur", 60, 1648, 44, { f: "ELF Barlow" }); await tv(x, 290, 1596, 92, false); }); } });
    var A = cg && fr.indexOf(cg) < 0 ? [cg].concat(fr) : fr;
    A.forEach(function (g, i) { out.push({ key: "story-" + (i + 2) + "-" + g.home.toLowerCase() + "-" + g.away.toLowerCase(), titre: CO[g.home] + " - " + CO[g.away], draw: function (cv) { return toile(cv, async function (x) {
      var a = await detoure(vedette(D, g.home, abs)), b = await detoure(vedette(D, g.away, abs)); joueur(x, a, 300, 325, 1330); joueur(x, b, 785, 325, 1330); bas(x, 1920, 700, 1290);
      var lo = await img("stories/logo.webp"); if (lo) x.drawImage(lo, 60, 212, 290, 290 * lo.height / lo.width);
      T(x, CAP(S.soir ? "Ce soir · " + g.time : (g === cg ? "Le choc · " : "") + jour(g.date) + " · " + g.time), 60, 1050, 48, { c: "#d9c8ff", max: 960 }); T(x, CAP(CO[g.home]), 60, 1212, 138, { max: 780 }); T(x, CAP(CO[g.away]), 60, 1362, 138, { max: 780, deg: 1 }); logo(x, await L(g.home), 940, 1164, 122); logo(x, await L(g.away), 940, 1314, 122);
      T(x, g.lieu, 60, 1428, 46, { f: "ELF Barlow", c: "#d9c8ff", max: 960 }); if (g.text) lignes(x, g.text, 60, 1486, 46, 960, 52); await tv(x, 60, 1588, 92, g.bein); }); } }); });
    return out;
  }
  window.ELFStories = { presentation: presentation, accents: accents, match: match, soir: soir, journee: journee, jour: jour, noms: CO };
})();
