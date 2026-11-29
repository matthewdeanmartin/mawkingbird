"""Check structural Markdown mistakes in files changed against a Git base."""

from __future__ import annotations

import argparse
from pathlib import Path
import re
import subprocess
import sys


REPO = Path(__file__).resolve().parent.parent
MARKDOWN = ":(glob,icase)**/*.md"
FENCE = re.compile(r"^[ ]{0,3}(`{3,}|~{3,})(.*)$")
CONFLICT = re.compile(r"^(?:<{7}|>{7}|\|{7})(?:[ \t]|$)")


def changed_files(base: str) -> list[Path]:
    def git(*args: str) -> list[str]:
        output = subprocess.check_output(
            ["git", *args], cwd=REPO, encoding="utf-8",
        )
        return output.rstrip("\0").split("\0") if output else []

    changed = git("diff", "--name-only", "--diff-filter=ACMRT", "-z", base, "--", MARKDOWN)
    untracked = git("ls-files", "--others", "--exclude-standard", "-z", "--", MARKDOWN)
    return [Path(name) for name in sorted(set(changed + untracked)) if (REPO / name).is_file()]


def lint(text: str) -> list[tuple[int, str]]:
    errors: list[tuple[int, str]] = []
    opener: tuple[int, str] | None = None
    for number, line in enumerate(text.splitlines(), 1):
        if opener is None and CONFLICT.match(line):
            errors.append((number, "unresolved Git conflict marker"))
        if match := FENCE.fullmatch(line):
            run, rest = match.groups()
            if opener:
                if run.startswith(opener[1]) and not rest.strip():
                    opener = None
            elif run.startswith("~") or "`" not in rest:
                opener = (number, run)
    if opener:
        errors.append((opener[0], "unclosed Markdown code fence"))
    return sorted(errors)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="HEAD", help="Git base to compare with the working tree")
    args = parser.parse_args()
    files = changed_files(args.base)
    errors = []
    for file in files:
        try:
            problems = lint((REPO / file).read_text(encoding="utf-8-sig"))
        except UnicodeDecodeError:
            problems = [(1, "file is not valid UTF-8")]
        errors.extend(f"{file.as_posix()}:{line}: {message}" for line, message in problems)
    if errors:
        print("\n".join(errors[:20]), file=sys.stderr)
        if len(errors) > 20:
            print(f"markdown check: {len(errors) - 20} more errors", file=sys.stderr)
        return 1
    if files:
        print(f"markdown check: {len(files)} changed files OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
