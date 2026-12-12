"""Serve production output under the repository path for local use and tests."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        prefix = '/c2pa-provenance-lab/'
        if not path.startswith(prefix):
            self.send_error(404)
            return
        self.path = path[len(prefix)-1:]
        super().do_GET()
if __name__ == '__main__':
    import os
    os.chdir(Path(__file__).resolve().parents[1] / 'dist')
    ThreadingHTTPServer(('127.0.0.1', 4173), Handler).serve_forever()
