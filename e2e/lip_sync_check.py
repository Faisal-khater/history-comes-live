"""Browser check: the anchor's lips move while he talks and close right after he stops,
for every outfit in the preview row. Run: python3 e2e/lip_sync_check.py [base_url]"""
import asyncio, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"

async def mouth_samples(page, n=50, gap=60):
    out = []
    for _ in range(n):
        v = await page.evaluate("() => parseFloat(getComputedStyle(document.querySelector('.anchor-face')).getPropertyValue('--mouth')) || 0")
        out.append(v)
        await page.wait_for_timeout(gap)
    return out

def check_talking(name, s):
    opens = sum(1 for a, b in zip(s, s[1:]) if a < 0.12 <= b)
    assert max(s) > 0.2, f"{name}: lips never open ({max(s):.2f})"
    assert max(s) <= 0.9, f"{name}: mouth opens too wide ({max(s):.2f})"
    assert opens >= 5, f"{name}: lips don't open and close like syllables ({opens} openings in 3s)"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        page = await (await b.new_context(viewport={"width": 1280, "height": 1800})).new_page()
        await page.goto(f"{BASE}/studio", wait_until="networkidle")
        await page.get_by_role("button", name="معاينة المذيع وهو يتكلم").click()
        await page.wait_for_timeout(500)
        options = page.get_by_test_id("outfit-option")
        count = max(1, await options.count())
        for i in range(count):
            if await options.count():
                await options.nth(i).click()
                await page.wait_for_timeout(400)
            name = f"outfit {i + 1}/{count}"
            check_talking(name, await mouth_samples(page))
            # Interrupt: stop him and the lips must close within ~0.4 s.
            await page.get_by_role("button", name="إيقاف المعاينة").click()
            await page.wait_for_timeout(400)
            after = await mouth_samples(page, n=5, gap=50)
            assert max(after) < 0.05, f"{name}: mouth stays open after interruption ({max(after):.2f})"
            print(f"PASS {name}")
            if i + 1 < count:
                await page.get_by_role("button", name="معاينة المذيع وهو يتكلم").click()
                await page.wait_for_timeout(300)
        await b.close()

asyncio.run(main())
