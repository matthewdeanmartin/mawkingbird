# /// script
# requires-python = ">=3.12"
# dependencies = [
#     "markdown>=3.7,<4",
#     "ruamel.yaml>=0.18.10,<0.20",
# ]
# ///
"""Build the static help site served at https://mawkingbird.com/help/.

The guides in ``docs/`` are the single source. ``mkdocs.yml`` supplies the
navigation, so Read the Docs and this site list the same pages in the same
order. Each guide becomes a plain HTML page in a three-column layout that lines
up with the app's Home screen: the topic list sits where the left rail is, and
the guide spans the centre column and right rail. No JavaScript is shipped or
needed; the pages carry a Content-Security-Policy that forbids scripts.

Usage (Git Bash, from the repository root)::

    make help-site                      # writes ui/dist-mockingbird/browser/help/
    uv run --locked --no-build scripts/build_help.py --out some/dir

The build fails, rather than warns, when a guide is missing from the nav, a nav
entry has no file, or an internal link points at a guide that does not exist.
"""

from __future__ import annotations

import argparse
import datetime
import html
import re
import shutil
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree

import markdown
from ruamel.yaml import YAML
from markdown.extensions import Extension
from markdown.treeprocessors import Treeprocessor

import help_quality

REPO = Path(__file__).resolve().parent.parent
DOCS = REPO / "docs"
MKDOCS = REPO / "mkdocs.yml"
STATIC = Path(__file__).resolve().parent / "help_static"
SITE_ORIGIN = "https://mawkingbird.com"
SITE_NAME = "Mawkingbird Help"
SHARE_IMAGE = f"{SITE_ORIGIN}/og/help.png"
DESCRIPTION_LIMIT = 160

# Script-free by construction: these pages are documents, not an app.
CSP = (
    "default-src 'none'; style-src 'self'; img-src 'self' https: data:; "
    "base-uri 'none'; form-action 'none'"
)


class BuildError(Exception):
    """A content problem that must be fixed in docs/ or mkdocs.yml."""


@dataclass
class Page:
    source: PurePosixPath  # relative to docs/, e.g. start/welcome.md
    nav_title: str
    section: str | None
    book: str | None = None  # Top-level group in the help navigation.
    title: str = ""
    description: str = ""
    body: str = ""
    links: list[str] = field(default_factory=list)
    lastmod: str | None = None  # date of the guide's last commit, for the sitemap

    @property
    def slug(self) -> str:
        """URL path below the help root, without slashes at either end."""
        stem = self.source.with_suffix("")
        if stem.name == "index":
            stem = stem.parent
        return "" if str(stem) == "." else stem.as_posix()


def url_for(base: str, slug: str) -> str:
    return f"{base}{slug}/" if slug else base


def last_commit_dates(docs: Path, pages: list[Page]) -> None:
    """Fill each page's ``lastmod`` from git, the record of when a guide changed.

    A shallow clone would date every guide to its single commit, which tells
    search engines that everything changed; the dates are left out instead.
    A guide with uncommitted edits is newer than any commit, so it is dated
    today; guides outside a repository get no date.
    """

    def git(*args: str) -> str:
        try:
            result = subprocess.run(
                ["git", *args], cwd=docs, capture_output=True, encoding="utf-8", check=False
            )
        except OSError:
            return ""
        return result.stdout.strip() if result.returncode == 0 else ""

    if git("rev-parse", "--is-shallow-repository") != "false":
        return
    today = datetime.date.today().isoformat()
    for page in pages:
        source = page.source.as_posix()
        edited = git("status", "--porcelain", "--", source)
        page.lastmod = today if edited else git("log", "-1", "--format=%cs", "--", source) or None


def _yaml() -> YAML:
    """A pure-Python reader: no native wheel is needed on any interpreter."""
    reader = YAML(typ="safe", pure=True)
    # mkdocs.yml's ``!ENV`` tags only matter to mkdocs itself.
    reader.constructor.add_constructor("!ENV", lambda loader, node: None)
    return reader


def load_nav(mkdocs_file: Path = MKDOCS) -> list[Page]:
    config = _yaml().load(mkdocs_file.read_text(encoding="utf-8"))
    pages: list[Page] = []

    def walk(entries: list, section: str | None, book: str | None) -> None:
        for entry in entries:
            if isinstance(entry, str):
                pages.append(Page(PurePosixPath(entry), entry, section, book))
                continue
            for title, value in entry.items():
                if isinstance(value, list):
                    walk(value, title, book or title)
                else:
                    pages.append(Page(PurePosixPath(value), title, section, book))

    walk(config.get("nav", []), None, None)
    return pages


