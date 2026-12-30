"""Écrit league.json (« Notre ligue » de la page Fantasy) depuis l'API du jeu : classement général réel (total de la saison).
Sort en erreur si le classement est illisible (jeton expiré) : le fichier en place n'est jamais écrasé et GitHub prévient par mail."""
import datetime, json, os, sys, zoneinfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fantasy_league as F

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "league.json")

TEAM = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fantasy_team.json")

def team():
    """fantasy_team.json : meilleure équipe de la dernière journée terminée (bloc Fantasy de l'accueil).
    Une lecture impossible laisse le fichier précédent en place."""
    try:
        fa = F.fetch(); b = fa.get("best")
        if not b: print("Équipe de la journée indisponible."); return
        d = json.load(open(os.path.join(os.path.dirname(TEAM), "data.json"), encoding="utf-8"))
        ids = {F.norm(" ".join(reversed(v["name"].split(", ")))): k for k, v in d["players"].items()}
        club = {"EFS": "IST", "RMB": "MAD", "VBC": "PAM", "KBA": "BAS", "PBB": "PRS", "CZV": "RED", "FBB": "ULK", "FBT": "ULK", "PAO": "PAN"}
        new = {"round": fa["md"], "team": b["team"], "pts": b["md"],
               "players": [{"id": ids.get(F.norm(f'{p["first"]} {p["last"]}')), "n": p["last"], "c": club.get(p["club"], p["club"]),
                            "pos": p["pos"], "pts": p["pts"], "cap": p["cap"], "slot": p["slot"]} for p in b["players"]]}
        print(json.dumps(new, ensure_ascii=False))
        with open(TEAM, "w", encoding="utf-8") as f: json.dump(new, f, ensure_ascii=False, indent=0)
    except Exception as e:
        print("::warning::Équipe de la journée illisible :", str(e)[:150])

def main():
    team()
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
