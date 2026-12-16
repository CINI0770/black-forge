/* BLACK FORGE — vitrines e card de produto (sem alterar catálogo, preços ou carrinho).
   Expõe window.BFStoreVisual, usado também pelo render_catalogo.js.
   O botão "Adicionar" usa o MESMO caminho da página de produto: dispara "bf:add-to-cart"
   (cancelável) e o selecao.js valida e grava; só mostramos sucesso se o carrinho aceitar. */
(() => {
  'use strict';
  const items = Array.isArray(window.BLACK_FORGE_ITEMS) ? window.BLACK_FORGE_ITEMS : [];
  const collections = window.BFCollections;
  const V = window.BlackForgeVariants;
  const normal = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  const money = n => Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const available = p => p && p.active === true && !p.placeholder && Number(p.price) > 0 && Array.isArray(p.images) && p.images.some(Boolean);
  const activeCollection = p => collections ? collections.isActiveCollection(p) : p.collection !== 'anime-district';
  const featuredIds = ['BF-164','BF-165','BF-021','BF-011','BF-002','BF-013','BF-008','BF-034','BF-020','BF-033','BF-012','BF-109'];
  const priority = new Map(featuredIds.map((id,i) => [id,i]));
  const rank = p => priority.has(p.id) ? priority.get(p.id) : 10000 + Number((p.id.match(/\d+/) || [0])[0]) * -.01;
  const sorted = list => [...list].sort((a,b) => rank(a) - rank(b) || a.name.localeCompare(b.name,'pt-BR'));
  const idNumber = p => Number((String(p.id).match(/^BF-(\d+)$/) || [0,0])[1]);
  const el = (tag, cls, text) => { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=String(text); return n; };
  const productUrl = p => 'produto.html#' + encodeURIComponent(p.id);
  const label = c => String(c || '').replace(/ E /g,' & ');
  const cartIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 3.5h2.6l2.2 11h10.4l2.3-7.5H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/></svg>';

  // Opções reais do produto — mesma regra da página de produto (produto.js)
  function optionFields(p) {
    if (!V) return [];
    const fields = [];
    if (V.names(p.sizes).length) fields.push(['size', 'Tamanho', V.names(p.sizes)]);
    if (V.names(p.colors).length) fields.push(['color', 'Cor', V.names(p.colors)]);
    if (!(V.variantsAreColors(p) || V.mirroredModel(p)) && V.names(p.variants).length) fields.push(['model', 'Modelo', V.names(p.variants)]);
    return fields;
  }
  function optionSummary(fields) {
    return fields.map(([field, , list]) => {
      if (field === 'size') return list.length <= 5 ? list.join(' · ') : `Tam. ${list[0]} a ${list[list.length-1]}`;
      if (field === 'color') return list.length === 1 ? list[0] : `${list.length} cores`;
      return `${list.length} modelos`;
    }).join(' — ');
  }

  // Envia ao carrinho pelo evento já usado no site; retorna true só se o carrinho aceitou.
  function addToCart(p, choice) {
    const detail = { id: p.id, size: choice.size || '', color: choice.color || '', model: choice.model || '' };
    if (V && V.mirroredModel(p)) detail.model = detail.color;
    return document.dispatchEvent(new CustomEvent('bf:add-to-cart', { detail, cancelable: true }));
  }
  function feedback(button) {
    const original = button.innerHTML;
    button.classList.add('is-done'); button.innerHTML = 'Adicionado ✓';
    setTimeout(() => { button.classList.remove('is-done'); button.innerHTML = original; }, 1500);
  }

  function quickForm(p, fields, button, fixed) {
    const form = el('form', 'forge-quick'); form.hidden = true; form.noValidate = true;
    form.setAttribute('aria-label', 'Escolher opções de ' + p.name);
    for (const [field, name, list] of fields) {
      const lab = el('label'); lab.append(el('span', '', name.toUpperCase()));
      const sel = el('select'); sel.name = field; sel.required = true;
      const empty = el('option', '', 'Selecione'); empty.value = ''; sel.append(empty);
      list.forEach(v => { const o = el('option', '', v); o.value = v; sel.append(o); });
      lab.append(sel); form.append(lab);
      // Guia de tamanhos junto ao tamanho (modelagem oversized do DROP ORIGINAL).
      if (field === 'size' && window.BFGuiaTamanhos && window.BFGuiaTamanhos.disponivel(p)) {
        form.append(window.BFGuiaTamanhos.botao(p, () => sel.value));
      }
    }
    const msg = el('p', 'forge-quick-msg'); msg.setAttribute('role', 'status');
    const actions = el('div', 'forge-quick-actions');
    const cancel = el('button', '', 'Cancelar'); cancel.type = 'button';
    const ok = el('button', '', 'Adicionar'); ok.type = 'submit';
    actions.append(cancel, ok); form.append(msg, actions);
    const close = () => { form.hidden = true; button.setAttribute('aria-expanded', 'false'); button.focus(); };
    cancel.addEventListener('click', close);
    form.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const choice = { ...fixed, ...Object.fromEntries([...form.querySelectorAll('select')].map(s => [s.name, s.value])) };
      const missing = [...form.querySelectorAll('select')].find(s => !s.value);
      if (missing) { msg.textContent = 'Escolha todas as opções.'; missing.focus(); return; }
      if (!addToCart(p, choice)) {
        const check = V ? V.validate(p, { qty: 1, ...choice }) : null;
        msg.textContent = (check && check.reason) || 'Não foi possível adicionar. Confira as opções.';
        return;
      }
      msg.textContent = ''; form.reset(); close(); feedback(button);
    });
    return form;
  }

  // Card de produto. options.list = layout horizontal (home), options.details = botão "espiar" (catálogo)
  function card(p, options = {}) {
    const opts = typeof options === 'boolean' ? { compact: options } : options;
    const photos = p.images.filter(Boolean);
    // DROP ORIGINAL: miniatura otimizada da frente e costas, sem corte (proporção 4:3).
    if (p.cardImage) photos[0] = p.cardImage;
    const isDrop = p.collection === 'drop-original';
    const art = el('article', 'forge-product' + (isDrop ? ' is-drop' : '')); art.dataset.productId = p.id;
    const figure = el('a', 'forge-product-photo'); figure.href = productUrl(p); figure.setAttribute('aria-label', 'Ver ' + p.name);
    figure.tabIndex = -1;
    const pic = el('img', 'forge-product-img'); pic.src = photos[0]; pic.alt = p.imageAlt || p.name; pic.loading = 'lazy'; pic.decoding = 'async'; pic.width = 480; pic.height = 600;
    pic.addEventListener('error', () => { pic.remove(); figure.append(el('span', 'forge-image-fallback', 'BLACK FORGE')); }, { once: true });
    figure.append(pic);
    // Segunda foto real do produto aparece ao passar o mouse (apenas se existir).
    if (photos[1] && !opts.compact && !isDrop) {
      const alt = el('img', 'forge-product-img-alt'); alt.src = photos[1]; alt.alt = ''; alt.loading = 'lazy'; alt.decoding = 'async'; alt.setAttribute('aria-hidden', 'true');
      alt.addEventListener('error', () => alt.remove(), { once: true });
      figure.append(alt); figure.classList.add('has-alt');
    }
    // Campanha (campanha-site.js): preço anterior verdadeiro + preço com desconto. Durante ela, o "de" das
    // coleções (compareAtPrice) não aparece: um único desconto por vez.
    const camp = window.BFCampanha ? window.BFCampanha.bloco(p, undefined, { compact: true, off: false }) : null;
    // Preço promocional real: selo com o percentual calculado do preço original cadastrado.
    const was = Number(p.compareAtPrice);
    const hasWas = !camp && was > Number(p.price);
    if (camp) figure.append(el('span', 'forge-product-off ff-card-off', '−' + window.BFCampanha.info().percentual + '%'));
    else if (hasWas) figure.append(el('span', 'forge-product-off', Math.round((1 - Number(p.price) / was) * 100) + '% OFF'));
    art.append(figure);
    if (opts.details !== false && !opts.list && !isDrop) {
      const detail = el('button', 'forge-product-details', 'ESPIAR'); detail.type = 'button'; detail.dataset.details = p.id;
      detail.setAttribute('aria-label', 'Ver detalhes rápidos de ' + p.name);
      art.append(detail);
    }
    const info = el('div', 'forge-product-info');
    const group = el('p', 'forge-product-category', label(p.category));
    const name = el('a', 'forge-product-title', p.name); name.href = productUrl(p);
    const price = el('strong', 'forge-product-price', money(p.price));
    if (camp) info.append(group, name, camp.el);
    else if (hasWas) {
      const row = el('p', 'forge-product-prices');
      const old = el('s', 'forge-product-was', money(was)); old.setAttribute('aria-label', 'Preço original ' + money(was));
      row.append(old, price);
      info.append(group, name, row);
    } else info.append(group, name, price);
    const variable = Array.isArray(p.variantPrices) && p.variantPrices.length > 0;
    if (variable) info.append(el('small', 'forge-product-from', 'A partir deste valor, conforme o modelo'));
    const fields = optionFields(p);
    if (fields.length) info.append(el('p', 'forge-product-opts', optionSummary(fields)));
    // Ainda não liberado para compra (ex.: DROP ORIGINAL aguardando a produção): botão desativado, sem formulário.
    if (!available(p)) {
      const soon = el('button', 'forge-add is-soon', 'Em breve'); soon.type = 'button'; soon.disabled = true;
      soon.setAttribute('aria-label', p.name + ': em breve');
      info.append(soon); art.append(info);
      return art;
    }
    // Comprar
    const button = el('button', 'forge-add'); button.type = 'button';
    button.innerHTML = cartIcon + '<span>Adicionar</span>';
    button.setAttribute('aria-label', 'Adicionar ' + p.name + ' ao carrinho');
    info.append(button);
    // Opção única (ex.: só uma cor) já vem escolhida; o formulário só pergunta o que tem mais de uma opção.
    const fixed = Object.fromEntries(fields.filter(f => f[2].length === 1).map(([field, , list]) => [field, list[0]]));
    const ask = fields.filter(f => f[2].length > 1);
    if (ask.length) {
      const form = quickForm(p, ask, button, fixed);
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => {
        form.hidden = !form.hidden;
        button.setAttribute('aria-expanded', String(!form.hidden));
        if (!form.hidden) form.querySelector('select')?.focus();
      });
      (opts.list ? art : info).append(form);
    } else {
      button.addEventListener('click', () => {
        if (addToCart(p, fixed)) feedback(button);
      });
    }
    art.append(info);
    return art;
  }

  window.BFStoreVisual = Object.freeze({ items, featuredIds, priority, sorted, rank, card, available, normal, money, el, productUrl, activeCollection, idNumber, label });

  // ---------- Home ----------
  const candidates = sorted(items.filter(p => available(p) && activeCollection(p)));
  const errorState = target => (target.removeAttribute('aria-busy'), target.replaceChildren(el('p', 'fx-state', 'Não foi possível carregar os produtos agora. Atualize a página ou fale com a gente pelo WhatsApp (49) 99172-9078.')));

  const selection = document.getElementById('featuredGrid');
  if (selection) {
    if (!candidates.length) errorState(selection);
    else {
      const featured = featuredIds.map(id => candidates.find(p => p.id === id)).filter(Boolean);
      const picked = featured.concat(candidates.filter(p => !featured.includes(p))).slice(0, 4);
      selection.replaceChildren(...picked.map(p => card(p, { list: true })));
      selection.removeAttribute('aria-busy');
    }
  }
  const newest = document.getElementById('newGrid');
  if (newest) {
    if (!candidates.length) errorState(newest);
    else {
      const used = new Set([...document.querySelectorAll('#featuredGrid [data-product-id]')].map(n => n.dataset.productId));
      const list = candidates.filter(p => !used.has(p.id)).sort((a, b) => idNumber(b) - idNumber(a)).slice(0, 10);
      newest.replaceChildren(...list.map(p => card(p, { details: false })));
      newest.removeAttribute('aria-busy');
    }
  }
  // Cards de categoria: informa a quantidade real (leitor de tela) e esconde estilos sem peças
  if (collections) {
    for (const a of document.querySelectorAll('[data-style-card]')) {
      const st = collections.styleOf(a.dataset.styleCard);
      const n = st ? candidates.filter(p => collections.matches(p, st)).length : 0;
      if (!n) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); continue; }
      a.setAttribute('aria-label', `${st.short} — ${n} ${n === 1 ? 'peça' : 'peças'}`);
    }
  }
})();