class _LinkRewriter(Treeprocessor):
    """Point ``.md`` links at the published pages and record what they target."""

    def __init__(self, md: markdown.Markdown, builder: "HelpBuilder") -> None:
        super().__init__(md)
        self.builder = builder

    def run(self, root: ElementTree.Element) -> None:
        page = self.builder.current
        for image in root.iter("img"):
            src = image.get("src", "")
            asset = _normalise(page.source.parent / src)
            if not asset.startswith("assets/") or not (self.builder.docs / asset).is_file():
                raise BuildError(f"{page.source}: missing help image {src}")
            image.set("src", self.builder.base + asset)
        for anchor in root.iter("a"):
            href = anchor.get("href", "")
            if re.match(r"^[a-z][a-z0-9+.-]*:|^/|^#", href, re.IGNORECASE):
                if href.startswith(("http://", "https://")) and not href.startswith(SITE_ORIGIN):
                    anchor.set("rel", "noopener")
                continue
            target, _, fragment = href.partition("#")
            resolved = PurePosixPath(
                _normalise(page.source.parent / target) if target else page.source
            )
            page.links.append(resolved.as_posix())
            slug = self.builder.slug_for(resolved)
            anchor.set("href", url_for(self.builder.base, slug) + (f"#{fragment}" if fragment else ""))


class _LinkExtension(Extension):
    def __init__(self, builder: "HelpBuilder") -> None:
        super().__init__()
        self.builder = builder

    def extendMarkdown(self, md: markdown.Markdown) -> None:  # noqa: N802 (Markdown API)
        md.treeprocessors.register(_LinkRewriter(md, self.builder), "help_links", 1)


def _normalise(path: PurePosixPath) -> str:
    parts: list[str] = []
    for part in path.parts:
        if part == "..":
            if not parts:
                raise BuildError(f"link escapes docs/: {path}")
            parts.pop()
        elif part != ".":
            parts.append(part)
    return "/".join(parts)


