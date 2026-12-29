"""Écrit league.json (« Notre ligue » de la page Fantasy) depuis l'API du jeu : classement général réel (total de la saison).
Sort en erreur si le classement est illisible (jeton expiré) : le fichier en place n'est jamais écrasé et GitHub prévient par mail."""
import datetime, json, os, sys, zoneinfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fantasy_league as F

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "league.json")

def main():
    token = os.environ.get("FANTASY_TOKEN", "").strip().strip('"').strip("'").strip()
    if token.lower().startswith("bearer "): token = token[7:].strip()
    if not token: sys.exit("::error::FANTASY_TOKEN absent")
    try:
        cfg = F._get(f"/leagues/{F.LEAGUE}/config")["data"]
        rows = F._get(f"/tournaments/{F.TOURNAMENT}/standings", token)["data"]
        info = F._get(f"/tournaments/{F.TOURNAMENT}", token)["data"]
    except Exception as e:
        sys.exit(f"::error::Classement Fantasy illisible, jeton FANTASY_TOKEN à renouveler ? ({str(e)[:120]})")
    rows = sorted(rows, key=lambda x: -(x.get("total_pts") or 0))[:10]
    if len(rows) < 3 or not rows[0].get("total_pts"): sys.exit("::error::Classement Fantasy vide : fichier conservé")
    name = lambda u: f'{u.get("first_name") or ""} {u.get("last_name") or ""}'.strip()
    new = {"upd": datetime.datetime.now(zoneinfo.ZoneInfo("Europe/Paris")).strftime("%d/%m/%Y"),
           "round": (cfg.get("previous_matchday") or {}).get("number"), "n": info.get("num_fantasy_teams"),
           "top": [[x["name"], name(x.get("user") or {}), x["total_pts"]] for x in rows]}
    old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
    print(json.dumps(new, ensure_ascii=False))
    if new == old: print("Rien de nouveau."); return
    with open(OUT, "w", encoding="utf-8") as f: json.dump(new, f, ensure_ascii=False, indent=0)

if __name__ == "__main__":
    main()
