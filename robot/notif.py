"""Notification sur le téléphone de Démian (application ntfy) dès que les notes sont EN LIGNE et les stories prêtes.
Demandé le 30/12/2026 : aucune publication ici, la notification ouvre seulement la page où il valide lui-même.
Usage : python3 robot/notif.py match E2026-195 [E2026-196 …] [--fin] | python3 robot/notif.py alerte "texte"   (--dry : affiche sans envoyer)
        python3 robot/notif.py annonce carrousel-j20 [2026-12-31T11:00:00+01:00] : publication préparée dans stories/pret.json, livrée tout de suite ou à l'heure dite (3 jours maximum, ntfy la garde)
        python3 robot/notif.py programme : planning des articles (champ « programme » de stories/pret.json)"""
import json, os, re, sys, time, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://note-des-joueurs.pages.dev"
CO = dict(re.findall(r'(\w{3}): "([^"]+)"', re.search(r"var CO = \{(.*?)\};", open(os.path.join(ROOT, "stories", "stories.js"), encoding="utf-8").read()).group(1)))

def en_ligne(ids, essais=45):
    """Attend que Cloudflare serve les notes : la page ouverte par la notification doit déjà montrer le match."""
    for i in range(essais):
        try:
            r = urllib.request.Request(f"{SITE}/data.json?{time.time()}", headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(r, timeout=20) as f:
                if set(ids) <= {m["id"] for m in json.load(f)["matches"]}: return True
        except Exception as e: print("site pas encore prêt :", e)
        time.sleep(8)
    print("::warning::site toujours pas à jour, notification envoyée quand même"); return False

def nom(d, pid): return d["players"][pid]["name"].split(",")[0].strip()
def n(x): return f"{x:.1f}".replace(".", ",")

def match(d, i):
    m = next(x for x in d["matches"] if x["id"] == i); R = [r for r in d["notes"] if r[1] == i]
    top = max(R, key=lambda r: (r[6], r[4])); fr = [r for r in R if r[0] in set(d["fr"]) and r[3] >= 8]
    t = f"Meilleure note : {nom(d, top[0])} {n(top[6])}."
    if fr:
        b = max(fr, key=lambda r: (r[6], r[4]))
        if b[0] != top[0]: t += f" Meilleur Français : {nom(d, b[0])} {n(b[6])}." if len(fr) > 1 else f" Le Français : {nom(d, b[0])} {n(b[6])}."
    return {"title": f"{CO[m['home']]} {m['hs']}-{m['as']} {CO[m['away']]} : stories prêtes", "message": t + " Touche pour vérifier et publier.",
            "click": f"{SITE}/stories/#{i.lower()}", "priority": 4, "tags": ["basketball"]}

def fin(d, i):
    m = next(x for x in d["matches"] if x["id"] == i); jour = m["date"]; faits = {(x["home"], x["away"]) for x in d["matches"] if x["date"] == jour}
    if any((f[2], f[3]) not in faits for f in d["fixtures"] if f[1] == jour): return None
    J = sum(1 for x in d["matches"] if x["round"] == m["round"]) >= 10
    return {"title": f"Journée {m['round']} terminée : stories prêtes" if J else "Soirée terminée : stories prêtes",
            "message": ("Tous les résultats, top 5, Français et classement." if J else "Résultats du soir, top 5 et Français.") + " Touche pour vérifier et publier.",
            "click": f"{SITE}/stories/#" + (f"j{m['round']}" if J else jour), "priority": 4, "tags": ["checkered_flag"]}

def carrousel(d, i, maintenant=None):
    """Fin de journée : le carrousel (dessiné par la page) est annoncé le lendemain à 11 h, demandé le 30/12/2026."""
    from datetime import datetime, timedelta
    from zoneinfo import ZoneInfo
    m = next(x for x in d["matches"] if x["id"] == i); M = [x for x in d["matches"] if x["round"] == m["round"]]
    if len(M) < 10: return None
    h = datetime.fromisoformat(max(x["date"] for x in M) + "T11:00:00").replace(tzinfo=ZoneInfo("Europe/Paris")) + timedelta(days=1); r = m["round"]
    msg = {"title": f"Carrousel journée {r} prêt", "message": "Mets ta photo de match, vérifie le titre et la légende, puis publie.", "click": f"{SITE}/stories/#carrousel-j{r}", "priority": 4, "tags": ["basketball"]}
    s = int(h.timestamp())
    if s > (maintenant or time.time()) + 60: msg["delay"] = str(s)
    return msg

def annonce(ident, quand, dry):
    from datetime import datetime
    p = next(x for x in json.load(open(os.path.join(ROOT, "stories", "pret.json"), encoding="utf-8")) if x["id"] == ident)
    for i in range(45):                                    # la page doit déjà montrer la publication, images comprises
        try:
            lire = lambda u: urllib.request.urlopen(urllib.request.Request(f"{SITE}/stories/{u}?{time.time()}", headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read()
            if any(x["id"] == ident for x in json.loads(lire("pret.json"))) and all(lire(m["src"])[:2] == b"\xff\xd8" for m in p.get("images", [])): break
        except Exception as e: print("site pas encore prêt :", e)
        if dry: break
        time.sleep(8)
    else: print("::error::publication absente du site, notification non envoyée"); return False
    msg = {**p["notif"], "click": f"{SITE}/stories/#{ident}", "priority": 4, "tags": ["basketball"]}
    if quand: msg["delay"] = str(int(datetime.fromisoformat(quand).timestamp()))
    ok = envoyer(msg, dry)
    if ok and quand and not dry:                           # contrôle : ntfy la garde bien en attente (visible après quelques secondes)
        for k in range(8):
            time.sleep(6)
            with urllib.request.urlopen(f"https://ntfy.sh/{os.environ['NTFY_TOPIC']}/json?poll=1&scheduled=1&since=1h", timeout=20) as f:
                A = [json.loads(l) for l in f.read().decode().splitlines() if l.strip()]
            if any(a.get("title") == msg["title"] and a.get("time") == int(msg["delay"]) for a in A): print("en attente chez ntfy pour", quand); break
        else: print("::error::notification introuvable dans la file d'attente"); ok = False
    return ok

def programme(dry, maintenant=None):
    """Planning des articles (31/12/2026) : confie à ntfy les notifications des prochaines 48 h, chacune une seule fois. Lancé plusieurs fois par jour, sans dépendre de l'heure exacte de GitHub."""
    from datetime import datetime
    t0 = maintenant or time.time(); P = json.load(open(os.path.join(ROOT, "stories", "pret.json"), encoding="utf-8")); ok = True
    Q = [(int(datetime.fromisoformat(q["quand"]).timestamp()), q) for p in P for q in p.get("programme", [])]
    Q = sorted((x for x in Q if t0 + 60 < x[0] < t0 + 48 * 3600), key=lambda x: x[0])
    if not Q: print("rien à programmer"); return True
    A = []
    if not dry:
        with urllib.request.urlopen(f"https://ntfy.sh/{os.environ['NTFY_TOPIC']}/json?poll=1&scheduled=1&since=all", timeout=20) as f: A = [json.loads(l) for l in f.read().decode().splitlines() if l.strip()]
    for t, q in Q:
        click = f"{SITE}/stories/#{q['ancre']}"
        if any(a.get("click") == click and a.get("time") == t for a in A): print("déjà en attente :", q["title"]); continue
        ok = envoyer({"title": q["title"], "message": q["message"], "click": click, "priority": 4, "tags": ["calendar"], "delay": str(t)}, dry) and ok
    return ok

def envoyer(msg, dry):
    if dry: print(json.dumps(msg, ensure_ascii=False, indent=1)); return True
    topic = os.environ.get("NTFY_TOPIC")
    if not topic: print("::error::NTFY_TOPIC absent : notification non envoyée"); return False
    for i in range(6):
        try:
            r = urllib.request.Request("https://ntfy.sh/", data=json.dumps({"topic": topic, **msg}).encode(), headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(r, timeout=20) as f: print("notifié :", msg["title"], f.status); return True
        except Exception as e: print("ntfy :", type(e).__name__, getattr(e, "code", "")); time.sleep(5 * (i + 1))
    print("::error::notification non envoyée :", msg["title"]); return False

if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; dry = "--dry" in sys.argv; ok = True
    if a[0] == "alerte": ok = envoyer({"title": "Notes en retard", "message": a[1], "priority": 4, "tags": ["warning"]}, dry)
    elif a[0] == "attente":                                # liste ce que ntfy garde ou a livré depuis 12 h, sans rien envoyer
        for q in ("poll=1&scheduled=1&since=12h", "poll=1&since=12h", "poll=1&scheduled=1&since=all"):
            with urllib.request.urlopen(f"https://ntfy.sh/{os.environ['NTFY_TOPIC']}/json?{q}", timeout=20) as f:
                for l in f.read().decode().splitlines():
                    if l.strip(): x = json.loads(l); print(q, "|", x.get("event"), time.strftime("%d/%m %H:%M UTC", time.gmtime(x.get("time", 0))), "|", x.get("title"))
    elif a[0] == "programme": ok = programme(dry, float(a[1]) if len(a) > 1 else None)
    elif a[0] == "annonce": ok = annonce(a[1], a[2] if len(a) > 2 else "", dry)
    else:
        ids = list(dict.fromkeys(re.findall(r"E\d{4}-\d{1,3}", " ".join(a[1:]))))
        if ids:
            if not dry: en_ligne(ids)
            d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8")); L = [match(d, i) for i in ids]
            if "--fin" in sys.argv: L += [x for x in [fin(d, ids[-1]), fin(d, ids[-1]) and carrousel(d, ids[-1])] if x]
            for x in L: ok = envoyer(x, dry) and ok
    sys.exit(0 if ok else 1)
