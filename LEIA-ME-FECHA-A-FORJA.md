# BLACK FORGE — campanha FECHA A FORJA (45% OFF + frete grátis)

"FECHA A FORJA" é o **nome da campanha**. O site não diz em lugar nenhum que a loja vai fechar, não mostra prazo e não tem contagem regressiva.

## Onde fica o controle
Tudo sai de **um arquivo**: `campanha.js`. Ele é **idêntico** no site e no servidor de pagamentos (`black-forge-pagamentos/campanha.js`).
O site só mostra os preços; quem calcula o valor cobrado é o servidor, com as mesmas regras (o teste `testes/campanha.test.js` do servidor confere se os dois arquivos são iguais).

| O que fazer | Onde |
|---|---|
| Ligar/desligar | `CAMPANHA.ativa` (`true`/`false`) |
| Mudar o percentual | `CAMPANHA.percentual` (inteiro de 1 a 90) |
| Frete grátis | `CAMPANHA.freteGratis` |
| Tirar produtos ou coleções da campanha | `CAMPANHA.excluirIds` / `CAMPANHA.excluirColecoes` |
| Data de início/fim (opcional, sem contador no site) | `CAMPANHA.inicio` / `CAMPANHA.fim` (ISO com fuso) |
| Reajuste de 10% (depois da campanha, com aprovação) | `REAJUSTE.ativo` (hoje `false`) |

Para mudar: edite o `campanha.js` **nos dois repositórios**, publique **primeiro o servidor** (Render) e depois o site (GitHub Pages).

## Regras de preço
- O preço anterior mostrado é o **preço praticado** até hoje (campo `price` do catálogo). Nenhum preço do catálogo foi alterado.
- Preço da campanha = preço praticado − 45%, em centavos, arredondado por unidade (meio centavo para cima). Ex.: R$ 129,90 → **R$ 71,45**.
- Durante a campanha, o "de" das coleções (`compareAtPrice`, ex.: R$ 159,90 do DROP ORIGINAL) **não aparece**: só existe um desconto, sobre o preço real.
- Cupons (ex.: BLACK15) ficam fora do ar durante a campanha: o campo some do carrinho e do pedido, o cupom salvo no navegador não é enviado e o servidor recusa qualquer cupom com a mensagem "Durante a campanha FECHA A FORJA o desconto de 45% já é automático. Cupons não são cumulativos." Quando a campanha for desligada, o BLACK15 volta sozinho.
- Desligar a campanha restaura todos os preços na hora (não há preço para "voltar": o catálogo nunca foi mexido).

## Reajuste de 10% (preparado, NÃO aplicado)
- Tabela prevista: `precos/reajuste-10-previsto.csv` (preço atual → +10%, arredondado). Ex.: R$ 129,90 → R$ 142,89.
- O reajuste **não pode** ficar ligado junto com a campanha: o `campanha.js` recusa a combinação e o servidor não sobe.
- O preço reajustado **não** deve ser usado como "preço anterior" de nenhuma promoção.
- Para aplicar no futuro (com aprovação): desligue a campanha e mude `REAJUSTE.ativo` para `true` nos dois repositórios.

## Backup e auditoria (pasta `precos/`)
- `precos-praticados-2026-12-16.json` e `.csv`: todos os 321 itens do catálogo (202 à venda) com preço praticado, `compareAtPrice`, preços por modelo e situação.
- `campanha-fecha_a_forja-45.csv`: preço anterior, preço da campanha e desconto de cada produto à venda (incluindo os 3 modelos da BF-020).
- `reajuste-10-previsto.csv`: reajuste previsto, não aplicado.
- Para gerar de novo: `node ferramentas/precos/gerar-tabelas.js AAAA-MM-DD`.

## O que muda nas telas (com a campanha ligada)
- Faixa no topo de todas as páginas com cabeçalho: **FECHA A FORJA • 45% OFF • FRETE GRÁTIS** (leva ao catálogo).
- Home: slide principal da campanha (gato oficial, "45% OFF EM TODO O SITE", "FRETE GRÁTIS", botão **EXPLORAR A LIQUIDAÇÃO** → catálogo), faixa do meio e pergunta frequente sobre frete.
  Com a campanha desligada, o slide nem aparece e o banner abre no destaque normal.
- Cards (home, catálogo, filtros, busca, DROP ORIGINAL), espiar e página do produto: preço anterior riscado, preço com 45% OFF, selo **FECHA A FORJA** e **FRETE GRÁTIS**.
- Carrinho e pedido: cada linha com o preço anterior e o da campanha; linha "FECHA A FORJA (45% OFF)"; frete GRÁTIS; total confirmado pelo servidor.
- Stripe: itens com o preço da campanha e "antes R$ …" no nome; frete R$ 0,00 "Frete grátis • FECHA A FORJA"; Pix e cartão como antes.
- Termos de compra e política de entrega: aviso da campanha (gerado do `campanha.js`).
- Página do produto: dados estruturados (JSON-LD `Product`) com o preço da campanha e frete 0 (sem avaliações nem estoque inventados).
- Meta Pixel: ViewContent e AddToCart enviam o preço da campanha; InitiateCheckout e Purchase usam o total do servidor.
- BALCKER: mantém a identidade própria (sem o gato); só a faixa do topo aparece.

## Arquivos
- `campanha.js` — regras (compartilhado com o servidor)
- `campanha-site.js` — desenho das telas (faixa, preço, selos, textos, JSON-LD)
- `campanha.css` — visual da campanha
- Integrações: `cupom.js`, `variacoes.js`, `bf-featured.js`, `render_catalogo.js`, `produto.js`, `carrinho.js`, `pedido.js`, `drop.js`, `home.js`, `navbar-menu.js`, `meta-eventos.js` e os HTML que carregam os arquivos.
