"""Rendert Pinterest-Pins aus pins.js (1000 x 1500).
Aufruf: render.py [id ...]
Ausgabe: ../../media/pinterest/<id>.png, meldet Pins mit Textueberlauf."""
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(W, '..', '..', 'media', 'pinterest'))
os.makedirs(OUT, exist_ok=True)
args = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1000, 'height': 1500}, device_scale_factor=1)
    pg.goto('file://' + W + '/pin.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    ids = pg.eval_on_selector_all('.pin', 'els => els.map(e => e.id)')
    if args: ids = [i for i in ids if i in args]
    over = []
    for i in ids:
        pg.locator('#' + i).screenshot(path=f'{OUT}/{i}.png')
        sh, ch = pg.evaluate(f"(()=>{{const e=document.getElementById('{i}');return [e.scrollHeight,e.clientHeight]}})()")
        if sh > ch: over.append(i)
    print('Pins:', len(ids), 'Ueberlauf:', over)
    b.close()
