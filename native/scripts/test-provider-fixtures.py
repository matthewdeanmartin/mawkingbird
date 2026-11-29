"""Exercise the Rust provider transports against disposable loopback servers."""
from email import policy
from email.parser import BytesParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib.metadata import distribution
import json
import os
from pathlib import Path
import subprocess
from threading import Thread

from mastodon_mock.testing import MockServer


class Misskey(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def respond(self, status, value):
        body = json.dumps(value).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/busy":
            self.send_response(429)
            self.send_header("Retry-After", "12")
        elif self.path == "/empty":
            self.send_response(204)
        else:
            self.send_response(404)
        self.end_headers()

    def do_POST(self):
        data = self.rfile.read(int(self.headers["Content-Length"]))
        if self.path == "/api/drive/files/create":
            head = f"Content-Type: {self.headers['Content-Type']}\r\n\r\n".encode("ascii")
            message = BytesParser(policy=policy.default).parsebytes(head + data)
            parts = {p.get_param("name", header="Content-Disposition"): p for p in message.iter_parts()}
            expected = {"i": b"fixture-account", "comment": b"Birdsong",
                        "isSensitive": b"true", "file": b"binary\0fixture"}
            if ({k: v.get_payload(decode=True) for k, v in parts.items()} != expected
                    or parts["file"].get_filename() != "bird.webm"
                    or parts["file"].get_content_type() != "video/webm"):
                return self.respond(400, {"error": "Unexpected upload fields or file"})
            return self.respond(200, {"id": "drive-1"})
        if self.path == "/api/notes/create" and json.loads(data)["fileIds"] == ["drive-1"]:
            return self.respond(200, {"createdNote": {"fileIds": ["drive-1"]}})
        self.respond(400, {"error": "Unknown operation or attachment"})


def main():
    root = Path(__file__).resolve().parents[1]
    wheel = distribution("mastodon-mock")
    shared = root.parent if (root.parent / "ui").is_dir() else root.parent / "mawkingbird"
    pin = (shared / "ui/integration/requirements.txt").read_text(encoding="utf-8")
    if f"mastodon-mock=={wheel.version}" not in pin.splitlines() or wheel.read_text("direct_url.json"):
        raise RuntimeError("Run with the pinned PyPI wheel.")
    with MockServer() as mastodon, ThreadingHTTPServer(("127.0.0.1", 0), Misskey) as misskey:
        thread = Thread(target=misskey.serve_forever, daemon=True)
        thread.start()
        try:
            subprocess.run(
                ["cargo", "test", "--locked", "--manifest-path", str(root / "src-tauri/Cargo.toml"),
                 "--lib", "provider_fixture_", "--", "--ignored"],
                env={**os.environ, "NATIVE_MASTODON_FIXTURE": mastodon.base_url,
                     "NATIVE_MISSKEY_FIXTURE": f"http://127.0.0.1:{misskey.server_port}"},
                check=True,
            )
        finally:
            misskey.shutdown()
            thread.join()


if __name__ == "__main__":
    main()
