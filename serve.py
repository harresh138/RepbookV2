"""Run RepBook2 locally on Windows or another computer with Python 3."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class AppFiles(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".webmanifest": "application/manifest+json",
        ".webp": "image/webp",
        ".ttf": "font/ttf",
    }


def main():
    app_directory = Path(__file__).resolve().parent
    handler = partial(AppFiles, directory=str(app_directory))
    with ThreadingHTTPServer(("127.0.0.1", 8001), handler) as server:
        print("RepBook2 is ready at http://localhost:8001/ (Ctrl+C to stop).", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
