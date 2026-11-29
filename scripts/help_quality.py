"""Offline help checks and the opt-in outbound link report."""

from __future__ import annotations

from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import escape
from html.parser import HTMLParser
import ipaddress
import json
from pathlib import Path
import re
import socket
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


SITE_HOSTS = {"mawkingbird.com", "www.mawkingbird.com"}
# Static site roots that are served outside the Angular router.
STATIC_PAGES = {"news"}
HELP_LITERAL = re.compile(
    r"""(?P<quote>['"`])(?P<url>(?:(?:https?:)?//(?:www\.)?mawkingbird\.com/|/)?"""
    r"""(?:(?:canary|test)/)?help(?:[/#?][^'"\s`]*)?)(?P=quote)"""
)


class GuideHTML(HTMLParser):
    def __init__(self, html: str) -> None:
        super().__init__()
        self.headings = 0
        self.ids: Counter[str] = Counter()
        self.missing_alt: list[str] = []
        self.links: list[str] = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = dict(attrs)
        if tag == "h1":
            self.headings += 1
        if element_id := attr.get("id"):
            self.ids[element_id] += 1
        if tag == "img" and attr.get("alt") is None:
            self.missing_alt.append(attr.get("src") or "(no src)")
        if tag == "a" and (href := attr.get("href")):
            self.links.append(href)


def app_paths(repo: Path) -> set[str]:
    """Read literal routes and the registries that generate public landing pages."""
    app = repo / "ui/src/app"
    routes = (app / "app.routes.ts").read_text(encoding="utf-8")
    paths = {""} | STATIC_PAGES
    parents: list[tuple[int, str]] = []
    current = ""
    for line in routes.splitlines():
        indent = len(line) - len(line.lstrip())
        if line.lstrip().startswith("children: ["):
            parents.append((indent, current))
        elif match := re.match(r"^\s*(?:\{\s*)?path:\s*'([^']*)'", line):
            while parents and indent <= parents[-1][0]:
                parents.pop()
            part = match[1]
            current = "/".join(filter(None, (parents[-1][1] if parents else "", part)))
            if "*" not in current:
                paths.add(current)
    audience = (app / "public-pages/features/audience-routes.ts").read_text(encoding="utf-8")
    paths.update(re.findall(r"^\s*path:\s*'([^']+)'", audience, re.MULTILINE))
    tools = json.loads((app / "public-pages/focused-tools.json").read_text(encoding="utf-8"))
    paths.update(tool["path"] for tool in tools)
    for file in ("feeds/feed-builder/feed-builder-paths.json", "public-pages/tool-translations/paths.json"):
        registry = json.loads((app / file).read_text(encoding="utf-8"))
        paths.update(path for group in registry.values() for path in group.values())
    hubs = json.loads((app / "feeds/feed-builder/feed-builder-hubs.json").read_text(encoding="utf-8"))
    paths.update(hub["path"] for hub in hubs.values())
    return paths


def route_exists(path: str, routes: set[str]) -> bool:
    if path in routes:
        return True
    segments = path.split("/")
    for route in routes:
        if ":" in route:
            pattern = route.split("/")
            if len(pattern) == len(segments) and all(
                want == got or (want.startswith(":") and got) for want, got in zip(pattern, segments)
            ):
                return True
    return False


def deployment_path(path: str) -> str:
    """Strip the leading deployment directory from a site URL."""
    decoded = unquote(path).strip("/")
    first, _, rest = decoded.partition("/")
    return rest if first in {"canary", "test"} else decoded


