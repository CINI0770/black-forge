"use strict";

// BLACK FORGE — barra de navegação PADRÃO do site (identidade do gato preto).
// Como usar em qualquer página:
//   <div id="navbar-menu"></div>            (onde a barra deve aparecer)
//   <script src="./navbar-menu.js"></script>
// IDs usados por outros scripts (não renomear): cartToggle, cartCount,
// searchToggle, searchPanel, searchInput, searchClose.
// Submenus de estilo: montados com o catálogo real (catalogo.js + estilos.js), quando presentes.
(() => {
	const chevron = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
	const estilosMenu = [
		{ slug: "gothic", rotulo: "Gothic" },
		{ slug: "grunge", rotulo: "Grunge" },
		{ slug: "punk", rotulo: "Punk" },
		{ slug: "streetwear", rotulo: "Streetwear" }
	];
	const itemEstilo = ({ slug, rotulo }) => `
      <li class="fx-nav-item has-menu" data-style="${slug}">
        <a class="fx-nav-link" href="produtos.html?estilo=${slug}#catalogSections" data-nav="${slug}">${rotulo}</a>
        <button class="fx-sub-toggle" type="button" aria-expanded="false" aria-controls="sub-${slug}" aria-label="Ver tipos de peça ${rotulo}" hidden>${chevron}</button>
        <div class="fx-sub" id="sub-${slug}" hidden></div>
      </li>`;

	// Na página da BALCKER (body.bk) o mascote não aparece: a marca vai só em texto.
	const semGato = document.body && document.body.classList.contains("bk");
	const marca = semGato
		? '<span class="fx-brand-word">BLACK FORGE</span>'
		: `<img class="fx-brand-full" src="marca/blackforge-logo-oficial-240.webp" srcset="marca/blackforge-logo-oficial-120.webp 120w, marca/blackforge-logo-oficial-240.webp 240w, marca/blackforge-logo-oficial-360.webp 360w" sizes="(max-width: 960px) 54px, 160px" alt="BLACK FORGE" width="160" height="160">
    <img class="fx-brand-compact" src="marca/blackforge-logo-oficial-120.webp" srcset="marca/blackforge-logo-oficial-120.webp 120w, marca/blackforge-logo-oficial-240.webp 240w, marca/blackforge-logo-oficial-360.webp 360w" sizes="54px" alt="" width="54" height="54" aria-hidden="true">`;

	// Faixa do topo: campanha ativa (campanha.js) tem prioridade; senão, o cupom vigente (cupom.js).
	// Durante a campanha o cupom fica fora do ar (BFPromo.active() = false). Sem nenhum dos dois, sem faixa.
	const promo = window.BFPromo;
	const faixaCampanha = window.BFCampanha ? window.BFCampanha.faixaHTML() : "";
	const faixaCupom = faixaCampanha || (promo && promo.active() ? `
<div class="announcement fx-coupon-bar" role="region" aria-label="Cupom da loja">
  <p class="fx-coupon-text"><span class="fx-star" aria-hidden="true"></span><span class="fx-coupon-words"><strong>${promo.percent}% OFF</strong> COM O CUPOM <b class="fx-coupon-code">${promo.code}</b></span></p>
  <button class="fx-coupon-copy" type="button" data-copy-coupon aria-label="Copiar o cupom ${promo.code}">COPIAR</button>
  <span class="fx-sr" id="bfCouponStatus" role="status" aria-live="polite"></span>
</div>` : "");

	const navbarHTML = `
<div class="bf-navbar fx-navbar">
${faixaCupom}
<header class="header fx-header" id="topo">
  <span class="fx-header-chain" aria-hidden="true"></span>
  <button id="menuToggle" class="fx-menu-toggle" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="mainNav">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>
  </button>
  <a class="brand fx-brand" href="index.html" aria-label="BLACK FORGE — página inicial">${marca}</a>
  <nav class="nav fx-nav" id="mainNav" aria-label="Navegação principal">
    <ul class="fx-nav-list">
      <li class="fx-nav-item"><a class="fx-nav-link fx-nav-drop" href="drop-original.html" data-nav="drop">Drop Original</a></li>
      <li class="fx-nav-item"><a class="fx-nav-link" href="produtos.html?ordem=novos#catalogSections" data-nav="novos">Novidades</a></li>
      ${estilosMenu.map(itemEstilo).join("")}
      <li class="fx-nav-item"><a class="fx-nav-link" href="tarot.html" data-nav="tarot">Tarot</a></li>
      <li class="fx-nav-item"><a class="fx-nav-link fx-nav-balcker" href="balcker.html" data-nav="balcker">BALCKER</a></li>
    </ul>
  </nav>
  <div class="header-actions">
    <span class="fx-actions-sep" aria-hidden="true"></span>
    <button id="searchToggle" class="icon-btn" type="button" aria-label="Buscar produtos" aria-expanded="false" aria-controls="searchPanel">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>
    </button>
    <button id="cartToggle" class="cart-trigger" type="button" aria-label="Abrir carrinho">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 3.5h2.6l2.2 11h10.4l2.3-7.5H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/></svg>
      <span>CARRINHO</span><b id="cartCount">0</b>
    </button>
  </div>
</header>

<div id="searchPanel" class="search-panel" hidden>
  <label for="searchInput">ENCONTRE SUA PRÓXIMA PEÇA</label>
  <div class="search-row">
    <input id="searchInput" type="search" placeholder="Buscar por peça, estilo ou código..." autocomplete="off" enterkeyhint="search">
    <button id="searchClose" type="button" aria-label="Fechar busca">✕</button>
  </div>
</div>
</div>
`;

	const lugar = document.getElementById("navbar-menu");
	if (!lugar) return;

	lugar.outerHTML = navbarHTML;
	montarSubmenus();
	marcarPaginaAtual();
	ligarMenuMobile();
	ligarSubmenus();
	ligarBusca();
	ligarRolagem();
	// Avisa o carrinho.js para atualizar o número do botão
	document.dispatchEvent(new CustomEvent("bf:cart-updated"));

	// Submenus: tipos de peça REAIS de cada estilo, com a quantidade de produtos.
	function montarSubmenus() {
		const C = window.BFCollections;
		const itens = Array.isArray(window.BLACK_FORGE_ITEMS) ? window.BLACK_FORGE_ITEMS : [];
		if (!C || !itens.length) return; // sem catálogo nesta página: só os links principais
		const ativos = itens.filter(p => p && p.active === true && !p.placeholder && Number(p.price) > 0 && C.isActiveCollection(p));
		const ordem = ["CAMISETAS E CAMISAS", "MOLETONS E CASACOS", "CALÇAS E SAIAS", "VESTIDOS", "CALÇADOS", "COLARES", "ANÉIS E PULSEIRAS", "CINTOS E ACESSÓRIOS", "CINTOS", "ACESSÓRIOS"];
		const rotulo = c => c.charAt(0) + c.slice(1).toLowerCase();
		for (const li of document.querySelectorAll(".fx-nav-item[data-style]")) {
			const estilo = C.styleOf(li.dataset.style);
			const sub = li.querySelector(".fx-sub");
			const botao = li.querySelector(".fx-sub-toggle");
			if (!estilo || !sub) continue;
			const lista = ativos.filter(p => C.matches(p, estilo));
			if (!lista.length) continue;
			const porTipo = new Map();
			for (const p of lista) porTipo.set(p.category, (porTipo.get(p.category) || 0) + 1);
			const tipos = [...porTipo.entries()].sort((a, b) => {
				const ia = ordem.indexOf(a[0]), ib = ordem.indexOf(b[0]);
				return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
			});
			const link = (href, texto, n, cls) => `<a${cls ? ` class="${cls}"` : ""} href="${href}">${texto}<small>${n}</small></a>`;
			sub.innerHTML = link(`produtos.html?estilo=${estilo.slug}#catalogSections`, `Ver tudo ${estilo.short}`, lista.length, "fx-sub-all") +
				tipos.map(([cat, n]) => link(`produtos.html?estilo=${estilo.slug}&categoria=${encodeURIComponent(cat)}#catalogSections`, rotulo(cat), n)).join("");
			sub.hidden = false;
			botao.hidden = false;
		}
	}

	// Destaca o item da página atual (aria-current="page")
	function marcarPaginaAtual() {
		const semExt = nome => nome.replace(/\.html$/, "");
		const pagina = semExt(location.pathname.split("/").pop() || "index");
		const params = new URLSearchParams(location.search);
		let atual = null;
		if (pagina === "produtos") atual = params.get("estilo") || (params.get("ordem") === "novos" ? "novos" : null);
		if (pagina === "balcker") atual = "balcker";
		if (pagina === "drop-original") atual = "drop";
		if (pagina === "tarot") atual = "tarot";
		if (!atual) return;
		const link = document.querySelector(`.fx-nav a[data-nav="${atual}"]`);
		if (link) link.setAttribute("aria-current", "page");
	}

	// Menu sanfonado no celular
	function ligarMenuMobile() {
		const botao = document.getElementById("menuToggle");
		const menu = document.getElementById("mainNav");
		if (!botao || !menu) return;
		const header = document.getElementById("topo");
		const abrir = aberto => {
			// O menu abre logo abaixo do cabeçalho (a faixa do cupom pode estar visível acima dele).
			menu.style.top = aberto && header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) + "px" : "";
			botao.setAttribute("aria-expanded", String(aberto));
			botao.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
			menu.classList.toggle("is-open", aberto);
			document.body.classList.toggle("fx-menu-open", aberto);
		};
		botao.addEventListener("click", () => abrir(botao.getAttribute("aria-expanded") !== "true"));
		menu.addEventListener("click", e => { if (e.target.closest("a")) abrir(false); });
		document.addEventListener("keydown", e => {
			if (e.key === "Escape" && menu.classList.contains("is-open")) { abrir(false); botao.focus(); }
		});
		window.matchMedia("(min-width: 961px)").addEventListener?.("change", e => { if (e.matches) abrir(false); });
	}

	// Submenus: botão (teclado/toque) além do hover no computador
	function ligarSubmenus() {
		const itens = [...document.querySelectorAll(".fx-nav-item.has-menu")];
		const fechar = exceto => itens.forEach(li => {
			if (li === exceto) return;
			li.classList.remove("is-open");
			li.querySelector(".fx-sub-toggle")?.setAttribute("aria-expanded", "false");
		});
		for (const li of itens) {
			const botao = li.querySelector(".fx-sub-toggle");
			botao?.addEventListener("click", () => {
				const abrir = !li.classList.contains("is-open");
				fechar(li);
				li.classList.toggle("is-open", abrir);
				botao.setAttribute("aria-expanded", String(abrir));
			});
		}
		document.addEventListener("click", e => { if (!e.target.closest(".fx-nav-item.has-menu")) fechar(); });
		document.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
	}

	// Na home, a logo grande encolhe quando a página rola
	function ligarRolagem() {
		const header = document.getElementById("topo");
		if (!header) return;
		const atualizar = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
		atualizar();
		window.addEventListener("scroll", atualizar, { passive: true });
	}

	// Botão de lupa: abre/fecha o painel de busca
	function ligarBusca() {
		const $ = seletor => document.querySelector(seletor);
		const painel = $("#searchPanel");
		const botao = $("#searchToggle");
		const campo = $("#searchInput");
		if (!painel || !botao) return;

		function mostrarBusca(mostrar) {
			painel.hidden = !mostrar;
			botao.setAttribute("aria-expanded", String(mostrar));
			if (mostrar) campo.focus();
		}

		botao.addEventListener("click", () => mostrarBusca(painel.hidden));
		$("#searchClose").addEventListener("click", () => {
			campo.value = "";
			mostrarBusca(false);
			botao.focus();
		});
		campo.addEventListener("keydown", e => {
			const busca = campo.value.trim();
			if (e.key === "Enter" && busca) location.href = "produtos.html?busca=" + encodeURIComponent(busca);
		});
		document.addEventListener("keydown", e => {
			if (e.key === "Escape" && !painel.hidden) mostrarBusca(false);
		});
	}
})();
