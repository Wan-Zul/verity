"""Screenshot every Verity page at 390px and 1440px and check for horizontal overflow."""
import os
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3100"
PAGES = ["/", "/login", "/signup", "/tailored", "/profile", "/tracker", "/applications/new", "/settings"]
OUT = os.path.join(os.path.dirname(__file__), "screenshots")
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height, label in [(390, 844, "mobile"), (1440, 900, "desktop")]:
        page = browser.new_page(viewport={"width": width, "height": height})
        for path in PAGES:
            page.goto(BASE + path)
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(300)
            overflow = page.evaluate(
                "document.documentElement.scrollWidth - document.documentElement.clientWidth"
            )
            name = path.strip("/").replace("?", "-").replace("/", "-") or "home"
            shot = os.path.join(OUT, f"{name}-{label}.png")
            page.screenshot(path=shot, full_page=True)
            status = "OVERFLOW" if overflow > 1 else "ok"
            print(f"{path} @ {label}: overflow {overflow}px -> {status}")
        page.close()
    browser.close()

print("done")
