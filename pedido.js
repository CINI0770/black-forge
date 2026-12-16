"use strict";
const catalog = window.BLACK_FORGE_ITEMS || [];
const key = "blackforge-selection-v4";
const $ = id => document.getElementById(id);
const money = value => Number(value).toLocaleString("pt-BR", {style:"currency",currency:"BRL"});
const rules = window.BlackForgeVariants;
const promo = window.BFPromo;
let quoteCounter = 0;

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}");
    const result = {};
    for (const product of catalog) {
      const group = raw[product.id];
      if (!group) continue;
      const items = (Array.isArray(group.items) ? group.items : [group])
        .filter(item => item && Number.isInteger(item.qty) && item.qty > 0)
        .map(item => rules.normalize(product, {
          qty: Math.min(20, item.qty), size:item.size, color:item.color, model:item.model
        }));
      if (items.length) result[product.id] = {items};
    }
    return result;
  } catch { return {}; }
}
function save(cart) {
  localStorage.setItem(key, JSON.stringify(cart));
  sessionStorage.setItem(key, JSON.stringify(cart));
  document.dispatchEvent(new CustomEvent("bf:cart-updated"));
}
function cartProblems(selected) {
  const problems = [];
  for (const product of catalog) {
    for (const item of selected[product.id]?.items || []) {
      const result = rules.validate(product, item);
      if (!result.valid) problems.push({product, reason:result.reason});
    }
  }
  return problems;
}
function render() {
  const selected = read(), container = $("orderItems");
  container.replaceChildren();
  let quantity = 0, totalCents = 0, campaignCents = 0;
  for (const product of catalog) {
    const group = selected[product.id];
    if (!group) continue;
    group.items.forEach((item, index) => {
      const validation = rules.validate(product, item);
      quantity += item.qty;
      if (validation.valid) {
        totalCents += item.qty * Math.round(validation.unitPrice * 100);
        if (validation.campaign) campaignCents += item.qty * (Math.round(validation.unitPrice * 100) - Math.round(validation.finalPrice * 100));
      }
      const row = document.createElement("div");
      row.className = "order-item";
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = product.name;
      const priceLabel = document.createElement("span");
      priceLabel.className = "bf-order-unit-price";
      priceLabel.textContent = validation.valid && !validation.campaign ? money(validation.unitPrice) : (validation.valid ? "" : "REVISAR OPÇÕES");
      if (validation.valid && validation.campaign) {
        // Campanha: preço anterior verdadeiro riscado + preço que será cobrado.
        const before = document.createElement("s"); before.className = "ff-was"; before.textContent = money(validation.unitPrice);
        before.setAttribute("aria-label", "Preço anterior " + money(validation.unitPrice));
        const now = document.createElement("strong"); now.className = "ff-now"; now.textContent = money(validation.finalPrice);
        priceLabel.classList.add("ff-line"); priceLabel.append(before, " ", now);
      }
      const sub = document.createElement("small");
      sub.textContent = [
        item.size && "Tamanho: " + item.size,
        item.color && "Cor: " + item.color,
        item.model && "Modelo: " + item.model
      ].filter(Boolean).join(" · ");
      info.append(title, priceLabel, sub);
      if (!validation.valid) {
        const warning = document.createElement("p");
        warning.textContent = validation.reason + " Remova este item e escolha novamente as opções.";
        info.append(warning);
        const change = document.createElement("a");
        change.href = "produto.html#" + encodeURIComponent(product.id);
        change.textContent = "ESCOLHER NOVAMENTE ↗";
        info.append(change);
      }
      const controls = document.createElement("div");
      controls.className = "order-controls";
      const input = document.createElement("input");
      input.type = "number"; input.min = 1; input.max = 20; input.value = item.qty;
      input.setAttribute("aria-label", "Quantidade de " + product.name);
      input.addEventListener("change", () => {
        const n = Number(input.value);
        if (!Number.isInteger(n) || n < 1 || n > 20) { input.value = item.qty; return; }
        const updated = read();
        if (!updated[product.id]?.items[index]) return;
        updated[product.id].items[index].qty = n;
        save(updated); render();
      });
      const remove = document.createElement("button");
      remove.type = "button"; remove.textContent = "REMOVER";
      remove.addEventListener("click", () => {
        const updated = read();
        if (!updated[product.id]?.items[index]) return;
        updated[product.id].items.splice(index, 1);
        if (!updated[product.id].items.length) delete updated[product.id];
        save(updated); render();
      });
      controls.append(input, remove);
      const variant = Array.isArray(product.variants) ? product.variants.find(v =>
        v && typeof v === 'object' && v.image && v.name === (item.color || item.model)) : null;
      const photo = variant?.image || (Array.isArray(product.images) && product.images.find(Boolean)) || product.image;
      if (photo) {
        const image = document.createElement('img');image.src=photo;image.alt='';image.loading='lazy';
        image.className='forge-order-thumb';row.append(image);
      }
      row.append(info, controls);
      container.append(row);
    });
  }
  if (!quantity) container.textContent = "Nenhum produto selecionado.";
  $("orderQty").textContent = quantity;
  $("orderSubtotal").textContent = money(totalCents / 100);
  updateQuote(selected, totalCents, campaignCents);
  const problems = cartProblems(selected);
  $("payButton").disabled = !quantity || problems.length > 0;
  const status = $("checkoutStatus");
  if (problems.length) {
    status.textContent = "Revise " + problems.length + " item(ns) com opções inválidas antes de pagar.";
    status.dataset.cartWarning = "1";
  } else if (status.dataset.cartWarning) {
    status.textContent = "";
    delete status.dataset.cartWarning;
  }
}
function couponFeedback(message, error = false, ok = false) {
  $("orderCouponMessage").textContent = message;
  $("orderCouponMessage").dataset.error = String(error);
  $("orderCouponMessage").dataset.ok = String(ok);
}
// Rótulo da linha de desconto: "CUPOM BLACK15 (15% OFF)".
const discountLabel = (code, percent) => percent ? `CUPOM ${code} (${percent}% OFF)` : `CUPOM ${code}`;
// Campanha ativa (campanha.js): sem campo de cupom (não acumula); desconto e frete grátis da campanha.
function campaignMode(campaign) {
  const on = !!campaign;
  for (const n of document.querySelectorAll(".bf-summary-panel .bf-coupon-field-label, .bf-summary-panel .bf-coupon-form")) n.hidden = on;
  let note = $("orderCampaignNote");
  if (on && !note) {
    note = document.createElement("p"); note.id = "orderCampaignNote"; note.className = "ff-cart-note";
    $("orderCouponMessage").before(note);
  }
  if (note) {
    note.hidden = !on;
    if (on) note.textContent = `${campaign.nome}: ${campaign.percentual}% OFF já aplicado em cada peça${campaign.freteGratis ? " + frete grátis" : ""}. Cupons não acumulam com a campanha.`;
  }
}
function updateQuote(cart, subtotalCents, campaignCents = 0) {
  const campaign = window.BFCampanha?.info();
  campaignMode(campaign);
  const code = promo.get();
  if (document.activeElement !== $("orderCouponInput")) $("orderCouponInput").value = code;
  $("orderCouponRemove").hidden = !code;
  const items = promo.extractCart(cart);
  // Prévia do cupom vigente; o servidor confirma desconto, frete e total.
  const discountCents = campaign ? campaignCents : promo.estimate(code, subtotalCents);
  const partialCents = Math.max(0, subtotalCents - discountCents);
  $("orderCouponRow").hidden = campaign ? !discountCents : !code;
  $("orderDiscountLabel").textContent = campaign ? window.BFCampanha.rotulo() : discountLabel(code, code === promo.code ? promo.percent : 0);
  $("orderDiscount").textContent = "−" + money(discountCents / 100);
  // O cupom não dá frete grátis: o frete vem da cotação do servidor.
  // Campanha com frete grátis: o servidor zera o frete; a prévia já mostra GRÁTIS.
  const freeShipping = !!campaign?.freteGratis;
  $("orderShipping").textContent = freeShipping ? "GRÁTIS" : "A calcular";
  $("orderTotal").textContent = subtotalCents ? money(partialCents / 100) + (freeShipping ? "" : " + frete") : "Revise os itens";
  const version = ++quoteCounter;
  if (!items.length || cartProblems(cart).length) {
    $("orderTotal").textContent = "Revise os itens";
    return;
  }
  promo.quote(items, code).then(data => {
    if (version !== quoteCounter) return;
    if (!Number.isSafeInteger(data.total_cents) || !Number.isSafeInteger(data.discount_cents) ||
        !Number.isSafeInteger(data.shipping_cents)) throw Error("Cotação inválida do servidor.");
    $("orderCouponRow").hidden = !data.discount_cents;
    $("orderDiscountLabel").textContent = data.coupon
      ? discountLabel(data.coupon, data.percent_off)
      : (data.campaign_name ? `${data.campaign_name} (${data.percent_off}% OFF)` : `DESCONTO (${data.percent_off}% OFF)`);
    $("orderDiscount").textContent = "−" + money(data.discount_cents / 100);
    $("orderShipping").textContent = data.shipping_cents === 0 ? "GRÁTIS" : money(data.shipping_cents / 100);
    $("orderTotal").textContent = money(data.total_cents / 100);
    if (data.coupon) couponFeedback(promo.label(data.coupon, data.percent_off), false, true);
    else if (data.campaign_name) couponFeedback(`${data.campaign_name}: desconto${data.shipping_cents === 0 ? " e frete grátis" : ""} confirmados pelo servidor.`, false, true);
    else couponFeedback("Valor final confirmado pelo servidor.");
  }).catch(err => {
    if (version !== quoteCounter) return;
    $("orderShipping").textContent = "A confirmar";
    // Mantém a previsão matemática correta, sem confundi-la com preço final.
    $("orderTotal").textContent = money(partialCents / 100) + (freeShipping ? " (estimado)" : " + frete (estimado)");
    couponFeedback((freeShipping ? "O valor acima é uma estimativa, não uma cotação confirmada. " : "O valor acima é uma estimativa sem frete, não uma cotação confirmada. ") + err.message, true);
  });
}

