# BLACK FORGE — RIFAS (campanhas)

Página nova: `rifas.html` (no GitHub Pages também abre como **/rifas**).
Link **RIFAS** adicionado ao menu principal (`navbar-menu.js`) e ao rodapé (`site-footer.js`).

**Estado atual: CAMPANHA EM PREPARAÇÃO.** Não há cobrança, reserva, Pix nem sorteio.

## Arquivos

| Arquivo | Função |
|---|---|
| `rifas.html` | Página da campanha (abertura, cartela, regulamento, prévia interna) |
| `rifas.css` | Visual da página (preto, grafite, branco envelhecido, correntes, rebites) |
| `rifas.js` | Cartela, seleção, cálculo, mensagem de WhatsApp, travas de conformidade |
| `rifas-config.js` | Dados da campanha. **Arquivo público**: nunca colocar Pix, participantes ou chaves |
| `navbar-menu.js`, `site-footer.js` | Só receberam o link RIFAS (e o destaque do menu aceita URL sem `.html`) |

Nada da Stripe, do carrinho, do checkout, do catálogo, dos preços, do BALCKER, do Meta Pixel ou da API de Conversões foi alterado. A campanha não usa o checkout da loja.

## Como funciona hoje

- Cartela 01–50: 10 colunas no desktop, 5 no celular. Seleção de um ou vários números, com teclado (setas) e leitores de tela.
- **Público:** vê a quantidade escolhida, mas **nenhum valor em reais**. O botão **CONTINUAR PELO WHATSAPP** abre só uma mensagem pedindo informações, sem números nem compra.
- **Prévia interna:** `rifas.html?previa=1` mostra valor unitário planejado (R$ 5,00), total, a mensagem final com números e valores, e o checklist do que falta para ativar.
  - Atenção: essa prévia **não tem senha**. Ela só mostra o que já está no `rifas-config.js`, que é público. Não é um painel administrativo.
- Todos os números aparecem como disponíveis. Nada fica salvo no navegador e nenhum participante é inventado.

## Travas de ativação

A página só sai de "Campanha em preparação" quando, no `rifas-config.js`:

1. `ativa: true`
2. `modalidade: "gratuita"` ou `"paga"`
3. Todos os campos de `conformidade` estão preenchidos com dados reais: organizadora, modalidade legal, autorização (se exigida), link do regulamento, data e método de apuração, condições do prêmio, critérios de participação, política de dados.

Se faltar qualquer item, continua em preparação. Com `"gratuita"`, nenhum valor aparece em lugar nenhum. Com `"paga"`, os valores aparecem e a mensagem do WhatsApp inclui unitário e total.

Ao ativar: trocar `imagem` pela arte aprovada e remover `<meta name="robots" content="noindex">` de `rifas.html`.

## ⚠️ Antes de qualquer ativação: ponto legal

Pela Lei nº 5.768/1971, sorteio feito por empresa como promoção depende de autorização prévia da Secretaria de Prêmios e Apostas (SPA/MF) e é **distribuição gratuita de prêmios**. A venda de números (rifa paga) por empresa comercial, em regra, não é a modalidade autorizada; a exceção prevista são entidades filantrópicas. A apuração é feita pela Loteria Federal. Confirmar com contador ou advogado. O caminho mais provável é a modalidade **gratuita** (por exemplo, sorteio vinculado a compras na loja, com autorização da SPA), e o site já está preparado para isso.

## Data do sorteio e resultado (atualização 28/11/2026)

**Sorteio: 10/12/2026**, no fuso America/Sao_Paulo. O horário fica em branco até ser definido (`sorteio.horario` no `rifas-config.js`, ex.: `"19:00"`).

A data aparece em três pontos: no banner principal ("SORTEIO — 10.12.2026"), numa faixa logo acima da cartela e no regulamento. Antes da apuração, a área de resultado mostra **AGUARDANDO SORTEIO — 10.12.2026**.

**Nada é sorteado automaticamente**, nem à meia-noite, nem em horário nenhum. Visitantes não têm como executar a apuração.

### Como a apuração funciona

Antes desta atualização não existia mecanismo de sorteio. Agora:

- `rifas-apuracao.js` traz a regra. O número sai do **resultado oficial da Loteria Federal** (dezena final do 1º prêmio convertida para a cartela; se o número não tiver participação confirmada, segue para o 2º prêmio, e assim por diante até o 5º). Não há aleatoriedade no computador e não há como escolher o ganhador.
  - Essa regra é uma **proposta**. Ela só vale se constar no regulamento aprovado. Enquanto `sorteio.regra` estiver `null`, nada pode ser apurado.
- `ferramentas/apurar-rifa.mjs` é a ferramenta do administrador e roda no computador dele com Node.js. Ela recusa a apuração quando:
  - a campanha não está regularizada (ativa, modalidade e conformidade completas);
  - a regra ou o concurso da Loteria não estão definidos, ou o concurso informado é outro;
  - ainda não chegou a data (e o horário, se definido) no fuso de Brasília;
  - já existe resultado ou registro de apuração, para evitar repetição acidental;
  - há número repetido, fora da cartela ou com status desconhecido.
  - Só entram números com status **confirmado**.
