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
  function img(u) { return IM[u] || (IM[u] = new Promise(function (ok) { var i = new Image(); i.crossOrigin = "anonymous"; i.onload = function () { ok(i); }; i.onerror = function () { delete IM[u]; ok(null); }; i.src = /^(blob|data):/.test(u) ? u : B + u; })); }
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
    if (a[1] && dy === "droite") x.drawImage(a[1], 800, 62, 220, 220 * a[1].height / a[1].width);
    else if (a[1]) x.drawImage(a[1], 60, dy ? 176 + dy : 212, dy ? 330 : 290, (dy ? 330 : 290) * a[1].height / a[1].width);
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
  /* ---- carrousel de fin de journée (1080 x 1350) : ELFStories.carrousel(D, n, {titre:["ligne 1","ligne 2"], joueurs:[3 ids]}) ---- */
  function bilan(D, r) {                                 /* classement calculé avant une journée : sert aux places gagnées ou perdues */
    var g = {}; D.matches.filter(function (m) { return m.round < r; }).forEach(function (m) { [[m.home, m.hs - m.as], [m.away, m.as - m.hs]].forEach(function (q) { var v = g[q[0]] = g[q[0]] || [0, 0]; if (q[1] > 0) v[0]++; v[1] += q[1]; }); });
    var o = {}; Object.keys(g).sort(function (a, b) { return g[b][0] - g[a][0] || g[b][1] - g[a][1]; }).forEach(function (c, i) { o[c] = i + 1; }); return o;
  }
  function serie(D, c) { var M = D.matches.filter(function (m) { return m.home === c || m.away === c; }).sort(function (a, b) { return a.round - b.round; }), n = 0, v; for (var i = M.length - 1; i >= 0; i--) { var w = (M[i].hs > M[i].as) === (M[i].home === c); if (v === undefined) v = w; if (w !== v) break; n++; } return { n: n, v: v }; }
  var rg_ = function (x) { rg(x, 540, 520, 560, "rgba(178,140,255,.75)", 1); };
  var eme = function (n) { return n === 1 ? "1er" : n + "e"; };
  function carrousel(D, r, O) {
    /* O : { titre:[ligne1, ligne2], surtitre, photo:{src,x,y,w}, photoClub:{PRS:{src,x,y,w}}, suite:1 } ; x,y,w = cadrage en part de la photo */
    O = O || {}; var M = D.matches.filter(function (m) { return m.round === r; }), s = D.standings; if (M.length < 10) return [];
    M = M.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : +a.id.split("-")[1] - +b.id.split("-")[1]; });
    var ids = M.map(function (m) { return m.id; }), R = D.notes.filter(function (n) { return ids.indexOf(n[1]) >= 0; }).sort(function (a, b) { return b[6] - a[6] || b[4] - a[4]; }), FR = R.filter(function (n) { return D.fr.indexOf(n[0]) >= 0 && n[3] >= 8; });
    var k = "Journée " + r, HC = 1350, out = [], mvp = R[0], ok = s && s.round === r && s.rows.length === 20 && s.rows.every(function (q) { return q[2] === r; }), av = bilan(D, r), rg0 = {}; if (ok) s.rows.forEach(function (q) { rg0[q[1]] = q[0]; });
    var pts = function (n) { var v = (D.pts || {})[n[0]]; v = v && v[+n[1].split("-")[1]]; return v === undefined ? null : v; };
    var add = function (key, t, f) { out.push({ key: "c" + (out.length + 1) + "-" + key, titre: t, w: W, h: HC, draw: async function (cv) { cv.width = W; cv.height = HC; var x = cv.getContext("2d"); await fonts(); await base(x); x.save(); await f(x); x.restore(); return cv; } }); };
    var prenom = function (p) { return (D.players[p].name.split(",")[1] || "").trim(); };
    var B1 = "#3A1391", B0 = "#250A66", LI = "#cdbcff";
    async function base(x) {
      lg(x, 0, 0, 0, 0, HC, [[0, "#5B28C4"], [.42, B1], [1, B0]]); x.fillRect(0, 0, W, HC); rg(x, 760, 210, 760, "rgba(156,104,255,.62)", .8);
      var a = await img("stories/salle.webp"); if (a) { x.save(); x.globalCompositeOperation = "soft-light"; x.globalAlpha = .55; x.drawImage(a, 0, -260, W, 1920); x.restore(); }
      lg(x, 0, 0, 380, 0, 800, [[0, "rgba(46,14,122,0)"], [1, "rgba(42,12,114,.96)"]]); x.fillRect(0, 380, W, HC - 380);
    }
    async function marque(x, X, Y, w) { var l = await img("stories/logo.webp"); if (!l) return; x.save(); x.shadowColor = "rgba(10,2,40,.55)"; x.shadowBlur = 16; x.drawImage(l, X, Y, w, w * l.height / l.width); x.restore(); }
    function photo(x, im, p, X, Y, w, h) { var sw = im.width * (p.w || 1), sh = sw * h / w; x.drawImage(im, im.width * (p.x || 0), im.height * (p.y || 0), sw, sh, X, Y, w, h); }
    function voile(x, y0, y1, c) { c = c || "36,10,100"; lg(x, 0, 0, y0, 0, y1, [[0, "rgba(" + c + ",0)"], [.35, "rgba(" + c + ",.38)"], [.75, "rgba(" + c + ",.92)"], [1, "rgba(" + c + ",1)"]]); x.fillRect(0, y0, W, y1 - y0); }
    function large(x, t, X, Y, max, zmax, o) { x.font = "400 100px 'ELF Anton'"; var z = Math.min(zmax, Math.floor(max / x.measureText(t).width * 100)); return T(x, t, X, Y, z, o); }
    function surt(x, t, X, Y, z, a) { x.save(); try { x.letterSpacing = "2px"; } catch (e) { } T(x, CAP(t), X, Y, z, { f: "ELF Barlow", a: a || "left" }); x.restore(); }
    /* en-tête commun : logo, petit titre, deux lignes, et un joueur qui dépasse à droite */
    async function tetiere(x, a, b, z, pid, yT, o) {
      o = o || {}; if (pid) { var im = await detoure(pid); if (im) { var h = o.h || 620, w = im.width * h / im.height, cx = o.cx || 838, ty = o.top || 34; x.save(); x.beginPath(); x.rect(0, 0, W, yT); x.clip(); x.shadowColor = "rgba(20,4,70,.6)"; x.shadowBlur = 40; x.drawImage(im, cx - w / 2, ty, w, h); x.restore(); lg(x, 0, 0, yT - 170, 0, yT, [[0, "rgba(44,13,118,0)"], [1, "rgba(44,13,118,.9)"]]); x.fillRect(0, yT - 170, W, 170); } }
      await marque(x, 60, 54, 236); var y = yT - 40; if (!o.sans) surt(x, k, 62, 168, 36); T(x, CAP(a), 60, y - z * 1.1, z, { max: o.max || 600 }); T(x, CAP(b), 60, y, z, { max: o.max2 || o.max || 600, deg: 1 });
    }
    function tuile(x, X, Y, w, h, f) { lg(x, 0, X, Y, X, Y + h, f ? [[0, "#8B5BF2"], [1, "#6A37D6"]] : [[0, "rgba(116,72,220,.5)"], [1, "rgba(84,44,184,.5)"]]); x.beginPath(); x.roundRect(X, Y, w, h, 14); x.fill(); }
    async function tetej(x, pid, X, Y, w, h) { var im = await img("photos-hd/" + pid + ".webp"); if (!im) return; x.save(); x.beginPath(); x.roundRect(X, Y, w, h, [14, 0, 0, 14]); x.clip(); var iw = w * 2.1, ih = iw * im.height / im.width; x.drawImage(im, X + (w - iw) / 2, Y + h * .02, iw, ih); x.restore(); }

    /* 1. couverture : grande photo, gros titre */
    add("couverture", "Couverture", async function (x) {
      var p = O.photo && await img(O.photo.src), t = O.titre || ["Ce qu’il faut", "retenir"];
      if (p) { lg(x, 0, 0, 0, 0, HC, [[0, "#240A64"], [1, "#240A64"]]); x.fillRect(0, 0, W, HC); photo(x, p, O.photo, 0, 0, W, 960); lg(x, 0, 0, 0, 0, 230, [[0, "rgba(24,6,70,.62)"], [1, "rgba(24,6,70,0)"]]); x.fillRect(0, 0, W, 230); voile(x, 560, 962); x.fillStyle = "#240A64"; x.fillRect(0, 960, W, 390); rg(x, 540, 1400, 760, "rgba(110,58,226,.75)", .55); }
      else { var im = await detoure(O.vedette || mvp[0]); joueur(x, im, 540, 120, 1240); voile(x, 640, 1000); x.fillStyle = "#240A64"; x.fillRect(0, 1000, W, 350); }
      await marque(x, O.logo === "gauche" ? 60 : 772, 54, 250); surt(x, O.surtitre || "L’essentiel de la " + k, 540, 900, 46, "center");
      x.font = "400 100px 'ELF Anton'"; var z1 = Math.min(212, 968 / x.measureText(CAP(t[0])).width * 100), z2 = Math.min(212, 968 / x.measureText(CAP(t[1])).width * 100), ech = Math.min(1, 312 / ((z1 + z2) * .9)); z1 *= ech; z2 *= ech; var y1 = 930 + z1 * .9 + 8, y2 = y1 + z2 * .9 + 34, d = (1296 - y2) / 2; d = Math.max(-10, d); T(x, CAP(t[0]), 540, y1 + d, z1, { a: "center" }); T(x, CAP(t[1]), 540, y2 + d, z2, { a: "center", deg: 1 }); });

    /* 2. résultats : dix tuiles */
    add("resultats", "Les résultats", async function (x) {
      var g = M.slice().sort(function (a, b) { return Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as); })[0], gw = g.hs > g.as ? g.home : g.away, v = R.find(function (n) { return n[2] === gw && n[0] !== mvp[0]; }) || R[1];
      await tetiere(x, "Tous les", "résultats", 106, v[0], 440, { h: 640, top: 40 });
      var w = 472, gp = 16, h = (1306 - 440 - gp * 4) / 5; for (var i = 0; i < 10; i++) { var m = M[i], X = i % 2 ? 548 : 60, Y = 440 + Math.floor(i / 2) * (h + gp), hw = m.hs > m.as, fr = ["PRS", "ASV"].some(function (q) { return m.home === q || m.away === q; });
        tuile(x, X, Y, w, h, fr); logo(x, await L(m.home), X + 64, Y + h * .42, 88); logo(x, await L(m.away), X + w - 64, Y + h * .42, 88);
        T(x, String(m.hs), X + w / 2 - 14, Y + h * .42 + 26, 69, { a: "right", c: hw ? "#fff" : "#b79ff2" }); T(x, String(m.as), X + w / 2 + 14, Y + h * .42 + 26, 69, { c: hw ? "#b79ff2" : "#fff" }); x.fillStyle = "#cdbcff"; x.fillRect(X + w / 2 - 7, Y + h * .42 - 1, 14, 5);
        T(x, CO[m.home], X + 20, Y + h - 16, 30, { f: "ELF Barlow", flat: 1, max: 205, c: hw ? "#fff" : "#cdbcff" }); T(x, CO[m.away], X + w - 20, Y + h - 16, 30, { f: "ELF Barlow", flat: 1, a: "right", max: 205, c: hw ? "#cdbcff" : "#fff" }); } });

    /* 3. classement */
    if (ok) add("classement", "Le classement", async function (x) {
      var c1 = s.rows[0][1], v = R.filter(function (n) { return n[2] === c1; }); v = v.find(function (n) { return D.fr.indexOf(n[0]) >= 0; }) || v[1] || v[0]; await tetiere(x, "Le classement", k, 104, v[0], 372, { h: 560, top: 30, cx: 862, sans: 1 });
      var y = 372, h = 45.6, ty = [[0, 6, "", "#6D3FDB"], [6, 10, "", "#5229B4"], [10, 20, "", "#371590"]];
      for (var i = 0; i < 20; i++) { var q = s.rows[i], g = i < 6 ? 0 : i < 10 ? 1 : 2, Y = y + i * h + g * 9, b = Y + 33.5, fr = q[1] === "PRS" || q[1] === "ASV", mv = av[q[1]] - q[0], sg = q[6] === "Up" ? 1 : q[6] === "Down" ? -1 : 0; x.fillStyle = fr ? "#fff" : ty[g][3]; x.globalAlpha = fr ? 1 : g === 2 ? (i % 2 ? .75 : 1) : (i % 2 ? .86 : 1); if (fr) lg(x, 0, 60, 0, 1020, 0, [[0, "#B884FF"], [1, "#8A45FF"]]); x.fillRect(60, Y, 960, h - 3); x.globalAlpha = 1; var ink = "#fff"; if (fr) { x.fillStyle = "#fff"; x.fillRect(60, Y, 8, h - 3); }
        T(x, String(q[0]), 104, b, 33, { a: "center", flat: 1, c: ink }); logo(x, await L(fr && q[1] === "ASV" ? "ASV" : q[1]), 164, Y + 21, 38); T(x, CAP(CO[q[1]]), 204, b, 33, { max: 400, flat: 1, c: ink });
        if (sg) { var ay = Y + 21, X = 676, u = 8, cc = sg > 0 ? "#7CF0B4" : "#FF9DB5"; x.fillStyle = cc; x.beginPath(); x.moveTo(X - u * 1.2, ay + sg * u); x.lineTo(X + u * 1.2, ay + sg * u); x.lineTo(X, ay - sg * u * 1.1); x.closePath(); x.fill(); if (mv * sg > 0) T(x, String(Math.abs(mv)), X + 18, b - 2, 28, { c: cc, flat: 1 }); }
        T(x, q[3] + "-" + q[4], 846, b, 33, { a: "center", flat: 1, c: ink }); T(x, String(q[5]).replace("-", "−"), 996, b - 1, 31, { a: "right", c: fr ? "#fff" : LI, flat: 1, f: "ELF Barlow" }); }
      T(x, "1 à 6 : quarts de finale", 60, 1332, 30, { f: "ELF Barlow", flat: 1 }); T(x, "7 à 10 : play-in", 1020, 1332, 30, { f: "ELF Barlow", flat: 1, a: "right", c: LI }); });

    /* 4. le MVP, seul */
    add("mvp", "Le MVP", async function (x) {
      var m = M.find(function (q) { return q.id === mvp[1]; }), im = await detoure(mvp[0]); rg(x, 540, 470, 640, "rgba(190,150,255,.7)", 1);
      x.save(); x.globalAlpha = .2; T(x, "MVP", 540, 640, 620, { a: "center", max: 1180, flat: 1 }); x.restore();
      joueur(x, im, 540, 96, 1420); voile(x, 560, 960); x.fillStyle = "rgb(36,10,100)"; x.fillRect(0, 959, W, 391); rg(x, 540, 1400, 760, "rgba(110,58,226,.75)", .55);
      await marque(x, 60, 54, 236); x.save(); x.translate(1020, 0); T(x, f1(mvp[6]), 0, 226, 186, { a: "right", c: "#F2C75C" }); T(x, "notre note", 0, 280, 40, { a: "right", f: "ELF Barlow" }); x.restore();
      surt(x, "Notre MVP de la " + k, 540, 830, 44, "center"); large(x, CAP(prenom(mvp[0]) + " " + nom(D, mvp[0])), 540, 1032, 960, 216, { a: "center", deg: 1 });
      var S = [[pts(mvp), "points"], [mvp[4], "d’évaluation"], [Math.round(mvp[3]), "minutes"]].filter(function (q) { return q[0] !== null; }), dx = 960 / S.length;
      S.forEach(function (q, i) { var c = 60 + dx * (i + .5); if (i) { x.fillStyle = "rgba(205,188,255,.45)"; x.fillRect(60 + dx * i - 1.5, 1096, 3, 112); } T(x, String(q[0]), c, 1174, 108, { a: "center" }); T(x, q[1], c, 1220, 38, { a: "center", f: "ELF Barlow", c: LI }); });
      T(x, CO[m.home] + " " + m.hs + "-" + m.as + " " + CO[m.away], 540, 1296, 40, { a: "center", f: "ELF Barlow" }); });

    async function trois(x, G, y0, max, w) {
      var k2 = 1220 / 908; await carte(x, ELFCard.match(D, G[1]), 60 + w * .47, y0 + w * .16, w * .94, -4); await carte(x, ELFCard.match(D, G[2]), 1020 - w * .47, y0 + w * .16, w * .94, 4); await carte(x, ELFCard.match(D, G[0]), 540, y0, w * 1.24, 0);
      var S = G.slice(3, max), y = y0 + w * 1.24 * k2 + 20, n = Math.ceil(S.length / 2), h = Math.min(104, (1316 - y) / n); for (var i = 0; i < S.length; i++) { var q = S[i], c = Math.floor(i / n), X = c ? 548 : 60, Y = y + (i % n) * h, hh = h - 8, z = Math.min(46, h * .66); tuile(x, X, Y, 472, hh); var vis = hh > 64, lw = vis ? hh * 1.05 : 4; if (vis) await tetej(x, q[0], X, Y, lw, hh);
        var X2 = X + lw + 40; logo(x, await L(q[2]), X2, Y + hh / 2, hh * .62); T(x, nom(D, q[0], G), X2 + 40, Y + hh / 2 + z * .34, z, { f: "ELF Barlow", max: X + 372 - X2 - 40, flat: 1 }); T(x, f1(q[6]), X + 454, Y + hh / 2 + z * .42, z * 1.12, { a: "right", c: COL(q[6]), flat: 1 }); }
      if (S.length % 2 && h > 80) { var Yv = y + (n - 1) * h + (h - 8) / 2; T(x, "Toutes les notes sur", 784, Yv - 4, 34, { a: "center", f: "ELF Barlow", c: LI }); T(x, "euroleague-france.com", 784, Yv + 34, 38, { a: "center", f: "ELF Barlow" }); } }
    async function deuxl(x, a, b, zm) { await marque(x, 60, 54, 236); surt(x, k, 1020, 96, 38, "right"); x.font = "400 100px 'ELF Anton'"; var wa = x.measureText(CAP(a)).width, wb = x.measureText(CAP(b)).width, z = Math.min(zm || 118, 960 / Math.max(wa, wb) * 100); T(x, CAP(a), 540, 146 + z * .86, z, { a: "center" }); T(x, CAP(b), 540, 146 + z * 1.98, z, { a: "center", deg: 1 }); return 146 + z * 1.98; }
    add("top10", "Les 10 meilleures notes", async function (x) { var y = await deuxl(x, "Les 10 meilleures", "notes de la journée"); await trois(x, R, y + 42, 10, 310); });
    if (FR.length > 3) add("francais", "Les Français", async function (x) { var y = await deuxl(x, "Les Français", "de la journée", 104); await trois(x, FR, y + 38, 17, FR.length > 11 ? 272 : 310); });

    /* 7. nos deux clubs, chacun avec sa photo */
    if (ok) add("clubs-francais", "Nos clubs français", async function (x) {
      var C = ["PRS", "ASV"].sort(function (a, b) { return rg0[a] - rg0[b]; }), h = 675; for (var i = 0; i < 2; i++) { var c = C[i], m = M.find(function (q) { return q.home === c || q.away === c; }), Y = i * h, v = (m.hs > m.as) === (m.home === c), se = serie(D, c), b = R.find(function (n) { return n[2] === c; }), mv = av[c] - rg0[c], ph = O.photoClub && O.photoClub[c], pi = ph && await img(ph.src);
        x.save(); x.beginPath(); x.rect(0, Y, W, h); x.clip();
        if (pi) photo(x, pi, ph, 0, Y, W, h); else { lg(x, 0, 0, Y, W, Y + h, [[0, "#2B0C78"], [1, "#8A55F5"]]); x.fillRect(0, Y, W, h); var sa = await img("stories/salle.webp"); x.save(); x.globalCompositeOperation = "soft-light"; x.globalAlpha = .3; x.drawImage(sa, 0, Y - 500, W, 1920); x.restore(); var j = (O.vedettes || {})[c] || b[0]; joueur(x, await detoure(j), 830, Y + 30, 1000); }
        lg(x, 0, 0, 0, 900, 0, [[0, "rgba(36,10,100,.97)"], [.45, "rgba(36,10,100,.78)"], [1, "rgba(36,10,100,0)"]]); x.fillRect(0, Y, W, h); lg(x, 0, 0, Y + h - 260, 0, Y + h, [[0, "rgba(36,10,100,0)"], [1, "rgba(36,10,100,.85)"]]); x.fillRect(0, Y + h - 260, W, 260);
        var y0 = Y + (i ? 66 : 142); T(x, CAP(CO[c]), 60, y0 + 92, 108, { max: 560 }); var t = se.n > 1 ? se.n + (se.v ? " victoires" : " défaites") + " de suite" : v ? "La victoire qui relance" : "La série s’arrête"; T(x, CAP(t), 60, y0 + 172, 66, { max: 560, deg: 1 });
        logo(x, await L(m.home), 112, y0 + 276, 104); logo(x, await L(m.away), 588, y0 + 276, 104); T(x, String(m.hs), 322, y0 + 312, 104, { a: "right", c: m.hs > m.as ? "#fff" : "#b79ff2" }); T(x, String(m.as), 366, y0 + 312, 104, { c: m.as > m.hs ? "#fff" : "#b79ff2" }); x.fillStyle = LI; x.fillRect(334, y0 + 270, 20, 7);
        T(x, eme(rg0[c]) + " au classement" + (mv ? ", " + Math.abs(mv) + (Math.abs(mv) > 1 ? " places " : " place ") + (mv > 0 ? "gagnée" : "perdue") + (Math.abs(mv) > 1 ? "s" : "") : ""), 60, y0 + 416, 44, { f: "ELF Barlow", max: 640 }); T(x, "Meilleure note : " + nom(D, b[0]) + ", " + f1(b[6]), 60, y0 + 470, 44, { f: "ELF Barlow", max: 640, c: LI }); x.restore(); }
      x.fillStyle = "#9A6BFF"; x.fillRect(0, h - 3, W, 6); await marque(x, 60, 54, 236); });

    /* 8. les chiffres */
    add("chiffres", "Les chiffres", async function (x) {
      var ec = M.slice().sort(function (a, b) { return Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as); }), g = ec[0], q = ec[9], ev = R.slice().sort(function (a, b) { return b[4] - a[4]; })[0], pt = R.filter(function (n) { return pts(n) !== null; }).sort(function (a, b) { return pts(b) - pts(a); })[0];
      var y = await deuxl(x, "Les chiffres", "de la journée") + 44, d = ok && s.rows[9], e = ok ? s.rows.filter(function (u) { return u[3] === d[3]; }) : [];
      if (e.length > 2) { tuile(x, 60, y, 960, 262, 1); T(x, String(e.length), 176, y + 212, 220, { a: "center" }); T(x, CAP("équipes à " + d[3] + "-" + d[4]), 300, y + 92, 72, { max: 690 }); T(x, "de la " + e[0][0] + "e à la " + e[e.length - 1][0] + "e place", 300, y + 142, 42, { f: "ELF Barlow" }); var dx = Math.min(112, 690 / e.length); for (var i = 0; i < e.length; i++) logo(x, await L(e[i][1]), 300 + dx * (i + .5) - 6, y + 202, 80); y += 278; }
      var hb = 1306 - y - 206, two = [[pts(pt), "points", pt], [ev[4], "d’évaluation", ev]]; for (var j = 0; j < 2; j++) { var X = j ? 548 : 60, t = two[j]; tuile(x, X, y, 472, hb); var im = await detoure(t[2][0]); x.save(); x.beginPath(); x.roundRect(X, y, 472, hb, 14); x.clip(); if (im) { var ih = hb * 1.75, iw = im.width * ih / im.height; x.drawImage(im, X + 336 - iw / 2, y + 22, iw, ih); } lg(x, 0, X, 0, X + 380, 0, [[0, "rgba(58,20,150,.9)"], [1, "rgba(58,20,150,0)"]]); x.fillRect(X, y, 472, hb); lg(x, 0, 0, y + hb - 150, 0, y + hb, [[0, "rgba(44,13,118,0)"], [1, "rgba(44,13,118,.96)"]]); x.fillRect(X, y + hb - 150, 472, 150); x.restore();
        T(x, String(t[0]), X + 24, y + 148, 146, {}); T(x, t[1], X + 26, y + 196, 40, { f: "ELF Barlow" }); T(x, CAP(nom(D, t[2][0])), X + 26, y + hb - 26, 58, { max: 340, deg: 1 }); logo(x, await L(t[2][2]), X + 420, y + hb - 48, 66); }
      y += hb + 16; var mq = Math.abs(q.hs - q.as), eg = ec.filter(function (u) { return Math.abs(u.hs - u.as) === mq; }).length, bl = [["+" + Math.abs(g.hs - g.as), "plus gros écart", g], [String(mq), (mq > 1 ? "points" : "point") + " d’écart" + (eg > 1 ? ", " + eg + " fois" : ""), q]]; for (var u = 0; u < 2; u++) { var X3 = u ? 548 : 60, f = bl[u]; tuile(x, X3, y, 472, 190); var tw = T(x, f[0], X3 + 24, y + 116, 104, {}).w; T(x, f[1], X3 + 26, y + 166, 36, { f: "ELF Barlow", max: 420, c: LI }); logo(x, await L(f[2].home), X3 + 286, y + 78, 84); logo(x, await L(f[2].away), X3 + 404, y + 78, 84); } });
    return out;
  }
  /* Titre de une et légende écrits tout seuls à la fin d'une journée (30/12/2026). Une vraie phrase sur deux lignes ; variantes pour ne pas se répéter. */
  function une(D, r) {
    var M = D.matches.filter(function (m) { return m.round === r; }), ids = M.map(function (m) { return m.id; }), R = D.notes.filter(function (n) { return ids.indexOf(n[1]) >= 0; }).sort(function (a, b) { return b[6] - a[6] || b[4] - a[4]; }), s = D.standings, rang = {}, D2 = { matches: D.matches.filter(function (m) { return m.round < r; }) };
    if (s && s.round === r) s.rows.forEach(function (q) { rang[q[1]] = q[0]; });
    var v = function (a) { return a[r % a.length]; }, C = {}; ["PRS", "ASV"].forEach(function (c) { var m = M.find(function (q) { return q.home === c || q.away === c; }); if (!m) return; var a = serie({ matches: D.matches.filter(function (q) { return q.round <= r; }) }, c), b = serie(D2, c); C[c] = { m: m, g: a.v, n: a.n, av: b, sc: m.home === c ? m.hs + "-" + m.as : m.as + "-" + m.hs, ec: Math.abs(m.hs - m.as) }; });
    var P = C.PRS, A = C.ASV, L = [], K = "PRS", t, detail, bilanC = function (c, x) { return (x.n > 1 ? x.n + "e " + (x.g ? "victoire" : "défaite") + " de suite" : (x.g ? "victoire " : "défaite ") + x.sc) + (rang[c] ? " et une " + rang[c] + (rang[c] === 1 ? "re" : "e") + " place" : ""); };
    if (P && P.g && P.av.n >= 3 && !P.av.v) L.push([9, "PRS", v([["Paris relève", "enfin la tête"], ["Paris retrouve", "enfin le sourire"]])]);
    if (A && A.g && A.av.n >= 3 && !A.av.v) L.push([9.5, "ASV", v([["La LDLC ASVEL", "relève la tête"], ["La LDLC ASVEL", "respire enfin"]])]);
    if (P && A && P.g && A.g) L.push([8.5, "", v([["Journée parfaite", "pour nos clubs"], ["Nos deux clubs", "font le plein"]])]);
    if (P && P.g && P.n >= 3) L.push([8, "PRS", v([["Paris ne", "s’arrête plus"], ["Rien n’arrête", "ce Paris-là"], ["Paris enchaîne", "et y croit"]])]);
    if (A && A.g && A.n >= 3) L.push([8, "ASV", v([["La LDLC ASVEL", "ne s’arrête plus"], ["La LDLC ASVEL", "enchaîne encore"]])]);
    if (P && !P.g && P.n >= 3) L.push([7, "PRS", v([["Paris ne voit", "pas le bout"], ["Paris n’y", "arrive plus"], ["Paris ne", "s’en sort plus"]])]);
    if (P && P.g) L.push([6.5, "PRS", v([["Paris fait", "le travail"], ["Paris prend", "la victoire"], ["Paris répond", "présent"]])]);
    if (A && A.g) L.push([6, "ASV", v([["La LDLC ASVEL", "fait le travail"], ["La LDLC ASVEL", "répond présent"]])]);
    if (P && A && !P.g && !A.g) L.push([5.5, "", v([["Journée noire", "pour nos clubs"], ["Rien ne va", "pour nos clubs"]])]);
    if (R[0]) L.push([R[0][6] >= 10 ? 8.8 : R[0][6] >= 9.5 ? 5.2 : 4, R[0][2], [nom(D, R[0][0]) + " était", v(["injouable", "intenable"])], R[0]]);
    L.sort(function (a, b) { return b[0] - a[0]; }); t = L[0][2]; K = L[0][1];
    var m0 = R[0], pr = (D.players[m0[0]].name.split(",")[1] || "").trim(), mv = pr + " " + nom(D, m0[0]), x = C[K];
    detail = x ? bilanC(K, x) + (x.g ? " 📈" : " 📉") : K === "" ? "Paris " + P.sc + " et la LDLC ASVEL " + A.sc : "noté " + f1(m0[6]).replace("10,0", "10") + " avec " + CO[m0[2]];
    var eq = s && s.round === r ? s.rows.filter(function (u) { return u[3] === s.rows[9][3]; }) : [], NB = ["", "", "", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
    var l2 = mv + " est notre MVP de la journée avec " + f1(m0[6]).replace("10,0", "10") + "." + (eq.length > 2 ? " Et " + (NB[eq.length] || eq.length) + " équipes sont à " + eq[0][3] + "-" + eq[0][4] + " : tout est ouvert." : "");
    var q = v(["Ton MVP de la journée, c’est qui ? 👇", "Qui t’a le plus impressionné ? 👇", "Quelle note tu changes ? 👇"]);
    var ph = O_PH[K], cm = x ? x.m : M.find(function (q) { return q.id === m0[1]; });
    return { titre: t, club: K, match: CO[cm.home] + " – " + CO[cm.away], photo: ph || null, vedette: x ? (R.find(function (n) { return n[2] === K; }) || m0)[0] : m0[0],
      legende: function (T) { T = T || t; return T.join(" ").trim() + " : " + detail + "\n\n" + l2 + "\n\n" + q + "\n\n#EuroLeague #EveryGameMatters" + (K === "PRS" ? " #ParisBasketball" : "") + " #Basketball"; } };
  }
  var O_PH = { PRS: { src: "stories/ph/paris-1.webp", x: .186, y: .055, w: .6 } };   /* photos de secours, par club */
  window.ELFStories = { une: une, carrousel: carrousel, presentation: presentation, accents: accents, match: match, soir: soir, journee: journee, jour: jour, noms: CO };
})();
