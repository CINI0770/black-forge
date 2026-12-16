/* BLACK FORGE — cupom vigente da loja (BLACK15).
   Apenas PRÉVIA no navegador: quem decide se o cupom vale e quanto é cobrado é o servidor
   de pagamentos (cupons.json + /api/checkout/quote). Regras: 15% sobre o subtotal dos produtos,
   sem desconto no frete, um cupom por pedido, não cumulativo.
   Durante uma campanha automática (campanha.js, ex.: FECHA A FORJA) o cupom fica fora do ar: não aparece,
   não é enviado ao servidor e o servidor também o recusa (sem desconto duplo). Volta sozinho quando a campanha acabar.
   Expõe window.BFPromo (usado por carrinho.js, pedido.js, produto.js, render_catalogo.js e retorno.js). */
(() => {
  "use strict";
  // Quem chega por http:// (ex.: link dos Stories) vai para https:// antes de tudo: o servidor de
  // pagamentos e a Stripe trabalham com o site seguro, e carrinho/cupom ficam guardados no mesmo lugar.
  // Parâmetros de rastreamento (fbclid, UTM) são mantidos.
  if (location.protocol === "http:" && /(^|\.)lojablackforge\.com\.br$/i.test(location.hostname)) {
    location.replace("https://" + location.host + location.pathname + location.search + location.hash);
  }
  const STORAGE = "blackforge-coupon-v1";
  const API = "https://black-forge-pagamentos.onrender.com";
  // Mensagem amigável no lugar de "Failed to fetch" / "Load failed" (falha de rede ou servidor acordando).
  const NETWORK_MESSAGE = "Não conseguimos conectar ao sistema de pagamento agora. Verifique sua internet e tente novamente em alguns segundos.";
  // Chamada ao servidor de pagamentos. Em falha de rede, tenta de novo (retries) e depois mostra a mensagem amigável.
  async function request(path, options = {}, retries = 0) {
    try { return await fetch(API + path, options); }
    catch (error) {
      if (error && error.name === "AbortError") throw error;
      if (retries > 0) { await new Promise(r => setTimeout(r, 2500)); return request(path, options, retries - 1); }
      const friendly = new Error(NETWORK_MESSAGE); friendly.network = true; throw friendly;
    }
  }
  // Cupom divulgado no site. Ao trocar de cupom, atualize também o servidor (cupons.json).
  const PROMO = { code: "BLACK15", percent: 15, startsAt: null, endsAt: null };
  // Cupons encerrados: removidos do navegador de quem ainda os tinha salvos, para não travar o checkout.
  const RETIRED = ["BLACK5"];
  const money = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const cents = n => Math.round(Number(n) * 100);
  // Campanha automática ligada (campanha.js): cupons não valem enquanto ela durar.
  const campaign = () => !!(window.BLACK_FORGE_CAMPANHA && window.BLACK_FORGE_CAMPANHA.ativa());
  const active = () => !campaign() && (!PROMO.startsAt || Date.now() >= Date.parse(PROMO.startsAt)) &&
    (!PROMO.endsAt || Date.now() <= Date.parse(PROMO.endsAt));

  function get() {
    // Durante a campanha o cupom salvo fica guardado, mas não é usado (o servidor recusaria o pedido).
    if (campaign()) return "";
    let code = "";
    try { code = String(localStorage.getItem(STORAGE) || "").trim().toUpperCase(); } catch { }
    if (RETIRED.includes(code)) {
      try { localStorage.removeItem(STORAGE); } catch { }
      return "";
    }
    return code;
  }
  function set(value) {
    if (campaign()) return;
    const code = String(value || "").trim().toUpperCase();
    try { if (code) localStorage.setItem(STORAGE, code); else localStorage.removeItem(STORAGE); } catch { }
    document.dispatchEvent(new CustomEvent("bf:coupon-updated", { detail: { code } }));
  }
  // Preço de uma unidade com o cupom (prévia).
  function preview(price) {
    const base = cents(price);
    return (base - Math.round(base * PROMO.percent / 100)) / 100;
  }
  // Desconto estimado sobre o subtotal (em centavos), só para o cupom vigente. O servidor confirma.
  function estimate(code, subtotalCents) {
    return code === PROMO.code && active() && subtotalCents > 0 ? Math.round(subtotalCents * PROMO.percent / 100) : 0;
  }
  // Texto padrão quando o servidor confirma o cupom.
  const label = (code, percent) => `Cupom ${code} aplicado — ${percent}% OFF`;

  function node(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  // Prévia na página do produto: preço normal continua sendo o preço do catálogo.
  function decorate(parent, price, options = {}) {
    if (!active() || !(Number(price) > 0)) return null;
    const block = node("div", "bf-coupon-price");
    const badge = node("span", "bf-coupon-badge", `${PROMO.percent}% OFF COM O CUPOM ${PROMO.code}`);
    const discounted = node("strong", "bf-coupon-offer", `Com ${PROMO.code}: ${money(preview(price))}`);
    const note = node("span", "bf-coupon-note", "Desconto nas peças, confirmado no carrinho. O frete é calculado à parte.");
    block.append(badge, discounted, note);
    if (options.variable) block.append(node("small", "bf-coupon-variable", "Valores podem variar conforme o modelo selecionado."));
    parent.append(block);
    return { block, update(n) { discounted.textContent = `Com ${PROMO.code}: ${money(preview(n))}`; } };
  }
  function extractCart(cart) { return Object.entries(cart).flatMap(([id, group]) => (group.items || []).map(item => ({ id, qty: item.qty, size: item.size || "", color: item.color || "", model: item.model || "" }))); }
  // Cotação oficial do servidor (subtotal, desconto, frete e total em centavos).
  async function quote(items, code = get(), signal) {
    // Cotação não cria pedido: pode repetir com segurança (1 nova tentativa).
    const response = await request("/api/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, coupon: code }), signal }, 1);
    let data;
    try { data = await response.json(); } catch { throw new Error("Servidor de pagamentos sem resposta válida."); }
    if (!response.ok) throw new Error(data.error || "Não foi possível validar o pedido.");
    return data;
  }
  // Botão "copiar cupom" (faixa do topo e da home): funciona sem bibliotecas.
  async function copy(button) {
    let done = false;
    try { await navigator.clipboard.writeText(PROMO.code); done = true; }
    catch {
      const field = document.createElement("textarea");
      field.value = PROMO.code; field.setAttribute("readonly", ""); field.style.cssText = "position:fixed;opacity:0;left:-99px";
      document.body.append(field); field.select();
      try { done = document.execCommand("copy"); } catch { }
      field.remove();
    }
    if (!button) return done;
    const original = button.dataset.label || button.textContent;
    button.dataset.label = original;
    button.textContent = done ? "COPIADO ✓" : PROMO.code;
    button.classList.toggle("is-copied", done);
    const status = document.getElementById("bfCouponStatus");
    if (status) status.textContent = done ? `Cupom ${PROMO.code} copiado.` : `Copie o código ${PROMO.code}.`;
    clearTimeout(button._t);
    button._t = setTimeout(() => { button.textContent = original; button.classList.remove("is-copied"); }, 2200);
    return done;
  }
  document.addEventListener("click", event => {
    const button = event.target.closest?.("[data-copy-coupon]");
    if (button) copy(button);
  });

  window.BFPromo = Object.freeze({ money, cents, active, campaign, get, set, preview, estimate, label, decorate, quote, extractCart, copy, request, NETWORK_MESSAGE, API,
    code: PROMO.code, percent: PROMO.percent });
})();