- Cada apuração gera um registro de auditoria em `ferramentas/registros/` com data e hora, quem apurou, método, concurso, bilhetes, passo a passo e a lista de números válidos. O registro não contém dados pessoais.
- A ferramenta imprime o bloco `resultado` para colar no `rifas-config.js`. A publicação passa por Pull Request, então fica registrada no histórico do GitHub.

### Publicação do resultado

A página **refaz a conta** com os dados publicados. Se o número não conferir, ou se a regra, o concurso ou a data forem diferentes do previsto, o resultado **não aparece** e a página continua em "aguardando". Com resultado válido, a página mostra:

- RESULTADO OFICIAL, NÚMERO CONTEMPLADO, PRÊMIO e SORTEIO REALIZADO EM 10/12/2026;
- em "Como conferir", o método, o concurso, cada passo, os números válidos e o link do resultado da CAIXA;
- a cartela travada.

Dados do contemplado: no máximo primeiro nome e inicial (`--exibicao "Ana S."`). Telefone, CPF e endereço nunca aparecem.

Exemplo de uso (no dia, depois do resultado oficial da Loteria):

```
node ferramentas/apurar-rifa.mjs --campanha vale-compras-250 \
  --participacoes ferramentas/dados/participacoes.json \
  --concurso <nº do concurso> --premios <1º>,<2º>,<3º>,<4º>,<5º> \
  --admin "Seu nome" --exibicao "Primeiro nome e inicial"
```

A pasta `ferramentas/dados/` está no `.gitignore`: exportações com dados pessoais não vão para o repositório público.

## Próxima etapa: backend (não implementado neste PR)

O Supabase do projeto fica no backend `black-forge-pagamentos` (Render), que este PR **não altera**. Para controle real dos números, a proposta é:

### Tabelas (Supabase, novas, sem tocar nas atuais)

```sql
create table rifa_campanhas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  titulo text not null,
  premio text not null,
  descricao text,
  imagem_url text,
  total_numeros int not null check (total_numeros between 1 and 1000),
  valor_unitario_centavos int,           -- null em modalidade gratuita
  modalidade text check (modalidade in ('gratuita','paga')),
  ativa boolean not null default false,
  conformidade jsonb not null default '{}',
  pix_chave text,                         -- só no servidor
  encerrada_em timestamptz,
  criado_em timestamptz not null default now()
);

create table rifa_participantes (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references rifa_campanhas(id),
  nome text not null,
  whatsapp text not null,
  criado_em timestamptz not null default now()
);

create table rifa_numeros (
  campanha_id uuid not null references rifa_campanhas(id),
  numero int not null,
  status text not null default 'disponivel'
    check (status in ('disponivel','reservado','confirmado','cancelado')),
  participante_id uuid references rifa_participantes(id),
  atualizado_em timestamptz not null default now(),
  atualizado_por text,
  primary key (campanha_id, numero)       -- impede duas pessoas com o mesmo número
);

create table rifa_historico (
  id bigserial primary key,
  campanha_id uuid not null,
  numero int,
  de text, para text,
  feito_por text not null,
  feito_em timestamptz not null default now()
);

-- RLS ligado e SEM políticas públicas: só o backend (service role) lê e grava.
alter table rifa_campanhas enable row level security;
alter table rifa_participantes enable row level security;
alter table rifa_numeros enable row level security;
alter table rifa_historico enable row level security;
```

A troca de status deve ser atômica (por exemplo, `update rifa_numeros set status='confirmado' ... where status='reservado' and participante_id = $1`) para que dois administradores não confirmem o mesmo número. Confirmação de pagamento: só manual, por administrador autenticado, depois de conferir o Pix no extrato. Nunca automática por clique ou mensagem.

### Rotas no backend

| Rota | Acesso | Retorno |
|---|---|---|
| `GET /api/rifas/:slug/numeros` | público | `[{ "numero": 7, "status": "confirmado" }]`. Só número e status, sem dados pessoais |
| `GET /api/rifas/:slug/pagamento` | público, **só se campanha paga e liberada** | `{ "chave": "...", "instrucoes": "..." }` |
| `/api/admin/rifas/*` | login (Supabase Auth + lista de e-mails admin) | criar/editar campanha, registrar participante, mudar status, encerrar, histórico, ativar/desativar |

O site já consome as duas rotas públicas: basta preencher `api` no `rifas-config.js`. O painel administrativo deve ficar no backend, com login, e nunca neste repositório público.

## Testes feitos

- Chrome headless, 1440×900 e 390×844: cartela 10×5 e 5×10, seleção 01/07/15/28 → quantidade 4; prévia → R$ 5,00 / R$ 20,00.
- WhatsApp em preparação → só mensagem informativa. Simulação "paga" liberada → mensagem igual ao modelo, com valores; simulação "gratuita" → mesma mensagem sem valores; botão desativado sem números escolhidos.
- Regulamento só aparece com todos os campos preenchidos.
- Fontes externas não carregaram no ambiente de teste (sem internet). **Conferir o visual final no celular e no desktop após publicar.**
