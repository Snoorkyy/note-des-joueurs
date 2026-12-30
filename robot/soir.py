"""Soirée de matchs : combien de matchs restent à noter ce soir et combien de temps attendre avant de regarder.
Écrit robot/soir.txt : « restants secondes ». Permet de lancer le robot dès l'après-midi : il attend les matchs au lieu de
dépendre de l'heure (très variable) à laquelle GitHub déclenche le cron. Ajouté le 30/12/2026."""
import datetime as dt, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
FIN = dt.timedelta(minutes=95)      # aucun match ne se termine plus tôt après son coup d'envoi
MAX = dt.timedelta(hours=3, minutes=30)   # au-delà : match reporté ou données bloquées, on n'attend plus

def plan(now, day, fixtures, matches, games):
    """games = {(dom, ext): heure UTC du coup d'envoi} ; renvoie (matchs restants, secondes à attendre)."""
    faits = {(m["date"], m["home"], m["away"]) for m in matches}
    reste = [(f[2], f[3]) for f in fixtures if f[1] == day and (day, f[2], f[3]) not in faits]
    defaut = dt.datetime.fromisoformat(day + "T17:00:00+00:00")
    heures = [games.get(k) for k in reste]
    actifs = [h or defaut for h in heures if now < (h + MAX if h else defaut + dt.timedelta(hours=6, minutes=30))]
    if not actifs: return 0, 0
    return len(actifs), max(0, int((min(actifs) + FIN - now).total_seconds()))

def main():
    import run
    d = json.load(open(run.DATA, encoding="utf-8")); now = dt.datetime.now(dt.timezone.utc)
    loc = now.astimezone(run.PARIS); day = (loc - dt.timedelta(hours=6)).date().isoformat()   # après minuit : encore la soirée d'hier
    rnd = {f[0] for f in d["fixtures"] if f[1] == day}; games = {}
    for r in rnd:
        try:
            j = run.get(f"https://api-live.euroleague.net/v2/competitions/E/seasons/{run.SEASON}/games?roundNumber={r}")
            for g in j.get("data", j) if isinstance(j, dict) else j:
                games[(g["local"]["club"]["code"], g["road"]["club"]["code"])] = dt.datetime.fromisoformat(g["utcDate"].replace("Z", "+00:00"))
        except Exception as e: print("horaires indisponibles :", e)
    n, s = plan(now, day, d["fixtures"], d["matches"], games)
    print(f"soirée du {day} : {n} match(s) à noter, attente {s // 60} min")
    open(os.path.join(run.ROOT, "robot", "soir.txt"), "w").write(f"{n} {s}")

if __name__ == "__main__": main()
