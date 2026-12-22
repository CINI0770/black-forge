/* BLACK FORGE — campanha nas telas do site (FECHA A FORJA).
   Valores e regras: campanha.js (o MESMO arquivo do servidor de pagamentos). Este arquivo só desenha:
   faixa do topo, bloco de preço, selos, textos do resumo do pedido, aviso nas políticas e dados
   estruturados. Não calcula nada por conta própria e não decide o valor cobrado (quem cobra é o servidor).
   Com a campanha desligada em campanha.js, tudo aqui some e o site volta ao normal sozinho.
   Expõe window.BFCampanha (usado por bf-featured.js, render_catalogo.js, produto.js, carrinho.js,
   pedido.js, navbar-menu.js, home.js e meta-eventos.js). */
(() => {
  'use strict';
  const C = window.BLACK_FORGE_CAMPANHA;
  const money = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const node = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const ativa = () => !!(C && C.ativa());
  const info = () => ativa() ? { id: C.config.id, nome: C.config.nome, percentual: C.config.percentual, freteGratis: C.freteGratis() } : null;
  // Preço de um produto (ou de uma variante): { emCampanha, regular, final, regularCentavos, finalCentavos, percentual }.
  const preco = (p, unit) => C ? C.preco(p, unit) : (() => {
    const c = Math.round(Number(unit == null ? p && p.price : unit) * 100);
    return { emCampanha: false, percentual: 0, regularCentavos: c, finalCentavos: c, regular: c / 100, final: c / 100 };
  })();
  // Marca a página logo no início (antes de desenhar): o CSS já mostra o slide da campanha primeiro,
  // sem esperar os outros scripts. Fora da campanha, o banner abre no destaque normal, como antes.
  if (ativa()) document.documentElement.classList.add('ff-on');
  const rotulo = () => { const i = info(); return i ? `${i.nome} (${i.percentual}% OFF)` : ''; };

  // Bloco de preço: preço anterior verdadeiro (riscado), preço com desconto, selo e frete grátis.
  // Retorna null fora da campanha (a tela mantém o preço normal).
  function bloco(p, unit, opts = {}) {
    let r = preco(p, unit);
    if (!r.emCampanha) return null;
    const wrap = node('div', 'ff-price' + (opts.compact ? ' is-compact' : '') + (opts.large ? ' is-large' : ''));
    const row = node('p', 'ff-price-row');
    const was = node('s', 'ff-was'), now = node('strong', 'ff-now'), off = node('span', 'ff-off');
    const pintar = () => {
      was.textContent = money(r.regular); was.setAttribute('aria-label', 'Preço anterior ' + money(r.regular));
      now.textContent = money(r.final); now.setAttribute('aria-label', 'Preço na campanha ' + money(r.final));
      off.textContent = '−' + r.percentual + '%'; off.setAttribute('aria-label', r.percentual + '% de desconto');
    };
    pintar();
    row.append(was, now);
    if (opts.off !== false) row.append(off);
    wrap.append(row);
    if (opts.tags !== false) wrap.append(selos());
    return { el: wrap, update(u) { r = preco(p, u); if (r.emCampanha) pintar(); } };
  }
  function selos() {
    const i = info(), tags = node('p', 'ff-tags');
    if (!i) return tags;
    tags.append(node('span', 'ff-tag', i.nome));
    if (i.freteGratis) tags.append(node('span', 'ff-ship', 'FRETE GRÁTIS'));
    return tags;
  }

  // Faixa do topo (navbar-menu.js). Discreta, em todas as páginas, sem prazo nem contagem regressiva.
  function faixaHTML() {
    const i = info();
    if (!i) return '';
    return `
<div class="announcement fx-coupon-bar ff-bar" role="region" aria-label="Campanha ${i.nome}">
  <a class="ff-bar-link" href="produtos.html#catalogSections">
    <span class="ff-bar-name">${i.nome}</span><span class="ff-dot" aria-hidden="true">•</span><strong>${i.percentual}% OFF</strong>${i.freteGratis ? '<span class="ff-dot" aria-hidden="true">•</span><span>FRETE GRÁTIS</span>' : ''}
  </a>
</div>`;
  }

  // Banner da home (home.js chama antes de montar o carrossel). Fora da campanha, o slide sai.
  function prepararBanner(hero) {
    const slide = hero && hero.querySelector('[data-campanha-slide]');
    if (!slide) return;
    const i = info();
    if (i) {
      slide.querySelectorAll('[data-campanha-percent]').forEach(n => { n.textContent = i.percentual + '%'; });
      slide.querySelectorAll('[data-campanha-nome]').forEach(n => { n.textContent = i.nome; });
      slide.querySelectorAll('[data-campanha-frete]').forEach(n => { n.hidden = !i.freteGratis; });
      return;
    }
    slide.remove();
    const slides = [...hero.querySelectorAll('.fx-slide')];
    const dots = [...hero.querySelectorAll('[data-go]')];
    if (dots.length > slides.length) dots[dots.length - 1].remove();
    slides.forEach((s, n) => { s.classList.toggle('is-active', n === 0); s.setAttribute('aria-label', `${n + 1} de ${slides.length}`); });
    [...hero.querySelectorAll('[data-go]')].forEach((d, n) => d.setAttribute('aria-label', 'Mostrar destaque ' + (n + 1)));
  }

  // Dados estruturados do produto (Google): preço com a campanha, sem inventar avaliação nem estoque.
  function jsonLd(p) {
    const antigo = document.getElementById('bfProductJsonLd');
    if (antigo) antigo.remove();
    if (!p || p.placeholder || !(Number(p.price) > 0)) return;
    const r = preco(p);
    const url = location.origin + location.pathname + '#' + encodeURIComponent(p.id);
    const imgs = (Array.isArray(p.images) ? p.images : [p.image]).filter(Boolean).slice(0, 4)
      .map(src => new URL(src, location.href).href);
    const vende = p.active === true && !p.discontinued;
    const dados = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.id, category: p.category,
      brand: { '@type': 'Brand', name: 'BLACK FORGE' },
      ...(imgs.length ? { image: imgs } : {}), ...(p.description ? { description: String(p.description).slice(0, 500) } : {}),
      offers: { '@type': 'Offer', url, priceCurrency: 'BRL', price: r.final.toFixed(2),
        availability: vende ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition',
        ...(r.emCampanha && info().freteGratis ? { shippingDetails: { '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', value: '0.00', currency: 'BRL' },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BR' } } } : {}) }
    };
    const s = node('script'); s.type = 'application/ld+json'; s.id = 'bfProductJsonLd';
    s.textContent = JSON.stringify(dados).replace(/</g, '\\u003c');
    document.head.append(s);
  }

  // Textos fixos das páginas que mudam durante a campanha (resumo do pedido, FAQ, faixa da home, políticas).
  function textosDaPagina() {
    const i = info();
    if (!i) return;
    const frete = i.freteGratis ? ' e frete grátis' : '';
    const freteCurto = i.freteGratis ? 'FRETE GRÁTIS · ' : '';
    // Políticas (termos de compra e entrega)
    document.querySelectorAll('[data-campanha-aviso]').forEach(p => {
      p.textContent = `Campanha ${i.nome} (em vigor): ${i.percentual}% de desconto automático sobre o preço praticado de todas as roupas, calçados e acessórios à venda${frete}` +
        `${i.freteGratis ? ' para entregas no Brasil' : ''}. O preço anterior exibido é o preço praticado na loja imediatamente antes da campanha. ` +
        'O desconto aparece no carrinho e no checkout, é recalculado pelo servidor antes da cobrança na Stripe e não acumula com cupons: enquanto a campanha estiver ativa, cupons como o BLACK15 não são aplicados. ' +
        'Pedidos já realizados mantêm as condições contratadas.';
      p.hidden = false;
    });
    // Resumo do pedido (pedido.html)
    const mini = document.querySelector('.bf-order-mini-banner');
    if (mini) {
      mini.classList.add('ff-mini');
      mini.replaceChildren(node('span', '', 'BLACK FORGE / CAMPANHA'));
      const forte = node('strong', '', `${i.percentual}% OFF`); forte.append(node('br'), document.createTextNode(i.nome), node('span', '', '.'));
      mini.append(forte, node('small', '', `EM TODAS AS PEÇAS · ${freteCurto}CUPONS NÃO ACUMULAM`));
    }
    const dica = document.querySelector('.order-hint');
    if (dica) dica.textContent = `${i.nome}: ${i.percentual}% OFF automático em todas as peças${frete}. Cupons não acumulam com a campanha. Os preços, o desconto e o frete são confirmados pelo servidor antes de abrir a Stripe.`;
    // Pergunta frequente da home
    const faq = document.getElementById('bfFreteFaq');
    if (faq) {
      faq.textContent = `Durante a campanha ${i.nome}, ${i.freteGratis ? 'o frete é grátis para entregas no Brasil e ' : ''}todas as peças estão com ${i.percentual}% OFF automático, já aplicado no carrinho e no checkout. Não é preciso cupom, e os cupons (como o BLACK15) não acumulam com a campanha.`;
      const pergunta = faq.parentElement && faq.parentElement.querySelector('summary');
      if (pergunta) pergunta.textContent = 'O frete é grátis? Preciso de cupom?';
    }
  }
  document.addEventListener('DOMContentLoaded', textosDaPagina);

  window.BFCampanha = Object.freeze({ ativa, info, preco, bloco, selos, rotulo, money, faixaHTML, prepararBanner, jsonLd });
})();
