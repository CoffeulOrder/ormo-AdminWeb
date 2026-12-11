# localhost:8765 로 받은 파일을 figma-export/ 아래에 저장 (tools/figma-export-plugin 이 보내요)
import http.server,os,sys
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figma-export')
class H(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Methods','POST, OPTIONS');self.send_header('Access-Control-Allow-Headers','Content-Type')
    def do_OPTIONS(self):
        self.send_response(204);self._cors();self.end_headers()
    def do_POST(self):
        rel=os.path.normpath(self.path.lstrip('/'))
        if rel.startswith('..') or os.path.isabs(rel): self.send_response(400);self.end_headers();return
        n=int(self.headers.get('Content-Length',0));data=self.rfile.read(n)
        p=os.path.join(ROOT,rel);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(data)
        print(rel,len(data),flush=True)
        self.send_response(200);self._cors();self.end_headers();self.wfile.write(b'ok')
    def log_message(self,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8765),H).serve_forever()
