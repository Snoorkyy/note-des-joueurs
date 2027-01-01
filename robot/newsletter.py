"""Lettre d'info hebdomadaire EuroLeague France (fabriquée après chaque journée, une seule fois pour une double journée).

  python3 robot/newsletter.py build [--date 2026-11-07]  -> newsletter/<date>.html (version e-mail = version web)
                                                          + og/nl/<date>-cinq.jpg et -francais.jpg (cartes joueurs)
                                                          + robot/newsletter_meta.json (objet, pré-en-tête)
  python3 robot/newsletter.py draft                      -> crée le brouillon dans Kit (secret KIT_API_KEY), sans l'envoyer
  due / attendre / fiche / notify : enchaînement du workflow newsletter.yml ; l'envoi se fait par Démian sur /stories/ (functions/api/hebdo.js)
Toutes les données viennent de data.json ; articles lus dans WordPress, classement du prono et vidéo YouTube lus sur le site (facultatifs)."""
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
ROBOT = "robot-lettre-euroleague-france"   # notre WordPress refuse un faux navigateur venu de GitHub : le robot s'annonce sous son nom
def get(url, ua="Mozilla/5.0"):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": ua}), timeout=20) as r: return json.loads(r.read().decode())
    except Exception as e:
        print("::warning::lecture impossible", url, e); return None

def collect(day):
    d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8"))
    end = dt.date.fromisoformat(day); start = end - dt.timedelta(days=end.weekday())   # la semaine du calendrier : une ou deux journées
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

SITEWP = "https://www.euroleague-france.com"
NOM = "L’Hebdo EuroLeague France"   # nom choisi par Démian le 02/01/2027 : objet, en-tête, pied
PRONO = SITEWP + "/prono-mvp/"   # page du prono ; ?joueur=<identifiant> présélectionne un joueur

def photo(url):
    """Photo d'article téléchargée dans un dossier temporaire ; None si elle est illisible (l'article est alors laissé de côté)."""
    try:
        import tempfile
        with urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(url, safe=":/?&=%"), headers={"User-Agent": ROBOT}), timeout=30) as r: b = r.read()
        f = tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(url.split("?")[0])[1]); f.write(b); f.close(); return "file://" + f.name
    except Exception as e: print("::warning::photo illisible", url, e); return None

def insta(k, url):
    """Visuel Instagram de l'article (1080 x 1350) : og/nl/insta/<identifiant>.jpg, sinon la couverture du carrousel prévu dans stories/pret.json."""
    f = os.path.join(ROOT, "og", "nl", "insta", k + ".jpg")
    if os.path.exists(f): return "file://" + f
    try: L = json.load(open(os.path.join(ROOT, "stories", "pret.json"), encoding="utf-8"))
    except Exception: return None
    for x in L:
        if x.get("type") != "carrousel" or not x.get("images"): continue
        if str(x.get("article") or "") == k or (x.get("lien") or "").rstrip("/") == url.rstrip("/"):
            f = os.path.join(ROOT, "stories", x["images"][0]["src"])
            if os.path.exists(f): return "file://" + f
    return None

def articles(day, extra):
    """Nos articles : ceux des 8 derniers jours (4 au plus), sinon les 3 plus récents. Titre court : wp/home.json, comme l'accueil.
    Image : le visuel Instagram de l'article ; sans post Instagram, une couverture au même format est faite avec sa photo.
    En tête : le plus récent qui a son visuel Instagram.
    Pour choisir l'article de tête : « une » (identifiant WordPress) et « chapo » dans robot/newsletter_extra.json."""
    L = get(SITEWP + "/wp-json/wp/v2/posts?per_page=10&_embed=wp:featuredmedia&before=%sT23:59:59" % day, ROBOT)
    if not isinstance(L, list): return []
    try: H = json.load(open(os.path.join(ROOT, "wp", "home.json"), encoding="utf-8"))
    except Exception: H = {}
    txt = lambda h: " ".join(html.unescape(re.sub(r"<[^>]+>", " ", h)).replace("\xa0", " ").split())
    lim = (dt.date.fromisoformat(day) - dt.timedelta(days=8)).isoformat(); out = []
    for p in L:
        k = str(p["id"]); c = dict((H.get("emission") or {}).get(k) or {}, **((H.get("articles") or {}).get(k) or {}))
        m = ((p.get("_embedded") or {}).get("wp:featuredmedia") or [{}])[0]; t = txt(p["title"]["rendered"]); i = t.find(" : ")
        img = os.path.join(ROOT, "wp", "home", c.get("img", "") + ".webp")
        loc = bool(c.get("img")) and os.path.exists(img)
        src = "../../wp/home/%s.webp" % c["img"] if loc else m.get("source_url")
        post = insta(k, p["link"])
        if not src and not post: continue
        if not c.get("t") and i >= 0 and t[:i].endswith(("…", "...")): t = t[i + 3:i + 4].upper() + t[i + 4:]; i = -1
        q = t.find("? ") + 1   # « Vezenkov, Hifi ou Shorts ? Le bilan… » : on garde la question
        court = c.get("t") or (t[:i] if len(t) > 55 and i >= 18 else t[:q] if len(t) > 55 and q >= 18 else t)
        insec = lambda x: re.sub(r" ([?!:;»])", "\u00a0\\1", x).replace("« ", "«\u00a0")
        suite = "" if c.get("t") or court == t else t[len(court):].lstrip(" :")
        ph = re.split(r"(?<=[.!?])\s+", txt(p["excerpt"]["rendered"])); chapo = ""
        for x in ph:
            if x.endswith(("…", "[…]")) or len(chapo) + len(x) > 230: break
            if len(x) >= 18: chapo = (chapo + " " + x).strip()
        out.append(dict(id=k, url=p["link"], t=insec(court), suite=suite[:1].upper() + suite[1:], chapo=chapo, insta=post, img=src, x=c.get("x", 50), y=c.get("y", 20),
                        zoom=not loc and "/une_" in src, recent=p["date"][:10] >= lim))
    une = str(extra.get("une") or "")
    R = [a for a in out if a["recent"] or a["id"] == une]
    R = (R if len(R) >= 2 else out[:3])
    tete = une if any(a["id"] == une for a in R) else next((a["id"] for a in R if a["insta"]), "")
    R.sort(key=lambda a: a["id"] != tete)
    if R and extra.get("chapo"): R[0]["chapo"] = extra["chapo"]
    for a in R[:4]:
        if not a["insta"] and a["img"].startswith("http"): a["img"] = photo(a["img"])
    return [a for a in R[:4] if a["insta"] or a["img"]]

