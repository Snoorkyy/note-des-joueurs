"""Lettre d'info hebdomadaire EuroLeague France (fabriquée le samedi matin à partir de data.json).

  python3 robot/newsletter.py build [--date 2026-11-07]  -> newsletter/<date>.html (version e-mail = version web)
                                                          + og/nl/<date>-cinq.jpg (visuel « Le cinq de la semaine »)
                                                          + robot/newsletter_meta.json (objet, pré-en-tête)
  python3 robot/newsletter.py draft                      -> crée le brouillon dans Kit (secret KIT_API_KEY), sans l'envoyer
Toutes les données viennent de data.json ; votes des lecteurs et vidéo YouTube lus sur le site (facultatifs)."""
import json, os, re, sys, datetime as dt, urllib.request, urllib.parse, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import share
ROOT = share.ROOT; SITE = share.SITE; NOTES = share.NOTES
MOIS = share.MOIS
E = html.escape
NC = lambda n: "#17633A" if n >= 8.5 else "#2E8048" if n >= 7 else "#6F7F3F" if n >= 5.5 else "#B08816" if n >= 4.5 else "#C4521E" if n >= 3 else "#A01E16"
nfr = share.nfr
def dfr(s, year=False):
    y, m, d = map(int, s.split("-")); return f"{'1er' if d == 1 else d} {MOIS[m-1]}" + (f" {y}" if year else "")
def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=20) as r: return json.loads(r.read().decode())
    except Exception as e:
        print("::warning::lecture impossible", url, e); return None

def collect(day):
    d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))
    end = dt.date.fromisoformat(day); start = end - dt.timedelta(days=6)
    ms = [m for m in d["matches"] if start.isoformat() <= m["date"] <= end.isoformat()]
    if not ms: return d, None
    ids = {m["id"] for m in ms}; by = {m["id"]: m for m in ms}
    N = [n for n in d["notes"] if n[1] in ids]
    frs = set(d.get("fr", [])) | {p for p, c in d.get("nat", {}).items() if c == "FRA"}
    ph = set(d.get("photos", []))
    rounds = sorted({m["round"] for m in ms})
    start, end = dt.date.fromisoformat(min(m["date"] for m in ms)), dt.date.fromisoformat(max(m["date"] for m in ms))
    return d, dict(ms=sorted(ms, key=lambda m: (m["date"], int(m["id"].split("-")[1]))), N=N, by=by, frs=frs, ph=ph, rounds=rounds, start=start, end=end)

def jdays(days):
    ds = [dt.date.fromisoformat(x) for x in days]
    if len({x.month for x in ds}) == 1:
        n = [("1er" if x.day == 1 else str(x.day)) for x in ds]
        return (", ".join(n[:-1]) + " et " + n[-1] if len(n) > 1 else n[0]) + " " + MOIS[ds[0].month - 1]
    return " et ".join(dfr(x) for x in days)

def coach_cut(club):
    """Détourage officiel de l'entraîneur (URL du CDN EuroLeague listée dans le workflow coachs.yml)."""
    try:
        y = open(os.path.join(ROOT, ".github", "workflows", "coachs.yml"), encoding="utf-8").read()
        base = re.search(r'B = "([^"]+)"', y).group(1); m = re.search(r'"%s":"([^"]+)"' % club, y)
        return base + m.group(1) if m else None
    except Exception: return None

def cut(pid, heads):
    """Détourage du joueur : copie du dépôt (toujours là, photos corrigées à la main comprises), sinon API EuroLeague."""
    return f"../../photos-hd/{pid}.webp" if os.path.exists(os.path.join(ROOT, "photos-hd", pid + ".webp")) else heads.get(pid)

def B_short(W): return "J" + "-J".join(str(r) for r in W["rounds"])
def span_short(W):
    a, b = W["start"], W["end"]; M = MOIS[b.month - 1][:4].rstrip(".")
    return f"{a.day}–{b.day} {MOIS[b.month-1]}" if a.month == b.month and a != b else dfr(b.isoformat())

def opp(W, n):
    m = W["by"][n[1]]; return m["away"] if m["home"] == n[2] else m["home"]

