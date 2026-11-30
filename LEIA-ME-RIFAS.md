# BLACK FORGE — Área de rifas ENCERRADA (30/11/2026)

A área de rifas foi removida do site. A loja volta a focar exclusivamente em moda alternativa, coleções e no lançamento da BALCKER.

## O que existia (PR #5, de 27/11/2026)
- `rifas.html` (também acessível como `/rifas`): página da campanha “RIFA BLACK FORGE”, com cartela de 01 a 50, seleção de números, botão de WhatsApp, regulamento e prévia interna (`?previa=1`).
- `rifas.js`, `rifas.css`, `rifas-config.js`: lógica, visual e configuração exclusivos da página.
- Links “RIFAS” no menu (`navbar-menu.js`) e “Rifas Black Forge” no rodapé (`site-footer.js`).
- **Estado no momento da remoção:** “Campanha em preparação”, com `ativa: false` e `api: null`.
  - O site **nunca** cobrou, reservou números, exibiu chave Pix, publicou data de sorteio ou mostrou resultados.
  - O botão do WhatsApp só abria uma mensagem pedindo informações, sem números e sem valores.
  - Nenhum dado era salvo no navegador.

## O que foi feito nesta remoção (branch `chore/remover-rifas`)
| Arquivo | Ação |
|---|---|
| `navbar-menu.js` | link RIFAS removido. A melhoria que destaca páginas sem `.html` (`/balcker`) foi mantida, porque vale para o site todo |
| `site-footer.js` | link “Rifas Black Forge” removido |
| `rifas.html` | trocado por uma **página informativa de encerramento**, para que links antigos para `/rifas` e `rifas.html` não quebrem: `noindex`, canonical para a home, links para catálogo, home e BALCKER, e contato de atendimento |
| `rifas.js`, `rifas.css`, `rifas-config.js` | **removidos**: eram exclusivos da rifa e não são usados por nenhuma outra página |
| Imagens | nenhuma imagem de rifa existia no repositório (`imagem: null`) |

Os arquivos removidos continuam no histórico do Git (commit `dd2fb71`) e podem ser recuperados se um dia for necessário.

**Não alterados:** catálogo, carrinho, checkout Stripe, webhooks, pedidos, cupons, Black Friday, entrega, Meta Pixel/API de Conversões, BALCKER e SEO das páginas de produto.

## Dados e Supabase
- O backend (`black-forge-pagamentos`) **não tem** nenhuma rota, tabela ou código de rifa. As tabelas `rifa_campanhas`, `rifa_participantes`, `rifa_numeros` e `rifa_historico` existiam **só como proposta** neste documento e nunca foram criadas pelo código.
- **Verificação recomendada (somente leitura):** se alguém criou essas tabelas manualmente, rode no SQL Editor do Supabase:
  ```sql
  select table_name from information_schema.tables
  where table_schema = 'public' and table_name like 'rifa%';
  ```
  - **Nenhuma linha:** não há nada a preservar.
  - **Se aparecer alguma tabela:** **não apague.** Exporte os dados (Table Editor > Export to CSV), mantenha o RLS ligado e sem políticas públicas, e decida a retenção com o contador ou advogado. Nenhum comando destrutivo foi executado.
- Se houve participação combinada **fora do site** (por exemplo, por WhatsApp), essas conversas e comprovantes ficam no celular e no banco da loja. Guarde-os para eventual reembolso ou atendimento.

## Pendências fora deste PR
- **PR #6** (`feature/rifa-data-sorteio`, “data do sorteio 10/12/2026 e resultado auditável”) ficou sem função. Recomendação: **fechar sem merge**. A branch pode ser apagada depois, porque o conteúdo continua no histórico do PR.
