"""Gera a imagem de prévia de link (Open Graph / WhatsApp) da BLACK FORGE.

Usa EXATAMENTE a logo oficial (marca/blackforge-logo-oficial.png, a mesma da
foto de perfil do Instagram @lojablackforge), sem redesenhar nada: só
redimensiona e centraliza sobre fundo preto em 1200x630.

A logo ocupa 560 px de altura (35 px de respiro em cima e embaixo) e fica
centralizada, com ~320 px livres em cada lateral. Assim ela continua inteira
mesmo quando o WhatsApp ou outro app recorta a prévia em quadrado.

Uso (na raiz do repositório):
    python3 ferramentas/marca/gerar_preview_social.py
"""
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
ORIGEM = RAIZ / "marca" / "blackforge-logo-oficial.png"
DESTINO = RAIZ / "black-forge-social-preview.jpg"

LARGURA, ALTURA = 1200, 630
ALTURA_LOGO = 560


def main() -> None:
    logo = Image.open(ORIGEM).convert("RGBA")
    lado = ALTURA_LOGO
    logo = logo.resize((lado, lado), Image.LANCZOS)

    tela = Image.new("RGBA", (LARGURA, ALTURA), (0, 0, 0, 255))
    x = (LARGURA - lado) // 2
    y = (ALTURA - lado) // 2
    tela.alpha_composite(logo, (x, y))

    tela.convert("RGB").save(
        DESTINO, "JPEG", quality=88, optimize=True, progressive=True,
        subsampling=0,
    )
    print(f"{DESTINO.name}: {DESTINO.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