def build(day):
    d, W = collect(day)
    if not W: print("aucun match cette semaine : pas de lettre"); return None
    pn = lambda p: share.pname(d, p)
    club = lambda c: "LDLC ASVEL" if c == "ASV" else share.CARD.get(c, d["clubs"][c]["name"])
    N = W["N"]; rtxt = "Journée " + " et ".join(str(r) for r in W["rounds"]) if len(W["rounds"]) > 1 else f"Journée {W['rounds'][0]}"
    rshort = "J" + "-J".join(str(r) for r in W["rounds"])
    # le cinq : meilleure note de chaque joueur sur la semaine, ≥ 15 min
    best = {}
    for n in N:
        if n[3] >= 15 and (n[0] not in best or (n[6], n[4]) > (best[n[0]][6], best[n[0]][4])): best[n[0]] = n
    five = sorted(best.values(), key=lambda n: (-n[6], -n[4]))[:5]
    mvp = five[0]
    flop = min([n for n in N if n[3] >= 20], key=lambda n: (n[6], n[4]))
    fr_rows = sorted([n for n in N if n[0] in W["frs"] and n[3] >= 5], key=lambda n: -n[6])
    # visuel
    heads = {}
    pp = get("https://api-live.euroleague.net/v2/competitions/E/seasons/E%d/people?personType=J" % int(W["end"].year if W["end"].month >= 8 else W["end"].year - 1))
    for x in (pp or {}).get("data", pp if isinstance(pp, list) else []):
        try: heads["P" + x["person"]["code"]] = (x.get("images") or {}).get("headshot")
        except Exception: pass
    nm = pn(mvp[0])
    card = {"round": B_short(W), "kicker": f"La lettre du samedi · {span_short(W)}", "l1": nm, "l2": f"{nfr(round(mvp[6] * 2) / 2)}/10, MVP",
            "five": [{"id": n[0], "photo": n[0] in W["ph"], "club": n[2], "cut": cut(n[0], heads)} for n in five]}
    # votes des lecteurs (écarts avec nos notes, ≥ 5 votes)
    va = (get(SITE + "/api/vote") or {}).get("a", {})
    gaps = []
    for n in N:
        r = va.get(n[1], {}).get(n[0])
        if r and r[1] >= 5 and abs(r[0] - n[6]) >= 1: gaps.append((abs(r[0] - n[6]), n, r))
    gaps = sorted(gaps, key=lambda z: -z[0])[:3]
    nvotes = sum(r[1] for m in va.values() for r in m.values() if True) if va else 0
    # fantasy : prochaine journée, blessés notables
    # championnat EuroLeague France du Fantasy Challenge
    import fantasy_league as FL
    try: FA = FL.fetch()
    except Exception as e: print("::warning::fantasy :", e); FA = {}
    try: ov = json.load(open(os.path.join(ROOT, "robot", "newsletter_extra.json"), encoding="utf-8")).get(day, {}).get("fantasy")
    except Exception: ov = None
    if ov and not FA.get("best"): FA.update({k: v for k, v in ov.items() if not k.startswith("_")})
    L = FL.lots(W["end"].month)
    if L and W["rounds"][-1] >= L["to"]: L = FL.lots(W["end"].month % 12 + 1) or L   # mois terminé : on annonce les lots du mois suivant
    FA["lots"] = L
    FA["join"] = FL.JOIN
    fcard = None
    if FA.get("best"):
        idx = {FL.norm(" ".join(reversed(v["name"].split(", ")))): k for k, v in d["players"].items()}
        FMAP = {"EFS": "IST", "RMB": "MAD", "VBC": "PAM", "KBA": "BAS", "PBB": "PRS", "CZV": "RED", "FBB": "ULK", "FBT": "ULK", "PAO": "PAN"}
        def logo(p):
            c = FMAP.get(p["club"], p["club"])
            if c in d["clubs"]: return c
            n = FL.norm(p["club_name"])
            return next((k for k, v in d["clubs"].items() if FL.norm(v["name"]).split()[-1] in n), None)
        bp = FA["best"]
        fcard = {"pill": f"J{FA['md']} · FANTASY", "team": bp["team"], "coach": bp["coach"], "pts": bp["md"] or 0,
                 "players": [dict(p, logo=logo(p), cut=(coach_cut(logo(p)) if "coach" in p["pos"].lower() else heads.get(idx.get(FL.norm(p["first"] + " " + p["last"]), "")))) for p in bp["players"]]}
    vid = ((get(SITE + "/api/videos") or {}).get("videos") or [None])[0]
    try: extra = json.load(open(os.path.join(ROOT, "robot", "newsletter_extra.json"), encoding="utf-8")).get(day, {})
    except Exception: extra = {}
    std = d.get("standings", {}).get("rows", [])[:8]
    return dict(d=d, W=W, rtxt=rtxt, rshort=rshort, five=five, mvp=mvp, flop=flop, fr_rows=fr_rows, card=card, gaps=gaps,
                FA=FA, fcard=fcard, vid=vid, extra=extra, std=std, pn=pn, club=club, nvotes=nvotes)

