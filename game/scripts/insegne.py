# Texture dei cartelli e delle insegne (WebP in game/public/textures/insegne/), disegnate con font veri, sfumature,
# ombre, bordi, viti e occhielli al posto delle scritte su tinta unita. Nomi e marchi sono generici.
# Uso: python game/scripts/insegne.py   (rigenera tutti i file; richiede Pillow e i font di Windows)
import math, os, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'textures', 'insegne')
FD = 'C:/Windows/Fonts/'
_fc = {}
def font(name, size):
    k = (name, size)
    if k not in _fc:
        f = ImageFont.truetype(FD + name, size)
        if name == 'bahnschrift.ttf':
            try: f.set_variation_by_name('Bold')
            except Exception: pass
        _fc[k] = f
    return _fc[k]

def hexc(c, a=255):
    c = c.lstrip('#'); return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), a)

def canvas(w, h, bg=None):
    return Image.new('RGBA', (w, h), hexc(bg) if bg else (0, 0, 0, 0))

def vgrad(img, box, c0, c1):
    x0, y0, x1, y1 = box; d = ImageDraw.Draw(img); a, b = hexc(c0), hexc(c1)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1); d.line([(x0, y), (x1 - 1, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(4)))

def rrect(img, box, r, fill, outline=None, width=0):
    ImageDraw.Draw(img).rounded_rectangle(box, r, fill=hexc(fill) if fill else None, outline=hexc(outline) if outline else None, width=width)

def text_size(txt, f, sp=0):
    if not txt: return 0, 0
    w = sum(f.getlength(ch) for ch in txt) + sp * (len(txt) - 1)
    b = f.getbbox(txt); return w, b[3] - b[1]

def draw_text(img, xy, txt, f, fill, sp=0, anchor='mm', shadow=None, stroke=0, stroke_fill=None, maxw=None):
    """scritta con spaziatura, ombra portata (dx, dy, blur, colore) e contorno; anchor 'mm' centro, 'lm' sinistra"""
    if maxw:
        w, _ = text_size(txt, f, sp)
        while w > maxw and f.size > 8: f = ImageFont.truetype(f.path, f.size - 2); w, _ = text_size(txt, f, sp)
    w, _ = text_size(txt, f, sp); x, y = xy
    if anchor[0] == 'm': x -= w / 2
    elif anchor[0] == 'r': x -= w
    def put(layer, col, off=(0, 0)):
        d = ImageDraw.Draw(layer); cx = x + off[0]
        for ch in txt:
            d.text((cx, y + off[1]), ch, font=f, fill=col, anchor='lm', stroke_width=stroke, stroke_fill=stroke_fill)
            cx += f.getlength(ch) + sp
    if shadow:
        dx, dy, blur, col = shadow; L = Image.new('RGBA', img.size, (0, 0, 0, 0)); put(L, hexc(col[0], col[1]) if isinstance(col, tuple) else hexc(col, 150), (dx, dy))
        if blur: L = L.filter(ImageFilter.GaussianBlur(blur))
        img.alpha_composite(L)
    put(img, hexc(fill) if isinstance(fill, str) else fill)
    return w

def grain(img, amt=10, seed=1):
    rnd = random.Random(seed); w, h = img.size
    n = Image.effect_noise((w, h), amt).convert('L').point(lambda v: 128 + (v - 128) // 2)
    a = img.split()[3]
    rgb = img.convert('RGB'); rgb = ImageChops.add(rgb, Image.merge('RGB', (n, n, n)), scale=1.0, offset=-128)
    out = rgb.convert('RGBA'); out.putalpha(a); return out

def sheen(img, strength=40, angle=-0.35):
    """riflesso diagonale chiaro (vinile, lamiera verniciata)"""
    w, h = img.size; L = Image.new('L', (w, h), 0); d = ImageDraw.Draw(L)
    for i in range(0, w + h, 2):
        t = i / (w + h); v = int(strength * max(0, 1 - abs(t - 0.32) * 4))
        d.line([(i, 0), (i - h * 1.4, h)], fill=v, width=3)
    L = L.filter(ImageFilter.GaussianBlur(18))
    white = Image.new('RGBA', (w, h), (255, 255, 255, 0)); white.putalpha(ImageChops.multiply(L, img.split()[3]))
    img.alpha_composite(white); return img

def frame(img, col='#9aa0a6', width=8, r=0, inner=None):
    w, h = img.size; d = ImageDraw.Draw(img)
    d.rounded_rectangle([width // 2, width // 2, w - 1 - width // 2, h - 1 - width // 2], r, outline=hexc(col), width=width)
    if inner: d.rounded_rectangle([width + 4, width + 4, w - width - 5, h - width - 5], max(0, r - 6), outline=hexc(inner), width=2)

def screws(img, inset=18, r=6):
    w, h = img.size; d = ImageDraw.Draw(img)
    for x, y in [(inset, inset), (w - inset, inset), (inset, h - inset), (w - inset, h - inset)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(196, 200, 204, 255), outline=(110, 114, 118, 255), width=2)
        d.line([(x - r + 2, y - r + 2), (x + r - 2, y + r - 2)], fill=(120, 124, 128, 255), width=2)

def eyelets(img, n=4, inset=22, r=9):
    w, h = img.size; d = ImageDraw.Draw(img)
    xs = [inset + (w - 2 * inset) * i / (n - 1) for i in range(n)]
    for y in (inset, h - inset):
        for x in xs:
            d.ellipse([x - r, y - r, x + r, y + r], fill=(205, 208, 210, 255), outline=(120, 120, 120, 255), width=2)
            d.ellipse([x - r / 2, y - r / 2, x + r / 2, y + r / 2], fill=(60, 60, 60, 255))

def wrinkles(img, seed=3, n=5, strength=26):
    """pieghe morbide del telo in PVC"""
    rnd = random.Random(seed); w, h = img.size; L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    for _ in range(n):
        x = rnd.uniform(0, w); dx = rnd.uniform(-0.3, 0.3) * h; c = rnd.choice([(255, 255, 255), (0, 0, 0)])
        d.line([(x, 0), (x + dx, h)], fill=c + (strength,), width=rnd.randint(10, 28))
    L = L.filter(ImageFilter.GaussianBlur(14)); L.putalpha(ImageChops.multiply(L.split()[3], img.split()[3])); img.alpha_composite(L); return img

def emboss_letters(img, xy, txt, f, face, side, depth=6, sp=0, anchor='mm', glow=None):
    """lettere scatolate: spessore scuro sfalsato verso il basso, faccia chiara, eventuale alone"""
    if glow:
        L = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw_text(L, xy, txt, f, glow, sp, anchor); L = L.filter(ImageFilter.GaussianBlur(10)); img.alpha_composite(L)
    for k in range(depth, 0, -1): draw_text(img, (xy[0] + k * 0.4, xy[1] + k), txt, f, side, sp, anchor)
    draw_text(img, xy, txt, f, face, sp, anchor)

def shield(d, cx, cy, s, col, width=7):
    pts = []
    for t in range(0, 41):
        u = t / 40
        if u < 0.5: pts.append((cx - 40 * s + 80 * s * u * 2, cy - 48 * s))
    path = [(cx - 40 * s, cy - 48 * s), (cx + 40 * s, cy - 48 * s), (cx + 40 * s, cy + 6 * s)]
    for i in range(1, 11): a = i / 10; path.append((cx + 40 * s * (1 - a), cy + 6 * s + 50 * s * math.sin(a * math.pi / 2)))
    for i in range(1, 11): a = i / 10; path.append((cx - 40 * s * a, cy + 56 * s - 50 * s * (1 - math.cos(a * math.pi / 2))))
    path.append((cx - 40 * s, cy - 48 * s))
    d.line(path, fill=hexc(col), width=int(width * s), joint='curve')
    d.line([(cx - 20 * s, cy + 30 * s), (cx, cy - 30 * s), (cx + 20 * s, cy + 30 * s)], fill=hexc(col), width=int(8 * s), joint='curve')
    d.line([(cx - 11 * s, cy + 8 * s), (cx + 11 * s, cy + 8 * s)], fill=hexc(col), width=int(8 * s))

def roundel_mark(d, cx, cy, r, ring='#8d9297', dot='#c8202c'):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=hexc(ring), width=max(3, int(r * 0.22)))
    d.ellipse([cx - r * 0.52, cy - r * 0.52, cx + r * 0.52, cy + r * 0.52], fill=hexc(dot))

def arrow(d, x, y, s, col, left=True):
    k = -1 if left else 1
    d.polygon([(x + k * 0, y), (x - k * 60 * s, y - 34 * s), (x - k * 60 * s, y - 14 * s), (x - k * 110 * s, y - 14 * s), (x - k * 110 * s, y + 14 * s), (x - k * 60 * s, y + 14 * s), (x - k * 60 * s, y + 34 * s)], fill=hexc(col))

S = {}
def sign(name):
    def deco(fn): S[name] = fn; return fn
    return deco

# ================================================================ supermercato discount (distributore.js)
BLUE = '#1d4fa8'
@sign('sup_striscione')
def _():
    w, h = 1024, 360; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#2458b8', '#173f8c')
    d = ImageDraw.Draw(im)
    for k in range(10):  # onde chiare
        pts = [(x, 30 + k * 34 + math.sin(x / 70 + k) * 16) for x in range(0, w + 8, 8)]; d.line(pts, fill=(120, 170, 235, 70), width=4)
    d.rectangle([0, 0, w, 14], fill=(240, 240, 236, 255)); d.rectangle([0, h - 14, w, h], fill=(240, 240, 236, 255))
    draw_text(im, (w / 2, 120), 'PREZZI BASSI', font('ariblk.ttf', 112), '#ffffff', sp=2, shadow=(5, 6, 4, ('#0a1f4a', 200)), maxw=w - 80)
    # nastro giallo inclinato con "SEMPRE"
    rib = canvas(560, 96); vgrad(rib, (0, 0, 560, 96), '#ffd84a', '#f2b81a')
    draw_text(rib, (280, 50), 'SEMPRE', font('ariblk.ttf', 70), '#c8202c', sp=6, shadow=(3, 3, 2, ('#7a4a00', 120)))
    rib = rib.rotate(4, expand=True, resample=Image.BICUBIC); im.alpha_composite(rib, (int(w / 2 - rib.width / 2), 196))
    draw_text(im, (w / 2, 322), 'ogni giorno, su oltre 1000 prodotti', font('ariali.ttf', 28), '#dfe8f8')
    eyelets(im, 5); wrinkles(im, 4); return grain(im, 8)

@sign('sup_entrata')
def _():
    w, h = 1024, 192; im = canvas(w, h); rrect(im, (0, 0, w - 1, h - 1), 22, '#f4d03a'); vgrad(im, (10, 10, w - 10, h // 2), '#f8dc52', '#f4d03a')
    rrect(im, (10, 10, w - 11, h - 11), 16, None, BLUE, 8)
    d = ImageDraw.Draw(im); arrow(d, 60, 96, 1.15, BLUE, left=True)
    draw_text(im, (600, 82), 'ENTRATA', font('bahnschrift.ttf', 118), BLUE, sp=8, anchor='mm', shadow=(2, 3, 1, ('#7a6000', 110)))
    draw_text(im, (600, 160), 'orario continuato  8.00 - 20.00', font('arial.ttf', 26), '#173f8c')
    screws(im, 26, 7); sheen(im, 50); return grain(im, 6)

@sign('sup_totem')
def _():
    w, h = 256, 2240; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#2458b8', '#163b84')
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 18, h], fill=(240, 240, 236, 255)); d.rectangle([w - 18, 0, w, h], fill=(240, 240, 236, 255))
    d.ellipse([48, 40, 208, 200], fill=(255, 216, 74, 255)); draw_text(im, (128, 118), '%', font('ariblk.ttf', 110), '#c8202c')
    t = canvas(1900, 220); draw_text(t, (950, 110), 'SUPERMERCATO', font('ariblk.ttf', 180), '#ffffff', sp=14, shadow=(6, 6, 4, ('#0a1f4a', 200)), maxw=1880)
    t = t.rotate(90, expand=True); im.alpha_composite(t, (int(w / 2 - t.width / 2), 280))
    return sheen(grain(im, 6), 40)

# ================================================================ distributore, bar, officina, negozi (distributore.js)
RED = '#c8202c'
@sign('ds_roundel')
def _():
    w = 512; im = canvas(w, w); d = ImageDraw.Draw(im)
    d.ellipse([4, 4, w - 4, w - 4], fill=hexc('#b81a24')); d.ellipse([22, 22, w - 22, w - 22], fill=hexc(RED))
    d.ellipse([60, 60, w - 60, w - 60], fill=(255, 255, 255, 255)); d.ellipse([86, 86, w - 86, w - 86], fill=hexc(RED))
    d.rectangle([40, 206, w - 40, 306], fill=(255, 255, 255, 255))
    draw_text(im, (w / 2, 258), 'CARBURANTI', font('ariblk.ttf', 64), RED, sp=3, maxw=400)
    return sheen(grain(im, 5), 55)

def fascia_bar(name, txt, w, h, size):
    @sign(name)
    def _():
        im = canvas(w, h, '#f4f4f0'); vgrad(im, (0, 0, w, h), '#fbfbf8', '#e9e9e4')
        d = ImageDraw.Draw(im); d.rectangle([0, h - 12, w, h], fill=hexc(RED)); d.rectangle([0, 0, w, 6], fill=hexc('#d8d8d2'))
        cup = 50; cx = w / 2 - text_size(txt, font('FRADM.TTF', size), 6)[0] / 2 - 70
        d.rounded_rectangle([cx - 30, h / 2 - 26, cx + 22, h / 2 + 22], 8, fill=hexc(RED)); d.arc([cx + 10, h / 2 - 16, cx + 40, h / 2 + 10], -90, 90, fill=hexc(RED), width=7)
        for k in range(3): d.arc([cx - 22 + k * 14, h / 2 - 58, cx - 4 + k * 14, h / 2 - 30], 200, 340, fill=hexc('#9a9a96'), width=4)
        draw_text(im, (w / 2 + 30, h / 2 - 4), txt, font('FRADM.TTF', size), RED, sp=6, shadow=(2, 2, 1, ('#000000', 60)), maxw=w - 200)
        return sheen(grain(im, 5), 30)
fascia_bar('ds_bar', 'BAR', 1024, 136, 104)
fascia_bar('ds_caffetteria', 'CAFFETTERIA', 1280, 120, 92)
fascia_bar('ds_bar_caffetteria', 'BAR  CAFFETTERIA', 1280, 104, 80)

@sign('ds_officina')
def _():
    w, h = 1024, 168; im = canvas(w, h, '#f4f4f0'); vgrad(im, (0, 0, w, h), '#fbfbf8', '#e6e6e0')
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 150, h], fill=hexc(RED))
    # chiave inglese stilizzata
    d.line([(36, 126), (110, 44)], fill=(255, 255, 255, 255), width=18); d.ellipse([92, 22, 136, 66], fill=(255, 255, 255, 255)); d.ellipse([104, 30, 124, 50], fill=hexc(RED))
    draw_text(im, (590, 76), 'OFFICINA', font('bahnschrift.ttf', 112), RED, sp=10, shadow=(2, 2, 1, ('#000000', 60)))
    draw_text(im, (590, 146), 'meccanica  ·  gomme  ·  revisioni', font('arial.ttf', 26), '#555a5e')
    frame(im, '#c9cbcc', 6); return sheen(grain(im, 5), 30)

@sign('ds_vbar')
def _():
    w, h = 256, 326; im = canvas(w, h, '#f4f4f0'); vgrad(im, (0, 0, w, h), '#ffffff', '#e8e8e3')
    d = ImageDraw.Draw(im); d.rectangle([0, 0, w, 40], fill=hexc(RED)); d.rectangle([0, h - 40, w, h], fill=hexc(RED))
    d.rounded_rectangle([88, 96, 152, 160], 10, fill=hexc(RED)); d.arc([138, 108, 176, 144], -90, 90, fill=hexc(RED), width=8)
    draw_text(im, (128, 226), 'BAR', font('FRADM.TTF', 96), RED, sp=8); return sheen(grain(im, 5), 40)

def plain_shop(name, txt, w, h, bg, fg, fnt, size, sub=None):
    @sign(name)
    def _():
        im = canvas(w, h, bg); c = hexc(bg); vgrad(im, (0, 0, w, h), '#%02x%02x%02x' % tuple(min(255, v + 14) for v in c[:3]), bg)
        draw_text(im, (w / 2, h / 2 - (8 if sub else 0)), txt, font(fnt, size), fg, sp=4, shadow=(2, 2, 1, ('#000000', 70)), maxw=w - 60)
        if sub: draw_text(im, (w / 2, h - 16), sub, font('arial.ttf', 18), fg)
        frame(im, '#8a8a86', 5); return sheen(grain(im, 5), 28)
plain_shop('ds_caminetti', 'CAMINETTI & STUFE', 1400, 100, '#f7f7f4', '#3a2a22', 'GILB____.TTF', 66, 'esposizione · installazione · assistenza')
plain_shop('ds_arredamenti', 'ARREDAMENTI', 1280, 100, '#4a2a22', '#f0e6d8', 'georgiab.ttf', 64)

# ================================================================ concessionaria (concessionaria.js)
NAVY = '#1c2b4e'
@sign('cd_fascia_blu')
def _():
    w, h = 2048, 256; im = canvas(w, h); d = ImageDraw.Draw(im)
    f = font('GILB____.TTF', 150); tw, _ = text_size('AUTOMOBILI', f, 22); x0 = (w - (220 + tw)) / 2
    shield(d, x0 + 90, 128, 2.0, '#f4f5f6'); emboss_letters(im, (x0 + 220, 132), 'AUTOMOBILI', f, '#f6f7f8', '#9aa3b0', 5, 22, 'lm')
    return im

@sign('cd_fascia_bianca')
def _():
    w, h = 2048, 256; im = canvas(w, h); d = ImageDraw.Draw(im)
    f = font('GILB____.TTF', 140); tw, _ = text_size('ASSISTENZA', f, 14); x0 = (w - (200 + tw)) / 2
    roundel_mark(d, x0 + 80, 128, 80); emboss_letters(im, (x0 + 200, 132), 'ASSISTENZA', f, RED, '#7a1218', 5, 14, 'lm')
    return im

@sign('cd_parete')
def _():
    w = 1024; im = canvas(w, w); d = ImageDraw.Draw(im); shield(d, 512, 420, 5.2, '#f4f5f6', 6)
    emboss_letters(im, (512, 880), 'AUTOMOBILI', font('GILB____.TTF', 120), '#f4f5f6', '#7d8796', 4, 16)
    return im

@sign('cd_orari')
def _():
    w, h = 512, 640; im = canvas(w, h); draw_text(im, (w / 2, 80), 'ORARI', font('GILB____.TTF', 72), '#f4f5f6', sp=8)
    d = ImageDraw.Draw(im); d.line([(96, 130), (w - 96, 130)], fill=(244, 245, 246, 255), width=4)
    rows = [('lunedì - venerdì', ''), ('8.30 - 12.30', ''), ('14.30 - 19.00', ''), ('', ''), ('sabato', ''), ('9.00 - 12.30', ''), ('', ''), ('domenica chiuso', '')]
    for i, (t, _) in enumerate(rows): draw_text(im, (w / 2, 190 + i * 52), t, font('arial.ttf' if i % 3 else 'arialbd.ttf', 36), '#f4f5f6')
    return im

def rollup(name, k):
    @sign(name)
    def _():
        w, h = 512, 1200; im = canvas(w, h)
        if k == 0:
            vgrad(im, (0, 0, w, h), '#25386a', NAVY); d = ImageDraw.Draw(im); shield(d, w / 2, 230, 2.4, '#f4f5f6')
            draw_text(im, (w / 2, 520), 'NUOVI', font('GILB____.TTF', 96), '#ffffff', sp=6); draw_text(im, (w / 2, 620), 'MODELLI', font('GILB____.TTF', 96), '#ffffff', sp=6)
            draw_text(im, (w / 2, 730), 'vieni a provarli', font('ariali.ttf', 44), '#cfd6e4')
            d.rectangle([0, h - 110, w, h], fill=hexc(RED)); draw_text(im, (w / 2, h - 56), 'PROVA SU STRADA', font('arialbd.ttf', 40), '#ffffff', sp=3)
        else:
            vgrad(im, (0, 0, w, h), '#ffffff', '#e6e8ea'); d = ImageDraw.Draw(im)
            draw_text(im, (w / 2, 300), 'TASSO', font('GILB____.TTF', 96), RED, sp=8)
            draw_text(im, (w / 2, 520), '0%', font('ariblk.ttf', 300), RED, shadow=(6, 6, 4, ('#000000', 60)), maxw=w - 70)
            draw_text(im, (w / 2, 760), 'finanziamenti', font('arial.ttf', 48), NAVY); draw_text(im, (w / 2, 820), 'su tutta la gamma', font('arial.ttf', 48), NAVY)
            draw_text(im, (w / 2, 1000), 'TAN 0% TAEG 3,9% · salvo approvazione', font('arial.ttf', 20), '#6a6e74')
            d.rectangle([0, h - 110, w, h], fill=hexc(NAVY))
        return grain(im, 5)
rollup('cd_rollup_0', 0); rollup('cd_rollup_1', 1)

@sign('cd_officina')
def _():
    w, h = 1024, 192; im = canvas(w, h); emboss_letters(im, (w / 2, 98), 'OFFICINA', font('GILB____.TTF', 132), '#f6f7f8', '#8c95a3', 5, 16); return im

def plaque(name, txt, bg, fg, w=512, h=192):
    @sign(name)
    def _():
        im = canvas(w, h); rrect(im, (0, 0, w - 1, h - 1), 14, bg); vgrad(im, (6, 6, w - 6, h // 2), '#%02x%02x%02x' % tuple(min(255, v + 24) for v in hexc(bg)[:3]), bg)
        rrect(im, (0, 0, w - 1, h - 1), 14, None, '#b9bec3', 6)
        draw_text(im, (w / 2, h / 2), txt, font('bahnschrift.ttf', 64), fg, sp=4, maxw=w - 70); screws(im, 20, 6); return sheen(grain(im, 4), 45)
plaque('cd_targa_accettazione', 'ACCETTAZIONE', '#1d3f8a', '#f4f5f6')
plaque('cd_targa_officina', 'OFFICINA', '#1d3f8a', '#f4f5f6')

@sign('cd_usato')
def _():
    w, h = 512, 720; im = canvas(w, h, '#f6f6f4'); vgrad(im, (0, 0, w, h), '#ffffff', '#e7e8e8'); d = ImageDraw.Draw(im)
    roundel_mark(d, w / 2, 240, 140, '#8d9297', RED)
    draw_text(im, (w / 2, 500), 'USATO', font('GILB____.TTF', 140), RED, sp=8, shadow=(3, 3, 2, ('#000000', 50)), maxw=w - 60)
    draw_text(im, (w / 2, 600), 'garantito 24 mesi', font('arial.ttf', 40), '#6a7076')
    d.rectangle([0, h - 40, w, h], fill=hexc('#b7bbbf')); return sheen(grain(im, 5), 50)

@sign('cd_autocentro')
def _():
    w, h = 1024, 840; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#44484d', '#2e3135')
    frame(im, '#5a5e63', 20, 0, '#6c7075'); d = ImageDraw.Draw(im)
    d.polygon([(512, 100), (662, 400), (594, 400), (512, 236), (430, 400), (362, 400)], fill=hexc('#d0202c')); d.rectangle([428, 300, 596, 336], fill=hexc('#d0202c'))
    draw_text(im, (w / 2, 560), 'Autocentro', font('GILB____.TTF', 170), '#f4f5f6', shadow=(4, 4, 3, ('#000000', 160)))
    draw_text(im, (w / 2, 690), 'VENDITA  ·  ASSISTENZA  ·  RICAMBI', font('arial.ttf', 42), '#b9bec3', sp=4)
    return sheen(grain(im, 6), 45)

@sign('cd_stele')
def _():
    w, h = 512, 1280; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#24375f', NAVY); d = ImageDraw.Draw(im)
    shield(d, w / 2, 180, 2.2, '#f4f5f6')
    t = canvas(880, 200); draw_text(t, (440, 100), 'AUTOMOBILI', font('GILB____.TTF', 130), '#f4f5f6', sp=16, maxw=860); t = t.rotate(90, expand=True)
    im.alpha_composite(t, (int(w / 2 - t.width / 2), 350)); d.rectangle([0, h - 30, w, h], fill=hexc('#9aa0a6'))
    return sheen(grain(im, 5), 40)

@sign('cd_striscione_officina')
def _():
    w, h = 2048, 512; im = canvas(w, h, '#f6f6f4'); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, 56], fill=hexc('#1d3f8a')); d.rectangle([0, h - 56, w, h], fill=hexc('#1d3f8a'))
    draw_text(im, (120, 260), 'OFFICINA', font('ariblk.ttf', 230), '#1d3f8a', anchor='lm', sp=6)
    d.polygon([(1400, 190), (1760, 190), (1760, 110), (1960, 256), (1760, 402), (1760, 322), (1400, 322)], fill=hexc(RED))
    draw_text(im, (1060, 430), 'accettazione e ritiro vetture: lun - sab', font('arial.ttf', 34), '#555a5e')
    eyelets(im, 6, 26, 12); wrinkles(im, 9, 6, 30); return grain(im, 6)

@sign('cd_passo')
def _():
    w, h = 512, 768; im = canvas(w, h, '#f6f6f4'); frame(im, '#222222', 12); d = ImageDraw.Draw(im)
    d.ellipse([84, 60, 428, 404], fill=hexc(RED)); d.ellipse([124, 100, 388, 364], fill=hexc('#1d4f9a')); d.line([(160, 136), (352, 328)], fill=hexc(RED), width=40)
    draw_text(im, (w / 2, 500), 'PASSO', font('arialbd.ttf', 76), '#222222'); draw_text(im, (w / 2, 584), 'CARRABILE', font('arialbd.ttf', 72), '#222222')
    draw_text(im, (w / 2, 680), 'aut. n. 137 - Comune', font('arial.ttf', 34), '#333333'); screws(im, 30, 8); return sheen(grain(im, 5), 40)

@sign('cd_stop')
def _():
    w = 512; im = canvas(w, w); d = ImageDraw.Draw(im)
    oc = lambda r: [(w / 2 + r * math.cos(math.pi / 8 + k * math.pi / 4), w / 2 + r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
    d.polygon(oc(250), fill=(240, 240, 240, 255)); d.polygon(oc(232), fill=hexc('#c41e24'))
    draw_text(im, (w / 2, w / 2 + 4), 'STOP', font('arialbd.ttf', 150), '#ffffff', sp=4); return sheen(grain(im, 4), 45)

@sign('cd_accettazione')
def _():
    w, h = 1024, 256; im = canvas(w, h)
    draw_text(im, (w / 2, 84), 'ACCETTAZIONE', font('bahnschrift.ttf', 96), '#3a3f45', sp=10)
    draw_text(im, (w / 2, 186), 'OFFICINA', font('bahnschrift.ttf', 96), '#3a3f45', sp=10); return im

@sign('cd_marchio_blu')
def _():
    w = 256; im = canvas(w, w); rrect(im, (0, 0, w - 1, w - 1), 18, '#1d3f8a'); d = ImageDraw.Draw(im); shield(d, w / 2, w / 2 - 6, 1.6, '#f4f5f6')
    return sheen(grain(im, 4), 50)

@sign('cd_marchio_bianco')
def _():
    w = 256; im = canvas(w, w); rrect(im, (0, 0, w - 1, w - 1), 18, '#f4f5f6'); d = ImageDraw.Draw(im); roundel_mark(d, w / 2, w / 2, 70); return sheen(grain(im, 4), 40)

# ================================================================ condominio (condominio.js)
@sign('co_civico')
def _():
    w = 256; im = canvas(w, w); rrect(im, (0, 0, w - 1, w - 1), 22, '#2a5a9a'); rrect(im, (14, 14, w - 15, w - 15), 14, None, '#f4f4f2', 6)
    draw_text(im, (w / 2, w / 2 + 6), '12', font('arialbd.ttf', 130), '#f4f4f2'); return sheen(grain(im, 4), 40)

@sign('co_cassette')
def _():
    w = 512; im = canvas(w, w, '#4a4f55'); d = ImageDraw.Draw(im)
    names = ['ROSSI', 'BIANCHI', 'FAVARO', 'ZANON', 'BORTOLAN', 'MENEGHETTI', 'COSTA', 'DAL BELLO', 'PELLIZZARI', 'GOBBO', 'SARTORI', 'TONIOLO']
    for r in range(4):
        for c in range(3):
            x, y = 16 + c * 164, 16 + r * 122; vgrad(im, (x, y, x + 150, y + 110), '#6a7077', '#545a60')
            d.rectangle([x + 20, y + 14, x + 130, y + 24], fill=(28, 30, 32, 255)); d.rectangle([x + 30, y + 46, x + 120, y + 70], fill=(236, 236, 232, 255))
            draw_text(im, (x + 75, y + 58), names[r * 3 + c], font('arial.ttf', 15), '#333333', maxw=86); d.ellipse([x + 66, y + 82, x + 84, y + 100], fill=(190, 192, 194, 255))
    return grain(im, 5)

@sign('co_citofono')
def _():
    w, h = 192, 512; im = canvas(w, h); rrect(im, (0, 0, w - 1, h - 1), 10, '#b9bdc0'); vgrad(im, (4, 4, w - 4, h - 4), '#cfd3d6', '#a9adb0'); d = ImageDraw.Draw(im)
    d.rounded_rectangle([36, 24, 156, 112], 8, fill=(28, 30, 32, 255)); d.ellipse([84, 52, 108, 76], fill=(60, 70, 90, 255))
    for i in range(10): y = 132 + i * 36; d.rectangle([28, y, 132, y + 26], fill=(240, 240, 236, 255)); d.ellipse([144, y + 2, 166, y + 24], fill=(140, 144, 148, 255), outline=(90, 94, 98, 255))
    for i in range(6): d.line([(60 + i * 12, 486), (60 + i * 12, 500)], fill=(60, 62, 64, 255), width=4)
    return sheen(grain(im, 4), 50)

def wheelchair(d, cx, cy, s, col):
    d.ellipse([cx - 12 * s, cy - 58 * s, cx + 12 * s, cy - 34 * s], fill=col)
    d.line([(cx - 4 * s, cy - 26 * s), (cx - 4 * s, cy + 12 * s), (cx + 30 * s, cy + 12 * s), (cx + 44 * s, cy + 44 * s)], fill=col, width=int(11 * s), joint='curve')
    d.arc([cx - 46 * s, cy - 10 * s, cx + 26 * s, cy + 62 * s], 40, 300, fill=col, width=int(10 * s))
@sign('co_disabili_terra')
def _():
    w = 256; im = canvas(w, w); d = ImageDraw.Draw(im); wheelchair(d, 128, 128, 1.9, (246, 246, 244, 235)); return im
@sign('co_disabili')
def _():
    w = 256; im = canvas(w, w); rrect(im, (0, 0, w - 1, w - 1), 12, '#1d4f9a'); rrect(im, (8, 8, w - 9, w - 9), 8, None, '#f4f4f2', 4)
    d = ImageDraw.Draw(im); wheelchair(d, 128, 128, 1.6, (246, 246, 244, 255)); return sheen(grain(im, 4), 45)

# ================================================================ centro commerciale e capannone (marconimall.js)
@sign('mm_discount')
def _():
    w, h = 2048, 688; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#d6e434', '#c3d224'); d = ImageDraw.Draw(im)
    d.ellipse([364, 64, 1684, 604], fill=hexc('#1d4f9a')); d.ellipse([400, 112, 1648, 588], fill=(255, 255, 255, 255))
    draw_text(im, (w / 2, 310), 'Discount', font('arialbi.ttf', 290), '#2f9a3a', shadow=(6, 7, 4, ('#1a4a20', 120)))
    draw_text(im, (w / 2, 480), 'qualità di casa', font('ariali.ttf', 76), '#1d4f9a')
    return sheen(grain(im, 5), 40)

def poster(name, k):
    @sign(name)
    def _():
        w, h = 512, 640; im = canvas(w, h, '#d8202a' if k else '#f2c21a'); vgrad(im, (0, 0, w, h), '#e42a33' if k else '#ffd23a', '#c41a24' if k else '#eab214')
        fg = '#ffffff' if k else '#c8202c'; draw_text(im, (w / 2, 110), 'OFFERTE' if k else 'SCONTI', font('ariblk.ttf', 96), fg, maxw=w - 60)
        draw_text(im, (w / 2, 330), '-30%' if k else '-50%', font('ariblk.ttf', 200), fg, shadow=(6, 6, 3, ('#000000', 70)), maxw=w - 60)
        draw_text(im, (w / 2, 520), 'fino a domenica', font('arialbd.ttf', 50), fg); draw_text(im, (w / 2, 590), 'su prodotti selezionati', font('arial.ttf', 30), fg)
        return grain(im, 5)
poster('mm_poster0', 0); poster('mm_poster1', 1)

@sign('mm_ingresso')
def _():
    w, h = 1024, 142; im = canvas(w, h, '#1f2a33'); vgrad(im, (0, 0, w, h), '#2a3742', '#1a242c')
    d = ImageDraw.Draw(im); arrow(d, 970, 71, 0.8, '#f0a51e', left=False)
    draw_text(im, (480, 72), 'INGRESSO', font('bahnschrift.ttf', 96), '#f2f2ee', sp=14); frame(im, '#6a747c', 6); return sheen(grain(im, 4), 35)

@sign('mm_moda')
def _():
    w, h = 1024, 127; im = canvas(w, h); emboss_letters(im, (w / 2, 62), 'MODA', font('GILB____.TTF', 116), '#f5ae2a', '#8a5a0a', 6, 26, glow='#ffd27a'); return im
@sign('mm_moda_sub')
def _():
    w, h = 1024, 42; im = canvas(w, h); draw_text(im, (w / 2, 21), 'abbigliamento  ·  casa  ·  bambini', font('arial.ttf', 32), '#ececec', sp=2); return im
@sign('mm_supermercato')
def _():
    w, h = 2048, 345; im = canvas(w, h); emboss_letters(im, (w / 2, 172), 'Supermercato', font('arialbi.ttf', 300), '#34a84e', '#1c5a2a', 9, 0); return im
@sign('mm_difontaniva')
def _():
    w, h = 1024, 112; im = canvas(w, h); emboss_letters(im, (w / 2, 56), 'DI FONTANIVA', font('GILB____.TTF', 100), '#f07424', '#8a3a0a', 5, 10); return im
@sign('mm_calzature')
def _():
    w, h = 1024, 128; im = canvas(w, h); emboss_letters(im, (w / 2, 64), 'Calzature', font('georgiab.ttf', 116), RED, '#6a0e14', 5, 2); return im
@sign('mm_orari')
def _():
    w, h = 512, 465; im = canvas(w, h, '#f4f4f0'); vgrad(im, (0, 0, w, h), '#ffffff', '#e8e8e4'); frame(im, '#9a9ea2', 8)
    draw_text(im, (w / 2, 64), 'ORARI', font('GILB____.TTF', 70), '#2a2a2a', sp=6); d = ImageDraw.Draw(im); d.line([(70, 110), (w - 70, 110)], fill=(60, 60, 60, 255), width=3)
    for i, (a, b) in enumerate([('lun - sab', '8.30 - 20.00'), ('domenica', '9.00 - 13.00'), ('', ''), ('festivi', 'chiuso')]):
        draw_text(im, (60, 170 + i * 62), a, font('arialbd.ttf', 36), '#2a2a2a', anchor='lm'); draw_text(im, (w - 60, 170 + i * 62), b, font('arial.ttf', 36), '#2a2a2a', anchor='rm')
    screws(im, 22, 7); return sheen(grain(im, 4), 35)
@sign('mm_fitness')
def _():
    w, h = 1024, 280; im = canvas(w, h, '#f4f4f2'); vgrad(im, (0, 0, w, h), '#ffffff', '#e4e4e0'); d = ImageDraw.Draw(im)
    d.rectangle([60, 120, 160, 150], fill=hexc('#1d1d1f')); d.rectangle([40, 92, 70, 178], fill=hexc('#1d1d1f')); d.rectangle([150, 92, 180, 178], fill=hexc('#1d1d1f'))  # manubrio
    draw_text(im, (590, 130), 'FITNESS', font('impact.ttf', 190), '#1d1d1f', sp=12); draw_text(im, (590, 240), 'palestra  ·  corsi  ·  sala pesi', font('arial.ttf', 30), '#555555')
    return sheen(grain(im, 4), 30)

# ================================================================ totem e cartelli del parcheggio (viachiesa.js, mallExtras)
def panel(name, txt, bg, fg, w, h, fnt='GILB____.TTF', size=110, sub=None, mark=None):
    @sign(name)
    def _():
        im = canvas(w, h, bg); c = hexc(bg); vgrad(im, (0, 0, w, h), '#%02x%02x%02x' % tuple(min(255, v + 18) for v in c[:3]), bg)
        d = ImageDraw.Draw(im); y = h / 2 - (h * 0.08 if sub else 0)
        if mark == 'cart':
            d.line([(w / 2 - 70, y - 120), (w / 2 - 50, y - 120), (w / 2 - 30, y - 60), (w / 2 + 60, y - 60), (w / 2 + 70, y - 100)], fill=hexc(fg), width=10); y += 30
            for dx in (-20, 40): d.ellipse([w / 2 + dx - 10, y - 82, w / 2 + dx + 10, y - 62], fill=hexc(fg))
        draw_text(im, (w / 2, y), txt, font(fnt, size), fg, sp=3, shadow=(3, 3, 2, ('#000000', 70)), maxw=w - 50)
        if sub: draw_text(im, (w / 2, h - h * 0.18), sub, font('arial.ttf', max(18, size // 3)), fg, maxw=w - 40)
        frame(im, '#8a8e92', 8); return sheen(grain(im, 5), 35)
panel('vc_pylon_0', 'Supermercato', '#e9ebec', '#2f9b46', 512, 404, 'arialbi.ttf', 84, 'aperto tutti i giorni', 'cart')
panel('vc_pylon_1', 'MODA', '#17243a', '#f0a51e', 512, 404, 'GILB____.TTF', 140, 'abbigliamento')
panel('vc_pylon_2', 'Calzature', '#c8202c', '#f4f4f0', 512, 404, 'georgiab.ttf', 96)
panel('vc_pylon_3', 'Bar', '#f4f4f0', '#3a3a3a', 512, 404, 'georgiab.ttf', 130, 'caffè · pasticceria')
panel('vc_pylon_4', 'Farmacia', '#f4f4f0', '#1d4f9a', 512, 404, 'GILB____.TTF', 104, 'parafarmacia')
panel('vc_pylon_5', 'ORARI', '#f4f4f0', '#3a3a3a', 512, 404, 'GILB____.TTF', 110, '8.30 - 20.00')
panel('vc_discount_totem', 'Discount', '#cddc2c', '#2f9b46', 512, 648, 'arialbi.ttf', 120, 'qualità di casa')
panel('vc_offerte', 'OFFERTE', '#c8202c', '#f4f4f0', 512, 512, 'ariblk.ttf', 96, 'ogni settimana')
panel('vc_prezzibassi', 'PREZZI BASSI', '#c8202c', '#f4f4f0', 512, 256, 'ariblk.ttf', 64)
panel('vc_market', 'MARKET', '#1f8a4a', '#f4f4f0', 512, 716, 'GILB____.TTF', 116, '50 m a destra', 'cart')
panel('vc_vendesi', 'VENDESI', '#f4f4f0', '#c8202c', 768, 512, 'ariblk.ttf', 150, 'capannone 1200 mq · tel. 049 000 0000')
panel('vc_brico', 'BRICO', '#2a2a2c', '#f4f4f0', 512, 496, 'ariblk.ttf', 130, 'fai da te')
panel('vc_giardino', 'GIARDINO', '#2f8a3a', '#f4f4f0', 512, 368, 'GILB____.TTF', 100, 'piante · vasi · attrezzi')

# ================================================================ case di fronte al condominio (difronte.js)
@sign('fa_cane')
def _():
    w, h = 384, 256; im = canvas(w, h, '#f4f2e8'); vgrad(im, (0, 0, w, h), '#fbf9f0', '#e8e4d4'); frame(im, '#2a2a2a', 8, 10)
    d = ImageDraw.Draw(im); k = (25, 25, 25, 255)  # sagoma del cane (pastore) di profilo
    d.ellipse([46, 120, 156, 170], fill=k); d.polygon([(130, 126), (150, 92), (170, 100), (156, 140)], fill=k)
    d.ellipse([140, 76, 182, 108], fill=k); d.polygon([(176, 86), (204, 96), (200, 104), (176, 102)], fill=k)
    d.polygon([(148, 80), (152, 58), (162, 78)], fill=k); d.polygon([(48, 132), (24, 112), (28, 106), (56, 124)], fill=k)
    for x0, x1 in ((54, 66), (72, 84), (122, 134), (140, 152)): d.polygon([(x0, 156), (x1, 156), (x1 - 2, 206), (x0 - 2, 206)], fill=k)
    draw_text(im, (284, 104), 'ATTENTI', font('arialbd.ttf', 40), '#c8202c', maxw=170); draw_text(im, (284, 160), 'AL CANE', font('arialbd.ttf', 40), '#c8202c', maxw=170)
    screws(im, 20, 6); return grain(im, 5)
@sign('fb_civico')
def _():
    w, h = 256, 192; im = canvas(w, h); rrect(im, (0, 0, w - 1, h - 1), 16, '#f2efe6'); rrect(im, (8, 8, w - 9, h - 9), 10, None, '#2a4a8a', 5)
    draw_text(im, (w / 2, h / 2 + 4), '27', font('georgiab.ttf', 110), '#2a4a8a'); return grain(im, 4)

@sign('ds_autolavaggio')
def _():
    w, h = 1536, 112; im = canvas(w, h, '#f2f2ee'); vgrad(im, (0, 0, w, h), '#ffffff', '#e4e4df'); d = ImageDraw.Draw(im)
    for k in range(3): d.ellipse([40 + k * 34, 30 + (k % 2) * 18, 70 + k * 34, 60 + (k % 2) * 18], outline=hexc('#1f5fb8'), width=5)
    draw_text(im, (w / 2, 58), 'AUTOLAVAGGIO', font('bahnschrift.ttf', 88), '#2a2a28', sp=12); d.rectangle([0, h - 10, w, h], fill=hexc('#1f5fb8'))
    frame(im, '#9a9ea2', 5); return sheen(grain(im, 4), 30)
@sign('ds_zona_artigianale')
def _():
    w, h = 768, 205; im = canvas(w, h, '#f2cf2e'); vgrad(im, (0, 0, w, h), '#f7da48', '#eec424'); frame(im, '#1e1e1e', 10, 12)
    draw_text(im, (w / 2, 82), 'ZONA ARTIGIANALE', font('arialbd.ttf', 72), '#1e1e1e', maxw=w - 60)
    d = ImageDraw.Draw(im); arrow(d, w - 60, 156, 0.5, '#1e1e1e', left=False); draw_text(im, (w / 2 - 40, 156), 'via Pascoli', font('arial.ttf', 40), '#1e1e1e')
    screws(im, 26, 7); return sheen(grain(im, 5), 40)

# ================================================================ negozi di fronte al supermercato (negozi.js)
BORD = '#7a2a20'
def tile_logo(d, cx, cy, s, col):  # marchio generico: quattro piastrelle ruotate
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        x, y = cx + dx * s * 0.55, cy + dy * s * 0.55
        d.polygon([(x, y - s * 0.5), (x + s * 0.5, y), (x, y + s * 0.5), (x - s * 0.5, y)], outline=hexc(col), width=max(2, int(s * 0.12)))
@sign('ng_fascia_a')
def _():
    w, h = 2048, 176; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#8e3426', '#6e241a'); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, 6], fill=hexc('#b9a59a')); d.rectangle([0, h - 6, w, h], fill=hexc('#4a1810'))
    draw_text(im, (60, 62), 'pavimenti', font('arialbd.ttf', 46), '#f6eee8', anchor='lm'); draw_text(im, (60, 118), 'rivestimenti', font('arialbd.ttf', 46), '#f6eee8', anchor='lm')
    for x in (480, 1540): d.line([(x, 26), (x, h - 26)], fill=(246, 238, 232, 160), width=3)
    tile_logo(d, 640, 88, 56, '#f6eee8'); draw_text(im, (730, 92), 'Casa Ceramica', font('GILB____.TTF', 92), '#ffffff', anchor='lm', shadow=(3, 3, 2, ('#2a0a06', 140)))
    draw_text(im, (1580, 62), 'arredo bagno', font('arialbd.ttf', 46), '#f6eee8', anchor='lm'); draw_text(im, (1580, 118), 'stufe e camini', font('arialbd.ttf', 46), '#f6eee8', anchor='lm')
    return sheen(grain(im, 5), 40)
@sign('ng_fascia_a_est')
def _():
    w, h = 1024, 176; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#8e3426', '#6e241a'); d = ImageDraw.Draw(im)
    tile_logo(d, 110, 88, 50, '#f6eee8'); draw_text(im, (190, 70), 'Casa Ceramica', font('GILB____.TTF', 70), '#ffffff', anchor='lm')
    draw_text(im, (192, 136), 'arredo bagno  ·  stufe e camini', font('arial.ttf', 34), '#f0e2da', anchor='lm'); return sheen(grain(im, 5), 40)
@sign('ng_caminetti')
def _():
    w, h = 1536, 176; im = canvas(w, h, '#f6f6f3'); vgrad(im, (0, 0, w, h), '#ffffff', '#e9e9e5'); d = ImageDraw.Draw(im)
    d.rounded_rectangle([40, 38, 300, 138], 10, fill=hexc('#2a2a2a'))
    d.polygon([(90, 120), (78, 92), (96, 66), (100, 86), (112, 54), (124, 92), (130, 78), (138, 104), (126, 120)], fill=hexc('#f07a20'))
    draw_text(im, (215, 90), 'FOCOLARE', font('arialbd.ttf', 34), '#ffffff', sp=2, maxw=150)
    draw_text(im, (340, 92), 'caminetti & stufe', font('trebucbd.ttf', 104), '#2a2a2a', anchor='lm')
    frame(im, '#b9bcbe', 5); return sheen(grain(im, 4), 30)
def poster_ng(name, title, big, sub, bg0, bg1, fg, pic):
    @sign(name)
    def _():
        w, h = 512, 720; im = canvas(w, h); vgrad(im, (0, 0, w, h), bg0, bg1); d = ImageDraw.Draw(im)
        if pic == 'bagno':
            d.rounded_rectangle([96, 180, 416, 420], 20, fill=(244, 244, 240, 255)); d.ellipse([180, 200, 332, 330], outline=hexc('#c9a24a'), width=8)
            d.rectangle([110, 400, 402, 470], fill=hexc('#6a5038')); d.ellipse([200, 380, 312, 410], fill=(255, 255, 255, 255))
        else:
            d.rectangle([150, 200, 362, 470], fill=hexc('#2a2a2c')); d.rectangle([180, 260, 332, 430], fill=hexc('#120a06'))
            d.polygon([(200, 430), (220, 360), (250, 400), (262, 320), (285, 395), (310, 350), (318, 430)], fill=hexc('#f08a20'))
        draw_text(im, (w / 2, 90), title, font('GILB____.TTF', 64), fg, maxw=w - 50)
        draw_text(im, (w / 2, 560), big, font('ariblk.ttf', 96), fg, maxw=w - 50, shadow=(3, 3, 2, ('#000000', 70)))
        draw_text(im, (w / 2, 650), sub, font('arial.ttf', 32), fg, maxw=w - 40); return grain(im, 4)
poster_ng('ng_poster_bagno', 'il tuo bagno', '-40%', 'sui mobili in esposizione', '#f4efe6', '#e0d6c4', '#5a3a26', 'bagno')
poster_ng('ng_poster_stufe', 'stufe a pellet', 'DETRAZIONE', 'fino al 65% · chiedi in negozio', '#2a2a2c', '#141416', '#f6eee8', 'stufa')
@sign('ng_casastile')
def _():
    w, h = 1536, 176; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#7a3270', '#5a2252'); d = ImageDraw.Draw(im)
    draw_text(im, (60, 92), 'Casa & Stile', font('segoescb.ttf', 96), '#ffffff', anchor='lm', shadow=(3, 3, 2, ('#20001a', 150)))
    d.line([(760, 40), (760, 136)], fill=(255, 255, 255, 170), width=3)
    draw_text(im, (800, 70), 'veste la', font('georgiai.ttf', 52), '#f4e6f0', anchor='lm'); draw_text(im, (800, 128), 'tua casa', font('georgiai.ttf', 52), '#f4e6f0', anchor='lm')
    draw_text(im, (1300, 92), 'tende · tessuti · complementi', font('arial.ttf', 28), '#e8d0e2', maxw=420)
    frame(im, '#3a1032', 6); return sheen(grain(im, 4), 35)
@sign('ng_vetro_sconti')
def _():
    w, h = 1024, 512; im = canvas(w, h)
    draw_text(im, (w / 2, 120), 'PREZZI', font('ariblk.ttf', 130), '#1d4fa8', sp=6); draw_text(im, (w / 2, 270), 'SPECIALI', font('ariblk.ttf', 130), '#1d4fa8', sp=6)
    draw_text(im, (w / 2, 410), 'su tende e tessuti', font('arialbd.ttf', 56), '#1d4fa8'); return im
@sign('ng_bici')
def _():
    w, h = 512, 768; im = canvas(w, h); d = ImageDraw.Draw(im); c = (240, 240, 236, 235)
    for cx in (130, 382): d.ellipse([cx - 95, 330 - 95, cx + 95, 330 + 95], outline=c, width=20)
    d.line([(130, 330), (220, 190), (360, 190), (382, 330)], fill=c, width=18); d.line([(220, 190), (256, 330), (360, 190)], fill=c, width=18); d.line([(130, 330), (256, 330)], fill=c, width=18)
    d.line([(200, 160), (250, 160)], fill=c, width=18); d.line([(350, 160), (372, 140)], fill=c, width=16)
    d.polygon([(256, 470), (330, 600), (290, 600), (290, 740), (222, 740), (222, 600), (182, 600)], fill=c)  # freccia
    return im
@sign('ng_attraversamento')
def _():
    w = 512; im = canvas(w, w); rrect(im, (0, 0, w - 1, w - 1), 26, '#1d5fb8'); rrect(im, (12, 12, w - 13, w - 13), 18, None, '#f4f4f2', 8); d = ImageDraw.Draw(im)
    d.polygon([(256, 70), (450, 430), (62, 430)], fill=(250, 250, 248, 255)); d.polygon([(256, 108), (414, 404), (98, 404)], fill=hexc('#1d5fb8'))
    d.polygon([(256, 140), (392, 390), (120, 390)], fill=(250, 250, 248, 255))
    for k in range(5): x = 150 + k * 46; d.rectangle([x, 366, x + 26, 386], fill=hexc('#1a1a1a'))
    k = (26, 26, 26, 255); d.ellipse([250, 196, 282, 228], fill=k); d.line([(262, 234), (248, 300)], fill=k, width=16)
    d.line([(248, 300), (226, 352)], fill=k, width=14); d.line([(248, 300), (282, 350)], fill=k, width=14); d.line([(258, 250), (232, 286)], fill=k, width=11); d.line([(258, 250), (290, 278)], fill=k, width=11)
    return sheen(grain(im, 3), 45)
@sign('ng_esposizione')
def _():
    w, h = 1536, 160; im = canvas(w, h, '#f4f4f2'); vgrad(im, (0, 0, w, h), '#ffffff', '#e6e6e2'); d = ImageDraw.Draw(im)
    d.rectangle([0, h - 14, w, h], fill=hexc('#5a6068'))
    draw_text(im, (w / 2, 72), 'ESPOSIZIONE  ·  PORTE E FINESTRE', font('bahnschrift.ttf', 76), '#3a3f45', sp=4, maxw=w - 80); return sheen(grain(im, 4), 30)
@sign('ng_totem')
def _():
    w, h = 512, 1536; im = canvas(w, h); vgrad(im, (0, 0, w, h), '#8e3426', '#6e241a'); d = ImageDraw.Draw(im)
    tile_logo(d, 256, 200, 100, '#f6eee8')
    t = canvas(1000, 200); draw_text(t, (500, 100), 'Casa Ceramica', font('GILB____.TTF', 130), '#ffffff', maxw=980); t = t.rotate(90, expand=True); im.alpha_composite(t, (int(w / 2 - t.width / 2), 360))
    d.rectangle([0, h - 70, w, h], fill=hexc('#f2ece6')); draw_text(im, (w / 2, h - 35), 'SHOWROOM', font('arialbd.ttf', 44), BORD, sp=6)
    return sheen(grain(im, 5), 40)

@sign('ve_civico')
def _():  # civico in lettere di alluminio chiaro sul pilastro antracite della villa di Quartiere Europa
    w, h = 256, 384; im = canvas(w, h)
    draw_text(im, (w / 2 + 6, h / 2 + 8), '1', font('bahnschrift.ttf', 330), (20, 20, 20, 150))
    draw_text(im, (w / 2, h / 2), '1', font('bahnschrift.ttf', 330), '#e4e6e8')
    return im
# ================================================================ zona industriale del fai-da-te (zonaindustriale.js)
def sunlogo(d, cx, cy, r, col='#f2b51c'):
    import math as _m
    for k in range(12):
        a = k * _m.pi / 6; d.line([(cx + _m.cos(a) * r * 1.25, cy + _m.sin(a) * r * 1.25), (cx + _m.cos(a) * r * 1.8, cy + _m.sin(a) * r * 1.8)], fill=hexc(col), width=max(3, int(r / 5)))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hexc(col))
@sign('zi_coperture')
def _():  # striscione sul cancello delle coperture: telo antracite, sole giallo
    w, h = 1024, 256; im = canvas(w, h, '#2d3136'); vgrad(im, (0, 0, w, h), '#363a40', '#25282c'); d = ImageDraw.Draw(im)
    sunlogo(d, 120, 120, 34); draw_text(im, (600, 104), 'COPERTURE VENETE', font('ariblk.ttf', 70), '#f4f4f2', sp=2, maxw=780)
    draw_text(im, (600, 186), 'tetti · lattonerie · isolamenti', font('arial.ttf', 34), '#c9ccd0'); return sheen(grain(im, 5), 25)
@sign('zi_coperture_targa')
def _():  # targa sul muro all'ingresso
    w, h = 512, 384; im = canvas(w, h, '#2d3136'); d = ImageDraw.Draw(im); frame(im, '#9aa0a6', 8)
    sunlogo(d, 256, 120, 40); draw_text(im, (256, 240), 'COPERTURE', font('ariblk.ttf', 64), '#f4f4f2', maxw=440); draw_text(im, (256, 310), 'VENETE', font('ariblk.ttf', 50), '#f2b51c')
    screws(im, 24, 7); return sheen(grain(im, 4), 35)
@sign('zi_coperture_bianca')
def _():  # insegna sulla palazzina bianca del capannone grigio
    w, h = 1024, 256; im = canvas(w, h, '#f2f2ee'); d = ImageDraw.Draw(im)
    sunlogo(d, 110, 128, 30); draw_text(im, (580, 110), 'COPERTURE VENETE', font('ariblk.ttf', 68), '#2d3136', maxw=800); draw_text(im, (580, 190), 'magazzino e uffici', font('arial.ttf', 34), '#5a5e62')
    return grain(im, 3)
@sign('zi_freccia')
def _():  # cartello verde su due pali all'angolo del piazzale
    w, h = 384, 896; im = canvas(w, h, '#1f7a3e'); vgrad(im, (0, 0, w, h), '#2a8a48', '#1a6a36'); d = ImageDraw.Draw(im); frame(im, '#e8f0e8', 10, 6)
    sunlogo(d, 192, 150, 46, '#f4f4f2')
    for i, t in enumerate(['COPERTURE', 'VENETE']): draw_text(im, (192, 320 + i * 70), t, font('ariblk.ttf', 54), '#f4f4f2', maxw=330)
    d.line([(50, 450), (w - 50, 450)], fill=(240, 240, 236, 255), width=4)
    for i, t in enumerate(['tetti', 'lattonerie', 'grondaie', 'isolamenti']): draw_text(im, (192, 510 + i * 56), t, font('arial.ttf', 40), '#e8f0e8')
    arrow(d, 290, 790, 1.4, '#f4f4f2', left=False); return sheen(grain(im, 5), 30)
@sign('zi_recuperi')
def _():  # scritta sul fianco del cassone scarrabile verde
    w, h = 1024, 220; im = canvas(w, h); d = ImageDraw.Draw(im)
    for k, c in enumerate(['#f4f4f2', '#8ad04a']): d.arc([30 + k * 30, 40, 170 + k * 30, 180], 200 + k * 180, 340 + k * 180, fill=hexc(c), width=16)
    draw_text(im, (600, 110), 'ECO RECUPERI', font('ariblk.ttf', 96), '#f4f4f2', maxw=760); return im
@sign('zi_arredi')
def _():  # logo della ditta sulla testata uffici: ellisse verde e scritta grigia in corsivo
    w, h = 1024, 320; im = canvas(w, h); d = ImageDraw.Draw(im)
    d.ellipse([60, 60, 964, 260], outline=hexc('#2f9b46'), width=14); d.arc([90, 40, 934, 240], 190, 350, fill=hexc('#7a8a90'), width=6)
    draw_text(im, (512, 160), 'Arredi Brenta', font('georgiai.ttf', 96), '#6a7478', maxw=720); return im
@sign('zi_brico')
def _():  # insegna del fai-da-te: cassone nero col nome e il cartellino rosso, pannello beige col nome del paese
    w, h = 2048, 320; im = canvas(w, h, '#1c1c1e'); d = ImageDraw.Draw(im)
    d.rectangle([1180, 0, w, h], fill=hexc('#e4d6b4')); d.rectangle([1180, 0, 1190, h], fill=hexc('#b9a984'))
    draw_text(im, (450, 160), 'BRICO', font('ariblk.ttf', 200), '#f4f4f2', sp=4, maxw=700)
    rrect(im, (880, 70, 1130, 250), 14, '#d42a26'); draw_text(im, (1005, 125), 'fai', font('arialbd.ttf', 66), '#ffffff'); draw_text(im, (1005, 195), 'da te', font('arialbd.ttf', 60), '#ffffff')
    draw_text(im, (1614, 160), 'FONTANIVA', font('ariblk.ttf', 150), '#4a3a28', sp=8, maxw=820); return sheen(grain(im, 4), 30)
@sign('zi_brico_banner')
def _():  # striscione sulla recinzione del parcheggio
    w, h = 1024, 256; im = canvas(w, h, '#f6f6f2'); d = ImageDraw.Draw(im); eyelets(im) if 'eyelets' in globals() else None
    rrect(im, (40, 50, 420, 206), 10, '#1c1c1e'); draw_text(im, (230, 128), 'BRICO', font('ariblk.ttf', 96), '#f4f4f2')
    draw_text(im, (720, 100), 'ferramenta · giardino', font('arialbd.ttf', 46), '#1c1c1e', maxw=560); draw_text(im, (720, 170), 'ingresso parcheggio  →', font('arial.ttf', 40), '#d42a26', maxw=560)
    return wrinkles(sheen(grain(im, 4), 25)) if 'wrinkles' in globals() else im
@sign('zi_outlet')
def _():  # lettere rosse sul coronamento del blocco vetrato
    w, h = 1024, 200; im = canvas(w, h); draw_text(im, (512, 100), 'OUTLET CASA', font('ariblk.ttf', 130), '#d42a26', sp=6, maxw=980); return im
@sign('zi_ingresso')
def _():
    w, h = 512, 128; im = canvas(w, h, '#1c1c1e'); draw_text(im, (256, 64), 'INGRESSO', font('arialbd.ttf', 64), '#f4f4f2', sp=8); return grain(im, 3)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in S.items():
        # WebP con perdita a qualità 90: un ottavo del peso dei PNG, differenza invisibile in gioco (alpha a piena qualità)
        im = fn(); im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
    print(len(S), 'texture in', os.path.abspath(OUT))
