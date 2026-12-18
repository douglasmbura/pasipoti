"""Render Pasipot's PNG icons, favicon.ico and og.png from scripts/brand/mark.mjs and og.html.
Run from the repo root: python3 scripts/brand/render-icons.py  (needs node, playwright and Pillow)."""
import asyncio, json, subprocess, io
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / 'public'

def svg(opts):
    js = f"import('./scripts/brand/mark.mjs').then(m => process.stdout.write(m.mark({json.dumps(opts)})))"
    return subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout

async def shot(page, markup, size, transparent=True):
    await page.set_viewport_size({'width': size, 'height': size})
    await page.set_content(f'<html><body style="margin:0;background:transparent">{markup.replace("<svg ", f"<svg width=\"{size}\" height=\"{size}\" ", 1)}</body></html>')
    return await page.screenshot(omit_background=transparent)

async def main():
    rounded, square, maskable = svg({}), svg({'rx': 0}), svg({'rx': 0, 'scale': 0.74})
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        (PUB / 'icon-192.png').write_bytes(await shot(pg, rounded, 192))
        (PUB / 'icon-512.png').write_bytes(await shot(pg, rounded, 512))
        (PUB / 'icon-maskable-512.png').write_bytes(await shot(pg, maskable, 512))
        (PUB / 'apple-touch-icon.png').write_bytes(await shot(pg, square, 180, False))
        ico = [Image.open(io.BytesIO(await shot(pg, rounded, s))) for s in (16, 32, 48)]
        ico[2].save(PUB / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
        og = await b.new_page(viewport={'width': 1200, 'height': 630})
        html = (ROOT / 'scripts/brand/og.html').read_text().replace('%MARK%', svg({'id': 'og'}).replace('<svg ', '<svg width="58" height="58" ', 1))
        tmp = ROOT / 'scripts/brand/.og-render.html'; tmp.write_text(html)
        await og.goto(tmp.as_uri()); await og.wait_for_timeout(300)
        await og.screenshot(path=str(PUB / 'og.png')); tmp.unlink()
        await b.close()
    print('icons and og.png written to public/')

asyncio.run(main())
