"""Print the desktop transport inventory using the actual Rust route predicates."""
import json
from pathlib import Path
import re
import subprocess
import tempfile
import sys

ROOT = Path(__file__).resolve().parent
MAIN = r"""
use std::io::{self, BufRead};
fn main() {
    for line in io::stdin().lock().lines() {
        let line = line.unwrap();
        let (method, path) = line.split_once(' ').unwrap();
        let result = if method == "GET" {
            if public_path(path) { "public read" } else { "account read only" }
        } else if method == "POST" && path == "/api/v2/media" {
            "picture command"
        } else {
            required_scope(method, path).unwrap_or("outside write policy")
        };
        println!("{result}");
    }
}
"""


def generate():
    inputs = json.loads(subprocess.check_output(
        ["node", str(ROOT / "check-native-transport.mjs"), "--policy-input"], encoding="utf-8"
    ))
    rows = {}
    for key in inputs["operations"]:
        match = re.fullmatch(r"""HTTP (GET|POST|DELETE|PATCH|PUT) .*?(/api/v[12]/.*)['"`]""", key)
        if match:
            method, expression = match.groups()
            path = re.sub(r"\$\{[^}]+\}", "123", expression).split("?")[0]
            rows[key] = f"{method} {path}"
    with tempfile.TemporaryDirectory() as work:
        main = Path(work, "policy.rs")
        binary = Path(work, "policy.exe" if sys.platform == "win32" else "policy")
        main.write_text(inputs["policy"] + MAIN, encoding="utf-8")
        subprocess.run(["rustc", "--edition=2021", main, "-o", binary], cwd=work, check=True)
        results = subprocess.check_output(
            [binary], input="\n".join(rows.values()) + "\n", encoding="utf-8"
        ).splitlines()
    return {"policyDigest": inputs["policyDigest"], "paths": dict(zip(rows, results, strict=True)),
            "operations": inputs["operations"]}


if __name__ == "__main__":
    snapshot = generate()
    if "--check" in sys.argv:
        if snapshot != json.loads((ROOT / "native-transport-inventory.json").read_text(encoding="utf-8")):
            sys.exit("Native policy inventory differs. Regenerate and review the change.")
        print(f"Verified {len(snapshot['paths'])} representative Mastodon paths against Rust.")
    else:
        print(json.dumps(snapshot, indent=2, ensure_ascii=False))
