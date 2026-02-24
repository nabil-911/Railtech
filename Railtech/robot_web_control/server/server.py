from http.server import SimpleHTTPRequestHandler, HTTPServer
import os

PORT = 8000

os.chdir('../web')

server = HTTPServer(('', PORT), SimpleHTTPRequestHandler)

print(f"Server running on http://0.0.0.0:{PORT}")
server.serve_forever()