def prono(d, W, pn, club):
    """Cinq candidats au titre de MVP de la prochaine journée : meilleure moyenne de notes sur les 5 derniers matchs, un par club, un Français au moins."""
    last = max(W["rounds"]); fx = [f for f in d["fixtures"] if f[0] > last]
    if not fx: return None
    r = min(f[0] for f in fx); aussi = [f for f in fx if f[0] == r + 1]
    fx = [f for f in fx if f[0] == r]; adv = {}
    aussi = r + 1 if aussi and (dt.date.fromisoformat(min(f[1] for f in aussi)) - dt.date.fromisoformat(min(f[1] for f in fx))).days <= 4 else None   # semaine double : un seul envoi pour deux pronos
    for f in fx: adv[f[2]] = (f[3], True); adv[f[3]] = (f[2], False)
    dates = {m["id"]: m["date"] for m in d["matches"]}; der = {}
    for n in d["notes"]:
        if dates[n[1]] <= W["end"].isoformat(): der.setdefault(n[0], []).append(n)
    C = []
    for p, L in der.items():
        L = sorted(L, key=lambda n: dates[n[1]])[-5:]; c = d["players"][p]["club"]
        # doit avoir joué la dernière journée (ni blessé, ni parti)
        if c not in adv or len(L) < 4 or L[-1][1] not in W["by"] or L[-1][2] != c or sum(n[3] for n in L) / len(L) < 18: continue
        C.append((sum(n[6] for n in L) / len(L), sum(n[4] for n in L) / len(L), p, c))
    C.sort(reverse=True); T = []
    for x in C:
        if x[3] not in {t[3] for t in T}: T.append(x)
        if len(T) == 5: break
    if T and not any(x[2] in W["frs"] for x in T):
        f = next((x for x in C if x[2] in W["frs"] and x[3] not in {t[3] for t in T[:4]}), None)
        if f: T = T[:4] + [f]
    f0 = min(fx, key=lambda f: (f[1], f[4] if len(f) > 4 and f[4] else "99")); j = dt.date.fromisoformat(f0[1])   # limite = premier coup d'envoi, heure de Paris
    h = f0[4].split(":") if len(f0) > 4 and f0[4] else None; h = f" à {int(h[0])} h" + ("" if h[1] == "00" else " " + h[1].zfill(2)) if h else ""
    rk = get(SITE + "/api/prono?classement=1")
    if not isinstance(rk, dict) or "rows" not in rk: return None   # page du prono pas encore en ligne : pas de bloc
    return dict(r=r, aussi=aussi, limite=f"{'lundi mardi mercredi jeudi vendredi samedi dimanche'.split()[j.weekday()]} {dfr(j.isoformat())}{h}",
                apres=rk.get("apres"), rows=[x for x in rk.get("rows") or [] if x.get("nom")][:5],
                joueurs=[dict(id=p, n=pn(p), moy=m, c=c, club=club(c), adv=club(adv[c][0]), dom=adv[c][1]) for m, _, p, c in T])