def audit(repo: Path, rendered: list[tuple[str, str, str]]) -> list[str]:
    """Validate paths from the canonical help output and from literal app URLs."""
    pages = {slug: (source, GuideHTML(body)) for slug, source, body in rendered}
    routes = app_paths(repo)
    errors: list[str] = []

    def check_help(source: str, slug: str, fragment: str, href: str) -> None:
        if slug not in pages:
            errors.append(f"{source}: missing help page {href}")
        elif fragment and unquote(fragment) not in pages[slug][1].ids:
            errors.append(f"{source}: missing help anchor {href}")

    for slug, (source, page) in pages.items():
        if page.headings != 1:
            errors.append(f"{source}: expected one H1, found {page.headings}")
        errors.extend(f"{source}: duplicate ID {key!r}" for key, count in page.ids.items() if count > 1)
        errors.extend(f"{source}: image needs an alt attribute: {src}" for src in page.missing_alt)
        for href in set(page.links):
            url = urlsplit(href)
            if url.scheme not in ("", "http", "https") or (url.hostname and url.hostname not in SITE_HOSTS):
                continue
            path = deployment_path(url.path)
            if href.startswith("#"):
                check_help(source, slug, url.fragment, href)
            elif path == "help" or path.startswith("help/"):
                check_help(source, path.removeprefix("help").lstrip("/"), url.fragment, href)
            elif not route_exists(path, routes):
                errors.append(f"{source}: missing app route {href}")

    for file in sorted((repo / "ui/src").rglob("*")):
        if file.suffix not in {".html", ".ts"} or file.name.endswith((".spec.ts", ".d.ts")):
            continue
        for line_no, line in enumerate(file.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith(("//", "*", "<!--")):
                continue
            for match in HELP_LITERAL.finditer(line):
                href = match["url"]
                url = urlsplit(href)
                path = deployment_path(url.path)
                check_help(f"{file.relative_to(repo).as_posix()}:{line_no}",
                           path.removeprefix("help").lstrip("/"), url.fragment, href)
    return sorted(set(errors))


def public_url(url: str) -> None:
    parsed = urlsplit(url)
    port = parsed.port
    if (parsed.scheme not in {"http", "https"} or not parsed.hostname
            or parsed.username is not None or port not in {None, 80, 443}):
        raise ValueError("not a public HTTP URL")
    addresses = socket.getaddrinfo(parsed.hostname, port or (443 if parsed.scheme == "https" else 80))
    if not addresses or any(not ipaddress.ip_address(info[4][0]).is_global for info in addresses):
        raise ValueError("host resolves to a non-public address")


class PublicRedirect(HTTPRedirectHandler):
    max_repeats = 2
    max_redirections = 5

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        public_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def probe(url: str) -> str:
    try:
        public_url(url)
        opener = build_opener(PublicRedirect())
        # Read only response headers. GET avoids false failures on sites that reject HEAD.
        request = Request(url, headers={"User-Agent": "Mawkingbird-Help-Link-Check/1.0"})
        with opener.open(request, timeout=8) as response:
            result = f"OK {response.status}"
            if response.url != request.full_url:
                result += f" → {response.url}"
            return result
    except HTTPError as error:
        code = error.code
        error.close()
        if code in {404, 410}:
            return f"Missing {code}"
        if code in {401, 403, 429}:
            return f"Access limited {code}"
        return f"Review HTTP {code}"
    except (OSError, URLError, ValueError):
        return "Review (could not reach)"


def write_link_report(out: Path, guides: list[tuple[str, str]]) -> int:
    references: dict[str, set[str]] = defaultdict(set)
    for source, body in guides:
        for href in GuideHTML(body).links:
            url = urlsplit(href)
            if url.scheme in {"", "http", "https"} and url.hostname and url.hostname not in SITE_HOSTS:
                references[("https:" + href if href.startswith("//") else href)].add(source)
    urls = sorted(references)
    # One probe per URL without its fragment, with bounded concurrency.
    requests = sorted({urlsplit(url)._replace(fragment="").geturl() for url in urls})
    with ThreadPoolExecutor(max_workers=6) as pool:
        statuses = dict(zip(requests, pool.map(probe, requests)))

    lines = [
        "# Help outbound links", "",
        f"Generated {datetime.now(timezone.utc):%Y-%m-%d %H:%M UTC} from the guides in `docs/`.", "",
        "Refresh and probe the URLs with `make help-link-report` in Git Bash. Access-limited",
        "and unreachable results need a manual check. The probe checks HTTP responses.",
        "Open the page to verify its content and any linked heading.", "",
        f"{len(urls)} distinct outbound URLs.", "",
        "| URL | Result | Guides |", "| --- | --- | --- |",
    ]
    for url in urls:
        status = escape(statuses[urlsplit(url)._replace(fragment="").geturl()]).replace("|", "&#124;")
        # Escape table delimiters and use HTML links so parentheses in URLs need no special handling.
        safe_url = escape(url).replace("|", "&#124;")
        sources = ", ".join(f"[`{source}`](../{source})" for source in sorted(references[url]))
        lines.append(f'| <a href="{safe_url}">{safe_url}</a> | {status} | {sources} |')
    out.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(urls)
