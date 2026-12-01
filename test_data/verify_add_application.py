"""Verify the add-application flow: open import panel, import from a URL, save."""
import os
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3100"
OUT = os.path.join(os.path.dirname(__file__), "screenshots")

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()

    # 1. Open the form page and the import panel
    page.goto(BASE + "/applications/new")
    page.wait_for_load_state("networkidle")
    page.get_by_role("button", name="Import from link").click()
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT, "new-import-open-desktop.png"))
    print("import panel open:", page.get_by_label("Job link", exact=True).is_visible())

    # 2. Import from a real local URL: our own landing page (serves HTML)
    page.get_by_label("Job link", exact=True).fill(BASE + "/")
    page.get_by_role("button", name="Fetch job details").click()
    page.wait_for_timeout(3000)
    state = "imported" if page.locator("text=Imported —").count() else (
        "error" if page.locator("text=Couldn't open that page").count() else "unknown"
    )
    print("import result:", state)

    # 3. Fill the form manually and save
    page.get_by_label("Company").fill("TestCo Sdn Bhd")
    page.get_by_label("Job title").fill("Graduate Engineer")
    page.get_by_role("button", name="Save application").click()
    page.wait_for_timeout(1200)
    print("after save URL:", page.url)
    print("saved toast:", page.locator("text=Application saved").count() > 0)

    # 4. Confirm the new row is in the tracker
    page.goto(BASE + "/tracker")
    page.wait_for_load_state("networkidle")
    print("new row in tracker:", page.locator("text=TestCo Sdn Bhd").count() > 0)
    page.screenshot(path=os.path.join(OUT, "tracker-after-add-desktop.png"))

    # 5. Mobile: import toggle works at 390px too
    m = ctx.new_page()
    m.set_viewport_size({"width": 390, "height": 844})
    m.goto(BASE + "/applications/new")
    m.wait_for_load_state("networkidle")
    m.get_by_role("button", name="Import from link").click()
    m.wait_for_timeout(400)
    m.screenshot(path=os.path.join(OUT, "new-import-open-mobile.png"))
    print("mobile import open:", m.get_by_label("Job link", exact=True).is_visible())

    browser.close()
print("done")
