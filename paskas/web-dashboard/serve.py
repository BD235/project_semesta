#!/usr/bin/env python3
"""
Lightweight local HTTP server for PasKas Web Dashboard.
- Serves static assets (.html, .css, .mjs) with proper MIME types.
- Uses port 8765 by default to avoid collisions with local LLM/AI extensions polling port 8080 (/v1/models).
"""

import http.server
import mimetypes
import os
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
WEB_DIR = os.path.dirname(os.path.abspath(__file__))

mimetypes.add_type("application/javascript", ".mjs")


class PasKasHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_DIR, **kwargs)

    def do_GET(self):
        # Gracefully silence background IDE/LLM extension probes (e.g. /v1/models) and favicon
        if self.path.startswith("/v1/") or self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("0.0.0.0", PORT), PasKasHandler) as httpd:
        print("============================================================")
        print("  PasKas Web Dashboard Aktif!")
        print(f"  Buka di Browser: http://localhost:{PORT}")
        print("  (Tekan Ctrl+C untuk menghentikan server)")
        print("============================================================")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer PasKas dihentikan.")
