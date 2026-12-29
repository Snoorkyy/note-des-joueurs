import json,os,re,sys,urllib.request
sys.path.insert(0,os.path.dirname(__file__));import fantasy_league as F
tk=os.environ["FANTASY_TOKEN"].strip().strip('"\'')
def sh(v,n=700):return json.dumps(v,ensure_ascii=False)[:n]
c=F._get("/leagues/10/config")["data"];L=c["current_players_list_id"];print("cfg list",L,sh(c.get("current_round")),sh(c.get("matchdays"),500))
r=F._get(f"/tournaments/{F.TOURNAMENT}",tk);print("TOUR",sh({k:v for k,v in r["data"].items() if k not in("user","owner")},1500))
for p in(f"/players-lists/{L}/players",f"/players-lists/{L}",f"/players_lists/{L}/players",f"/lists/{L}/players",f"/leagues/10/players-lists/{L}/players",f"/leagues/10/players-lists/{L}",f"/players-lists/{L}/players?page=1"):
    try:
        x=F._get(p,tk);print("OK",p,sh(x,1500))
    except Exception as e:print("--",p,str(e)[:60])
def g(u):return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=90).read().decode("utf8","ignore")
B="https://euroleaguefantasy.euroleaguebasketball.net/"
h=g(B);b=g(B+"flutter_bootstrap.js");print(re.findall(r'<base[^>]*>|<script[^>]*>',h)[:8],re.findall(r'"mainJsPath":"[^"]+"|"entrypointBaseUrl":"[^"]+"|main\.dart[^"\']{0,20}',b+h)[:6])
for n in set(re.findall(r'main\.dart[A-Za-z0-9._\-]*\.js',b+h)):
    s=g(B+n);print(n,len(s))
    q=set(re.findall(r'"([^"\s]{0,90}(?:players|market|roster|players-list|stats)[^"\s]{0,60})"',s));print(sorted(x for x in q if "/" in x and "assets" not in x)[:160])
