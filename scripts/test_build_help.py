# /// script
# requires-python = ">=3.12"
# dependencies = [
#     "markdown>=3.7,<4",
#     "ruamel.yaml>=0.18.10,<0.20",
# ]
# ///
"""Tests for build_help.py. Run: make help-site-test (from the repository root)."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

import build_help  # noqa: E402
import help_quality  # noqa: E402

MKDOCS = """\
site_url: !ENV [READTHEDOCS_CANONICAL_URL, "https://example.invalid/"]
nav:
  - Help home: index.md
  - Start here:
      - Welcome: start/welcome.md
"""

GUIDES = {
    "index.md": "# Mawkingbird Help\n\nShort guides.\n\n[Welcome](start/welcome.md)\n\n[Open](https://mawkingbird.com/){ .btn }\n",
    "start/welcome.md": "# Welcome to Mawkingbird\n\nRead social media in one place, " + "very " * 40
    + "calmly.\n\n## Next\n\nSee [home](../index.md#top) or [Mastodon](https://joinmastodon.org/).\n",
}


class BuildHelpTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp())
        self.docs = self.tmp / "docs"
        self.mkdocs = self.tmp / "mkdocs.yml"
        self.out = self.tmp / "out"
        self.mkdocs.write_text(MKDOCS, encoding="utf-8")
        for name, text in GUIDES.items():
            path = self.docs / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")

    def build(self, **kwargs: object) -> list[build_help.Page]:
        return build_help.build(self.out, docs=self.docs, mkdocs_file=self.mkdocs, **kwargs)

    def read(self, relative: str) -> str:
        return (self.out / relative).read_text(encoding="utf-8")

    def test_offline_quality_checks_links_and_markup(self) -> None:
        app = self.tmp / "ui/src"
        app.mkdir(parents=True)
        (app / "view.html").write_text(
            '<a href="help/guide/#kept">Valid</a>\n'
            '<a href="/canary/help/guide/#gone">Stale</a>\n'
            '<a href="https://elsewhere.example/help/missing/">External</a>',
            encoding="utf-8",
        )
        rendered = [
            ("", "docs/index.md", '<h1>Help</h1><a href="#gone">Local</a>'
             '<a href="/help/guide/#gone">Guide</a><a href="/gone/">App</a>'
             '<a href="/settings/connections/doctor?x=1">Nested route</a>'
             '<a href="https://elsewhere.example/gone/">External</a>'),
            ("guide", "docs/guide.md", '<h1 id="kept">Guide</h1><h1>Extra</h1>'
             '<span id="kept"></span><img src="photo.png"><img src="decorative.png" alt="">'),
        ]
        with patch.object(help_quality, "app_paths", return_value={"settings/connections/doctor"}):
            errors = help_quality.audit(self.tmp, rendered)
        self.assertEqual(errors, [
            "docs/guide.md: duplicate ID 'kept'",
            "docs/guide.md: expected one H1, found 2",
            "docs/guide.md: image needs an alt attribute: photo.png",
            "docs/index.md: missing app route /gone/",
            "docs/index.md: missing help anchor #gone",
            "docs/index.md: missing help anchor /help/guide/#gone",
            "ui/src/view.html:2: missing help anchor /canary/help/guide/#gone",
        ])

    def test_app_paths_include_real_nested_and_registered_routes(self) -> None:
        paths = help_quality.app_paths(build_help.REPO)
        self.assertTrue({"settings/connections/doctor", "communities", "crosspost",
                         "science-fiction-on-mastodon", "compare/mastodon-vs-bluesky"} <= paths)
        self.assertFalse(help_quality.route_exists("settings/missing/doctor", paths))

    def test_link_report_deduplicates_probes_and_lists_guide_sources(self) -> None:
        out = self.tmp / "report.md"
        guides = [
            ("docs/index.md", '<a href="https://example.org/#start">Start</a>'),
            ("docs/other.md", '<a href="https://example.org/#start">Start</a>'
             '<a href="https://example.org/#end">End</a>'
             '<a href="https://mawkingbird.com/home">Home</a>'),
        ]
        with patch.object(help_quality, "probe", return_value="OK 200") as probe:
            self.assertEqual(help_quality.write_link_report(out, guides), 2)
            probe.assert_called_once_with("https://example.org/")
        report = out.read_text(encoding="utf-8")
        self.assertIn("OK 200 | [`docs/index.md`](../docs/index.md), [`docs/other.md`](../docs/other.md)", report)
        self.assertNotIn("mawkingbird.com/home", report)

    def test_pretty_urls_and_rewritten_links(self) -> None:
        self.build()
        home = self.read("index.html")
        welcome = self.read("start/welcome/index.html")
        self.assertIn('href="/help/start/welcome/"', home)
        self.assertIn('href="/help/#top"', welcome)
        # Every guide's footer links the news blog (news/, outside the app).
        self.assertIn('<a href="/news/">News</a>', welcome)
        self.assertIn('href="https://joinmastodon.org/" rel="noopener"', welcome)
        self.assertIn('class="btn"', home)
        self.assertIn('<link rel="canonical" href="https://mawkingbird.com/help/start/welcome/">', welcome)
        self.assertIn("<title>Welcome to Mawkingbird · Mawkingbird Help</title>", welcome)
        self.assertIn('aria-current="page">Welcome</a>', welcome)

    def test_description_is_first_paragraph_trimmed(self) -> None:
        pages = self.build()
        welcome = pages[1]
        self.assertTrue(welcome.description.startswith("Read social media in one place"))
        self.assertLessEqual(len(welcome.description), build_help.DESCRIPTION_LIMIT)
        self.assertTrue(welcome.description.endswith("…"))

    def test_pages_ship_no_scripts(self) -> None:
        self.build()
        for page in self.out.rglob("*.html"):
            text = page.read_text(encoding="utf-8")
            self.assertNotIn("<script", text, page)
            self.assertIn("default-src 'none'", text)

    def test_topic_lists_are_kept_out_of_search_snippets(self) -> None:
        # Google once built a guide's snippet from the topic rail's link titles.
        self.build()
        text = self.read("index.html")
        self.assertEqual(text.count("<div data-nosnippet>"), 3)
        self.assertIn('<nav class="rail" aria-label="Help topics"><div data-nosnippet>', text)
        self.assertIn('<div data-nosnippet><details class="topics">', text)
        self.assertIn('<div data-nosnippet><nav class="pager"', text)

    def test_sitemap_lists_every_guide(self) -> None:
        self.build()
        sitemap = self.read("sitemap.xml")
        self.assertIn("<loc>https://mawkingbird.com/help/</loc>", sitemap)
        self.assertIn("<loc>https://mawkingbird.com/help/start/welcome/</loc>", sitemap)

    def test_sitemap_dates_come_from_git(self) -> None:
        # The temporary docs are outside any repository, so they carry no date;
        # the real guides are committed and must each have one.
        self.build()
        self.assertNotIn("<lastmod>", self.read("sitemap.xml"))
        pages = build_help.load_nav()
        build_help.last_commit_dates(build_help.DOCS, pages)
        if any(page.lastmod is None for page in pages):
            self.skipTest("guides without full git history (shallow clone)")
        for page in pages:
            self.assertRegex(page.lastmod, r"^\d{4}-\d{2}-\d{2}$", page.source)

    def test_breadcrumbs_follow_the_top_bar(self) -> None:
        self.build()
        welcome = self.read("start/welcome/index.html")
        self.assertIn('itemtype="https://schema.org/BreadcrumbList"', welcome)
        self.assertIn(
            '<meta itemprop="position" content="3"><meta itemprop="name" content="Welcome to Mawkingbird">'
            '<link itemprop="item" href="https://mawkingbird.com/help/start/welcome/">',
            welcome,
        )
        self.assertIn('<link itemprop="item" href="https://mawkingbird.com/help/">', welcome)
        self.assertNotIn('itemprop="position" content="3"', self.read("index.html"))

    def test_preview_builds_are_noindex_without_sitemap(self) -> None:
        self.build(base="/canary/help/", noindex=True)
        self.assertIn('content="noindex, follow"', self.read("index.html"))
        self.assertIn('href="/canary/help/start/welcome/"', self.read("index.html"))
        self.assertFalse((self.out / "sitemap.xml").exists())
        home = self.read("index.html")
        self.assertIn('<a class="open-app" href="/canary/">', home)
        self.assertIn('href="/canary/features/"', home)
        self.assertNotIn('href="/features/"', home)

    def test_guide_missing_from_nav_fails(self) -> None:
        (self.docs / "planning.md").write_text("# Internal\n\nNotes.\n", encoding="utf-8")
        with self.assertRaisesRegex(build_help.BuildError, "planning.md"):
            self.build()

    def test_nested_topics_and_pager_stay_in_current_app(self) -> None:
        self.mkdocs.write_text(MKDOCS + "  - Radio:\n      - Listening:\n          - Playlists: radio.md\n", encoding="utf-8")
        (self.docs / "radio.md").write_text("# Playlists\n\nPlay music.\n", encoding="utf-8")
        self.build()
        radio = self.read("radio/index.html")
        self.assertIn("Listening</h2>", radio)
        self.assertIn('href="/help/">Help home</a>', radio)
        self.assertNotIn("/help/start/welcome/", radio)

    def test_home_lists_each_group_once_and_a_group_calls_its_own_page_overview(self) -> None:
        self.mkdocs.write_text(
            MKDOCS + "  - Radio:\n      - Radio: radio/index.md\n      - Playlists: radio/playlists.md\n",
            encoding="utf-8",
        )
        (self.docs / "radio").mkdir()
        (self.docs / "radio/index.md").write_text("# Radio\n\nListen.\n", encoding="utf-8")
        (self.docs / "radio/playlists.md").write_text("# Playlists\n\nPlay.\n", encoding="utf-8")
        self.build()
        home = self.read("index.html")
        # One flat list of groups: no heading repeating the one link under it.
        self.assertIn('href="/help/radio/">Radio</a>', home)
        self.assertNotIn("Radio</h2>", home)
        self.assertNotIn("Start here</h2>", home)
        self.assertNotIn('href="/help/radio/playlists/"', home)
        radio = self.read("radio/index.html")
        self.assertIn("Radio</h2>", radio)
        self.assertIn('aria-current="page">Overview</a>', radio)
        self.assertIn('href="/help/radio/playlists/">Playlists</a>', radio)

    def test_nested_guide_image_is_copied_and_respects_preview_base(self) -> None:
        assets = self.docs / "assets"
        assets.mkdir()
        (assets / "screen.png").write_bytes(b"sample")
        path = self.docs / "start/welcome.md"
        with path.open("a", encoding="utf-8") as file:
            file.write("\n![Example](../assets/screen.png){ .help-screenshot }\n")
        self.build(base="/canary/help/", noindex=True)
        self.assertIn('src="/canary/help/assets/screen.png"', self.read("start/welcome/index.html"))
        self.assertEqual((self.out / "assets/screen.png").read_bytes(), b"sample")
        (assets / "screen.png").unlink()
        with self.assertRaisesRegex(build_help.BuildError, "missing help image"):
            self.build()

    def test_broken_internal_link_fails(self) -> None:
        (self.docs / "start/welcome.md").write_text(
            "# Welcome\n\nSee [gone](gone.md).\n", encoding="utf-8"
        )
        with self.assertRaisesRegex(build_help.BuildError, "missing guide start/gone.md"):
            self.build()

    def test_nav_entry_without_file_fails(self) -> None:
        (self.docs / "start/welcome.md").unlink()
        with self.assertRaisesRegex(build_help.BuildError, "do not exist"):
            self.build()

    def test_real_docs_build(self) -> None:
        pages = build_help.build(self.out)
        self.assertGreater(len(pages), 40)
        self.assertEqual(len({page.slug for page in pages}), len(pages))


if __name__ == "__main__":
    unittest.main()
