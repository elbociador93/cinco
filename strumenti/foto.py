# Trasforma le carte disegnate in public/carte.webp. Uso: python3 strumenti/foto.py
import subprocess, os
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
q = os.path.dirname(os.path.abspath(__file__))
h = subprocess.check_output(['node', q + '/carte.js'], text=True)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 2000, 'height': 1280}); g.set_content(h)
    Image.open(BytesIO(g.screenshot())).convert('RGB').save(q + '/../public/carte.webp', quality=82, method=6); b.close()
