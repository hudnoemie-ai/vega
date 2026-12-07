"""Génère les icônes de Véga (SVG + PNG) : fond bleu nuit, V blanc, étoile lavande.
Usage : python3 scripts/make-icons.py  (nécessite playwright + chromium)"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(exist_ok=True)

V1 = "M12 18Q16 12 23 15Q44 34 51 62L49 66Q36 40 14 27Q9 23 12 18Z"
V2 = "M88 18Q84 12 77 15Q56 34 49 62L51 66Q64 40 86 27Q91 23 88 18Z"
STAR = "M50 57Q54.18 71.82 69 76Q54.18 80.18 50 95Q45.82 80.18 31 76Q45.82 71.82 50 57Z"


def svg(scale, rounded):
    # scale < 1 : logo plus petit (zone de sécurité des icônes « maskable »)
    rx = 'rx="22"' if rounded else ""
    t = (1 - scale) * 50
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">'
            f'<rect width="100" height="100" {rx} fill="#1D2B53"/>'
            f'<g transform="translate({t} {t}) scale({scale})"><path d="{V1}" fill="#fff"/><path d="{V2}" fill="#fff"/>'
            f'<path d="{STAR}" fill="#A99BD6"/></g></svg>')


(OUT / "icon.svg").write_text(svg(0.8, True), encoding="utf-8")

jobs = [("icon-192.png", 192, 0.8, False), ("icon-512.png", 512, 0.8, False),
        ("apple-touch-icon.png", 180, 0.8, False), ("icon-maskable-512.png", 512, 0.62, False)]

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, size, scale, rounded in jobs:
        pg = b.new_page(viewport={"width": size, "height": size})
        pg.set_content(f'<body style="margin:0">{svg(scale, rounded).replace("width=\"100\" height=\"100\"", f"width=\"{size}\" height=\"{size}\"")}</body>')
        pg.screenshot(path=str(OUT / name))
        pg.close()
    b.close()
print("ok", sorted(f.name for f in OUT.iterdir()))