def emission(B):
    """Visuel de la dernière émission : numéro et sujet tirés du titre YouTube ; joueurs détourés cités dans le titre, puis les meilleurs des clubs cités, puis ceux de la saison."""
    import unicodedata
    d = B["d"]; t = re.sub(r"[^\w\s.,:;!?'’&()/«»#-]", "", B["vid"]["title"]).strip(); k = re.search(r"#\s?(\d+)", t)
    sujet = re.sub(r"\s*\([^)]*\)\s*$", "", t.split(" : ", 1)[-1]).strip()
    plat = lambda x: " " + re.sub(r"[^A-Z0-9]+", " ", unicodedata.normalize("NFD", x.upper()).encode("ascii", "ignore").decode()) + " "
    P = plat(sujet); hd = lambda p: os.path.exists(os.path.join(ROOT, "photos-hd", p + ".webp")); S = {}
    for n in d["notes"]: S.setdefault(n[0], []).append(n[6])
    forts = sorted((p for p, L in S.items() if hd(p) and len(L) >= 8), key=lambda p: -sum(S[p]) / len(S[p]))
    cites = [p for p in forts if len(plat(d["players"][p]["name"].split(",")[0])) > 5 and plat(d["players"][p]["name"].split(",")[0]) in P]
    AUTRES = {"PAN": ["PANA"], "MAD": ["REAL"], "OLY": ["OLYMPIAKOS"], "RED": ["ETOILE ROUGE"], "MUN": ["BAYERN"], "IST": ["EFES"], "BAR": ["BARCA"], "TEL": ["MACCABI"], "HTA": ["HAPOEL"], "VIR": ["VIRTUS"]}
    clubs = [c for c in d["clubs"] if any(plat(m) in P for m in AUTRES.get(c, []) + [share.CARD[c]])]
    for c in clubs: cites += [p for p in forts if d["players"][p]["club"] == c and p not in cites][:1 if len(clubs) > 1 else 2]
    T = list(dict.fromkeys(cites + forts[:1] + [p for p in forts if p in B["W"]["frs"]][:2] + forts))[:3]
    return {"k": f"Final4Four, émission n° {k[1]}" if k else "Final4Four", "t": sujet, "cuts": [f"../../photos-hd/{p}.webp" for p in T]}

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

def nmoy(x): return f"{x:.2f}".rstrip("0").rstrip(".").replace(".", ",")   # moyenne de deux notes : 8,75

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
    # semaine double (deux journées d'au moins 6 matchs) : on classe les joueurs à la moyenne de leurs deux notes
    nb = {r: sum(m["round"] == r for m in W["ms"]) for r in W["rounds"]}; dbl = [r for r in W["rounds"] if nb[r] >= 6]
    dbl = dbl if len(dbl) == 2 else None; duo = {}
    if dbl:
        for n in sorted(N, key=lambda n: W["by"][n[1]]["round"]):
            if W["by"][n[1]]["round"] in dbl: duo.setdefault(n[0], []).append(n)
        moy = lambda L: L[-1][:3] + [sum(n[3] for n in L) / 2, sum(n[4] for n in L) / 2, sum(n[5] for n in L) / 2, sum(n[6] for n in L) / 2]
        deux = {k: moy(L) for k, L in duo.items() if len(L) == 2}
        best = {k: v for k, v in deux.items() if all(n[3] >= 15 for n in duo[k])}
    five = sorted(best.values(), key=lambda n: (-n[6], -n[4]))[:5]
    mvp = five[0]
    flop = min([n for n in N if n[3] >= 20], key=lambda n: (n[6], n[4]))
    fr_rows = sorted([n for n in N if n[0] in W["frs"] and n[3] >= 5], key=lambda n: (-n[6], -n[4]))
    if dbl: fr_rows = sorted([n for k, n in deux.items() if k in W["frs"] and all(x[3] >= 5 for x in duo[k])], key=lambda n: (-n[6], -n[4]))
    # visuel
    heads = {}
    pp = get("https://api-live.euroleague.net/v2/competitions/E/seasons/E%d/people?personType=J" % int(W["end"].year if W["end"].month >= 8 else W["end"].year - 1))
    for x in (pp or {}).get("data", pp if isinstance(pp, list) else []):
        try: heads["P" + x["person"]["code"]] = (x.get("images") or {}).get("headshot")
        except Exception: pass
    # cartes joueurs, comme sur le site et sur Instagram ; semaine double : moyenne en grand, puis les deux notes
    def carte(n):
        plus = {"mvp": n[0] == mvp[0]}
        if dbl:
            a, b = duo[n[0]]; demi = lambda x: f"{round(x * 2) / 2:.1f}".replace(".", ",")
            plus.update(bigText=nmoy(n[6]), stats=[[f"J{dbl[0]}", demi(a[6])], [f"J{dbl[1]}", demi(b[6])], ["ÉVAL", str(Math.r(n[4]))], ["MIN", str(Math.r(n[3]))]], footer=f"MOYENNE DES J{dbl[0]} ET J{dbl[1]}")
        return {"row": n, "plus": plus}
    cartes = {"cinq": {"titre": ["Le cinq", "de la semaine double" if dbl else f"de la journée {W['rounds'][-1]}"], "cartes": [carte(n) for n in five]}}
    if len(fr_rows) >= 3: cartes["francais"] = {"cartes": [carte(n) for n in fr_rows[:3]]}
    # fantasy : prochaine journée, blessés notables
    # championnat EuroLeague France du Fantasy Challenge
    import fantasy_league as FL
    try: FA = FL.fetch()
    except Exception as e: print("::warning::fantasy :", e); FA = {}
    if (FA.get("md") or 0) < W["rounds"][-1]:   # le jeu n'a pas encore compté la journée : pas de vieux classement
        for k in ("best", "overall", "round_top"): FA.pop(k, None)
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
    return dict(d=d, W=W, rtxt=rtxt, rshort=rshort, heads=heads, dbl=dbl, duo=duo, five=five, mvp=mvp, flop=flop, fr_rows=fr_rows, cartes=cartes,
                FA=FA, fcard=fcard, vid=vid, extra=extra, std=std, pn=pn, club=club, arts=articles(day, extra), prono=prono(d, W, pn, club))