def _plain(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def _describe(body: str) -> str:
    match = re.search(r"<p>(.*?)</p>", body, re.DOTALL)
    text = re.sub(r"\s+", " ", _plain(match.group(1))) if match else ""
    if len(text) <= DESCRIPTION_LIMIT:
        return text
    cut = text[: DESCRIPTION_LIMIT - 1].rsplit(" ", 1)[0].rstrip(",;:")
    return cut + "…"


class HelpBuilder:
    def __init__(self, docs: Path, pages: list[Page], base: str, noindex: bool) -> None:
        self.docs = docs
        self.pages = pages
        self.base = base
        self.noindex = noindex
        self.by_source = {page.source.as_posix(): page for page in pages}
        # The app this help belongs to: /help/ -> /, /canary/help/ -> /canary/.
        parent = PurePosixPath(base).parent.as_posix()
        self.app_base = parent if parent.endswith("/") else parent + "/"
        self.current: Page = pages[0]

    def slug_for(self, source: PurePosixPath) -> str:
        page = self.by_source.get(source.as_posix())
        if page is None:
            raise BuildError(f"{self.current.source}: link to missing guide {source}")
        return page.slug

    def validate_sources(self) -> None:
        listed = set(self.by_source)
        on_disk = {p.relative_to(self.docs).as_posix() for p in self.docs.rglob("*.md")}
        if missing := sorted(listed - on_disk):
            raise BuildError(f"mkdocs.yml lists guides that do not exist: {missing}")
        if unlisted := sorted(on_disk - listed):
            raise BuildError(
                f"guides missing from the mkdocs.yml nav (add them, or move internal notes to spec/): {unlisted}"
            )
        if len(self.pages) != len(listed):
            raise BuildError("mkdocs.yml lists a guide more than once")

    def render_markdown(self) -> None:
        for page in self.pages:
            self.current = page
            md = markdown.Markdown(
                extensions=["attr_list", "fenced_code", "tables", "toc", _LinkExtension(self)],
                extension_configs={"toc": {"permalink": "#", "permalink_title": "Link to this section"}},
                output_format="html",
            )
            body = md.convert((self.docs / page.source).read_text(encoding="utf-8"))
            heading = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.DOTALL)
            if not heading:
                raise BuildError(f"{page.source} needs a level-one heading")
            page.title = _plain(re.sub(r'<a class="headerlink".*?</a>', "", heading.group(1)))
            page.body = body
            page.description = _describe(body)
            if not page.description:
                raise BuildError(f"{page.source} needs an opening paragraph to describe it")

    # -- HTML -------------------------------------------------------------------

    def _nav(self, current: Page) -> str:
        if not current.book:
            return self._top_nav(current)
        out: list[str] = []
        section: object = object()
        for page in self.pages:
            if page.book and page.book != current.book:
                continue
            if page.section != section:
                if out:
                    out.append("</ul>")
                section = page.section
                if section:
                    out.append(f"<h2>{html.escape(section)}</h2>")
                out.append("<ul>")
            mark = ' aria-current="page"' if page is current else ""
            # A group's own page is titled like the group ("Mastodon" under the
            # Mastodon heading); call it Overview rather than say it twice.
            label = "Overview" if page.section and page.nav_title == page.section else page.nav_title
            out.append(
                f'<li><a href="{url_for(self.base, page.slug)}"{mark}>{html.escape(label)}</a></li>'
            )
        out.append("</ul>")
        return "\n".join(out)

    def _top_nav(self, current: Page) -> str:
        """Pages outside a group (Help home): one list, each group once.

        A group shows as its name, linking to its first page. Heading each group
        over that single link read as "Mastodon / Mastodon, Radio / Radio" (owner,
        2026-11-26); a group's own pages are listed once you are inside it.
        """
        out = ["<ul>"]
        seen: set[str] = set()
        for page in self.pages:
            if page.book:
                if page.book in seen:
                    continue
                seen.add(page.book)
                label = page.book
            else:
                label = page.nav_title
            mark = ' aria-current="page"' if page is current else ""
            out.append(f'<li><a href="{url_for(self.base, page.slug)}"{mark}>{html.escape(label)}</a></li>')
        out.append("</ul>")
        return "\n".join(out)

    def _pager(self, index: int) -> str:
        links = []
        if index > 0 and self.pages[index - 1].book == self.pages[index].book:
            prev = self.pages[index - 1]
            links.append(
                f'<a rel="prev" href="{url_for(self.base, prev.slug)}"><span>Previous</span>{html.escape(prev.nav_title)}</a>'
            )
        if index < len(self.pages) - 1 and self.pages[index + 1].book == self.pages[index].book:
            nxt = self.pages[index + 1]
            links.append(
                f'<a rel="next" href="{url_for(self.base, nxt.slug)}"><span>Next</span>{html.escape(nxt.nav_title)}</a>'
            )
        return f'<div data-nosnippet><nav class="pager" aria-label="More guides">{"".join(links)}</nav></div>'

    def render_page(self, index: int) -> str:
        page = self.pages[index]
        canonical = SITE_ORIGIN + url_for(self.base, page.slug)
        title = SITE_NAME if not page.slug else f"{page.title} · {SITE_NAME}"
        robots = "noindex, follow" if self.noindex else "index, follow"
        e = html.escape
        crumb = f'<p class="eyebrow">{e(page.section)}</p>' if page.section else ""
        nav = self._nav(page)
        app = self.app_base
        return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{e(title)}</title>
