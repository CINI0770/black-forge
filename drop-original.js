/* BLACK FORGE — coleção DROP ORIGINAL (26 camisetas oversized).
   ESTE MESMO ARQUIVO roda no site e no servidor de pagamentos (black-forge-pagamentos/drop-original.js):
   preço, tamanhos, cores e vínculo de produção nunca divergem. Ao editar, copie para os dois repositórios.

   COMO LIBERAR UM MODELO PARA VENDA (somente depois de conferir na Gubo):
     1. Preencha producao.produto_id com o ID real do produto na Gubo.
     2. Preencha producao.variantes com o ID real de CADA tamanho × cor oferecido, no formato
        "M|Preto": "id-da-variante". Tamanho/cor sem variante cadastrada não pode ficar na lista.
     3. Ajuste "tamanhos" e "cores" para exatamente o que existe na Gubo.
     4. Troque status para "venda".
   O item só fica comprável quando os quatro passos estão completos; o servidor recusa o resto.
   A tabela de medidas (TABELA_MEDIDAS) também precisa estar preenchida para abrir as vendas.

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

  // Medidas por tamanho, em cm (largura, comprimento, manga). Preencher com as medidas da modelagem
  // confirmada na Gubo. Enquanto estiver vazia, nenhum modelo abre para venda.
  var TABELA_MEDIDAS = null;
  /* Exemplo de formato:
  TABELA_MEDIDAS = { colunas: ["Largura", "Comprimento", "Manga"],
    linhas: { "P": [0, 0, 0], "M": [0, 0, 0] } }; */

  var IMG = "imagens/drop-original/";
  var producaoPendente = function () { return { fornecedor: "Gubo", produto_id: null, variantes: {} }; };

  var MODELOS = [
    // ---------- FELINE CULT ----------
    { n: 1, slug: "whisker-cross", nome: "Whisker Cross", linha: "feline-cult", cores: ["Preto", "Cinza"],
      fotos: { "Preto": "whisker-cross", "Cinza": "whisker-cross-cinza" }, status: "em_breve",
      descricao: "Uma cruz alongada atravessa as costas, cercada por olhos vermelhos e bigodes felinos que surgem do escuro. Na frente, a assinatura BLACK FORGE discreta no peito. Modelagem oversized para quem veste o próprio culto." },
    { n: 2, slug: "burning-eyes", nome: "Burning Eyes", linha: "feline-cult", cores: ["Off-white"], status: "rascunho",
      pendencia: "Imagem recortada de prancha conceitual; substituir pelo mockup aprovado antes de publicar.",
      descricao: "Chamas vermelhas sobem pelas costas com a frase BORN IN THE FLAMES e um gato no centro do fogo. Assinatura BLACK FORGE no peito." },
    { n: 3, slug: "shadow-scratch", nome: "Shadow Scratch", linha: "feline-cult", cores: ["Off-white"], status: "rascunho",
      pendencia: "Imagem recortada de prancha conceitual; substituir pelo mockup aprovado antes de publicar.",
      descricao: "Três garras rasgam as costas abaixo do nome BLACK FORGE, como se a camiseta tivesse sido marcada por um felino." },
    { n: 4, slug: "tail-sigil", nome: "Tail Sigil", linha: "feline-cult", cores: ["Preto"], status: "rascunho",
      pendencia: "Imagem recortada de prancha conceitual; substituir pelo mockup aprovado antes de publicar.",
      descricao: "BLACK FORGE em letras góticas envolvidas por uma cauda felina que se transforma em sigilo." },
    { n: 5, slug: "chain-ghost", nome: "Chain Ghost", linha: "feline-cult", cores: ["Preto"], status: "rascunho",
      pendencia: "Imagem recortada de prancha conceitual; substituir pelo mockup aprovado antes de publicar.",
      descricao: "Uma corrente partida ao redor de olhos felinos e a frase NO GODS. NO MASTERS. nas costas." },
    { n: 6, slug: "night-ember", nome: "Night Ember", linha: "feline-cult", cores: ["Preto"], status: "rascunho",
      pendencia: "Imagem recortada de prancha conceitual; substituir pelo mockup aprovado antes de publicar.",
      descricao: "Um anel vermelho em brasa envolve a silhueta de um gato, com BLACK FORGE abaixo." },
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
      descricao: "BLACK FORGE em grafia pincelada toma a frente, com respingos vermelhos e um gato no alto do letreiro. Nas costas, um pequeno gato negro na nuca." }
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
      return { name: c, image: IMG + m.fotos[c] + ".webp", thumb: IMG + m.fotos[c] + "-640.webp" };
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
  root.BLACK_FORGE_DROP_ORIGINAL = { info: DROP, modelos: MODELOS, tabelaMedidas: TABELA_MEDIDAS, itens: itens };
  // Itens publicados entram no catálogo da loja (mesma lista usada pelo carrinho e pelo servidor).
  root.BLACK_FORGE_ITEMS = (root.BLACK_FORGE_ITEMS || []).concat(itens);
})();