class Math:
    @staticmethod
    def r(x): return int(round(x))

# ── Gabarit (charte violette) ──────────────────────────────────────────────────────────────────────────
# Gmail et la plupart des messageries retirent polices et dégradés : Anton et les dégradés ne vivent que dans des
# images (une + titres de rubrique), tout le reste est du vrai texte sur fond uni, lisible images bloquées.
F = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;"
FOND, TRAIT, LILAS, VIOLET = "#24105C", "#4B3293", "#D0C2F7", "#34147F"
TITRES = {"cinq": ("Le cinq", "de la semaine"), "x": ("Vu", "sur X"), "francais": ("Les", "Français"), "scores": ("Les", "scores"),
          "votes": ("Vos notes", "et les nôtres"), "classement": ("Le", "classement"), "fantasy": ("Notre", "fantasy"), "emission": ("La dernière", "émission")}

def chip(n, size=17, w=32):
    return (f'<span style="display:inline-block;min-width:{w}px;padding:7px 8px;border-radius:6px;background:{NC(n)};color:#FFFFFF;'
            f'{F}font-weight:800;font-size:{size}px;line-height:1;text-align:center">{nfr(round(n * 2) / 2)}</span>')

def titre(k):
    return (f'<img src="{SITE}/og/nl/titres/{k}.png" height="42" alt="{E(" ".join(TITRES[k]))}" '
            f'style="display:block;height:42px;width:auto;border:0;{F}font-size:26px;line-height:42px;font-weight:800;color:#FFFFFF;text-transform:uppercase">')

def section(k, inner, intro=""):
    p = f'<div style="{F}font-size:16px;line-height:1.5;color:{LILAS};margin:6px 0 8px">{intro}</div>' if intro else '<div style="height:8px;line-height:8px;font-size:0">&nbsp;</div>'
    return f'<tr><td style="padding:34px 24px 0">{titre(k)}{p}{inner}</td></tr>'

def rows(items):
    b = lambda i: f"border-top:1px solid {TRAIT};" if i else ""
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + "".join(
        f'<tr><td style="padding:12px 0;{b(i)}{F}font-size:16px;line-height:1.4;color:#FFFFFF">{l}</td>'
        f'<td align="right" style="padding:12px 0 12px 10px;{b(i)}{F}font-size:16px;color:#FFFFFF;white-space:nowrap">{r}</td></tr>' for i, (l, r) in enumerate(items)) + '</table>'

def petit(t): return f'<br><span style="font-size:14px;color:{LILAS}">{t}</span>'
def rang(n): return f'<span style="display:inline-block;width:30px;color:{LILAS};font-weight:800">{n}</span>'
def lien(href, t): return f'<a href="{href}" style="color:#FFFFFF;{F}font-size:16px;font-weight:700;text-decoration:underline">{t}</a>'
def bouton(href, t):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:#FFFFFF;background-color:#FFFFFF;border-radius:8px">'
            f'<a href="{href}" style="display:inline-block;padding:15px 24px;color:{VIOLET};{F}font-size:17px;line-height:1.2;font-weight:800;text-decoration:none">{t}</a></td></tr></table>')
def visuel(href, src, alt):
    return f'<a href="{href}"><img src="{src}" width="552" alt="{E(alt)}" style="display:block;width:100%;height:auto;border:0;{F}font-size:15px;color:#FFFFFF"></a>'

