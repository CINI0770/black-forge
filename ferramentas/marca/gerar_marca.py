#!/usr/bin/env python3
"""BLACK FORGE — gerador da marca oficial (gato preto + letreiro).

Gera os SVGs da marca a partir de:
  - letras: contornos das fontes Cinzel e Cinzel Decorative (SIL Open Font License),
    convertidas em curvas (o SVG final não depende de fonte instalada);
  - gato: silhueta do dorso/cabeça vetorizada a partir da referência aprovada
    (imagem rasterizada) e redesenhada como curvas limpas; patas, olhos, focinho,
    bigodes, cauda, floreios e estrela desenhados à mão em vetor.

Uso:  python3 gerar_marca.py <pasta-de-saida> [imagem-de-referencia.png]
Requer: fontTools, numpy, opencv-python, Pillow; TTFs em FONT_DIR.
O dorso já vetorizado fica salvo em gato_dorso.json; a referência só é necessária
na primeira execução (ou para refazer o traçado).
"""
import json, math, os, sys
import numpy as np

FONT_DIR = os.environ.get("BF_FONT_DIR", "/home/claude/vendor/gfonts/ofl")
HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- utilidades
def fmt(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s

def bez(p0, p1, p2, p3, n=24):
    t = np.linspace(0, 1, n)[:, None]
    return ((1-t)**3)*p0 + 3*((1-t)**2)*t*p1 + 3*(1-t)*(t**2)*p2 + (t**3)*p3

def chain(points_ctrl, n=24):
    """Lista [P0,C1,C2,P1,C3,C4,P2,...] -> polilinha amostrada."""
    pts = [np.array(p, float) for p in points_ctrl]
    out = []
    for i in range(0, len(pts)-3, 3):
        seg = bez(pts[i], pts[i+1], pts[i+2], pts[i+3], n)
        out.extend(seg if i == 0 else seg[1:])
    return np.array(out)

def catmull_path(pts, closed=True, tension=0.5):
    """Polilinha -> caminho suave com curvas cúbicas (Catmull-Rom)."""
    P = [np.array(p, float) for p in pts]
    n = len(P)
    d = [f"M{fmt(P[0][0])} {fmt(P[0][1])}"]
    rng = range(n) if closed else range(n-1)
    for i in rng:
        p0 = P[(i-1) % n] if (closed or i > 0) else P[i]
        p1 = P[i]; p2 = P[(i+1) % n]
        p3 = P[(i+2) % n] if (closed or i+2 < n) else P[(i+1) % n]
        c1 = p1 + (p2-p0)*tension/3
        c2 = p2 - (p3-p1)*tension/3
        d.append(f"C{fmt(c1[0])} {fmt(c1[1])} {fmt(c2[0])} {fmt(c2[1])} {fmt(p2[0])} {fmt(p2[1])}")
    if closed: d.append("Z")
    return "".join(d)

def tapered(center, widths, cap_start="point", cap_end="point"):
    """Traço com espessura variável ao longo de uma linha central -> contorno fechado."""
    c = np.asarray(center, float)
    w = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(widths)), widths)
    tang = np.gradient(c, axis=0)
    tang /= (np.linalg.norm(tang, axis=1)[:, None] + 1e-9)
    nrm = np.stack([-tang[:, 1], tang[:, 0]], 1)
    left = c + nrm*(w[:, None]/2); right = c - nrm*(w[:, None]/2)
    poly = list(left) + list(right[::-1])
    # reduz pontos para um caminho leve
    poly = np.array(poly)[::2]
    return catmull_path(poly, closed=True)

# ---------------------------------------------------------------- letras
def load_fonts():
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    base = TTFont(os.path.join(FONT_DIR, "cinzel/Cinzel[wght].ttf"))
    base = instantiateVariableFont(base, {"wght": 900})
    deco = TTFont(os.path.join(FONT_DIR, "cinzeldecorative/CinzelDecorative-Black.ttf"))
    return base, deco

def glyph_path(font, ch, x, baseline, scale, sx):
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.boundsPen import BoundsPen
    gs = font.getGlyphSet(); name = font.getBestCmap()[ord(ch)]
    pen = SVGPathPen(gs, ntos=lambda v: fmt(v))
    gs[name].draw(TransformPen(pen, (scale*sx, 0, 0, -scale, x, baseline)))
    bp = BoundsPen(gs); gs[name].draw(bp)
    xmin, ymin, xmax, ymax = bp.bounds
    adv = font["hmtx"][name][0]*scale*sx
    box = (x + xmin*scale*sx, baseline - ymax*scale, x + xmax*scale*sx, baseline - ymin*scale)
    return pen.getCommands(), adv, box

