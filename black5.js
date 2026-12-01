/* BLACK FORGE — BLACK5. Previsão visual; o backend é a autoridade no checkout. */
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
  const PROMO = { code: "BLACK5", percent: 5, startsAt: "2026-11-05T00:00:00-03:00", endsAt: null };
  const money = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const cents = n => Math.round(Number(n) * 100);
  const active = () => Date.now() >= Date.parse(PROMO.startsAt) && (!PROMO.endsAt || Date.now() <= Date.parse(PROMO.endsAt));
  function get() {
    if (window.BFBlackFriday?.active()) return "";
    try { return String(localStorage.getItem(STORAGE) || "").trim().toUpperCase(); } catch { return ""; }
  }
  function set(value) {
    const code = String(value || "").trim().toUpperCase();
    try { if (code) localStorage.setItem(STORAGE, code); else localStorage.removeItem(STORAGE); } catch { }
    document.dispatchEvent(new CustomEvent("bf:coupon-updated", { detail: { code } }));
  }
  function preview(price) {
    const base = cents(price);
    return (base - Math.round(base * PROMO.percent / 100)) / 100;
  }
  function node(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function decorate(parent, price, options = {}) {
    if (!active() || !(Number(price) > 0)) return null;
    const block = node("div", "bf-black5-price");
    const old = node("span", "bf-black5-base", "Preço sem cupom: " + money(price));
    const badge = node("span", "bf-black5-badge", "5% OFF COM CUPOM");
    const discounted = node("strong", "bf-black5-offer", "Com BLACK5: " + money(preview(price)));
    const shipping = node("span", "bf-black5-shipping", "Use BLACK5 e ganhe frete grátis");
    block.append(old, badge, discounted, shipping);
    if (options.variable) block.append(node("small", "bf-black5-variable", "Valores podem variar conforme o modelo selecionado."));
    parent.append(block);
    return { block, update(n) { old.textContent = "Preço sem cupom: " + money(n); discounted.textContent = "Com BLACK5: " + money(preview(n)); } };
  }
  function extractCart(cart) { return Object.entries(cart).flatMap(([id,group]) => (group.items || []).map(item => ({ id, qty:item.qty, size:item.size||"", color:item.color||"", model:item.model||"" }))); }
  async function quote(items, code = get(), signal) {
    // Aguarda a campanha ser confirmada pelo servidor, evitando reenviar BLACK5 durante BF.
    if (window.BFBlackFriday?.ready) await window.BFBlackFriday.ready;
    if (window.BFBlackFriday?.active()) code = "";
    // Cotação não cria pedido: pode repetir com segurança (1 nova tentativa).
    const response = await request("/api/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({items, coupon:code}), signal }, 1);
    let data;
    try { data = await response.json(); } catch { throw new Error("Servidor de pagamentos sem resposta válida."); }
    if (!response.ok) throw new Error(data.error || "Não foi possível validar o pedido.");
    // Proteção: um backend antigo pode devolver um pedido SEM desconto.
    // Nesse caso, não permitimos continuar com cobrança em preço cheio.
    if (window.BFBlackFriday?.active()) {
      const percent = window.BFBlackFriday.config.discount;
      if (data.campaign !== 'BLACK_FRIDAY_2026' || data.percent_off !== percent ||
          data.coupon != null || !Number.isSafeInteger(data.discount_cents) ||
          !Number.isSafeInteger(data.subtotal_cents) ||
          data.discount_cents <= 0 ||
          data.discounted_subtotal_cents !== data.subtotal_cents - data.discount_cents) {
        throw new Error('Black Friday ainda não confirmada pelo servidor de pagamentos. Publique os arquivos de pagamentos corrigidos antes de aceitar pedidos.');
      }
    }
    return data;
  }
  // Preços finais sem cupom permanecem os preços do catálogo; a oferta só vale com BLACK5.
  window.BFPromo = Object.freeze({ money, cents, active, get, set, preview, decorate, quote, extractCart, request, NETWORK_MESSAGE, API, code: PROMO.code });
})();
