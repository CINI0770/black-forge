# Marca BLACK FORGE (mascote gato preto): como os arquivos foram gerados

Os arquivos em `/marca` são **vetores de verdade** (SVG com curvas), gerados por `gerar_marca.py`:

- **Letras**: contornos das fontes Cinzel (peso 900, condensada a 80%) e Cinzel Decorative Black (K, R, E). Ambas usam a licença SIL OFL (ver `/fontes`).
- **Gato**: contorno redesenhado a partir da referência aprovada (mockup da homepage). O traçado salvo fica em `gato_dorso.json`, então a referência só é necessária para traçar de novo.
- **"OFF" em pincel** (`img/home/off.svg`, faixa do cupom na home): contorno da fonte Kaushan Script (SIL OFL), em vermelho #C8202E (contraste 3,4:1 para texto grande).

Uso: `python3 gerar_marca.py <pasta-saida> [referencia.png]`
(variáveis opcionais: `BF_FONT_DIR`, pasta com as fontes OFL).

As imagens do banner, dos cards de estilo e da faixa (`/img/home`) foram **recortadas do mockup aprovado** (raster, não vetor).
Elas têm resolução limitada (cerca de 1040 px de largura no 2x) e, assim que existirem as fotos originais em alta resolução, devem ser trocadas.
A camiseta com cobra e rosas do banner é **ilustração editorial do mockup**; não é um produto do catálogo.
