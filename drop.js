/* BLACK FORGE — vitrine da coleção DROP ORIGINAL (home e drop-original.html).
   Dados: drop-original.js (o mesmo arquivo do servidor). Cards: BFStoreVisual.card (bf-featured.js),
   que já trata preço riscado, selo de desconto, tamanho/cor, carrinho e o estado "em breve". */
(() => {
  'use strict';
  const D = window.BLACK_FORGE_DROP_ORIGINAL;
  const V = window.BFStoreVisual;
  if (!D || !V) return;
  const { el, money, card, available } = V;

  /* ARTE DA CAMPANHA (banner da home e slide do carrossel). Pendente: ainda não existe a foto da campanha.
     Quando existir, salve os arquivos em imagens/campanha/ e preencha abaixo. A arte não deve ter texto nem
     botão desenhados: "DROP ORIGINAL", "Forjados na escuridão" e o botão continuam em HTML por cima dela,
     então deixe o centro da imagem livre.
       desktop: ~1920 × 475 px (ex.: "imagens/campanha/drop-original-1920.webp")
       mobile:  enquadramento próprio, ~800 × 1000 px (ex.: "imagens/campanha/drop-original-mobile.webp")
       alt:     descrição da foto (quem aparece e quais camisetas). */
  const CAMPANHA = { desktop: '', mobile: '', alt: '' };
  if (CAMPANHA.desktop) document.querySelectorAll('[data-drop-campaign-art]').forEach(n => {
    const pic = el('picture');
    if (CAMPANHA.mobile) {
      const src = el('source'); src.media = '(max-width: 760px)'; src.srcset = CAMPANHA.mobile; pic.append(src);
    }
    const img = el('img'); img.src = CAMPANHA.desktop; img.alt = CAMPANHA.alt || ''; img.decoding = 'async'; img.loading = 'lazy';
    pic.append(img);
    n.replaceChildren(pic);
    n.closest('.fx-campaign, .fx-slide')?.classList.add('has-art');
  });
  const itens = D.itens;
  const porLinha = slug => itens.filter(p => p.line === slug);
  const off = Math.round((1 - D.info.preco / D.info.precoOriginal) * 100);
  const aVenda = itens.filter(available).length;

  // Preço real da coleção (riscado + promocional + selo) e aviso honesto quando ainda não há modelos à venda.
  // Campanha (campanha.js): o preço anterior é o praticado (R$ 129,90), não o "de" da coleção.
  const exemplo = itens.find(available);
  const campanha = exemplo && window.BFCampanha ? window.BFCampanha.preco(exemplo) : null;
  document.querySelectorAll('[data-drop-price]').forEach(n => {
    if (campanha && campanha.emCampanha) {
      const s = el('s', '', money(campanha.regular)); s.setAttribute('aria-label', 'Preço anterior ' + money(campanha.regular));
      n.replaceChildren(s, document.createTextNode(' '), el('strong', '', money(campanha.final)), document.createTextNode(' '),
        el('span', 'fx-drop-off', '−' + campanha.percentual + '%'), document.createTextNode(' '), el('span', 'ff-tag', window.BFCampanha.info().nome));
      return;
    }
    const s = el('s', '', money(D.info.precoOriginal)); s.setAttribute('aria-label', 'Preço original ' + money(D.info.precoOriginal));
    n.replaceChildren(s, document.createTextNode(' '), el('strong', '', money(D.info.preco)), document.createTextNode(' '), el('span', 'fx-drop-off', off + '% OFF'));
  });
  document.querySelectorAll('[data-drop-status]').forEach(n => {
    if (aVenda) return;
    n.textContent = 'Vendas abrem em breve: cada modelo é liberado assim que a produção é confirmada com o fornecedor.';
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
      grid.append(...porLinha(l.slug).map(p => {
        const c = card(p, { details: false });
        c.dataset.colors = (p.colors || []).join('|');
        return c;
      }));
      const vazio = el('p', 'fx-drop-empty', 'Nenhum modelo desta linha na cor escolhida.'); vazio.hidden = true;
      sec.append(head, grid, vazio);
      return sec;
    }));
    pagina.removeAttribute('aria-busy');

    // Filtro por cor (cores cadastradas nos modelos publicados).
    const filtro = document.querySelector('[data-drop-colors]');
    const cores = [...new Set(itens.flatMap(p => p.colors || []))];
    if (filtro && cores.length > 1) {
      const botoes = [['', 'Todas as cores', itens.length], ...cores.map(c => [c, c, itens.filter(p => (p.colors || []).includes(c)).length])]
        .map(([valor, nome, n]) => {
          const b = el('button', 'fx-drop-color', nome); b.type = 'button'; b.dataset.color = valor;
          b.setAttribute('aria-pressed', String(valor === ''));
          b.append(el('small', '', String(n)));
          if (valor) {
            const sw = el('span', 'fx-drop-swatch fx-drop-swatch--' + valor.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''));
            sw.setAttribute('aria-hidden', 'true'); b.prepend(sw);
          }
          return b;
        });
      const aviso = el('p', 'fx-sr'); aviso.setAttribute('role', 'status');
      filtro.replaceChildren(el('span', 'fx-drop-colors-label', 'Cor:'), ...botoes, aviso);
      filtro.hidden = false;
      filtro.addEventListener('click', e => {
        const b = e.target.closest('.fx-drop-color'); if (!b) return;
        const cor = b.dataset.color;
        botoes.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        let total = 0;
        pagina.querySelectorAll('.fx-drop-section').forEach(sec => {
          let n = 0;
          sec.querySelectorAll('.forge-product').forEach(c => {
            const ok = !cor || c.dataset.colors.split('|').includes(cor);
            c.hidden = !ok; if (ok) n++;
          });
          sec.querySelector('.fx-drop-empty').hidden = n > 0;
          total += n;
        });
        aviso.textContent = total + (total === 1 ? ' modelo' : ' modelos') + (cor ? ' na cor ' + cor : '');
      });
    }
    // Âncora (#feline-cult) depois que a grade existe.
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }
})();