def html_email(B, day):
    d, W, pn, club = B["d"], B["W"], B["pn"], B["club"]
    img = f"{SITE}/og/nl/{day}-cinq.jpg"; vote = f"{SITE}/vote.html"; notes = f"{NOTES}#journee-{W['rounds'][-1]}"
    m, f = B["mvp"], B["flop"]; jr = B["rshort"]; n2 = lambda n: nfr(round(n * 2) / 2)
    ev = lambda n: f"{n[4]} d'évaluation"
    contre = lambda c: "LDLC ASVEL" if c == "ASV" else share.FRN.get(c, club(c))
    pre = f"{pn(m[0])} {nfr(m[6])}/10, le cinq de la semaine, les Français et la fantasy de la {jr}."
    T = []; a = T.append
    a(f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>La lettre EuroLeague France · {jr}</title></head>
<body style="margin:0;padding:0;background:{FOND};background-color:{FOND}">
<div style="display:none;max-height:0;overflow:hidden">{E(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="{FOND}" style="background:{FOND};background-color:{FOND}"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
<tr><td><a href="{notes}"><img src="{img}" width="600" alt="{E(pn(m[0]))}, MVP de la {jr} avec {n2(m[6])}/10" style="display:block;width:100%;height:auto;border:0;{F}font-size:28px;font-weight:800;color:#FFFFFF"></a></td></tr>
<tr><td style="padding:10px 24px 0">
 <div style="{F}font-size:17px;line-height:1.55;color:#FFFFFF">{E(ev(m))} en {Math.r(m[3])} minutes contre {E(contre(opp(W, m)))} : {E(pn(m[0]))} prend la meilleure note de la {jr}. On a noté {len(W['N'])} joueurs sur {len(W['ms'])} matchs, {span(W)}. Et toi, tu leur mets combien ?</div>
 {bouton(vote, "Noter les joueurs")}
</td></tr>""")
    ligne = lambda n: (f'<b>{E(pn(n[0]))}</b>' + petit(f"{E(club(n[2]))}, {E(ev(n))}"), chip(n[6]))
    a(section("cinq", rows([ligne(n) for n in B["five"]])
              + f'<div style="{F}font-size:16px;line-height:1.5;color:{LILAS};margin-top:10px">Tout en bas, {E(pn(f[0]))} : <b style="color:#FFFFFF">{n2(f[6])}/10</b> avec {E(club(f[2]))} ({E(ev(f))} en {Math.r(f[3])} minutes).</div>'))
    tw = B["extra"].get("tweet")
    if tw: a(section("x", visuel(tw["url"], f"{SITE}/og/nl/{day}-tweet.jpg", tw["text"][:120]) + f'<div style="margin-top:12px">{lien(tw["url"], "Réagir au post")}</div>'))
    if B["fr_rows"]:
        a(section("francais", rows([(f'<b>{E(pn(n[0]))}</b>' + petit(f"{E(club(n[2]))} contre {E(club(opp(W, n)))}, {Math.r(n[3])} min"), chip(n[6])) for n in B["fr_rows"][:10]])))
    res = []
    for g in W["ms"]:
        hw = g["hs"] > g["as"]; t = lambda c, w: f'<b>{E(club(c))}</b>' if w else f'<span style="color:{LILAS}">{E(club(c))}</span>'
        res.append((f'{t(g["home"], hw)} <b>{g["hs"]}-{g["as"]}</b> {t(g["away"], not hw)}', lien(f'{vote}?m={g["id"]}', "Noter")))
    a(section("scores", rows(res)))
    if B["gaps"]:
        k = lambda t: f'<span style="font-size:13px;color:{LILAS}">{t}</span>'
        a(section("votes", rows([(f'<b>{E(pn(n[0]))}</b>' + petit(f"{r[1]} votes"), f'{k("nous")} {chip(n[6], 15, 26)} &nbsp;{k("vous")} {chip(r[0], 15, 26)}') for _, n, r in B["gaps"]])))
    if B["std"]:
        a(section("classement", rows([(rang(r[0]) + E(club(r[1])), f'<b>{r[3]}-{r[4]}</b> <span style="display:inline-block;min-width:44px;font-size:14px;color:{LILAS}">{r[5]}</span>') for r in B["std"]])))
    FA = B["FA"]; inner = ""; intro = ""
    if B["fcard"]:
        intro = f'Bravo à <b style="color:#FFFFFF">{E(B["fcard"]["coach"])}</b>, meilleur score de la J{FA["md"]} avec {nfr(round(B["fcard"]["pts"], 1))} points.'
        inner += visuel(FA["join"], f"{SITE}/og/nl/{day}-coach.jpg", f"L'équipe du meilleur coach de la J{FA['md']} : {B['fcard']['team']}")
    if FA.get("overall"):
        inner += (f'<div style="{F}font-size:17px;font-weight:800;color:#FFFFFF;margin:22px 0 4px">Le général après la J{FA["md"]}</div>'
                  + rows([(f'{rang(r["pos"])}<b>{E(r["team"])}</b>' + petit(f'<span style="display:inline-block;width:30px"></span>{E(r["coach"])}'), f'<b>{nfr(round(r["tot"] or 0, 1))}</b>') for r in FA["overall"]]))
    L = FA.get("lots")
    if L:
        inner += (f'<div style="{F}font-size:17px;font-weight:800;color:#FFFFFF;margin:22px 0 4px">À gagner en {L["month"]}, de la J{L["from"]} à la J{L["to"]}</div>'
                  + rows([(f'<b>{E(pr.replace("ou ASVEL", "ou LDLC ASVEL"))}</b>' + petit(E(w)), "") for _, pr, w in L["items"]])
                  + f'<div style="{F}font-size:15px;line-height:1.5;color:{LILAS};margin-top:8px">En fin de saison, {E(L["season"][1][0].lower() + L["season"][1][1:])} pour le vainqueur du classement général.</div>')
    inner += bouton(FA["join"], "Rejoindre le championnat")
    a(section("fantasy", inner, intro))
    v = B["vid"]
    if v:
        u = f"https://www.youtube.com/watch?v={v['id']}"
        a(section("emission", visuel(u, f"{SITE}/og/nl/{day}-yt.jpg", "Regarder l'émission sur YouTube") + f'<div style="margin-top:12px;line-height:1.4">{lien(u, E(v["title"]))}</div>'))
    sep = f' <span style="color:{LILAS}">&nbsp;·&nbsp;</span> '
    a(f"""<tr><td align="center" style="padding:44px 24px 0;{F}font-size:16px;line-height:2;color:#FFFFFF">{lien("https://www.instagram.com/euroleague_fr/", "Instagram")}{sep}{lien("https://x.com/EuroLeagueFr", "X")}{sep}{lien("https://www.youtube.com/@EuroLeagueFrance", "YouTube")}{sep}{lien("https://www.euroleague-france.com/", "Le site")}</td></tr>
<tr><td style="padding:18px 24px 36px;{F}font-size:13px;line-height:1.6;color:{LILAS};text-align:center">Tu reçois la lettre du samedi d'EuroLeague France. Pour ne plus la recevoir, réponds simplement « STOP » à cet e-mail.<br>Notes calculées par notre formule à partir des statistiques officielles EuroLeague. <a href="{SITE}/newsletter/{day}.html" style="color:{LILAS}">Version web</a></td></tr>
</table></td></tr></table></body></html>""")
    subj = f"{pn(m[0])} {nfr(m[6])}/10 : la lettre de la {B['rshort']}"
    return "\n".join(T), subj, pre

def run_build(day):
    B = build(day)
    if not B: return 1
    os.makedirs(os.path.join(ROOT, "og", "nl"), exist_ok=True); os.makedirs(os.path.join(ROOT, "newsletter"), exist_ok=True)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 1200, "height": 1230})
        pg.goto("file://" + os.path.join(ROOT, "robot", "share", "cinq.html"))
        pg.evaluate("D=>window.render(D)", B["card"]); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(ROOT, "og", "nl", f"{day}-cinq.jpg"), type="jpeg", quality=86)
        # titres de rubrique en Anton (images fixes, fabriquées une seule fois)
        os.makedirs(os.path.join(ROOT, "og", "nl", "titres"), exist_ok=True)
        for k, t in TITRES.items():
            f = os.path.join(ROOT, "og", "nl", "titres", k + ".png")
            if os.path.exists(f): continue
            tt = b.new_page(viewport={"width": 1200, "height": 200}); tt.goto("file://" + os.path.join(ROOT, "robot", "share", "titre.html"))
            tt.evaluate("D=>window.render(D)", t); tt.locator("#t").screenshot(path=f); tt.close()
        if B["fcard"]:
            cp = b.new_page(viewport={"width": 1200, "height": 1480})
            cp.goto("file://" + os.path.join(ROOT, "robot", "share", "coach.html"))
            cp.evaluate("D=>window.render(D)", B["fcard"]); cp.wait_for_timeout(300)
            cp.screenshot(path=os.path.join(ROOT, "og", "nl", f"{day}-coach.jpg"), type="jpeg", quality=88)
        tw = B["extra"].get("tweet")
        if tw:
            tp = b.new_page(viewport={"width": 1200, "height": 800})
            tp.goto("file://" + os.path.join(ROOT, "robot", "share", "tweet.html"))
            tp.evaluate("D=>window.render(D)", tw)
            tp.locator("#w").screenshot(path=os.path.join(ROOT, "og", "nl", f"{day}-tweet.jpg"), type="jpeg", quality=88)
        if B["vid"]:
            vid = B["vid"]["id"]; th = f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
            for q in ("maxresdefault", "sddefault"):
                try:
                    urllib.request.urlopen(urllib.request.Request(f"https://i.ytimg.com/vi/{vid}/{q}.jpg", headers={"User-Agent": "Mozilla/5.0"}), timeout=15)
                    th = f"https://i.ytimg.com/vi/{vid}/{q}.jpg"; break
                except Exception: pass
            yp = b.new_page(viewport={"width": 1200, "height": 675})
            yp.goto("file://" + os.path.join(ROOT, "robot", "share", "yt.html"))
            yp.evaluate("D=>window.render(D)", {"thumb": th})
            yp.screenshot(path=os.path.join(ROOT, "og", "nl", f"{day}-yt.jpg"), type="jpeg", quality=85)
        b.close()
    body, subj, pre = html_email(B, day)
    open(os.path.join(ROOT, "newsletter", f"{day}.html"), "w", encoding="utf-8").write(body)
    # version prête pour un brouillon Gmail (corps seul, compacté) + objet
    g = body[body.index("<table"):body.rindex("</table>") + 8]
    g = re.sub(r"\n\s*", "", g).replace("font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;", "font-family:Arial,sans-serif;")
    g = g.replace('role="presentation" ', "").replace(' cellpadding="0" cellspacing="0"', " cellpadding=0 cellspacing=0")
    open(os.path.join(ROOT, "newsletter", f"{day}.gmail.html"), "w", encoding="utf-8").write(g)
    json.dump({"subject": subj, "preview": pre, "web": f"{SITE}/newsletter/{day}.html"}, open(os.path.join(ROOT, "newsletter", f"{day}.json"), "w"), ensure_ascii=False)
    json.dump({"date": day, "subject": subj, "preview": pre, "web": f"{SITE}/newsletter/{day}.html"},
              open(os.path.join(ROOT, "robot", "newsletter_meta.json"), "w"), ensure_ascii=False, indent=1)
    print("lettre fabriquée :", subj)
    return 0

def span(W):
    a, b = W["start"], W["end"]
    if a == b: return f"le {dfr(a.isoformat())}"
    if a.month == b.month: return f"du {'1er' if a.day == 1 else a.day} au {dfr(b.isoformat())}"
    return f"du {dfr(a.isoformat())} au {dfr(b.isoformat())}"

def notify():
    topic = os.environ.get("NTFY_TOPIC"); meta = json.load(open(os.path.join(ROOT, "robot", "newsletter_meta.json")))
    if not topic: print("::warning::NTFY_TOPIC absent"); return 0
    kit = "https://app.kit.com/campaigns" 
    msg = {"topic": topic, "title": "Lettre du samedi prête", "message": meta["subject"] + "\n\nLe brouillon Gmail arrive vers 9h : relis, ajoute ta liste en Cci, envoie." + "\nVersion web : " + meta["web"],
           "click": meta["web"], "tags": ["email"], "actions": [{"action": "view", "label": "Ouvrir Kit", "url": kit}, {"action": "view", "label": "Voir la lettre", "url": meta["web"]}]}
    req = urllib.request.Request("https://ntfy.sh/", data=json.dumps(msg).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r: print("notifié", r.status)
    return 0

def draft():
    key = os.environ.get("KIT_API_KEY")
    meta = json.load(open(os.path.join(ROOT, "robot", "newsletter_meta.json")))
    body = open(os.path.join(ROOT, "newsletter", f"{meta['date']}.html"), encoding="utf-8").read()
    if not key: print("::warning::KIT_API_KEY absent : brouillon non créé (lettre en ligne :", meta["web"], ")"); return 0
    req = urllib.request.Request("https://api.kit.com/v4/broadcasts", method="POST",
        data=json.dumps({"subject": meta["subject"], "preview_text": meta["preview"], "content": body, "public": False,
                         "description": f"Lettre automatique {meta['date']}", "send_at": None}).encode(),
        headers={"Content-Type": "application/json", "Accept": "application/json", "X-Kit-Api-Key": key})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: res = json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        print("::error::Kit a refusé le brouillon :", e.code, e.read().decode()[:400]); return 1
    print("brouillon Kit créé", res.get("broadcast", {}).get("id"))
    meta["kit"] = True; json.dump(meta, open(os.path.join(ROOT, "robot", "newsletter_meta.json"), "w"), ensure_ascii=False, indent=1)
    return 0

if __name__ == "__main__":
    a = sys.argv[1:]
    day = a[a.index("--date") + 1] if "--date" in a else dt.date.today().isoformat()
    if a[0] == "build": sys.exit(run_build(day))
    elif a[0] == "draft": sys.exit(draft())
    elif a[0] == "notify": sys.exit(notify())
