"""Notification sur le téléphone de Démian (application ntfy) dès que les notes sont EN LIGNE et les stories prêtes.
Demandé le 30/12/2026 : aucune publication ici, la notification ouvre seulement la page où il valide lui-même.
Usage : python3 robot/notif.py match E2026-195 [E2026-196 …] [--fin] | python3 robot/notif.py alerte "texte"   (--dry : affiche sans envoyer)"""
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
    else:
        ids = list(dict.fromkeys(re.findall(r"E\d{4}-\d{1,3}", " ".join(a[1:]))))
        if ids:
            if not dry: en_ligne(ids)
            d = json.load(open(os.path.join(ROOT, "data.json"), encoding="utf-8")); L = [match(d, i) for i in ids]
            if "--fin" in sys.argv: L += [x for x in [fin(d, ids[-1])] if x]
            for x in L: ok = envoyer(x, dry) and ok
    sys.exit(0 if ok else 1)
