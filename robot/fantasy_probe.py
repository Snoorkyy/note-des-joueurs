import json,os,re,sys,urllib.request
sys.path.insert(0,os.path.dirname(__file__));import fantasy_league as F
tk=os.environ["FANTASY_TOKEN"].strip().strip('"\'')
def sh(v,n=500):return json.dumps(v,ensure_ascii=False)[:n]
c=F._get("/leagues/10/config")["data"];print("cfg",list(c));
for k in("previous_matchday","current_matchday","next_matchday"):print(k,sh(c.get(k)))
md=c["previous_matchday"]["id"]
def t(p):
    try:
        r=F._get(p,tk);d=r.get("data",r) if isinstance(r,dict) else r
        print("OK",p,[k for k in r if k!="data"] if isinstance(r,dict) else"",type(d).__name__,len(d) if hasattr(d,"__len__") else"");return r
    except Exception as e:print("--",p,str(e)[:60])
for p in(f"/tournaments/{F.TOURNAMENT}/standings",f"/tournaments/{F.TOURNAMENT}/standings?matchday={md}"):
    r=t(p)
    if r:
        d=r["data"];print(sh({k:v for k,v in r.items() if k!="data"}));print([(x["name"],x.get("position"),x.get("matchday_pts"),x.get("total_pts")) for x in d[:4]],{k:d[0][k] for k in d[0] if k!="user"})
t(f"/tournaments/{F.TOURNAMENT}")
nx=(c.get("current_matchday") or c.get("next_matchday") or {}).get("id",md)
for p in("/leagues/10/players","/leagues/10/market","/players?league_id=10",f"/leagues/10/matchdays/{nx}/players",f"/matchdays/{nx}/players",f"/leagues/10/players?matchday={nx}","/leagues/10/stats","/leagues/10/players/stats"):
    r=t(p)
    if r:print(sh(r,900))
B="https://euroleaguefantasy.euroleaguebasketball.net/"
def g(u):return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=60).read().decode("utf8","ignore")
for u in("main.dart.js","flutter_bootstrap.js",""):
    try:
        s=g(B+u);print(u,len(s));q=sorted(set(re.findall(r'["\'`](/?[a-z\-]*(?:players|market|roster|matchdays|leagues|stats)[A-Za-z0-9_/\-?=&$.{}]{0,60})["\'`]',s)));print(q[:150]);print(re.findall(r'(?:src|href)="([^"]+js)"',s)[:8])
    except Exception as e:print(u,str(e)[:80])
