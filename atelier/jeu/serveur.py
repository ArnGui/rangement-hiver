import http.server,re
H={}
for l in open('depot/public/_headers').read().splitlines()[1:]:
    k,v=l.strip().split(': ',1); H[k]=v
class S(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a): super().__init__(*a,directory='depot/public')
    def end_headers(s): [s.send_header(k,v) for k,v in H.items()]; super().end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8123),S).serve_forever()
