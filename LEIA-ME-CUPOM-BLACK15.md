# BLACK FORGE — cupom BLACK15 | 30/11/2026

A Black Friday acabou e o BLACK5 foi encerrado. O cupom vigente é o **BLACK15**.

> **16/12/2026:** enquanto a campanha FECHA A FORJA estiver ligada (`campanha.js`), o BLACK15 fica fora do ar (sem desconto duplo) e volta sozinho quando ela for desligada. Veja `LEIA-ME-FECHA-A-FORJA.md`.

| Regra | Valor |
|---|---|
| Código | `BLACK15` |
| Desconto | 15%, percentual, sobre o subtotal dos produtos |
| Frete | sem desconto (calculado pelo servidor) |
| Acúmulo | não acumula com outros cupons nem com descontos automáticos; um cupom por pedido |
| Validade | sem data de expiração |
| Validação | **no servidor** (`black-forge-pagamentos`, `cupons.json`) |

## Onde fica no site
- `cupom.js`: cupom divulgado (`window.BFPromo`). Mostra a prévia de preço na página do produto, valida o cupom no carrinho e no checkout pela API `/api/checkout/quote`, monta o botão "copiar" e remove do navegador o BLACK5 que ainda estivesse salvo.
- `cupom.css`: campo de cupom, totais e prévia de preço.
- Faixa no topo de todas as páginas da loja ("15% OFF COM O CUPOM BLACK15" + COPIAR) em `navbar-menu.js`, e faixa da home em `index.html` / `home.js`.
- Carrinho (`carrinho.js`) e checkout (`pedido.js`) mostram **"Cupom BLACK15 aplicado — 15% OFF"** e, depois da cotação do servidor, subtotal, desconto, frete e total.

## Trocar ou encerrar o cupom no futuro
1. **Servidor** (`black-forge-pagamentos/cupons.json`): mude `active` do cupom antigo para `false` e adicione o novo. Publique.
2. **Site**:
   - em `cupom.js`, altere `PROMO` (código e percentual) e coloque o código antigo em `RETIRED`;
   - revise os textos fixos (`pedido.html`, perguntas frequentes em `index.html`, `politica-entrega.html`, `termos-de-compra.html`).

## Ordem de publicação
Publique **primeiro o servidor de pagamentos** (Render) e **depois o site** (GitHub Pages).
Com o site novo e o servidor antigo, o servidor ainda aplicaria a Black Friday e recusaria o BLACK15.
