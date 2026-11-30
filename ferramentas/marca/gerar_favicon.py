"""BLACK FORGE: favicon oficial (cabeça do gato preto, olhos claros, fundo preto e detalhes vermelhos).

Gera na RAIZ do site (URLs estáveis, como o Google recomenda):
  favicon.ico            16, 32 e 48 px (versão simplificada nos tamanhos pequenos)
  favicon-48x48.png      Google pede múltiplos de 48 px
  favicon-96x96.png
  favicon-192x192.png    Android / manifesto
  favicon-512x512.png    Android / manifesto
  apple-touch-icon.png   180 x 180, fundo preto sem transparência (iOS)

O desenho em vetor fica em ferramentas/marca/favicon-mestre.svg (fonte para edições futuras).
Uso: python3 gerar_favicon.py <pasta-do-site>
Requer: rsvg-convert (librsvg) e Pillow. A cabeça vem do mesmo traçado da logo (gato_dorso.json).
"""
import json, os, subprocess, sys, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gerar_marca as g  # noqa: E402  (mesmas curvas da logo)

RED = "#B81E2B"        # vermelho da marca, um pouco mais vivo para aparecer em 16 px sobre o preto
RED_DEEP = "#A61924"
BG = "#090909"
CX, CY, SIDE = 717, 205, 462          # quadrado centrado na cabeça (unidades da logo)


def eye(cx, cy, rot, scale, pupil=True):
    w, h = 46 * scale, 24 * scale
    almond = (f"M{cx-w/2:.1f} {cy:.1f} C{cx-w/4:.1f} {cy-h*0.75:.1f} {cx+w/4:.1f} {cy-h*0.75:.1f} {cx+w/2:.1f} {cy-h*0.12:.1f} "
              f"C{cx+w/4:.1f} {cy+h*0.62:.1f} {cx-w/4:.1f} {cy+h*0.62:.1f} {cx-w/2:.1f} {cy:.1f} Z")
    out = f'<g transform="rotate({rot} {cx} {cy})"><path d="{almond}" fill="url(#olho)"/>'
    if pupil:
        pw = 5.2 * scale
        out += (f'<path d="M{cx} {cy-h*0.46:.1f} C{cx+pw:.1f} {cy-h*0.18:.1f} {cx+pw:.1f} {cy+h*0.18:.1f} {cx} {cy+h*0.4:.1f} '
                f'C{cx-pw:.1f} {cy+h*0.18:.1f} {cx-pw:.1f} {cy-h*0.18:.1f} {cx} {cy-h*0.46:.1f} Z" fill="#090909"/>')
    return out + "</g>"


def favicon_svg(head, ears, full_bleed=False, small=False):
    """small=True: cabeça maior no quadro, traço vermelho mais grosso e olhos sem pupila (16 e 32 px)."""
    side, cy = (404, 208) if small else (SIDE, CY)
    rim = 40 if small else 15
    eye_scale = 1.75 if small else 1.3
    radius = 0 if full_bleed else side * 0.22
    x0, y0 = CX - side / 2, cy - side / 2
    eyes = [(664, 262, -8), (770, 270, 10)]
    if small:
        eyes = [(660, 262, -8), (774, 270, 10)]
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:g} {y0:g} {side} {side}" width="512" height="512">',
         '<title>BLACK FORGE</title>',
         '<defs><radialGradient id="olho" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#FCF8E8"/>'
         '<stop offset=".6" stop-color="#EDE6C0"/><stop offset="1" stop-color="#C4BA85"/></radialGradient>'
         '<linearGradient id="pelo" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="380">'
         '<stop offset="0" stop-color="#262423"/><stop offset=".45" stop-color="#121111"/><stop offset="1" stop-color="#050505"/></linearGradient>'
         f'<clipPath id="cabeca"><path d="{head}"/></clipPath></defs>',
         f'<rect x="{x0:g}" y="{y0:g}" width="{side}" height="{side}" rx="{radius:.1f}" fill="{BG}"/>']
    if not small:  # brilho vermelho discreto atrás da cabeça
        o.append(f'<circle cx="{CX}" cy="{cy + 40}" r="{side * 0.42:.0f}" fill="{RED_DEEP}" fill-opacity=".16"/>')
    o.append(f'<path d="{head}" fill="url(#pelo)" stroke="{RED}" stroke-width="{rim}" stroke-linejoin="round" paint-order="stroke"/>')
    # orelhas internas vermelhas, recortadas pelo contorno da cabeça
    o.append(f'<g fill="{RED}" clip-path="url(#cabeca)">' + "".join(f'<path d="{d}"/>' for d in ears) + "</g>")
    if not small:
        o.append('<path d="M708 326 L732 326 L720 340 Z" fill="#3A3436"/>')
    o.append("".join(eye(x, y, r, eye_scale, pupil=not small) for x, y, r in eyes))
    o.append("</svg>")
    return "".join(o)


def render_png(svg_text, size, path):
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as f:
        f.write(svg_text)
    subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size), "-o", path, f.name], check=True)
    os.unlink(f.name)


def main():
    site = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "saida")
    outline = json.load(open(os.path.join(HERE, "gato_dorso.json")))
    head = g.catmull_path(g.cat_head_outline(outline), closed=True, tension=0.5)
    ears = g.cat_parts(False)["ear_inner"]
    big = favicon_svg(head, ears)
    small = favicon_svg(head, ears, small=True)
    apple = favicon_svg(head, ears, full_bleed=True)
    open(os.path.join(HERE, "favicon-mestre.svg"), "w").write(big + "\n")
    for size, name, svg in [(48, "favicon-48x48.png", big), (96, "favicon-96x96.png", big), (192, "favicon-192x192.png", big),
                            (512, "favicon-512x512.png", big), (180, "apple-touch-icon.png", apple)]:
        render_png(svg, size, os.path.join(site, name))
    # apple-touch-icon sem transparência (o iOS trocaria por preto de qualquer jeito)
    ap = Image.open(os.path.join(site, "apple-touch-icon.png")).convert("RGBA")
    flat = Image.new("RGB", ap.size, BG); flat.paste(ap, mask=ap.split()[3]); flat.save(os.path.join(site, "apple-touch-icon.png"), optimize=True)
    # favicon.ico: 16 e 32 da versão simplificada, 48 da versão detalhada
    tmp = tempfile.mkdtemp()
    frames = []
    for size, svg in [(16, small), (32, small), (48, big)]:
        p = os.path.join(tmp, f"{size}.png"); render_png(svg, size, p); frames.append(Image.open(p).convert("RGBA"))
    frames[-1].save(os.path.join(site, "favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=frames[:-1])
    for name in ("favicon-48x48.png", "favicon-96x96.png", "favicon-192x192.png", "favicon-512x512.png"):
        Image.open(os.path.join(site, name)).save(os.path.join(site, name), optimize=True)
    print("ok")


if __name__ == "__main__":
    main()
