"""Exercise the published records explorer at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "bridgeledger")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/bridgeledger/")
                page.wait_for_function("document.querySelector('#edition').textContent.includes('UTC')")
                assert "Good" in page.locator("#finding").inner_text()
                assert "Fair" in page.locator("#finding").inner_text()
                assert page.locator(".scale .chosen").all_text_contents() == ["3", "2"]
                assert "#page=" in page.locator(".reading a").first.get_attribute("href")
                page.locator("#level").select_option("2")
                assert page.locator(".scale").first.locator("span").count() == 10
                page.locator("#level").select_option("1")
                page.screenshot(path=str(screenshots / "comparison.png"))
                page.locator("#search").fill("unlisted 00000")
                assert not page.locator(".comparison").count()
                assert page.locator("#csv").is_disabled()
                page.locator("#search").fill("Shad Bay")
                assert "HFX146" in page.locator("#structure").inner_text()
                page.locator("#search").press("Enter")
                assert page.locator("#structure").evaluate("el => el === document.activeElement")
                page.locator("#level").select_option("all")
                assert not page.locator(".comparison").count()
                assert "Choose an inspection type" in page.locator("#finding").inner_text()
                assert "#page=" in page.locator("#visits a").first.get_attribute("href")
                with page.expect_download() as capture:
                    page.locator("#csv").click()
                download = capture.value
                assert download.suggested_filename.endswith(".csv")
                assert len(Path(download.path()).read_text().splitlines()) >= 2
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.locator("#search").fill("mackay bridge")
                assert page.locator("#bridge").input_value() == "mackay"
                assert page.locator("#related button").count() == 3
                assert page.locator("#finding").inner_text().startswith("Halifax Harbour Bridges")
                assert page.locator("#csv").is_hidden() and page.locator("#type").is_hidden()
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mackay.png"), full_page=True)
                page.locator("#related button").filter(has_text="HFX451").click()
                assert "2022-12-13" in page.locator("#visits").inner_text()
                assert "Neither rating" in page.locator("#related").inner_text()
                page.locator("#related button").filter(has_text="HFX457").click()
                assert "2019-06-27" in page.locator("#visits").inner_text()
                page.locator("#search").fill("McKay Bridge")
                assert page.locator("#bridge").input_value() == "mackay"
                page.locator("#search").fill("macdonald bridge")
                assert "Angus L." in page.locator("#structure").inner_text()
                assert "Big Lift" in page.locator("#details").inner_text()
                assert page.locator("#visits tr").count() == 0
                page.locator("#scope").select_option("both")
                assert page.locator("#bridge option").count() == 0
                page.locator("a[href='?id=mackay']").first.click()
                assert page.locator("#bridge").input_value() == "mackay"
                page.locator("#permalink a").first.click()
                page.locator("#related button").first.wait_for()
                assert page.locator("#bridge").input_value() == "mackay"
                page.set_viewport_size({"width": 320, "height": 800})
                for route in ("", "bridges/", "bridges/ann002/", "bridges/mackay/"):
                    page.goto(f"http://127.0.0.1:{server.server_port}/bridgeledger/" + route)
                    assert page.locator('link[rel="icon"]').evaluate("el => el.href.endsWith('/bridgeledger/span.svg')")
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), route
                assert not errors, errors
                browser.close()
            print("Browser checks passed: source records, filters, CSV download and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
