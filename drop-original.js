/* BLACK FORGE — coleção DROP ORIGINAL (40 modelos de camisetas oversized produzidas sob demanda pela Gubo).
   ESTE MESMO ARQUIVO roda no site e no servidor de pagamentos (black-forge-pagamentos/drop-original.js):
   preço, tamanhos, cores e vínculo de produção nunca divergem. Ao editar, copie para os dois repositórios.

   COMO LIBERAR UM MODELO PARA VENDA (somente depois de conferir na Gubo):
     1. producao.produto_id = código do produto no Gubo Studio (ex.: "P261210312").
     2. producao.variantes = SKU de CADA tamanho × cor na Gubo, no formato "M|Preto": "SKU-DA-VARIANTE"
        (o SKU que a API Gubo aceita em POST /pedidos/por-variante: o padrão da Gubo ou o "SKU da loja"
        vinculado no Studio). Tamanho/cor sem variante na Gubo não pode ficar na lista de tamanhos/cores.
     3. Ajuste "tamanhos" e "cores" para exatamente o que existe na Gubo.
     4. Confirme a arte final (DTF) aprovada na Gubo: os mockups do site são ilustrativos.
     5. Troque status para "venda".
   O item só fica comprável quando tudo isso está completo; o servidor recusa o resto.

   status: "venda" (comprável) · "em_breve" (aparece no site, sem compra) · "rascunho" (não aparece). */
