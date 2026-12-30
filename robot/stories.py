"""Enregistre les stories en JPG (assistant). Usage : python3 robot/stories.py DOSSIER E2026-195 soir:2026-12-29 journee:19 carrousel:20 presentation:/tmp/spec.json
Même dessin que la page /stories/ : rien n'est stocké dans le dépôt."""
import base64, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def main():
    out, quoi = sys.argv[1], sys.argv[2:]
    os.makedirs(out, exist_ok=True)
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=ROOT)); threading.Thread(target=s.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{s.server_port}/"
    exe = next((p for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/opt/google/chrome/chrome") if os.path.exists(p)), None)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        g = b.new_page()
        g.route("**/fonts.googleapis.com/**", lambda r: r.abort())
        g.on("pageerror", lambda e: print("ERREUR", e))
        g.goto(base + "stories/index.html?assistant"); g.wait_for_function("window.ELFStories&&window.ELFCard&&window.DATA", timeout=60000)
        for q in quoi:
            spec = json.load(open(q.split(":", 1)[1], encoding="utf-8")) if q.startswith("presentation:") else None
            if spec: g.evaluate("s=>{window.SPEC=s}", spec); q = f"presentation:J{spec['round']}"
            js = {"presentation": "ELFStories.presentation(DATA,SPEC)", "soir": "ELFStories.soir(DATA,q.split(':')[1])", "journee": "ELFStories.journee(DATA,+q.split(':')[1])", "carrousel": "ELFStories.carrousel(DATA,+q.split(':')[1],JSON.parse(q.split(':').slice(2).join(':')||'{}'))"}.get(q.split(":")[0], "ELFStories.match(DATA,q)")
            r = g.evaluate("async q=>{const o=[];for(const s of " + js + "){const c=document.createElement('canvas');await s.draw(c);o.push([s.key,c.toDataURL('image/jpeg',.93)])}return o}", q)
            if not r: print("RIEN", q)
            for i, (k, u) in enumerate(r, 1):
                f = os.path.join(out, f"{'-'.join(q.split(':')[:2])}_{i}_{k}.jpg"); open(f, "wb").write(base64.b64decode(u.split(",")[1])); print(f)
        b.close()
main()