class Math:
    @staticmethod
    def r(x): return int(round(x))

# ── Gabarit (charte violette) ──────────────────────────────────────────────────────────────────────────
# Gmail et la plupart des messageries retirent polices et dégradés : Anton et les dégradés ne vivent que dans des
# images (une + titres de rubrique), tout le reste est du vrai texte sur fond uni, lisible images bloquées.
F = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;"
FOND, TRAIT, LILAS, VIOLET = "#24105C", "#4B3293", "#D0C2F7", "#34147F"
TITRES = {"x": ("Vu", "sur X"), "francais": ("Les", "Français"), "scores": ("Les", "scores"),
          "articles": ("À lire", "aussi"), "prono": ("Trouve", "le MVP"), "classement": ("Le", "classement"), "fantasy": ("Notre", "fantasy"), "emission": ("La dernière", "émission")}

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

def ecu(c, w=28):
    """Logo détouré du club (PNG transparent, og/nl/logos/)."""
    return f'<img src="{SITE}/og/nl/logos/{c}.png" width="{w}" height="{w}" alt="" style="display:inline-block;width:{w}px;height:{w}px;border:0;vertical-align:middle">'

def petit(t): return f'<br><span style="font-size:14px;color:{LILAS}">{t}</span>'
def rang(n): return f'<span style="display:inline-block;width:30px;color:{LILAS};font-weight:800">{n}</span>'
def lien(href, t): return f'<a href="{href}" style="color:#FFFFFF;{F}font-size:16px;font-weight:700;text-decoration:underline">{t}</a>'
def bouton(href, t):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:#FFFFFF;background-color:#FFFFFF;border-radius:8px">'
            f'<a href="{href}" style="display:inline-block;padding:15px 24px;color:{VIOLET};{F}font-size:17px;line-height:1.2;font-weight:800;text-decoration:none">{t}</a></td></tr></table>')
def visuel(href, src, alt):
    return f'<a href="{href}"><img src="{src}" width="552" alt="{E(alt)}" style="display:block;width:100%;height:auto;border:0;{F}font-size:15px;color:#FFFFFF"></a>'

def bloc_prono(P, day):
    L = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + "".join(
        f'''<tr><td width="64" style="width:64px;padding:8px 0"><a href="{PRONO}?joueur={x["id"]}"><img src="{SITE}/og/nl/{day}-p{i}.jpg" width="64" height="64" alt="" style="display:block;width:64px;height:64px;border:0"></a></td>'''
        f'''<td width="42" align="right" style="width:42px;padding:8px 0">{ecu(x["c"], 32)}</td>'''
        f'''<td style="padding:8px 8px 8px 12px;{F}font-size:16px;line-height:1.35;color:#FFFFFF"><b>{E(x["n"])}</b>{petit(f'{"reçoit" if x["dom"] else "affronte"} {E(x["adv"])}'.replace("Tel-Aviv", "Tel&#8209;Aviv"))}</td>'''
        f'''<td align="right" style="padding:8px 0;white-space:nowrap"><a href="{PRONO}?joueur={x["id"]}" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#FFFFFF;background-color:#FFFFFF;color:{VIOLET};{F}font-size:15px;font-weight:800;text-decoration:none">Choisir</a></td></tr>'''
        for i, x in enumerate(P["joueurs"], 1)) + "</table>"
    L += f'<div style="margin-top:14px">{lien(PRONO, "Choisir un autre joueur")}</div>'
    if P["rows"]:
        L += (f'<div style="{F}font-size:17px;font-weight:800;color:#FFFFFF;margin:24px 0 4px">Le classement des pronos' + (f' après la J{P["apres"]}' if P["apres"] else "") + "</div>"
              + rows([(rang(x["rang"]) + f'<b>{E(str(x["nom"]))}</b>', f'<b>{x["pts"]}</b> pts') for x in P["rows"]]))
    return section("prono", L, f'Qui aura la meilleure note de la J{P["r"]} ? Ton joueur te rapporte sa note de la journée, et 5 points de plus s\'il est le MVP. Tu ne peux pas prendre le même deux journées de suite. Tu as jusqu\'au {P["limite"]} pour choisir.'
                   + (f' La semaine est double : pense aussi à ton MVP de la J{P["aussi"]}, sur la même page.' if P["aussi"] else ""))

