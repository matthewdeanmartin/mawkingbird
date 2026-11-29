import json
from pathlib import Path
import tempfile
import unittest
from contextlib import ExitStack, redirect_stdout
from io import StringIO
from unittest.mock import patch

from backlog import load_catalogue, render_backlog


class BacklogTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'feature.md').write_text('# Feature', encoding='utf-8')
        self.item = dict(id='feature', title='<Feature>', area='Reading',
                         status='Unfinished', attention='Needs your decision',
                         summary='Working & useful', remaining='One gap',
                         reviewed='2026-11-29', verification='Source only',
                         documents=['feature.md'], evidence=[])

    def save(self, items):
        (self.root / 'backlog.json').write_text(
            json.dumps(dict(version=1, items=items)), encoding='utf-8')

    def test_rejects_duplicate_ids_and_missing_documents(self):
        self.save([self.item, self.item])
        with self.assertRaisesRegex(ValueError, 'duplicate'):
            load_catalogue(self.root)
        self.item['documents'] = ['missing.md']
        self.save([self.item])
        with self.assertRaisesRegex(ValueError, 'Missing or unsafe'):
            load_catalogue(self.root)

    def test_unknown_document_stays_visible_and_text_is_escaped(self):
        output = render_backlog([self.item], ['feature.md', 'new.md'], lambda p: p)
        self.assertIn('Documents awaiting classification', output)
        self.assertIn('href="new.md"', output)
        self.assertIn('&lt;Feature&gt;', output)
        self.assertNotIn('<Feature>', output)
        self.assertIn('<option selected>Needs your decision</option>', output)

    def test_shared_roadmap_can_support_multiple_features(self):
        other = {**self.item, 'id': 'feature-extra'}
        self.save([self.item, other])
        self.assertEqual(2, len(load_catalogue(self.root)))

    def test_current_catalogue_and_source_evidence(self):
        spec = Path(__file__).resolve().parent
        items = load_catalogue(spec)
        for item in items:
            for evidence in item['evidence']:
                # Sibling repos are optional on another contributor's machine.
                if not evidence.startswith('../../'):
                    self.assertTrue((spec / evidence).exists(), evidence)

    def test_build_includes_root_test_plans_and_labels_missing_history(self):
        import build
        spec = self.root / 'spec'
        plans = self.root / 'test_plans'
        spec.mkdir()
        plans.mkdir()
        (spec / 'feature.md').write_text(
            '# Feature\n[Retest](../test_plans/check.md)\n'
            '[Old source](../old-source.ts)', encoding='utf-8')
        (plans / 'check.md').write_text(
            '# Check\n[Plan](../spec/feature.md)', encoding='utf-8')
        (spec / 'backlog.json').write_text(
            json.dumps(dict(version=1, items=[self.item])), encoding='utf-8')
        for name in ('template.html', 'style.css', 'backlog.js'):
            (spec / name).write_text(
                (Path(__file__).parent / name).read_text(encoding='utf-8'), encoding='utf-8')
        with ExitStack() as stack:
            for name, value in dict(SPEC=spec, OUT=spec / '_site',
                                    TEST_PLANS=plans, WORKSPACE=self.root).items():
                stack.enter_context(patch.object(build, name, value))
            stack.enter_context(redirect_stdout(StringIO()))
            build.build()
        rendered = (spec / '_site/pages/feature.html').read_text(encoding='utf-8')
        self.assertIn('../test-plans/check.html', rendered)
        self.assertIn('../unavailable/', rendered)
        self.assertTrue((spec / '_site/test-plans/check.html').exists())
        self.assertIn('Permanent manual test plans',
                      (spec / '_site/test-plans.html').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()
