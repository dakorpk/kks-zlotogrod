"""Lokalny serwer statyczny do podglądu i testów.

Zastępuje `python -m http.server`, którego kolejka połączeń (5) jest za krótka,
gdy Playwright otwiera kilka przeglądarek naraz — nadmiarowe połączenia były
odrzucane i strona wczytywała się bez CSS albo fontów.

Serwuje katalog tego projektu (KKS Złotogród) pod adresem głównym:
http://127.0.0.1:4320/

Użycie: python serve.py [port]   (domyślnie 4320, tylko 127.0.0.1)
"""
import functools
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Server(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.woff2': 'font/woff2', '.js': 'text/javascript'}

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4320
    root = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(Handler, directory=root)
    with Server(('127.0.0.1', port), handler) as httpd:
        print(f'Serwuję {root} na http://127.0.0.1:{port}', flush=True)
        httpd.serve_forever()