(function () {
  "use strict";
  var DROP = {
    colecao: "drop-original",
    nome: "DROP ORIGINAL — BLACK FORGE",
    subtitulo: "FORGED IN DARKNESS",
    categoria: "CAMISETAS OVERSIZED",
    preco: 129.90,            // valor cobrado por unidade (antes de frete e cupom válido)
    precoOriginal: 159.90,    // exibido riscado
    fornecedor: "Gubo",
    // Tamanhos de referência da modelagem anterior. Confirmar por produto na Gubo antes de vender.
    tamanhos: ["P", "M", "G", "GG", "XG", "XGG"],
    linhas: [
      { slug: "feline-cult", nome: "FELINE CULT", texto: "Estética felina, sombria e gótica." },
      { slug: "eastern-forge", nome: "EASTERN FORGE", texto: "Estética japonesa e alternativa." },
      { slug: "forge-originals", nome: "FORGE ORIGINALS", texto: "Streetwear autoral." }
    ]
  };

  // Medidas da modelagem "Camiseta Oversized" da Gubo, em cm (peça pronta, esticada numa mesa).
  // Conferidas na ficha técnica dos produtos P261210312 e P261210290 no Gubo Studio em 06/12/2026.
  var TABELA_MEDIDAS = {
    fonte: "ficha técnica do fornecedor (Gubo), modelo Camiseta Oversized",
    unidade: "cm",
    tolerancia: 2,
    colunas: [
      { chave: "altura", letra: "A", nome: "Altura", como: "Do ponto mais alto do ombro, junto à gola, até a barra." },
      { chave: "torax", letra: "B", nome: "Tórax", como: "Com a peça esticada numa mesa, de axila a axila (não é a circunferência)." },
      { chave: "manga", letra: "C", nome: "Manga", como: "Da costura do ombro até a barra da manga." }
    ],
    linhas: {
      "P": [78.5, 60, 26], "M": [79, 62, 27], "G": [79.5, 66, 28],
      "GG": [82, 68, 30], "XG": [83, 69, 31], "XGG": [84, 71, 32]
    }
  };

  // Especificações da mesma ficha técnica da Gubo. Só aparecem no site com confirmadas: true.
  var ESPECIFICACOES = {
    confirmadas: true,
    fonte: "Ficha técnica da Gubo · Camiseta Oversized (06/12/2026)",
    itens: ["100% algodão", "Malha de 240 g/m²", "Peso aproximado de 250 g por peça", "Estampa em DTF", "Modelagem ampla, mangas até o cotovelo"]
  };

  var IMG = "imagens/drop-original/";
  var producaoPendente = function () { return { fornecedor: "Gubo", produto_id: null, variantes: {} }; };

  var MODELOS = [
    // ---------- FELINE CULT ----------
    { n: 1, slug: "whisker-cross", nome: "Whisker Cross", linha: "feline-cult", cores: ["Preto", "Cinza"],
      fotos: { "Preto": "whisker-cross", "Cinza": "whisker-cross-cinza" }, status: "em_breve",
      producao: { fornecedor: "Gubo", produto_id: "P261210312", variantes: {} },
      pendencia: "Produto existe na Gubo (P261210312) com a arte desta foto; o pacote de expansão trouxe outra versão (olhos acima da cruz), não usada. Na Gubo, as artes da frente e das costas estão com resolução baixa e as variantes ainda não têm SKU vinculado.",
      descricao: "Uma cruz alongada atravessa as costas, cercada por olhos vermelhos e bigodes felinos que surgem do escuro. Na frente, a assinatura BLACK FORGE discreta no peito. Modelagem oversized para quem veste o próprio culto." },
    { n: 2, slug: "burning-eyes", nome: "Burning Eyes", linha: "feline-cult", cores: ["Off-white"], status: "em_breve",
      descricao: "Chamas vermelhas sobem pelas costas e desenham olhos felinos ao redor da frase BORN IN THE FLAMES, com um pequeno gato na base do fogo. Assinatura BLACK FORGE no peito." },
    { n: 3, slug: "shadow-scratch", nome: "Shadow Scratch", linha: "feline-cult", cores: ["Off-white"], status: "em_breve",
      descricao: "Três garras rasgam as costas abaixo do nome BLACK FORGE e revelam um gato de olhos vermelhos escondido no escuro. No peito, a assinatura marcada por arranhões vermelhos; na barra, uma pequena pegada." },
    { n: 4, slug: "tail-sigil", nome: "Tail Sigil", linha: "feline-cult", cores: ["Preto"], status: "em_breve",
      descricao: "BLACK FORGE em letras góticas envolvidas por uma cauda felina que termina em vermelho, com olhos que espiam entre as letras. Assinatura no peito e pegada discreta na nuca." },
    { n: 5, slug: "chain-ghost", nome: "Chain Ghost", linha: "feline-cult", cores: ["Preto"], status: "em_breve",
      descricao: "Uma corrente partida forma um círculo ao redor de olhos felinos vermelhos e da frase NO GODS. NO MASTERS., com uma cauda vermelha escapando do elo. Assinatura BLACK FORGE no peito." },
    { n: 6, slug: "night-ember", nome: "Night Ember", linha: "feline-cult", cores: ["Preto"], status: "em_breve",
      descricao: "Uma lua em brasa vermelha guarda a silhueta de um gato, sob uma estrela e acima do nome BLACK FORGE. Assinatura discreta no peito." },
    { n: 7, slug: "silent-fang", nome: "Silent Fang", linha: "feline-cult", cores: ["Off-white"], status: "em_breve",
      descricao: "Um rosto felino emerge da névoa nas costas, presas à mostra e olhar fixo, sob o nome BLACK FORGE em letras góticas. Contraste do preto com o off-white e assinatura vermelha no peito." },
    { n: 8, slug: "ninth-life", nome: "Ninth Life", linha: "feline-cult", cores: ["Preto"], status: "em_breve",
      descricao: "O gato da nona vida observa de dentro de um círculo ritual de estrelas vermelhas, abaixo do nome BLACK FORGE. Visual sombrio, detalhes em vermelho e assinatura no peito." },
    { n: 9, slug: "cathedral", nome: "Cathedral", linha: "feline-cult", cores: ["Off-white"], status: "em_breve",
      descricao: "Um gato guardião sentado no vitral de uma catedral gótica, com arcos, pináculos e vidros vermelhos estampados nas costas. Assinatura BLACK FORGE com cruz no peito." },
    { n: 10, slug: "phantom-trace", nome: "Phantom Trace", linha: "feline-cult", cores: ["Cinza"], status: "em_breve",
      descricao: "A silhueta de um gato se desfaz em fumaça pelas costas, marcada por uma pequena estrela vermelha. Uma peça minimalista e misteriosa, com a assinatura BLACK FORGE no peito." },
    // ---------- EASTERN FORGE ----------
    { n: 11, slug: "kuro-neko", nome: "Kuro Neko", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "O gato negro sob o sol vermelho, em traço de tinta japonesa, com ideogramas e galho florido. Nas costas, o nome BLACK FORGE; no peito, a assinatura com cauda felina." },
    { n: 12, slug: "oni-seal", nome: "Oni Seal", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "A máscara de um oni em vermelho e prata, cercada por um selo circular, ocupa as costas. Assinatura BLACK FORGE com selo vermelho no peito." },
    { n: 13, slug: "crimson-ronin", nome: "Crimson Ronin", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "Um ronin de chapéu de palha e capa ao vento caminha diante do sol vermelho, em pinceladas de tinta escura. BLACK FORGE nas costas e assinatura no peito." },
    { n: 14, slug: "shinigami", nome: "Shinigami", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "O deus da morte com sua foice sob a lua crescente vermelha, envolto em névoa, abaixo do nome BLACK FORGE. Assinatura com lua no peito." },
    { n: 15, slug: "broken-katana", nome: "Broken Katana", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "Uma katana vertical atravessa o sol vermelho, com bigodes felinos marcando a lâmina nas costas. Assinatura BLACK FORGE com traço vermelho no peito." },
    { n: 16, slug: "black-koi", nome: "Black Koi", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "Duas carpas koi em preto e cinza giram em círculo diante do sol vermelho, em estilo de tinta oriental. BLACK FORGE nas costas e assinatura no peito." },
    // ---------- FORGE ORIGINALS ----------
    { n: 17, slug: "moon-watcher", nome: "Moon Watcher", linha: "forge-originals", cores: ["Off-white"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Um gato encapuzado vigia diante da lua vermelha, entre nuvens e estrelas, com MOON WATCHER em letreiro vermelho. Logo BLACK FORGE com gato no peito." },
    { n: 18, slug: "akane-requiem", nome: "Akane Requiem", linha: "forge-originals", cores: ["Vinho"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil da Gubo e confirmar se a cor vinho existe no fornecedor.",
      descricao: "Uma gueixa de olhar sereno entre flores vermelhas e um gato negro, com AKANE REQUIEM em letreiro pincelado. Base vinho e logo BLACK FORGE com gato no peito." },
    { n: 19, slug: "shadow-yamato", nome: "Shadow Yamato", linha: "forge-originals", cores: ["Preto"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Um samurai felino entre pagodes, lua vermelha e ideogramas, com SHADOW YAMATO em vermelho. Logo BLACK FORGE com gato no peito." },
    { n: 20, slug: "crimson-miko", nome: "Crimson Miko", linha: "forge-originals", cores: ["Off-white"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Uma sacerdotisa sob o portal torii, cercada de lanternas e flores vermelhas, com um gato negro aos pés e CRIMSON MIKO em letreiro. Logo BLACK FORGE no peito." },
    { n: 21, slug: "iron-oni", nome: "Iron Oni", linha: "forge-originals", cores: ["Preto"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Um guerreiro com máscara oni felina avança entre nuvens e chamas vermelhas, com IRON ONI em letreiro pincelado. Logo BLACK FORGE no peito." },
    { n: 22, slug: "forged-ronin", nome: "Forged Ronin", linha: "forge-originals", cores: ["Preto"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Um ronin felino de chapéu de palha empunha a espada diante do sol vermelho, com ideogramas e FORGED RONIN em vermelho. Logo BLACK FORGE no peito." },
    { n: 23, slug: "twin-blades", nome: "Twin Blades", linha: "forge-originals", cores: ["Off-white"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Um gato espadachim com duas lâminas em pleno movimento, entre traços vermelhos e o sol nascente, com TWIN BLADES em letreiro. Logo com espadas cruzadas no peito." },
    { n: 24, slug: "cult-nocturne", nome: "Cult Nocturne", linha: "forge-originals", cores: ["Preto"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Uma figura encapuzada diante de uma catedral sombria e da lua vermelha, com CULT NOCTURNE em letreiro vermelho. Logo BLACK FORGE no peito." },
    { n: 25, slug: "against-the-night", nome: "Against the Night", linha: "forge-originals", cores: ["Preto"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "Um gato negro abraça o globo cercado por um anel vermelho, com AGAINST THE NIGHT nas costas. Na frente, o logo BLACK FORGE em selo oval." },
    { n: 26, slug: "ember-script", nome: "Ember Script", linha: "forge-originals", cores: ["Off-white"], status: "em_breve",
      pendencia: "Validar a escala da estampa na área útil de impressão da Gubo; substituir o mockup se a impressão real for menor.",
      descricao: "BLACK FORGE em grafia pincelada toma a frente, com respingos vermelhos e um gato no alto do letreiro. Nas costas, um pequeno gato negro na nuca." },
    // ---------- EXPANSÃO (pacote de 06/12/2026) ----------
    { n: 27, slug: "paw-sigil", nome: "Paw Sigil", linha: "feline-cult", cores: ["Off-white"], status: "em_breve",
      producao: { fornecedor: "Gubo", produto_id: "P261210290", variantes: {} },
      pendencia: "Produto existe na Gubo (P261210290), mas lá aparece em Preto e a arte tem letras pretas que somem no tecido preto: confirmar a cor Off-white. Duas das quatro artes estão com resolução baixa e as variantes ainda não têm SKU vinculado.",
      descricao: "Quatro garras em chamas pretas e vermelhas formam uma pegada ritual ao redor de uma estrela, com um pequeno gato na base e a frase FOR THOSE WHO LEAVE TRACES. Nas costas, o nome BLACK FORGE; no peito, a assinatura com a pata vermelha." },
    { n: 28, slug: "fallen-sakura", nome: "Fallen Sakura", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "Uma jovem com máscara de raposa entre galhos de cerejeira, com um portal torii ao fundo e um gato negro ao lado, sob o letreiro vermelho FALLEN SAKURA. Assinatura BLACK FORGE com flores no peito." },
    { n: 29, slug: "hannya-forge", nome: "Hannya Forge", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "Metade gato, metade máscara Hannya: um rosto dividido sob a lua vermelha, envolto em fumaça, com HANNYA FORGE em letreiro pincelado. Assinatura BLACK FORGE no peito." },
    { n: 30, slug: "crimson-shrine", nome: "Crimson Shrine", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "Um portal torii vermelho com lanternas acesas guarda uma sacerdotisa e um gato negro sentado ao seu lado, com CRIMSON SHRINE em letreiro vermelho. Assinatura BLACK FORGE no peito." },
    { n: 31, slug: "lunar-chapel", nome: "Lunar Chapel", linha: "forge-originals", cores: ["Preto"], status: "em_breve",
      descricao: "Uma capela gótica de pináculos afiados sob a lua rubra, com olhos felinos vermelhos que observam da escuridão logo abaixo. Assinatura BLACK FORGE no peito." },
    { n: 32, slug: "twin-eclipse", nome: "Twin Eclipse", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "Um guerreiro felino de costas, com duas lâminas e a capa ao vento, diante de um eclipse vermelho, sob o nome BLACK FORGE. Assinatura com espadas cruzadas no peito." },
    { n: 33, slug: "gothic-torii", nome: "Gothic Torii", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "Um gato solitário sentado sob um portal torii de pedra, entre névoa e lua vermelha, numa cena noturna. Assinatura BLACK FORGE no peito." },
    { n: 34, slug: "crimson-veil", nome: "Crimson Veil", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "Uma jovem com máscara de raposa e fita vermelha ao vento segura um gato negro, sob o nome BLACK FORGE. Detalhes em vermelho sobre o preto e assinatura no peito." },
    { n: 35, slug: "broken-chain", nome: "Broken Chain", linha: "feline-cult", cores: ["Preto"], status: "em_breve",
      descricao: "Olhos felinos vermelhos surgem dentro de um elo de correntes partidas, cortado ao meio por uma estrela vermelha. Assinatura BLACK FORGE com corrente no peito." },
    { n: 36, slug: "hannya-cat", nome: "Hannya Cat", linha: "eastern-forge", cores: ["Off-white"], status: "rascunho",
      pendencia: "Mesma composição de Hannya Forge (rosto dividido entre gato e máscara Hannya, lua vermelha): confirmar se é um produto separado ou outra versão do mesmo modelo antes de publicar.",
      descricao: "Rosto felino e máscara Hannya divididos ao meio diante da lua vermelha, com ideogramas e o nome BLACK FORGE." },
    { n: 37, slug: "moonlit-sakura", nome: "Moonlit Sakura", linha: "eastern-forge", cores: ["Preto"], status: "em_breve",
      descricao: "Uma cerejeira de flores vermelhas sob a lua cheia, com um pequeno portal torii e um gato sentado à beira da água, abaixo do nome BLACK FORGE. Assinatura discreta no peito." },
    { n: 38, slug: "sakura-hex", nome: "Sakura Hex", linha: "feline-cult", cores: ["Preto"], status: "em_breve",
      descricao: "Uma flor de cerejeira estilizada em traço fino forma um sigilo com olhos felinos escondidos, cercada por pequenas estrelas. Assinatura BLACK FORGE no peito." },
    { n: 39, slug: "lantern-moon", nome: "Lantern Moon", linha: "eastern-forge", cores: ["Off-white"], status: "em_breve",
      descricao: "Lanternas japonesas pendem de galhos de folhas vermelhas diante da lua rubra, com a silhueta de um gato sobre a água, sob o nome BLACK FORGE. Assinatura no peito." },
    { n: 40, slug: "gothic-revenant", nome: "Gothic Revenant", linha: "forge-originals", cores: ["Preto"], status: "rascunho",
      pendencia: "Composição muito próxima de Cult Nocturne (figura encapuzada entre pináculos góticos e lua vermelha): confirmar se é um produto separado antes de publicar.",
      descricao: "Um gato encapuzado entre arcos góticos e a lua rubra, dentro de um círculo ritual, com o nome BLACK FORGE abaixo." }
  ];

  // Um modelo só é comprável com tudo confirmado: status "venda", produto e variantes reais da Gubo
  // para cada tamanho × cor oferecido, e tabela de medidas preenchida.
  function prontoParaVenda(m) {
    var p = m.producao;
    if (m.status !== "venda" || !TABELA_MEDIDAS || !p || !p.produto_id) return false;
    for (var i = 0; i < m.tamanhos.length; i++) for (var j = 0; j < m.cores.length; j++) {
      if (!p.variantes[m.tamanhos[i] + "|" + m.cores[j]]) return false;
    }
    return true;
  }

  var itens = [];
  MODELOS.forEach(function (m) {
    m.sku = "BF-ORIG-" + ("00" + m.n).slice(-3);
    m.tamanhos = m.tamanhos || DROP.tamanhos.slice();
    m.producao = m.producao || producaoPendente();
    m.fotos = m.fotos || (function () { var f = {}; f[m.cores[0]] = m.slug; return f; })();
    if (m.status === "rascunho") return; // rascunhos ficam só aqui no cadastro
    var cores = m.cores.map(function (c) {
      return { name: c, image: IMG + m.fotos[c] + ".webp", thumb: IMG + m.fotos[c] + "-640.webp",
        alt: "Camiseta oversized " + m.nome + " na cor " + c.toLowerCase() + ", frente e costas (imagem ilustrativa)" };
    });
    itens.push({
      id: m.sku,
      name: "Camiseta Oversized " + m.nome,
      category: DROP.categoria,
      collection: DROP.colecao,
      line: m.linha,
      price: DROP.preco,
      compareAtPrice: DROP.precoOriginal,
      images: cores.map(function (c) { return c.image; }),
      cardImage: cores[0].thumb,
      description: m.descricao,
      imageAlt: cores[0].alt,
      imageNote: "Imagem ilustrativa (mockup digital). A peça é produzida sob encomenda e pode ter pequenas variações de cor e posição da estampa.",
      specs: ESPECIFICACOES.confirmadas ? ESPECIFICACOES.itens.slice() : [],
      sizes: m.tamanhos.slice(),
      colors: m.cores.slice(),
      variants: cores,
      sizeChart: TABELA_MEDIDAS,
      active: prontoParaVenda(m),
      placeholder: false,
      drop: { status: m.status, line: m.linha, pendencia: m.pendencia || null },
      production: { supplier: m.producao.fornecedor, product_id: m.producao.produto_id, variants: m.producao.variantes },
      supplier_search: ""
    });
  });

  var root = typeof window !== "undefined" ? window : this;
  root.BLACK_FORGE_DROP_ORIGINAL = { info: DROP, modelos: MODELOS, tabelaMedidas: TABELA_MEDIDAS, especificacoes: ESPECIFICACOES, itens: itens };
  // Itens publicados entram no catálogo da loja (mesma lista usada pelo carrinho e pelo servidor).
  root.BLACK_FORGE_ITEMS = (root.BLACK_FORGE_ITEMS || []).concat(itens);
})();
