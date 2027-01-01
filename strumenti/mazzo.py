# Monta le 40 carte napoletane in public/mazzo.webp: 10 colonne (valori) per 4 righe (denari, coppe, spade, bastoni).
# Immagini di pubblico dominio: https://commons.wikimedia.org/wiki/Category:Naples_deck
# Uso: python3 strumenti/mazzo.py <cartella con 1d.jpg ... 10b.jpg>
import sys, os
from PIL import Image, ImageDraw
d = sys.argv[1]; W, H = 220, 364
r = Image.new('RGB', (W * 10, H * 4), 'white')
def senza_marchio(im, s, v):
    p = ImageDraw.Draw(im); w, h = im.size
    if v == 4 and s in 'dc': p.rectangle((w * .3, h * .36, w * .7, h * .6), fill='white')
    if v == 1 and s == 'd':
        # Via le scritte dall'asso: le due azzurre nel cerchio bianco e quella sull'anello giallo
        p.rectangle((120, 301, 214, 315), fill='white'); p.rectangle((156, 470, 180, 483), fill='white'); px = im.load()
        for y in range(428, 522):
            for x in range(50, 280):
                if ((x - 164.7) ** 2 + (y - 396) ** 2) ** .5 > 97.5 and ((x - 164.7) ** 2 + (y - 406.5) ** 2) ** .5 < 113.5: px[x, y] = (246, 206, 22)
    return im
for i, s in enumerate('dcsb'):
    for v in range(1, 11):
        im = senza_marchio(Image.open(f'{d}/{v}{s}.jpg').convert('RGB'), s, v).resize((W - 12, H - 16), Image.LANCZOS)
        r.paste(im, ((v - 1) * W + 6, i * H + 8))
        ImageDraw.Draw(r).rounded_rectangle(((v - 1) * W + 1, i * H + 1, v * W - 2, (i + 1) * H - 2), 14, outline=(150, 160, 170), width=2)
r.save(os.path.dirname(os.path.abspath(__file__)) + '/../public/mazzo.webp', quality=84, method=6)
