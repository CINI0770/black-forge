/* BLACK FORGE — vitrine da coleção DROP ORIGINAL (home e drop-original.html).
   Dados: drop-original.js (o mesmo arquivo do servidor). Cards: BFStoreVisual.card (bf-featured.js),
   que já trata preço riscado, selo de desconto, tamanho/cor, carrinho e o estado "em breve". */
(() => {
  'use strict';
  const D = window.BLACK_FORGE_DROP_ORIGINAL;
  const V = window.BFStoreVisual;
  if (!D || !V) return;
  const { el, money, card, available } = V;
  const itens = D.itens;
  const porLinha = slug => itens.filter(p => p.line === slug);
  const off = Math.round((1 - D.info.preco / D.info.precoOriginal) * 100);
  const aVenda = itens.filter(available).length;

  // Preço real da coleção (riscado + promocional + selo) e aviso honesto quando ainda não há modelos à venda.
  document.querySelectorAll('[data-drop-price]').forEach(n => {
    const s = el('s', '', money(D.info.precoOriginal)); s.setAttribute('aria-label', 'Preço original ' + money(D.info.precoOriginal));
    n.replaceChildren(s, document.createTextNode(' '), el('strong', '', money(D.info.preco)), document.createTextNode(' '), el('span', 'fx-drop-off', off + '% OFF'));
  });
  document.querySelectorAll('[data-drop-status]').forEach(n => {
    if (aVenda) return;
    n.textContent = 'Vendas abrem em breve: os modelos estão em fase final de produção.';
    n.hidden = false;
  });

  // Home: três linhas com imagem de um modelo real de cada uma.
  const linhasHome = document.querySelector('[data-drop-lines]');
  if (linhasHome) {
    linhasHome.replaceChildren(...D.info.linhas.map(l => {
      const lista = porLinha(l.slug);
      const a = el('a', 'fx-drop-line');
      a.href = 'drop-original.html#' + l.slug;
      const capa = lista.find(p => p.cardImage);
      if (capa) {
        const img = el('img'); img.src = capa.cardImage; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 640; img.height = 480;
        a.append(img);
      }
      const txt = el('span', 'fx-drop-line-text');
      txt.append(el('strong', '', l.nome), el('span', '', l.texto), el('small', '', lista.length + (lista.length === 1 ? ' modelo' : ' modelos') + ' →'));
      a.append(txt);
      a.setAttribute('aria-label', `${l.nome}: ${l.texto} ${lista.length} modelos`);
      return a;
    }));
  }
  const vitrineHome = document.querySelector('[data-drop-rail]');
  if (vitrineHome) {
    // Mostra primeiro os que já estão à venda; depois um de cada linha.
    const ordem = [...itens].sort((a, b) => Number(available(b)) - Number(available(a)));
    vitrineHome.replaceChildren(...ordem.slice(0, 8).map(p => card(p, { details: false })));
    vitrineHome.removeAttribute('aria-busy');
  }

  // Página da coleção: abas das linhas e grade completa por linha.
  const tabs = document.querySelector('[data-drop-tabs]');
  if (tabs) tabs.replaceChildren(...D.info.linhas.map(l => {
    const a = el('a', 'fx-drop-tab', l.nome); a.href = '#' + l.slug;
    a.append(el('small', '', String(porLinha(l.slug).length)));
    return a;
  }));
  const pagina = document.querySelector('[data-drop-lines-full]');
  if (pagina) {
    pagina.replaceChildren(...D.info.linhas.map(l => {
      const sec = el('section', 'fx-drop-section'); sec.id = l.slug; sec.setAttribute('aria-labelledby', 'linha-' + l.slug);
      const head = el('div', 'fx-drop-section-head');
      const h = el('h2', 'fx-orn'); h.id = 'linha-' + l.slug;
      const star = el('span', 'fx-star'); star.setAttribute('aria-hidden', 'true');
      h.append(star, el('span', '', l.nome));
      head.append(h, el('p', '', l.texto));
      const grid = el('div', 'forge-product-grid fx-drop-grid');
      grid.append(...porLinha(l.slug).map(p => card(p, { details: false })));
      sec.append(head, grid);
      return sec;
    }));
    pagina.removeAttribute('aria-busy');
    // Âncora (#feline-cult) depois que a grade existe.
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }
})();
