import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")
        shutil.copyfile(ROOT / "README.md", self.root / "README.md")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img', page)
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css"', page)
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_harbour_profiles_are_crawlable_and_separate(self):
        build(self.root)
        site = self.root / "dist"
        sitemap = (site / "sitemap.xml").read_text()
        for key in ("mackay", "macdonald", "hfx451"):
            self.assertIn("/bridgeledger/bridges/" + key + "/", sitemap)
            page = (site / "bridges" / key / "index.html").read_text()
            if key == "hfx451":
                self.assertIn("Neither rating", page)
                self.assertIn("#page=113", page)
            else:
                self.assertIn("has no inspection rating", page)
                self.assertIn("halifaxharbourbridges.ca", page)
                self.assertNotIn("Finalised rating", page)

    def test_all_pages_use_the_project_mark(self):
        build(self.root)
        site = self.root / "dist"
        for page in site.rglob("index.html"):
            prefix = "../" * len(page.parent.relative_to(site).parts) or "./"
            self.assertIn(f'rel="icon" type="image/svg+xml" href="{prefix}span.svg"', page.read_text())
            self.assertTrue((page.parent / prefix / "span.svg").is_file())

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_requires_a_source_sentence_and_a_guide_note(self):
        (self.root / "README.md").write_text("# A tool")
        with self.assertRaisesRegex(ValueError, "README note"):
            metadata(self.root)
        self.edit(data_info={"mode": "local", "detail": ""})
        with self.assertRaisesRegex(ValueError, "homepage card"):
            metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
