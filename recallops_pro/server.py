"""Local-only HTTP application. No production infrastructure access."""
import json
import mimetypes
import os
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from . import engine as e

STATIC = Path(__file__).parent / "static"
STATE = e.new_case("INC-001")
LOCK = threading.RLock()
# Intentionally separate from the remote memory bank: an ephemeral sandbox run.

def response_data():
    return {"cases": e.public_cases(), "current": e.snapshot(STATE),
            "configured": {"hindsight": bool(os.getenv("HINDSIGHT_API_KEY")),
                           "groq": bool(os.getenv("GROQ_API_KEY"))},
            "bank":e.BANK, "model":e.MODEL}

class Handler(BaseHTTPRequestHandler):
    def reply(self, payload, status=200):
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/state":
            with LOCK:
                self.reply(response_data())
            return
        path = {"/":"index.html","/app.css":"app.css","/app.js":"app.js"}.get(self.path)
        if not path:
            self.send_error(404)
            return
        data=(STATIC/path).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(path)[0] + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        global STATE
        # Reject browser cross-origin requests to this local application.
        if self.headers.get("Origin") not in (None, "http://127.0.0.1:8502","http://localhost:8502"):
            self.reply({"error":"Cross-origin requests are not allowed."},403)
            return
        try:
            length=int(self.headers.get("Content-Length","0"))
            if length > 20000:
                raise ValueError("Request is too large.")
            body=json.loads(self.rfile.read(length) or b"{}")
            with LOCK:
                if self.path == "/api/start":
                    if body.get("case") not in e.CASES:
                        raise ValueError("Choose a valid incident.")
                    STATE=e.new_case(body["case"])
                    e.event(STATE,"incident","New sandbox investigation opened.")
                elif self.path == "/api/analyze":
                    if STATE["state"] != "open":
                        raise ValueError("Open a new incident to investigate initial symptoms.")
                    if STATE["actions"]:
                        raise ValueError("Open a fresh scenario before running its initial AI analysis.")
                    custom=str(body.get("custom","")).strip()
                    STATE["analysis"]=e.analyze(STATE, body.get("memory",True) is True, custom or None)
                    a=STATE["analysis"]
                    e.event(STATE,"analysis",f"{a['mode']} analysis finished in {a['elapsed']}s; {len(a['memories'])} evidence entries retrieved.")
                elif self.path == "/api/action":
                    e.apply_action(STATE,body.get("action"), body.get("approved") is True)
                elif self.path == "/api/retain":
                    e.retain(STATE)
                elif self.path == "/api/compare":
                    if STATE["state"] != "open" or STATE["actions"]:
                        raise ValueError("Start a fresh scenario before comparing; action outcomes must not leak into the test.")
                    baseline=e.analyze(STATE,False)
                    assisted=e.analyze(STATE,True)
                    STATE["comparison"]={"baseline":baseline,"assisted":assisted}
                    e.event(STATE,"comparison","Both live model runs finished on identical incident input.")
                else:
                    self.reply({"error":"Unknown endpoint"},404)
                    return
                self.reply(response_data())
        except (ValueError, KeyError) as ex:
            self.reply({"error":str(ex)[:250]},400)
        except Exception as ex:
            # Don't expose SDK exception bodies or tokens to the browser.
            self.reply({"error":f"{type(ex).__name__}: operation did not complete. Check credentials, network, quota, and retry."},502)

def main():
    url="http://127.0.0.1:8502"
    server=ThreadingHTTPServer(("127.0.0.1",8502),Handler)
    print(f"RecallOps Pro running at {url} (local only)",flush=True)
    if not os.getenv("RECALLOPS_NO_BROWSER"):
        threading.Timer(0.8,lambda:webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