$("orderCouponApply").addEventListener("click", async () => {
  const code = $("orderCouponInput").value.trim().toUpperCase();
  if (!code) { couponFeedback("Digite um código de cupom.", true); return; }
  const button = $("orderCouponApply");
  button.disabled = true;couponFeedback("Validando cupom...");
  try {
    const summary = await promo.quote(promo.extractCart(read()), code);
    if (!summary.coupon) throw Error("Cupom inválido.");
    promo.set(summary.coupon);
    couponFeedback(promo.label(summary.coupon, summary.percent_off), false, true);
  } catch (error) { couponFeedback(error.message, true); }
  finally {button.disabled = false;}
});
$("orderCouponRemove").addEventListener("click", () => { promo.set(""); couponFeedback("Cupom removido."); });
$("orderCouponInput").addEventListener("keydown", e => {if(e.key === "Enter"){e.preventDefault();$("orderCouponApply").click();}});
document.addEventListener("bf:coupon-updated", render);
$("clearOrder").addEventListener("click", () => { save({}); render(); });
// CPF: máscara 000.000.000-00 e conferência dos dígitos verificadores (o servidor confere de novo).
function cpfValido(valor) {
  const d = String(valor || "").replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if ((soma * 10) % 11 % 10 !== Number(d[n])) return false;
  }
  return true;
}
const campoCpf = $("checkoutForm").elements.cpf;
if (campoCpf) campoCpf.addEventListener("input", () => {
  const d = campoCpf.value.replace(/\D/g, "").slice(0, 11);
  campoCpf.value = d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
  campoCpf.setCustomValidity(d.length === 11 && !cpfValido(d) ? "CPF inválido. Confira os números." : "");
});
$("checkoutForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("payButton"), status = $("checkoutStatus");
  button.disabled = true;
  status.textContent = "Preparando checkout...";
  try {
    const selected = read();
    const issues = cartProblems(selected);
    if (issues.length) throw Error("Existem opções inválidas no pedido. Revise os itens antes de continuar.");
    const items = Object.entries(selected).flatMap(([id, group]) =>
      group.items.map(item => ({id, ...item})));
    if (!items.length) throw Error("Seu carrinho está vazio.");
    const customer = Object.fromEntries(new FormData(event.currentTarget));
    if (!customer.consent) throw Error("Confirme o consentimento.");
    if ("cpf" in customer && !cpfValido(customer.cpf)) { event.currentTarget.elements.cpf.focus(); throw Error("CPF inválido. Confira os números."); }
    const coupon = promo.get();
    // Pré-validação: o servidor recalcula tudo novamente ao criar o checkout.
    const quoteData = await promo.quote(items, coupon);
    // Sem nova tentativa automática aqui: esta chamada cria o pedido (evita pedido duplicado).
    const response = await promo.request("/api/checkout/preference", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({items, customer, coupon})
    });
    let data;
    try { data = await response.json(); } catch { throw Error("O servidor de pagamentos não respondeu corretamente."); }
    if (!response.ok) throw Error(data.error || "Não foi possível iniciar o pagamento.");
    if (!/^https:\/\//.test(data.checkout_url || "")) throw Error("Checkout indisponível.");
    // Meta Pixel: checkout efetivamente iniciado (sessão Stripe criada). Nunca impede o pagamento.
    try { await window.BFMeta?.initiateCheckout(items, quoteData, data.order_id); } catch {}
    window.location.assign(data.checkout_url);
  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
});
render();
document.addEventListener("bf:cart-updated", render);