<meta name="description" content="{e(page.description)}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Mawkingbird">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(page.description)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SHARE_IMAGE}">
<meta property="og:image:alt" content="Mawkingbird Help">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="{app}favicon-32x32.png">
<link rel="stylesheet" href="{self.base}help.css">
<link rel="stylesheet" href="{self.base}assets/screenshots.css">
</head>
<body id="top">
<a class="skip" href="#guide">Skip to guide</a>
<header class="topbar"><div class="topbar-inner">
<a class="brand" href="{app}"><img class="brand-mark" src="{app}mockingbird_hand_104.png" width="36" height="36" alt="">Mawkingbird</a>
<a class="section-name" href="{self.base}">Help</a>
<a class="open-app" href="{app}">Open the app</a>
</div></header>
{self.breadcrumbs(page)}
<div class="layout">
<nav class="rail" aria-label="Help topics"><div data-nosnippet>
{nav}
</div></nav>
<main class="column" id="guide">
<div data-nosnippet><details class="topics"><summary>{e(page.book or "Help")} topics</summary>
<nav aria-label="Help topics (compact)">
{nav}
</nav>
</details></div>
<article>
{crumb}
{page.body}
</article>
{self._pager(index)}
</main>
</div>
<footer class="site-footer">
<a href="{app}features/">Features</a>
<a href="{app}news/">News</a>
<a href="{app}legal/">About &amp; legal</a>
<a href="https://github.com/matthewdeanmartin/mawkingbird" rel="noopener">Source code</a>
</footer>
</body>
</html>
"""

    def breadcrumbs(self, page: Page) -> str:
        """Microdata for the trail the top bar shows: Mawkingbird, Help, this guide.

        Microdata rather than JSON-LD, because these pages ship no ``<script>``.
        """
        trail = [("Mawkingbird", SITE_ORIGIN + self.app_base), ("Help", SITE_ORIGIN + self.base)]
        if page.slug:
            trail.append((page.title, SITE_ORIGIN + url_for(self.base, page.slug)))
        items = "".join(
            '<div itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">'
            f'<meta itemprop="position" content="{position}">'
            f'<meta itemprop="name" content="{html.escape(name)}">'
            f'<link itemprop="item" href="{url}"></div>'
            for position, (name, url) in enumerate(trail, start=1)
        )
        return f'<div itemscope itemtype="https://schema.org/BreadcrumbList">{items}</div>'

    def sitemap(self) -> str:
        def entry(page: Page) -> str:
            lastmod = f"<lastmod>{page.lastmod}</lastmod>" if page.lastmod else ""
            return f"  <url><loc>{SITE_ORIGIN}{url_for(self.base, page.slug)}</loc>{lastmod}</url>"

        urls = "\n".join(entry(page) for page in self.pages)
        return (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{urls}\n</urlset>\n"
        )

    def write(self, out: Path) -> None:
        if out.exists():
            shutil.rmtree(out)
        out.mkdir(parents=True)
        for index, page in enumerate(self.pages):
            target = out / page.slug / "index.html" if page.slug else out / "index.html"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(self.render_page(index), encoding="utf-8", newline="\n")
        shutil.copyfile(STATIC / "help.css", out / "help.css")
        if (self.docs / "assets").is_dir():
            shutil.copytree(self.docs / "assets", out / "assets")
        if not self.noindex:
            last_commit_dates(self.docs, self.pages)
            (out / "sitemap.xml").write_text(self.sitemap(), encoding="utf-8", newline="\n")


def prepare(base: str, noindex: bool, docs: Path, mkdocs_file: Path) -> HelpBuilder:
    if not (base.startswith("/") and base.endswith("/")):
        raise BuildError(f"--base must start and end with '/': {base}")
    builder = HelpBuilder(docs, load_nav(mkdocs_file), base, noindex)
    builder.validate_sources()
    builder.render_markdown()
    titles = [page.title for page in builder.pages]
    if duplicates := sorted({t for t in titles if titles.count(t) > 1}):
        raise BuildError(f"guides must have distinct titles: {duplicates}")
    return builder


def build(out: Path, base: str = "/help/", noindex: bool = False, docs: Path = DOCS,
          mkdocs_file: Path = MKDOCS) -> list[Page]:
    builder = prepare(base, noindex, docs, mkdocs_file)
    builder.write(out)
    return builder.pages


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--out", type=Path, help="output directory (replaced)")
    action.add_argument("--check", action="store_true", help="check markup and links without network access")
    action.add_argument("--link-report", type=Path, help="write the outbound link inventory and probe results")
    parser.add_argument("--base", default="/help/", help="public path of the help root")
    parser.add_argument("--noindex", action="store_true", help="for preview deployments")
    args = parser.parse_args(argv)
    try:
        if args.check or args.link_report:
            builder = prepare("/help/", False, DOCS, MKDOCS)
            if args.check:
                errors = help_quality.audit(REPO, [
                    (page.slug, f"docs/{page.source}", builder.render_page(index))
                    for index, page in enumerate(builder.pages)
                ])
                if errors:
                    print("\n".join(errors[:20]), file=sys.stderr)
                    if len(errors) > 20:
                        print(f"help check: {len(errors) - 20} more errors", file=sys.stderr)
                    return 1
                print(f"help check: {len(builder.pages)} guides, markup and local links OK")
            else:
                count = help_quality.write_link_report(
                    args.link_report,
                    [(f"docs/{page.source}", page.body) for page in builder.pages],
                )
                print(f"help links: {count} outbound URLs in {args.link_report}")
            return 0
        pages = build(args.out, args.base, args.noindex)
    except BuildError as error:
        print(f"help site: {error}", file=sys.stderr)
        return 1
    print(f"help site: wrote {len(pages)} guides to {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