def set_line(fonts, spec, x0, x1, baseline, cap, sx):
    """spec: lista de (letra, 'b'|'d'). Ajusta o espaçamento para caber entre x0 e x1."""
    base, deco = fonts
    scale = cap/700.0
    advs = []
    for ch, f in spec:
        _, adv, box = glyph_path(base if f == "b" else deco, ch, 0, 0, scale, sx)
        advs.append((adv, box))
    # largura visual = da borda esquerda da 1a letra à borda direita da última
    natural = sum(a for a, _ in advs[:-1]) + advs[-1][1][2] - advs[0][1][0]
    track = (x1 - x0 - natural)/(len(spec)-1)
    x = x0 - advs[0][1][0]
    paths, boxes = [], []
    for (ch, f), (adv, _) in zip(spec, advs):
        d, _, box = glyph_path(base if f == "b" else deco, ch, x, baseline, scale, sx)
        paths.append(d); boxes.append(box)
        x += adv + track
    return paths, boxes, track

# ---------------------------------------------------------------- gato
# Coordenadas da marca: unidades = (pixel da referência - (590,80)) * 4
REF_ORIGIN = (590, 80); U = 4.0
LETTER_TOP = 372.0

def trace_cat(ref_png):
    import cv2
    from PIL import Image
    S = 6; x0, y0, x1, y1 = 596, 80, 872, 196
    im = Image.open(ref_png).convert("L")
    c = im.crop((x0, y0, x1, y1)).resize(((x1-x0)*S, (y1-y0)*S), Image.LANCZOS)
    a = cv2.GaussianBlur(np.array(c), (0, 0), 2.4)
    m = (a < 45).astype(np.uint8)*255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, _, _ = cv2.connectedComponentsWithStats(m)
    k = lab[(150-y0)*S, (770-x0)*S]
    cat = ((lab == k)*255).astype(np.uint8)
    cat = cv2.morphologyEx(cat, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8))
    h, w = cat.shape
    ff = cat.copy(); msk = np.zeros((h+2, w+2), np.uint8); cv2.floodFill(ff, msk, (0, 0), 255)
    cat = cat | cv2.bitwise_not(ff)
    # coordenadas da marca para cada pixel
    ys, xs = np.mgrid[0:h, 0:w]
    UX = (xs/S + x0 - REF_ORIGIN[0])*U; UY = (ys/S + y0 - REF_ORIGIN[1])*U
    keep = (UY < 350) & (UX > 150)
    cat = np.where(keep, cat, 0).astype(np.uint8)
    # barriga apoiada no topo das letras (substitui a faixa onde gato e serifas se fundem)
    belly_u = [(262, 318), (270, 352), (292, 370), (930, 370), (948, 352), (950, 318)]
    poly = np.array([[(ux/U + REF_ORIGIN[0] - x0)*S, (uy/U + REF_ORIGIN[1] - y0)*S] for ux, uy in belly_u], np.int32)
    cat = cat.copy(); cv2.fillPoly(cat, [poly], 255)
    cat = cv2.morphologyEx(cat, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    cs, _ = cv2.findContours(cat, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cnt = max(cs, key=cv2.contourArea)[:, 0, :].astype(float)
    pts = np.stack([(cnt[:, 0]/S + x0 - REF_ORIGIN[0])*U, (cnt[:, 1]/S + y0 - REF_ORIGIN[1])*U], 1)
    # suaviza (gaussiano circular) e simplifica
    from scipy.ndimage import gaussian_filter1d
    soft = np.stack([gaussian_filter1d(pts[:, 0], 18, mode="wrap"), gaussian_filter1d(pts[:, 1], 18, mode="wrap")], 1)
    sharp = np.stack([gaussian_filter1d(pts[:, 0], 3, mode="wrap"), gaussian_filter1d(pts[:, 1], 3, mode="wrap")], 1)
    wgt = np.clip((pts[:, 1] - 120) / 60, 0, 1)[:, None]   # 0 = orelhas/topo da cabeça, 1 = dorso
    sm = sharp*(1-wgt) + soft*wgt
    simp = cv2.approxPolyDP(sm.astype(np.float32).reshape(-1, 1, 2), 1.6, True)[:, 0, :]
    return simp.tolist()

def cat_parts(on_dark):
    """Patas, olhos, focinho, bigodes, orelhas internas (unidades da marca)."""
    parts = {}
    # patas dianteiras penduradas sobre as letras (L/A e K)
    parts["paw_left"] = catmull_path([(440, 330), (480, 338), (512, 362), (528, 394), (528, 418), (518, 434),
                                       (506, 431), (497, 438), (486, 434), (476, 440), (465, 433), (456, 434),
                                       (449, 420), (446, 392), (432, 362)])
    parts["paw_right"] = catmull_path([(930, 330), (966, 340), (996, 366), (1014, 400), (1016, 428), (1006, 446),
                                        (994, 443), (985, 450), (974, 446), (964, 452), (953, 445), (945, 446),
                                        (939, 430), (936, 400), (922, 362)])
    parts["toes"] = [((474, 438), (477, 416)), ((487, 436), (491, 413)), ((499, 434), (504, 413)),
                     ((962, 450), (965, 426)), ((975, 448), (980, 424)), ((987, 446), (993, 424))]
    # olhos amendoados (cantos externos levemente erguidos), pupila em fenda
    parts["eyes"] = [(662, 253, -8), (770, 268, 10)]
    parts["nose"] = "M708 322 L732 322 L720 336 Z"
    parts["whiskers"] = [((690, 336), (590, 326)), ((690, 342), (596, 350)), ((692, 348), (612, 372)),
                         ((752, 340), (850, 332)), ((752, 346), (846, 356)), ((750, 352), (830, 378))]
    parts["ear_inner"] = ["M596 96 C600 132 604 162 626 186 C640 168 650 150 652 140 C632 120 614 104 596 96 Z",
                          "M852 92 C832 112 814 132 800 150 C808 164 820 176 834 182 C842 152 848 122 852 92 Z"]
    return parts

def eye_svg(cx, cy, rot, glow_id):
    w, h = 46, 24
    almond = (f"M{cx-w/2} {cy} C{cx-w/4} {cy-h*0.75} {cx+w/4} {cy-h*0.75} {cx+w/2} {cy-h*0.12} "
              f"C{cx+w/4} {cy+h*0.62} {cx-w/4} {cy+h*0.62} {cx-w/2} {cy} Z")
    pupil = f"M{cx} {cy-h*0.48} C{cx+4.6} {cy-h*0.2} {cx+4.6} {cy+h*0.2} {cx} {cy+h*0.42} C{cx-4.6} {cy+h*0.2} {cx-4.6} {cy-h*0.2} {cx} {cy-h*0.48} Z"
    return (f'<g transform="rotate({rot} {cx} {cy})"><path d="{almond}" fill="url(#{glow_id})"/>'
            f'<path d="{pupil}" fill="#090909"/><circle cx="{cx-7}" cy="{cy-5}" r="2.6" fill="#fff" fill-opacity=".9"/></g>')

def star_path(cx, cy, rx, ry, waist=9):
    return (f"M{cx} {cy-ry} Q{cx+waist} {cy-waist} {cx+rx} {cy} Q{cx+waist} {cy+waist} {cx} {cy+ry} "
            f"Q{cx-waist} {cy+waist} {cx-rx} {cy} Q{cx-waist} {cy-waist} {cx} {cy-ry} Z")

# ---------------------------------------------------------------- composição
def build(fonts, cat_outline):
    sx = 0.80
    black, bbox, _ = set_line(fonts, [("B", "b"), ("L", "b"), ("A", "b"), ("C", "b"), ("K", "d")], 196, 1030, 595, 222, sx)
    forge, fbox, _ = set_line(fonts, [("F", "b"), ("O", "b"), ("R", "d"), ("G", "b"), ("E", "d")], 210, 1032, 824, 190, sx)
    els = {"letters": black + forge}
    # cauda (sai da anca, contorna o B pela esquerda e termina em ponta)
    tail_c = chain([(236, 300), (150, 304), (86, 344), (62, 420), (46, 492), (88, 566), (148, 590)], 36)
    els["tail"] = tapered(tail_c, [66, 60, 52, 42, 28, 12, 1])
    # floreio fino do B (pé do B -> curva à esquerda -> gancho sob o F)
    bx = bbox[0][0]
    sw_c = chain([(bx+14, 590), (bx-40, 612), (60, 640), (52, 700), (46, 752), (96, 790), (150, 762)], 30)
    els["b_swash"] = tapered(sw_c, [8, 11, 12, 10, 8, 6, 2])
    # espinho do F (desce do pé da haste)
    f_left, f_right = fbox[0][0], fbox[0][0] + 50
    fx = f_left + float(os.environ.get("BF_FSTEM", "34"))
    els["f_spike"] = (f"M{fmt(fx-21)} 806 C{fmt(fx-18)} 880 {fmt(fx-9)} 960 {fmt(fx-1)} 1046 "
                      f"C{fmt(fx+6)} 960 {fmt(fx+17)} 880 {fmt(fx+21)} 806 Z")
    # floreio grosso sob FORGE terminando em espiral perto da estrela
    bot_c = chain([(1050, 842), (980, 900), (880, 930), (760, 924), (640, 918), (520, 870), (430, 884),
                   (360, 896), (338, 958), (378, 990), (412, 1012), (452, 980), (430, 954)], 30)
    els["bottom_swash"] = tapered(bot_c, [2, 14, 26, 34, 36, 34, 30, 28, 26, 22, 18, 14, 8])
    els["star"] = star_path(568, 960, 54, 66)
    els["cat"] = catmull_path(cat_outline, closed=True, tension=0.5)
    els["bbox_black"] = bbox; els["bbox_forge"] = fbox
    return els

def defs_block(uid, on_dark):
    eye = (f'<radialGradient id="{uid}-eye" cx="45%" cy="40%" r="70%">'
           f'<stop offset="0" stop-color="#FBF7E6"/><stop offset=".6" stop-color="#E9E2BC"/><stop offset="1" stop-color="#B8AE7C"/></radialGradient>')
    star = (f'<linearGradient id="{uid}-star" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="#D23A45"/><stop offset=".5" stop-color="#A61924"/><stop offset="1" stop-color="#6E0F17"/></linearGradient>')
    metal = (f'<linearGradient id="{uid}-metal" x1="0" y1="0" x2="0" y2="1">'
             f'<stop offset="0" stop-color="#FBF8F2"/><stop offset=".55" stop-color="#F2EDE5"/><stop offset="1" stop-color="#C9C1B5"/></linearGradient>')
    fur = (f'<linearGradient id="{uid}-fur" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="600">'
           f'<stop offset="0" stop-color="#2A2827"/><stop offset=".35" stop-color="#121111"/><stop offset="1" stop-color="#070707"/></linearGradient>')
    return f"<defs>{eye}{star}{metal}{fur}</defs>"

def render(els, parts, variant, uid, view, title):
    """variant: 'claro' (letras pretas, p/ fundo claro), 'escuro' (letras claras), 'mono' (uma cor)."""
    on_dark = variant == "escuro"; mono = variant == "mono"
    ink = "currentColor" if mono else ("url(#%s-metal)" % uid if on_dark else "#0B0B0B")
    cat_fill = "currentColor" if mono else "url(#%s-fur)" % uid
    rim = "none" if mono else ("#F2EDE5" if on_dark else "#B7B1AA")
    rim_op = ".32" if on_dark else ".5"
    sep = "#090909" if on_dark else "#E9E4DC"   # contorno que separa gato e letras
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" role="img" aria-labelledby="{uid}-t">',
         f'<title id="{uid}-t">{title}</title>']
    if not mono: o.append(defs_block(uid, on_dark))
    letters = "".join(f'<path d="{d}"/>' for d in els["letters"])
    swashes = f'<path d="{els["b_swash"]}"/><path d="{els["f_spike"]}"/><path d="{els["bottom_swash"]}"/>'
    if mono:
        # recorte: o gato "corta" as letras onde se sobrepõe, mantendo a leitura em uma cor
        o.append(f'<mask id="{uid}-cut" maskUnits="userSpaceOnUse"><rect x="-200" y="-200" width="1600" height="1600" fill="#fff"/>'
                 f'<g fill="#000" stroke="#000" stroke-width="16" stroke-linejoin="round"><path d="{els["cat"]}"/>'
                 f'<path d="{parts["paw_left"]}"/><path d="{parts["paw_right"]}"/><path d="{els["tail"]}"/></g></mask>')
        o.append(f'<g fill="currentColor" mask="url(#{uid}-cut)">{letters}{swashes}</g>')
        o.append(f'<path d="{els["star"]}" fill="currentColor"/>')
        # gato com olhos vazados
        eyes_cut = "".join(f'<ellipse cx="{x}" cy="{y}" rx="21" ry="9" transform="rotate({r} {x} {y})" fill="#000"/>' for x, y, r in parts["eyes"])
        o.append(f'<mask id="{uid}-eyes" maskUnits="userSpaceOnUse"><rect x="-200" y="-200" width="1600" height="1600" fill="#fff"/>{eyes_cut}</mask>')
        o.append(f'<g fill="currentColor" mask="url(#{uid}-eyes)"><path d="{els["tail"]}"/><path d="{els["cat"]}"/>'
                 f'<path d="{parts["paw_left"]}"/><path d="{parts["paw_right"]}"/></g>')
        o.append("</svg>"); return "".join(o)
    # letras e floreios (com contorno de separação)
    o.append(f'<g fill="{ink}" stroke="{sep}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">{letters}{swashes}</g>')
    o.append(f'<path d="{els["star"]}" fill="url(#{uid}-star)" stroke="{sep}" stroke-width="3" paint-order="stroke"/>')
    # gato: cauda, corpo e patas (contorno de luz para destacar no fundo)
    catg = f'<path d="{els["tail"]}"/><path d="{els["cat"]}"/><path d="{parts["paw_left"]}"/><path d="{parts["paw_right"]}"/>'
    o.append(f'<g fill="none" stroke="{rim}" stroke-opacity="{rim_op}" stroke-width="7" stroke-linejoin="round">{catg}</g>')
    o.append(f'<g fill="{cat_fill}">{catg}</g>')
    # dedos, orelhas internas, focinho, bigodes, olhos
    toes = "".join(f'<path d="M{a[0]} {a[1]} L{b[0]} {b[1]}"/>' for a, b in parts["toes"])
    o.append(f'<g stroke="#5E5955" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".75">{toes}</g>')
    o.append(f'<g fill="#2B2324" opacity=".9">' + "".join(f'<path d="{d}"/>' for d in parts["ear_inner"]) + "</g>")
    o.append(f'<path d="{parts["nose"]}" fill="#3A3436"/>')
    wh = "".join(f'<path d="M{a[0]} {a[1]} Q{(a[0]+b[0])/2} {min(a[1],b[1])-6} {b[0]} {b[1]}"/>' for a, b in parts["whiskers"])
    o.append(f'<g stroke="#F2EDE5" stroke-opacity=".55" stroke-width="1.6" fill="none" stroke-linecap="round">{wh}</g>')
    o.append('<g class="bf-cat-eyes">' + "".join(eye_svg(x, y, r, f"{uid}-eye") for x, y, r in parts["eyes"]) + "</g>")
    o.append("</svg>")
    return "".join(o)

def cat_head_outline(outline):
    """Cabeça do gato (para símbolo/favicon): contorno superior traçado + mandíbula desenhada."""
    pts = [p for p in outline if 566 <= p[0] <= 868 and p[1] < 236]
    # ordena pelo percurso do contorno superior (da esquerda para a direita)
    top = sorted(pts, key=lambda p: p[0])
    # mantém só o envelope superior (menor y por faixa de x)
    env = {}
    for x, y in top:
        k = int(x // 6)
        if k not in env or y < env[k][1]: env[k] = (x, y)
    env = [env[k] for k in sorted(env)]
    jaw = [(866, 236), (860, 288), (834, 334), (784, 364), (716, 376), (648, 364), (600, 334), (574, 288), (568, 236)]
    return env + jaw

def render_symbol(outline, parts, uid, bg=None, rim=True, size_view="520 0 380 400"):
    head = catmull_path(cat_head_outline(outline), closed=True, tension=0.5)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{size_view}" role="img" aria-labelledby="{uid}-t"><title id="{uid}-t">BLACK FORGE</title>',
         defs_block(uid, True)]
    if bg == "red":
        vb = [float(v) for v in size_view.split()]
        o.append(f'<rect x="{vb[0]}" y="{vb[1]}" width="{vb[2]}" height="{vb[3]}" rx="{vb[2]*0.22}" fill="#A61924"/>')
    if bg == "dark":
        vb = [float(v) for v in size_view.split()]
        o.append(f'<rect x="{vb[0]}" y="{vb[1]}" width="{vb[2]}" height="{vb[3]}" rx="{vb[2]*0.22}" fill="#090909"/>')
    if rim: o.append(f'<path d="{head}" fill="none" stroke="#F2EDE5" stroke-opacity=".35" stroke-width="8"/>')
    o.append(f'<path d="{head}" fill="url(#{uid}-fur)"/>')
    o.append(f'<g fill="#2B2324">' + "".join(f'<path d="{d}"/>' for d in parts["ear_inner"]) + "</g>")
    o.append(f'<path d="{parts["nose"]}" fill="#3A3436"/>')
    o.append("".join(eye_svg(x, y, r, f"{uid}-eye") for x, y, r in parts["eyes"]))
    o.append("</svg>"); return "".join(o)

def build_horizontal(fonts, els):
    """Uma linha: BLACK FORGE, com o mesmo gato sobre BLACK."""
    sx = 0.80
    forge, fbox, _ = set_line(fonts, [("F", "b"), ("O", "b"), ("R", "d"), ("G", "b"), ("E", "d")], 1096, 1936, 595, 222, sx)
    black = els["letters"][:5]
    return black + forge

def render_horizontal(els, parts, letters, uid, variant, with_tail=True, whiskers=True):
    on_dark = variant == "escuro"
    ink = "url(#%s-metal)" % uid if on_dark else "#0B0B0B"
    sep = "#090909" if on_dark else "#E9E4DC"
    rim = "#F2EDE5" if on_dark else "#B7B1AA"
    vb = "20 20 1950 600" if with_tail else "150 20 1820 600"
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-labelledby="{uid}-t"><title id="{uid}-t">BLACK FORGE</title>', defs_block(uid, on_dark)]
    o.append(f'<g fill="{ink}" stroke="{sep}" stroke-width="5" paint-order="stroke">' + "".join(f'<path d="{d}"/>' for d in letters) + "</g>")
    catg = (f'<path d="{els["tail"]}"/>' if with_tail else "") + f'<path d="{els["cat"]}"/><path d="{parts["paw_left"]}"/><path d="{parts["paw_right"]}"/>'
    o.append(f'<g fill="none" stroke="{rim}" stroke-opacity="{".32" if on_dark else ".5"}" stroke-width="8" stroke-linejoin="round">{catg}</g>')
    o.append(f'<g fill="url(#{uid}-fur)">{catg}</g>')
    o.append(f'<g fill="#2B2324">' + "".join(f'<path d="{d}"/>' for d in parts["ear_inner"]) + "</g>")
    o.append(f'<path d="{parts["nose"]}" fill="#3A3436"/>')
    if whiskers:
        wh = "".join(f'<path d="M{a[0]} {a[1]} Q{(a[0]+b[0])/2} {min(a[1],b[1])-6} {b[0]} {b[1]}"/>' for a, b in parts["whiskers"])
        o.append(f'<g stroke="#F2EDE5" stroke-opacity=".55" stroke-width="1.8" fill="none" stroke-linecap="round">{wh}</g>')
    o.append('<g class="bf-cat-eyes">' + "".join(eye_svg(x, y, r, f"{uid}-eye") for x, y, r in parts["eyes"]) + "</g></svg>")
    return "".join(o)

def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "saida")
    os.makedirs(out, exist_ok=True)
    cache = os.path.join(HERE, "gato_dorso.json")
    if len(sys.argv) > 2:
        outline = trace_cat(sys.argv[2]); json.dump(outline, open(cache, "w"))
    outline = json.load(open(cache))
    fonts = load_fonts()
    els = build(fonts, outline)
    parts = cat_parts(False)
    view = "20 20 1110 1050"
    files = {
        "blackforge-logo-empilhado-claro.svg": render(els, parts, "claro", "bfc", view, "BLACK FORGE"),
        "blackforge-logo-empilhado.svg": render(els, parts, "escuro", "bfe", view, "BLACK FORGE"),
        "blackforge-logo-mono.svg": render(els, parts, "mono", "bfm", view, "BLACK FORGE"),
    }
    hl = build_horizontal(fonts, els)
    files["blackforge-logo-horizontal.svg"] = render_horizontal(els, parts, hl, "bfh", "escuro")
    files["blackforge-logo-horizontal-claro.svg"] = render_horizontal(els, parts, hl, "bfhc", "claro")
    files["blackforge-logo-compacto.svg"] = render_horizontal(els, parts, hl, "bfk", "escuro", with_tail=False, whiskers=False)
    files["blackforge-simbolo-gato.svg"] = render_symbol(outline, parts, "bfs")
    files["favicon.svg"] = render_symbol(outline, parts, "bff", bg="red", rim=False, size_view="496 -34 448 448")
    for name, svg in files.items():
        open(os.path.join(out, name), "w").write(svg)
    json.dump({k: els[k] for k in ("bbox_black", "bbox_forge")}, open(os.path.join(out, "_medidas.json"), "w"))
    print("ok", list(files))

if __name__ == "__main__":
    main()
