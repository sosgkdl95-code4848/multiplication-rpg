import http.server
import socketserver
import os

PORT = 8765
WEB_DIR = os.path.dirname(os.path.abspath(__file__))

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_DIR, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        if self.path.endswith('sw.js') or self.path in ('/', '/index.html') or self.path.startswith('/index.html?'):
            self.send_header('Clear-Site-Data', '"cache"')
        super().end_headers()

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('127.0.0.1', PORT), NoCacheHandler) as httpd:
        print(f'Serving Multiplication RPG (No-Cache) on http://127.0.0.1:{PORT}')
        httpd.serve_forever()
