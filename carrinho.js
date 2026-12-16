"use strict";

// BLACK FORGE — carrinho lateral (gaveta), igual em todas as páginas.
// Precisa de: catalogo.js antes, e no cabeçalho um botão #cartToggle com um <b id="cartCount">.
// A gaveta é criada por este arquivo, então as páginas não precisam repetir o HTML dela.
// Fica dentro de (() => { ... })() para os nomes daqui não baterem com os de outros scripts.
(() => {
	const products = window.BLACK_FORGE_ITEMS || [];
	const cartKey = "blackforge-selection-v4";
	const $ = selector => document.querySelector(selector);
	const optionRules = window.BlackForgeVariants;
	const money = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
	const promo = window.BFPromo;
	let activeQuote = 0;

	// ---------- Cria a gaveta (overlay + aside) se a página ainda não tiver ----------
	function criarGaveta() {
		if ($("#cartDrawer")) return;
		document.body.insertAdjacentHTML("beforeend", `
			<div class="overlay" id="overlay" hidden></div>
			<aside class="cart-drawer" id="cartDrawer" role="dialog" aria-modal="true" aria-labelledby="cartTitle" aria-hidden="true" tabindex="-1">
				<div class="drawer-head">
					<div><span class="eyebrow">BLACK FORGE</span><h2 id="cartTitle">CARRINHO <span id="drawerCount">(0)</span></h2></div>
					<button class="close-btn" id="cartClose" type="button" aria-label="Fechar carrinho">✕</button>
				</div>
				<div id="cartItems" class="cart-items"></div>
				<div class="drawer-foot">
					<div class="subtotal"><span>SUBTOTAL ANTES DO DESCONTO</span><strong id="cartSubtotal">R$ 0,00</strong></div>
					<label for="cartCouponInput" class="bf-coupon-field-label">CÓDIGO DO CUPOM</label>
					<div class="bf-coupon-form"><input id="cartCouponInput" placeholder="${promo ? promo.code : "CUPOM"}" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"><button id="cartCouponApply" type="button">APLICAR CUPOM</button><button id="cartCouponRemove" type="button" class="bf-coupon-clear" hidden>REMOVER</button></div>
					<p id="cartCouponMessage" class="bf-coupon-message" role="status" aria-live="polite"></p>
					<div id="cartTotals" class="bf-coupon-totals"><div id="cartDiscountRow" hidden><span id="cartDiscountLabel">CUPOM</span><strong id="cartDiscount">R$ 0,00</strong></div><div><span>FRETE</span><strong id="cartShipping">A calcular</strong></div><div class="bf-coupon-total"><span>TOTAL</span><strong id="cartTotal">A calcular</strong></div></div>
					<a class="btn btn-light checkout" href="pedido.html">FINALIZAR COMPRA ↗</a>
					<button id="continueShopping" class="continue" type="button">CONTINUAR COMPRANDO</button>
				</div>
			</aside>`);
	}

	// ---------- Ler e salvar no localStorage ----------
	function readCart() {
		try {
			const raw = JSON.parse(localStorage.getItem(cartKey) || sessionStorage.getItem(cartKey) || "{}");
			const result = {};
			for (const p of products) {
				const group = raw[p.id];
				if (!group) continue;
				const entries = Array.isArray(group.items) ? group.items : [group];
				const items = entries
					.filter(item => item && Number.isInteger(item.qty) && item.qty > 0)
					.map(item => ({
						qty: Math.min(20, item.qty),
						size: String(item.size || ""),
						color: String(item.color || ""),
						model: String(item.model || "")
					}));
				if (items.length) result[p.id] = { items };
			}
			return result;
		} catch {
			return {};
		}
	}

	function saveCart(cart) {
		try {
			localStorage.setItem(cartKey, JSON.stringify(cart));
			sessionStorage.setItem(cartKey, JSON.stringify(cart));
		} catch { }
		// Avisa outros scripts (ex.: contador do selecao.js) que o carrinho mudou.
		document.dispatchEvent(new CustomEvent("bf:cart-updated"));
	}

	// ---------- Desenha os itens ----------
	function el(tag, cls, txt) {
		const e = document.createElement(tag);
		if (cls) e.className = cls;
		if (txt !== undefined) e.textContent = txt;
		return e;
	}

	function renderCart() {
		const cart = readCart();
		const container = $("#cartItems");
		if (!container) return;
		container.replaceChildren();

		let count = 0;
		let subtotalCents = 0;
		let invalidCount = 0;
		let campaignCents = 0; // desconto da campanha (prévia; o servidor confirma)

		for (const product of products) {
			const group = cart[product.id];
			if (!group) continue;

			group.items.forEach((item, index) => {
				count += item.qty;
				const validation = optionRules.validate(product, item);
				if (validation.valid) {
					subtotalCents += Math.round(validation.unitPrice * 100) * item.qty;
					if (validation.campaign) campaignCents += (Math.round(validation.unitPrice * 100) - Math.round(validation.finalPrice * 100)) * item.qty;
				}
				else invalidCount++;

				const row = el("div", "cart-item");
				const thumb = el("div", "cart-thumb");
				const variant = Array.isArray(product.variants) ? product.variants.find(v =>
					v && typeof v === 'object' && v.image && v.name === (item.color || item.model)) : null;
				const photo = variant?.image || (Array.isArray(product.images) && product.images.find(Boolean)) || product.image;
				if (photo) {
					const img = el('img');img.src=photo;img.alt=product.name;img.loading='lazy';
					img.addEventListener('error',()=>{img.remove();thumb.textContent='✦';},{once:true});thumb.append(img);
				} else thumb.textContent='✦';
				const info = el("div");

				const variants = [
					item.size && "Tamanho: " + item.size,
					item.color && "Cor: " + item.color,
					item.model && "Modelo: " + item.model
				].filter(Boolean).join(" · ");

				const quantity = el("div", "qty");
				const minus = el("button", "", "−");
				minus.type = "button";
				minus.addEventListener("click", () => changeQuantity(product.id, index, -1));
				const plus = el("button", "", "+");
				plus.type = "button";
				plus.addEventListener("click", () => changeQuantity(product.id, index, 1));
				quantity.append(minus, el("span", "", item.qty), plus);

				const linePrice = el("p", validation.valid && validation.campaign ? "ff-line" : "", validation.valid && !validation.campaign ? money(validation.unitPrice) : (validation.valid ? "" : "PREÇO PENDENTE"));
				if (validation.valid && validation.campaign) {
					const antes = el("s", "ff-was", money(validation.unitPrice)); antes.setAttribute("aria-label", "Preço anterior " + money(validation.unitPrice));
					linePrice.append(antes, " ", el("strong", "ff-now", money(validation.finalPrice)));
				}
				info.append(el("h3", "", product.name), linePrice, el("p", "", variants), quantity);
				if (validation.valid) info.append(el("small", "bf-cart-quantity", `QUANTIDADE: ${item.qty}`));
				if (!validation.valid) info.append(el("p", "", validation.reason + " Revise este produto antes de pagar."));

				const remove = el("button", "remove", "REMOVER");
				remove.type = "button";
				remove.addEventListener("click", () => removeItem(product.id, index));

				row.append(thumb, info, remove);
				container.append(row);
			});
		}

		if (!count) {
			container.innerHTML = `
				<div class="cart-empty">
					<span class="symbol">✦</span>
					<p>SEU CARRINHO ESTÁ VAZIO.</p>
					<p>Escolha uma peça da coleção.</p>
				</div>`;
		}

		// Com itens: a lista ganha a classe "has-items" (estilo no style.css).
		// Vazio: fica com o estilo normal de .cart-items.
		container.classList.toggle("has-items", count > 0);

		const contador = $("#cartCount");
		if (contador) contador.textContent = count;
		$("#drawerCount").textContent = `(${count})`;
		$("#cartSubtotal").textContent = invalidCount ? money(subtotalCents / 100) + " + itens para revisar" : money(subtotalCents / 100);
		updateTotals(cart, subtotalCents, invalidCount, campaignCents);
		const checkout = $("#cartDrawer .checkout");
		if (checkout) checkout.textContent = invalidCount ? "REVISAR PEDIDO ↗" : "FINALIZAR COMPRA ↗";
	}

	function feedback(message, error = false, ok = false) {
		const status = $("#cartCouponMessage");
		if (!status) return;
		status.textContent = message;
		status.dataset.error = String(error);
		status.dataset.ok = String(ok);
	}
	// Prévia do desconto do cupom vigente (cupom.js). A cotação do servidor
	// continua sendo a única fonte autorizada para o valor cobrado no checkout.
	const discountLabel = (code, percent) => percent ? `CUPOM ${code} (${percent}% OFF)` : `CUPOM ${code}`;

	function updateTotals(cart, subtotalCents, invalidCount, campaignCents = 0) {
		const campaign = window.BFCampanha?.info();
		campaignMode(campaign);
		const code = promo?.get() || "";
		const input = $("#cartCouponInput");
		if (input && document.activeElement !== input) input.value = code;
		$("#cartCouponRemove").hidden = !code;
		const discountCents = campaign ? campaignCents : (promo ? promo.estimate(code, subtotalCents) : 0);
		const partialCents = Math.max(0, subtotalCents - discountCents);
		const totalLabel = $("#cartTotals .bf-coupon-total span");
		$("#cartDiscountRow").hidden = campaign ? !discountCents : !code;
		$("#cartDiscountLabel").textContent = campaign ? window.BFCampanha.rotulo() : discountLabel(code, code === promo?.code ? promo.percent : 0);
		$("#cartDiscount").textContent = "−" + money(discountCents / 100);
		// O cupom não dá frete grátis: o frete só aparece depois da cotação do servidor.
		// Na campanha com frete grátis, o servidor zera o frete: a prévia já mostra GRÁTIS.
		$("#cartShipping").textContent = campaign?.freteGratis ? "GRÁTIS" : "A calcular";
		totalLabel.textContent = campaign?.freteGratis ? "TOTAL ESTIMADO" : "TOTAL PARCIAL (SEM FRETE)";
		$("#cartTotal").textContent = invalidCount || !subtotalCents
			? "Revise seu carrinho" : money(partialCents / 100);
		if (invalidCount || !subtotalCents) { ++activeQuote; return; }

		// Enquanto a cotação carrega, mantém o valor parcial consistente com a
		// etiqueta do produto. Frete e valor final só são confirmados pelo backend.
		const version = ++activeQuote;
		promo.quote(promo.extractCart(cart), code).then(summary => {
			if (version !== activeQuote) return;
			if (!Number.isSafeInteger(summary.total_cents) || !Number.isSafeInteger(summary.discount_cents) ||
				!Number.isSafeInteger(summary.shipping_cents)) throw Error("Cotação inválida do servidor.");
			$("#cartDiscountRow").hidden = !summary.discount_cents;
			$("#cartDiscountLabel").textContent = summary.coupon
				? discountLabel(summary.coupon, summary.percent_off)
				: (summary.campaign_name ? `${summary.campaign_name} (${summary.percent_off}% OFF)` : `DESCONTO (${summary.percent_off}% OFF)`);
			$("#cartDiscount").textContent = "−" + money(summary.discount_cents / 100);
			$("#cartShipping").textContent = summary.shipping_cents === 0 ? "GRÁTIS" : money(summary.shipping_cents / 100);
			$("#cartTotal").textContent = money(summary.total_cents / 100);
			totalLabel.textContent = "TOTAL CONFIRMADO";
			if (summary.coupon) feedback(promo.label(summary.coupon, summary.percent_off), false, true);
			else if (summary.campaign_name) feedback(`${summary.campaign_name}: desconto${summary.shipping_cents === 0 ? " e frete grátis" : ""} confirmados pelo servidor de pagamentos.`, false, true);
			else feedback("Valores confirmados pelo servidor de pagamentos.");
		}).catch(error => {
			if (version !== activeQuote) return;
			// Não apaga o valor parcial correto nem finge que o frete é grátis.
			$("#cartShipping").textContent = "A confirmar";
			feedback("Estimativa sem frete. O desconto e o valor final precisam ser confirmados no checkout. " + error.message, true);
		});
	}

	// Campanha ativa: o campo de cupom sai (cupons não acumulam) e entra o aviso da campanha.
	function campaignMode(campaign) {
		const on = !!campaign;
		$("#cartDrawer").classList.toggle("is-campaign", on);
		for (const sel of [".bf-coupon-field-label", ".bf-coupon-form"]) { const n = $("#cartDrawer " + sel); if (n) n.hidden = on; }
		let note = $("#cartCampaignNote");
		if (on && !note) {
			note = el("p", "ff-cart-note"); note.id = "cartCampaignNote";
			$("#cartCouponMessage").before(note);
		}
		if (note) {
			note.hidden = !on;
			if (on) note.textContent = `${campaign.nome}: ${campaign.percentual}% OFF já aplicado em cada peça${campaign.freteGratis ? " + frete grátis" : ""}. Cupons não acumulam com a campanha.`;
		}
	}

	function changeQuantity(id, index, difference) {
		const cart = readCart();
		const group = cart[id];
		if (!group || !group.items[index]) return;
		group.items[index].qty = Math.min(20, group.items[index].qty + difference);
		if (group.items[index].qty <= 0) group.items.splice(index, 1);
		if (!group.items.length) delete cart[id];
		saveCart(cart);
	}

	function removeItem(id, index) {
		const cart = readCart();
		if (!cart[id]) return;
		cart[id].items.splice(index, 1);
		if (!cart[id].items.length) delete cart[id];
		saveCart(cart);
	}

	// ---------- Abrir e fechar ----------
	function openCart() {
		$("#overlay").hidden = false;
		$("#cartDrawer").classList.add("open");
		$("#cartDrawer").setAttribute("aria-hidden", "false");
		document.body.classList.add("drawer-open");
		renderCart();
		$("#cartClose").focus();
	}

	function closeCart() {
		$("#overlay").hidden = true;
		$("#cartDrawer").classList.remove("open");
		$("#cartDrawer").setAttribute("aria-hidden", "true");
		document.body.classList.remove("drawer-open");
		const botao = $("#cartToggle");
		if (botao) botao.focus();
	}

	// ---------- Liga tudo ----------
	criarGaveta();

	// O botão vem do navbar-menu.js e pode aparecer depois deste script rodar,
	// por isso escutamos o clique no documento inteiro.
	document.addEventListener("click", e => {
		if (e.target.closest("#cartToggle")) openCart();
	});
	$("#cartClose").addEventListener("click", closeCart);
	$("#continueShopping").addEventListener("click", closeCart);
	$("#overlay").addEventListener("click", closeCart);
	$("#cartCouponApply").addEventListener("click", async () => {
		const code = $("#cartCouponInput").value.trim().toUpperCase();
		if (!code) { feedback("Digite um código de cupom.", true); return; }
		const button = $("#cartCouponApply");
		button.disabled = true;
		feedback("Validando cupom com o servidor...");
		try {
			const selected = readCart();
			const summary = await promo.quote(promo.extractCart(selected), code);
			if (!summary.coupon) throw Error("Cupom não aplicável.");
			promo.set(summary.coupon);
			feedback(promo.label(summary.coupon, summary.percent_off), false, true);
		} catch (err) { feedback(err.message, true); }
		finally { button.disabled = false; }
	});
	$("#cartCouponRemove").addEventListener("click", () => { promo.set(""); feedback("Cupom removido."); });
	$("#cartCouponInput").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#cartCouponApply").click(); } });
	document.addEventListener("bf:coupon-updated", renderCart);

	document.addEventListener("keydown", event => {
		if (event.key === "Escape" && $("#cartDrawer").classList.contains("open")) closeCart();
	});

	// Atualiza quando: algo é adicionado (selecao.js), a página volta do histórico,
	// ou o carrinho muda em outra aba.
	document.addEventListener("bf:cart-updated", renderCart);
	window.addEventListener("pageshow", renderCart);
	window.addEventListener("storage", e => { if (e.key === cartKey) renderCart(); });

	renderCart();

	// Outras páginas podem abrir a gaveta com BFCarrinho.abrir()
	window.BFCarrinho = { abrir: openCart, fechar: closeCart, atualizar: renderCart };
})();