def html_email(B, day):
    d, W, pn, club = B["d"], B["W"], B["pn"], B["club"]
    img = f"{SITE}/og/nl/{day}-cinq.jpg"; notes = f"{NOTES}#journee-{W['rounds'][-1]}"
    m, f = B["mvp"], B["flop"]; jr = B["rshort"]; n2 = lambda n: nfr(round(n * 2) / 2)
    ev = lambda n: f"{n[4]} d'évaluation"
    contre = lambda c: "LDLC ASVEL" if c == "ASV" else share.FRN.get(c, club(c))
    dbl, duo = B["dbl"], B["duo"]; vs = lambda n: E(contre(opp(W, n)))
    A = B["arts"]; une = A[0] if A else None; P = B["prono"]
    aussi = f"le cinq de la {jr}, " + ("le prono MVP, " if P and P["joueurs"] else "") + "les Français et la fantasy."
    pre = f"{une['t']}. Et aussi : {aussi}" if une else f"{pn(m[0])} {nmoy(m[6])}/10, {aussi}"   # l'objet porte le nom de la lettre : le sujet principal passe ici
    if len(pre) > 150: pre = une["t"][:150] if une else pre[:150]   # limite de Kit
    T = []; a = T.append
    a(f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>{NOM} · {jr}</title></head>
<body style="margin:0;padding:0;background:{FOND};background-color:{FOND}">
<div style="display:none;max-height:0;overflow:hidden">{E(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="{FOND}" style="background:{FOND};background-color:{FOND}"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">""")
    a(f'<tr><td align="center" style="padding:26px 24px 16px;{F}font-size:18px;font-weight:800;color:#FFFFFF">{NOM} <span style="color:{LILAS}">· {jr}</span></td></tr>')
    # 1. Nos articles
    if une:
        a(f'''<tr><td style="padding:0 24px"><a href="{E(une["url"])}"><img src="{SITE}/og/nl/{day}-une.jpg" width="552" alt="{E(une["t"])}" style="display:block;width:100%;height:auto;border:0;border-radius:14px;{F}font-size:28px;font-weight:800;color:#FFFFFF"></a></td></tr>
<tr><td style="padding:18px 24px 0"><div style="{F}font-size:17px;line-height:1.55;color:#FFFFFF">{E(une["chapo"] or une["suite"])}</div>{bouton(E(une["url"]), "Lire l'article")}</td></tr>''')
    if len(A) > 1:
        a(section("articles", '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + "".join(
            f'''<tr><td width="120" valign="top" style="width:120px;padding:10px 0"><a href="{E(x["url"])}"><img src="{SITE}/og/nl/{day}-a{i}.jpg" width="120" height="150" alt="" style="display:block;width:120px;height:150px;border:0;border-radius:8px"></a></td>'''
            f'''<td valign="middle" style="padding:10px 0 10px 16px;{F}font-size:17px;line-height:1.35"><a href="{E(x["url"])}" style="color:#FFFFFF;font-weight:800;text-decoration:none">{E(x["t"])}</a></td></tr>'''
            for i, x in enumerate(A[1:], 1)) + "</table>"))
    # 2. Le cinq de la journée
    haut = "40px 0 0" if une else "0"
    alt = ", ".join(f"{pn(n[0])} {nmoy(n[6]) if dbl else n2(n[6])}" for n in B["five"])
    if dbl:
        x, y = duo[m[0]]
        texte = f"{n2(x[6])} contre {vs(x)}, puis {n2(y[6])} contre {vs(y)} : {E(pn(m[0]))} a la meilleure moyenne de la semaine. On a noté {len(W['N'])} prestations sur {len(W['ms'])} matchs, {span(W)}."
        mv = [max((n for n in W["N"] if W["by"][n[1]]["round"] == r and n[3] >= 15), key=lambda n: (n[6], n[4])) for r in dbl]
        texte += " " + ", ".join(f"{'Le' if not i else 'celui'} MVP de la J{r} est {E(pn(n[0]))} ({n2(n[6])}/10)" if not i else f"celui de la J{r} est {E(pn(n[0]))} ({n2(n[6])}/10)" for i, (r, n) in enumerate(zip(dbl, mv))) + "."
    else:
        texte = f"{E(ev(m))} en {Math.r(m[3])} minutes contre {vs(m)} : {E(pn(m[0]))} prend la meilleure note de la {jr}. On a noté {len(W['N'])} joueurs sur {len(W['ms'])} matchs, {span(W)}."
    a(f'''<tr><td style="padding:{haut}"><a href="{notes}"><img src="{img}" width="600" alt="Le cinq de la semaine : {E(alt)}" style="display:block;width:100%;height:auto;border:0;{F}font-size:24px;font-weight:800;color:#FFFFFF"></a></td></tr>
<tr><td style="padding:10px 24px 0"><div style="{F}font-size:17px;line-height:1.55;color:#FFFFFF">{texte}</div></td></tr>''')
    # semaine double : les deux notes côte à côte, sous l'en-tête des journées
    deuxn = lambda n: f'{chip(duo[n[0]][0][6], 16, 30)}&nbsp;{chip(duo[n[0]][1][6], 16, 30)}'
    entete = lambda: (f'<div style="{F}font-size:14px;color:{LILAS};text-align:right">' + "".join(f'<span style="display:inline-block;width:50px;text-align:center">J{r}</span>' for r in dbl) + '</div>') if dbl else ""
    avec = lambda c, t: f'<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="44" style="width:44px">{ecu(c, 32)}</td><td style="{F}font-size:16px;line-height:1.4;color:#FFFFFF">{t}</td></tr></table>'
    ligne = lambda n: ((avec(n[2], f'<b>{E(pn(n[0]))}</b>' + petit(f"{E(club(n[2]))}, {nmoy(n[6])} de moyenne")), deuxn(n)) if dbl else
                       (f'<b>{E(pn(n[0]))}</b>' + petit(f"{E(club(n[2]))}, {E(ev(n))}"), chip(n[6])))
    bas = f" contre {vs(f)}" if dbl else ""
    a(f'<tr><td style="padding:0 24px"><div style="{F}font-size:16px;line-height:1.5;color:{LILAS};margin-top:10px">Tout en bas, {E(pn(f[0]))} : <b style="color:#FFFFFF">{n2(f[6])}/10</b> avec {E(contre(f[2]))}{bas} ({E(ev(f))} en {Math.r(f[3])} minutes).</div><div style="margin-top:14px">{lien(notes, "Toutes les notes")}</div></td></tr>')
    # 3. Le prono
    if P and P["joueurs"]: a(bloc_prono(P, day))
    tw = B["extra"].get("tweet")
    if tw: a(section("x", visuel(tw["url"], f"{SITE}/og/nl/{day}-tweet.jpg", tw["text"][:120]) + f'<div style="margin-top:12px">{lien(tw["url"], "Réagir au post")}</div>'))
    L = B["fr_rows"]
    if L:
        h = ""
        if "francais" in B["cartes"]:
            h = (f'<a href="{notes}"><img src="{SITE}/og/nl/{day}-francais.jpg" width="552" alt="{E(", ".join(f"{pn(n[0])} {nmoy(n[6]) if dbl else n2(n[6])}" for n in L[:3]))}" '
                 f'style="display:block;width:100%;height:auto;border:0;{F}font-size:20px;font-weight:800;color:#FFFFFF"></a>'); L = L[3:6]
        if L: h += (entete() + rows([ligne(n) for n in L])) if dbl else rows([(avec(n[2], f'<b>{E(pn(n[0]))}</b>' + petit(f"{E(club(n[2]))} contre {E(club(opp(W, n)))}, {Math.r(n[3])} min")), chip(n[6])) for n in L])
        a(section("francais", h))
    def scores(L, h):   # domicile à droite, score au centre, extérieur à gauche ; vainqueur en gras blanc
        R = ""
        for i, g in enumerate(L):
            b = f"border-top:1px solid {TRAIT};" if i else ""; hw = g["hs"] > g["as"]
            t = lambda c, w, al: f'<td align="{al}" style="padding:{h}px 4px;{b}{F}font-size:14px;line-height:1.25;color:{"#FFFFFF" if w else LILAS};font-weight:{800 if w else 400}">{E(club(c)).replace("Tel-Aviv", "Tel&#8209;Aviv")}</td>'
            l = lambda c: f'<td width="34" align="center" style="width:34px;padding:{h}px 0;{b}">{ecu(c)}</td>'
            R += (f'<tr>{t(g["home"], hw, "right")}{l(g["home"])}<td width="72" align="center" style="width:72px;padding:{h}px 0;{b}{F}font-size:16px;font-weight:800;color:#FFFFFF;white-space:nowrap">{g["hs"]}-{g["as"]}</td>'
                  f'{l(g["away"])}{t(g["away"], not hw, "left")}</tr>')
        return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;width:100%">{R}</table>'
    if dbl:   # 20 matchs : deux blocs serrés, un par journée
        a(section("scores", "".join(f'<div style="{F}font-size:17px;font-weight:800;color:#FFFFFF;margin:{"24px" if i else "0"} 0 4px">Journée {r}</div>' + scores([g for g in W["ms"] if g["round"] == r], 5) for i, r in enumerate(W["rounds"]))))
    else: a(section("scores", scores(W["ms"], 8)))
    if B["std"]:
        a(section("classement", rows([(rang(r[0]) + ecu(r[1]) + f'<span style="padding-left:12px">{E(club(r[1]))}</span>', f'<b>{r[3]}-{r[4]}</b> <span style="display:inline-block;min-width:44px;font-size:14px;color:{LILAS}">{r[5]}</span>') for r in B["std"]])))
    FA = B["FA"]; inner = ""; intro = ""
    if B["fcard"]:
        intro = f'Bravo à <b style="color:#FFFFFF">{E(B["fcard"]["coach"])}</b>, meilleur score de la J{FA["md"]} avec {nfr(round(B["fcard"]["pts"], 1))} points.'
        inner += visuel(FA["join"], f"{SITE}/og/nl/{day}-coach.jpg", f"L'équipe du meilleur coach de la J{FA['md']} : {B['fcard']['team']}")
    if FA.get("overall"):
        inner += (f'<div style="{F}font-size:17px;font-weight:800;color:#FFFFFF;margin:22px 0 4px">Le général après la J{FA["md"]}</div>'
                  + rows([(f'{rang(r["pos"])}<b>{E(r["team"])}</b>' + petit(f'<span style="display:inline-block;width:30px"></span>{E(r["coach"])}'), f'<b>{nfr(round(r["tot"] or 0, 1))}</b>') for r in FA["overall"][:5]]))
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
<tr><td style="padding:18px 24px 36px;{F}font-size:13px;line-height:1.6;color:{LILAS};text-align:center">Tu reçois {NOM} après chaque journée. Pour ne plus la recevoir, réponds simplement « STOP » à cet e-mail.<br>Notes calculées par notre formule à partir des statistiques officielles EuroLeague. <a href="{SITE}/newsletter/{day}.html" style="color:{LILAS}">Version web</a></td></tr>
</table></td></tr></table></body></html>""")
    subj = f"{NOM} · {jr}"
    return "\n".join(T), subj, pre

def run_build(day):
    B = build(day)
    if not B: return 1
    os.makedirs(os.path.join(ROOT, "og", "nl"), exist_ok=True); os.makedirs(os.path.join(ROOT, "newsletter"), exist_ok=True)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 1200, "height": 1700})
        # page servie en local : le moteur de cartes lit data.json et photos-hd/index.json
        import functools, http.server, threading
        H = type("H", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None})
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
        pg.goto(f"http://127.0.0.1:{srv.server_port}/robot/share/cartes.html")
        for k, c in B["cartes"].items():
            pg.evaluate("D=>window.render(D)", c); pg.locator("#c").screenshot(path=os.path.join(ROOT, "og", "nl", f"{day}-{k}.jpg"), type="jpeg", quality=86)
        srv.shutdown()
        up = b.new_page(viewport={"width": 1080, "height": 1350}); up.goto("file://" + os.path.join(ROOT, "robot", "share", "une.html"))
        nl = lambda k: os.path.join(ROOT, "og", "nl", f"{day}-{k}.jpg")
        for i, x in enumerate(B["arts"]):
            up.evaluate("D=>window.couv(D)", dict(x, w=360 if i else 1080)); up.locator("#u").screenshot(path=nl(f"a{i}" if i else "une"), type="jpeg", quality=86)
        for i, x in enumerate((B["prono"] or {}).get("joueurs", []), 1):
            up.evaluate("D=>window.tete(D)", {"img": cut(x["id"], B["heads"]) or f"../../photos/{x['id']}.webp"}); up.locator("#p").screenshot(path=nl(f"p{i}"), type="jpeg", quality=88)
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
            yp = b.new_page(viewport={"width": 1200, "height": 675})
            yp.goto("file://" + os.path.join(ROOT, "robot", "share", "yt.html"))
            yp.evaluate("D=>window.render(D)", emission(B))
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

def meta_lue(): return json.load(open(os.path.join(ROOT, "robot", "newsletter_meta.json"), encoding="utf-8"))
def ident(subj): return "hebdo-" + subj.split(" · ")[-1].lower()   # hebdo-j21, hebdo-j22-j23

def fiche():
    """stories/hebdo.json : ce que la page de validation (/stories/) montre à Démian. Rien ne part sans son appui."""
    m = meta_lue(); og = lambda k: f"{m['date']}-{k}.jpg"
    json.dump({"id": ident(m["subject"]), "date": m["date"], "sujet": m["subject"], "apercu": m["preview"], "web": f"/newsletter/{m['date']}.html", "kit": m.get("kit") or None,
               "images": [{"titre": t, "src": "/og/nl/" + og(k)} for k, t in (("une", "À la une"), ("cinq", "Le cinq"), ("francais", "Les Français"), ("coach", "La fantasy")) if os.path.exists(os.path.join(ROOT, "og", "nl", og(k)))]},
              open(os.path.join(ROOT, "stories", "hebdo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return 0

def notify(dry=False, maintenant=None):
    """Prévient Démian (ntfy) à 11 h, comme pour le carrousel, ou tout de suite si 11 h est passé. Ouvre la page de validation."""
    import notif, time
    from zoneinfo import ZoneInfo
    m = meta_lue(); onze = int(dt.datetime.fromisoformat(m["date"] + "T11:00:00").replace(tzinfo=ZoneInfo("Europe/Paris")).timestamp())
    msg = {"title": "L'Hebdo " + m["subject"].split(" · ")[-1] + " est prêt", "message": m["preview"] + " Touche pour le relire et l'envoyer.", "click": f"{SITE}/stories/#{ident(m['subject'])}", "priority": 4, "tags": ["email"]}
    if onze > (maintenant or time.time()) + 60: msg["delay"] = str(onze)
    return 0 if notif.envoyer(msg, dry) else 1

def semaine(d, jour):
    """Matchs joués et matchs restants dans la semaine (lundi à dimanche) de ce jour."""
    a = dt.date.fromisoformat(jour); a -= dt.timedelta(days=a.weekday()); z = (a + dt.timedelta(days=6)).isoformat(); a = a.isoformat()
    faits = [m for m in d["matches"] if a <= m["date"] <= z]; cles = {(m["round"], m["home"], m["away"]) for m in faits}
    return faits, [f for f in d["fixtures"] if a <= f[1] <= z and (f[0], f[2], f[3]) not in cles]

def due(jour, secours=False):
    """Date de L'Hebdo à fabriquer, ou rien. Fin de journée : le lendemain du dernier match de la semaine, quand il ne reste aucun match (une double journée ne donne donc qu'une lettre).
    secours (samedi) : fabrique aussi si un match a été reporté. Jamais deux fois la même semaine."""
    d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8")); faits, reste = semaine(d, jour)
    if not faits or (reste and not secours): return ""
    try: deja = json.load(open(os.path.join(ROOT, "stories", "hebdo.json"), encoding="utf-8"))["date"]
    except Exception: deja = None
    if deja and dt.date.fromisoformat(deja).isocalendar()[:2] == dt.date.fromisoformat(jour).isocalendar()[:2]: return ""
    return jour if secours else (dt.date.fromisoformat(max(m["date"] for m in faits)) + dt.timedelta(days=1)).isoformat()

def attendre(jour, duree=5 * 3600):
    """Le jeu fantasy ne compte la journée que dans la nuit : on l'attend, au plus tard jusqu'à 10 h 30. 0 = on fabrique, 75 = passage trop long, à relayer."""
    import time, fantasy_league as FL
    from zoneinfo import ZoneInfo
    d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8")); r = max(m["round"] for m in semaine(d, jour)[0])
    lim = dt.datetime.fromisoformat(jour + "T10:30:00").replace(tzinfo=ZoneInfo("Europe/Paris")).timestamp(); t0 = time.time()
    while time.time() < lim:
        try:
            if ((FL._get(f"/leagues/{FL.LEAGUE}/config")["data"].get("previous_matchday") or {}).get("number") or 0) >= r: print("fantasy à jour"); return 0
        except Exception as e: print("fantasy illisible :", e)
        if time.time() - t0 > duree: return 75
        time.sleep(600)
    print("fantasy pas à jour à 10 h 30 : lettre sans classement fantasy"); return 0

ETIQUETTE = "Lettre du samedi"   # nom interne, dans Kit, de l'étiquette des inscrits volontaires et du modèle : ne pas renommer

def pour_kit(h):
    """Contenu à placer dans le modèle Kit « Lettre du samedi » (robot/share/kit-modele.html) : l'intérieur de <body>, sans l'aperçu caché ni le « STOP », que Kit remplace par son texte d'aperçu et son lien de désinscription."""
    h = re.sub(r"(?s)^.*?<body[^>]*>|</body>.*$", "", h)
    h = re.sub(r'(?s)<div style="display:none[^>]*>.*?</div>', "", h, count=1)
    return h.replace(" Pour ne plus la recevoir, réponds simplement « STOP » à cet e-mail.", "").strip()

def draft():
    key = os.environ.get("KIT_API_KEY")
    meta = json.load(open(os.path.join(ROOT, "robot", "newsletter_meta.json")))
    body = open(os.path.join(ROOT, "newsletter", f"{meta['date']}.html"), encoding="utf-8").read()
    if not key: print("::warning::KIT_API_KEY absent : brouillon non créé (lettre en ligne :", meta["web"], ")"); return 0
    # jamais toute la liste Kit : seulement les inscrits volontaires, qui portent l'étiquette ETIQUETTE
    try:
        with urllib.request.urlopen(urllib.request.Request("https://api.kit.com/v4/tags?per_page=500", headers={"Accept": "application/json", "X-Kit-Api-Key": key}), timeout=60) as r: tags = json.loads(r.read().decode()).get("tags", [])
    except Exception as e: print("::warning::étiquettes Kit illisibles, brouillon non créé :", e); return 0
    tag = next((t["id"] for t in tags if t["name"].strip().lower() == ETIQUETTE.lower()), None)
    if not tag: print(f"::warning::étiquette « {ETIQUETTE} » absente de Kit : brouillon non créé"); return 0
    try:
        with urllib.request.urlopen(urllib.request.Request("https://api.kit.com/v4/email_templates?per_page=500", headers={"Accept": "application/json", "X-Kit-Api-Key": key}), timeout=60) as r: mods = json.loads(r.read().decode()).get("email_templates", [])
    except Exception as e: print("::warning::modèles Kit illisibles, brouillon non créé :", e); return 0
    mod = next((t["id"] for t in mods if t["name"].strip().lower() == ETIQUETTE.lower()), None)   # le modèle porte le même nom que l'étiquette ; il contient le lien de désinscription
    if not mod: print(f"::warning::modèle « {ETIQUETTE} » absent de Kit : brouillon non créé"); return 0
    req = urllib.request.Request("https://api.kit.com/v4/broadcasts", method="POST",
        data=json.dumps({"subject": meta["subject"], "preview_text": meta["preview"], "content": pour_kit(body), "email_template_id": mod, "public": False,
                         "description": f"Lettre automatique {meta['date']}", "send_at": None, "subscriber_filter": [{"all": [{"type": "tag", "ids": [tag]}]}]}).encode(),
        headers={"Content-Type": "application/json", "Accept": "application/json", "X-Kit-Api-Key": key})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: res = json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        print("::error::Kit a refusé le brouillon :", e.code, e.read().decode()[:400]); return 1
    print("brouillon Kit créé", res.get("broadcast", {}).get("id"))
    meta["kit"] = res.get("broadcast", {}).get("id"); json.dump(meta, open(os.path.join(ROOT, "robot", "newsletter_meta.json"), "w"), ensure_ascii=False, indent=1)
    return 0

if __name__ == "__main__":
    a = sys.argv[1:]
    day = a[a.index("--date") + 1] if "--date" in a else dt.date.today().isoformat()
    if a[0] == "build": sys.exit(run_build(day))
    elif a[0] == "draft": sys.exit(draft())
    elif a[0] == "fiche": sys.exit(fiche())
    elif a[0] == "due": print(due(day, "--secours" in a))
    elif a[0] == "attendre": sys.exit(attendre(day))
    elif a[0] == "notify": sys.exit(notify("--dry" in a))
