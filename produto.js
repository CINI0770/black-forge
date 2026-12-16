"use strict";

// 1. Pega o ID que vem depois do # na URL.
//    Ex.: produto.html#BF-001  ->  location.hash = "#BF-001"  ->  id = "BF-001"
function pegarIdDaUrl() {
	return decodeURIComponent(location.hash.slice(1)).trim().toUpperCase();
}

// 2. Procura o produto com esse ID na lista do catalogo.js.
function buscarProduto(id) {
	const produtos = window.BLACK_FORGE_ITEMS || [];
	return produtos.find(p => String(p.id).toUpperCase() === id);
}

const money = n => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Cria um elemento HTML com classe e texto (textContent evita injetar HTML).
function el(tag, cls, txt) {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	if (txt !== undefined) e.textContent = txt;
	return e;
}

// Lista de nomes sem repetição. Aceita "Preto" ou { name: "Preto", image: "..." }.
function nomesDasOpcoes(lista) {
	if (!Array.isArray(lista)) return [];
	const nomes = lista.map(v => String(v && typeof v === "object" ? v.name : v).trim()).filter(Boolean);
	return [...new Set(nomes)];
}

// 3. Monta a página com os dados do produto.
function mostrarProduto() {
	const area = document.getElementById("produto");
	area.replaceChildren();
	const id = pegarIdDaUrl();
	const produto = buscarProduto(id);

	if (!produto) {
		document.title = "Produto não encontrado | BLACK FORGE";
		const voltar = el("a", "", "Voltar ao catálogo");
		voltar.href = "produtos.html";
		const caixa = el("div", "produto-nao-encontrado");
		caixa.append(
			el("h1", "", "Produto não encontrado"),
			el("p", "", 'Não existe produto com o código "' + (id || "(vazio)") + '".'),
			voltar
		);
		area.append(caixa);
		return;
	}

	document.title = produto.name + " | BLACK FORGE";
	const ehDrop = produto.collection === "drop-original";
	area.classList.toggle("is-drop", ehDrop);
	const trilha = document.getElementById("produtoTrilha");
	if (trilha) trilha.textContent = (ehDrop ? "DROP ORIGINAL / " : "PRODUTOS / ") + produto.category + " / " + produto.id;

	// ---------- Fotos: uma grande + miniaturas ----------
	const fotos = (Array.isArray(produto.images) ? produto.images : []).filter(Boolean);
	if (!fotos.length && produto.image) fotos.push(produto.image);
	// Acrescentar fotos explicitamente associadas a variações, sem inventar caminhos.
	if (Array.isArray(produto.variants)) for (const v of produto.variants) {
		if (v && typeof v === 'object' && v.image && !fotos.includes(v.image)) fotos.push(v.image);
	}

	const visual = el("div", "produto-fotos");
	const fotoGrande = el("img", "produto-foto-principal");
	const miniaturas = el("div", "produto-miniaturas");

	function mostrarFoto(i) {
		if (i < 0 || i >= fotos.length) return;
		fotoGrande.src = fotos[i];
		// Texto alternativo descritivo quando a foto pertence a uma cor cadastrada (ex.: DROP ORIGINAL).
		const daCor = Array.isArray(produto.variants) ? produto.variants.find(v => v && typeof v === "object" && v.image === fotos[i] && v.alt) : null;
		fotoGrande.alt = daCor ? daCor.alt : produto.name + " — foto " + (i + 1);
		[...miniaturas.children].forEach((b, j) => b.classList.toggle("active", j === i));
	}

	fotos.forEach((src, i) => {
		const botao = el("button", "produto-miniatura");
		botao.type = "button";
		botao.setAttribute("aria-label", "Ver foto " + (i + 1));
		const img = el("img");
		img.src = src;
		img.alt = "";
		botao.append(img);
		botao.addEventListener("click", () => mostrarFoto(i));
		miniaturas.append(botao);
	});

	if (fotos.length) {
		visual.append(fotoGrande, miniaturas);
		// Mockups não são fotos reais: o aviso aparece junto da imagem.
		if (produto.imageNote) visual.append(el("p", "produto-foto-nota", produto.imageNote));
		mostrarFoto(0);
	} else {
		visual.append(el("div", "produto-sem-foto", "FOTO NÃO DISPONÍVEL"));
	}

	// ---------- Informações ----------
	const info = el("div", "produto-info");
	info.append(
		el("p", "produto-categoria", produto.category + " · " + produto.id),
		el("h1", "", produto.name)
	);

	// Bloco de preço: preço atual + preço antigo (promoção) + "pagamento seguro"
	const precos = el("div", "produto-precos");
	const preco = el("strong", "produto-preco", money(produto.price));
	// Campanha (campanha-site.js): preço anterior verdadeiro riscado + preço com desconto + selos.
	// Durante ela, o "de" da coleção (compareAtPrice) não aparece: um único desconto por vez.
	const campanhaPreco = window.BFCampanha?.bloco(produto, undefined, { large: true });
	const precoOriginal = Number(produto.compareAtPrice);
	if (campanhaPreco) precos.append(campanhaPreco.el);
	else if (precoOriginal > Number(produto.price)) {
		const antes = el("s", "produto-preco-original", money(precoOriginal));
		antes.setAttribute("aria-label", "Preço original " + money(precoOriginal));
		precos.append(antes, preco, el("span", "produto-selo-off", Math.round((1 - Number(produto.price) / precoOriginal) * 100) + "% OFF"));
	} else precos.append(preco);

	precos.append(el("span", "produto-parcela", "PAGAMENTO SEGURO"));
	info.append(precos);
	const cupomPreco = campanhaPreco ? null : window.BFPromo?.decorate(info, produto.price,
		{ variable: Array.isArray(produto.variantPrices) && produto.variantPrices.length > 0 });
	if (campanhaPreco && Array.isArray(produto.variantPrices) && produto.variantPrices.length)
		info.append(el("small", "ff-variable", "Valores conforme o modelo selecionado."));
	window.BFCampanha?.jsonLd(produto);

	if (produto.description) info.append(el("p", "produto-descricao", produto.description));
	if (ehDrop) info.append(el("p", "produto-modelagem", "Modelagem oversized · Coleção DROP ORIGINAL"));
	if (ehDrop && Array.isArray(produto.specs) && produto.specs.length) info.append(el("p", "produto-ficha", produto.specs.slice(0, 4).join(" · ")));

	// ---------- Seletores: tamanho, cor e modelo ----------
	const seletores = [];

	function criarSeletor(rotulo, campo, lista) {
		const opcoes = nomesDasOpcoes(lista);
		if (!opcoes.length) return null;

		const label = el("label", "produto-opcao");
		label.append(el("span", "", rotulo));

		const select = el("select");
		select.dataset.field = campo; // "size", "color" ou "model" — é o que o carrinho espera
		const vazio = el("option", "", "Selecione " + rotulo.toLowerCase());
		vazio.value = "";
		select.append(vazio);
		for (const nome of opcoes) {
			const opt = el("option", "", nome);
			opt.value = nome;
			select.append(opt);
		}

		// DROP ORIGINAL: opção única (ex.: só uma cor) já vem escolhida.
		if (ehDrop && opcoes.length === 1) select.value = opcoes[0];
		label.append(select);
		info.append(label);
		seletores.push(select);
		return select;
	}

	const seletorTamanho = criarSeletor("TAMANHO", "size", produto.sizes);
	// Guia de tamanhos ao lado do seletor (modelagem oversized do DROP ORIGINAL).
	const guia = window.BFGuiaTamanhos;
	if (seletorTamanho && guia && guia.disponivel(produto)) {
		seletorTamanho.closest("label").after(guia.botao(produto, () => seletorTamanho.value));
	}
	const seletorCor = criarSeletor("COR", "color", produto.colors);

	// Quando "variants" são objetos {name, image}, elas são as próprias cores (com foto).
	// Nesse caso não criamos "MODELO", só usamos a foto ao trocar a cor.
	const variantesSaoCores = window.BlackForgeVariants.variantsAreColors(produto);
	const modelosEspelhados = window.BlackForgeVariants.mirroredModel(produto);
	// Evita dois seletores repetidos no BF-078, mas mantém model=color no pedido.
	const seletorModelo = (variantesSaoCores || modelosEspelhados) ? null : criarSeletor("MODELO", "model", produto.variants);

	// Não presumir correspondência entre imagens e cores se as contagens forem diferentes.
	const optionMemory = 'bf-product-options:' + produto.id;
	function saveOptions() {
		try { sessionStorage.setItem(optionMemory, JSON.stringify(Object.fromEntries(
			seletores.map(s => [s.dataset.field,s.value])))); } catch {}
	}
	function showAssociatedImage(option, index, count) {
		const matching = Array.isArray(produto.variants) ? produto.variants.find(v =>
			v && typeof v === 'object' && v.name === option && v.image) : null;
		if (matching && fotos.includes(matching.image)) mostrarFoto(fotos.indexOf(matching.image));
		else if (fotos.length === count && index >= 0) mostrarFoto(index);
	}
	if (seletorCor) seletorCor.addEventListener('change', () => {
		if (seletorCor.value) showAssociatedImage(seletorCor.value, seletorCor.selectedIndex - 1,
			seletorCor.options.length - 1);
		saveOptions();
	});
	if (seletorModelo) seletorModelo.addEventListener('change', () => {
		const i = seletorModelo.selectedIndex - 1;
		if (seletorModelo.value) showAssociatedImage(seletorModelo.value, i, seletorModelo.options.length - 1);
		if (Array.isArray(produto.variantPrices) && produto.variantPrices.length === produto.variants.length) {
			const selectedPrice = i >= 0 ? produto.variantPrices[i] : produto.price;
			preco.textContent = money(selectedPrice);
			cupomPreco?.update(selectedPrice);
			campanhaPreco?.update(selectedPrice);
		}
		saveOptions();
	});
	for (const s of seletores) if (s !== seletorCor && s !== seletorModelo) s.addEventListener('change', saveOptions);
	// Restaura as seleções feitas ao atualizar a página do mesmo produto.
	try {
		const saved = JSON.parse(sessionStorage.getItem(optionMemory) || '{}');
		for (const s of seletores) if ([...s.options].some(o=>o.value===saved[s.dataset.field])) {
			s.value=saved[s.dataset.field];s.dispatchEvent(new Event('change'));
		}
	} catch {}

	// ---------- Medidas: sem tabela confirmada, nenhum número é publicado (e o modelo não abre para venda) ----------
	if (ehDrop && !(guia && guia.disponivel(produto))) {
		info.append(el("p", "produto-medidas-aviso", "As medidas desta modelagem estão sendo confirmadas com o fornecedor e serão publicadas antes da abertura das vendas."));
	}

	// ---------- Botão adicionar ao carrinho ----------
	const disponivel = produto.active === true && !produto.placeholder && Number(produto.price) > 0;
	if (!disponivel) for (const s of seletores) s.disabled = true;

	if (disponivel) {
		const botao = el("button", "produto-comprar", "ADICIONAR AO CARRINHO +");
		botao.type = "button";
		const aviso = el("p", "produto-aviso", "");
		aviso.setAttribute("role", "status");

		botao.addEventListener("click", () => {
			const faltando = seletores.find(s => !s.value);
			if (faltando) {
				aviso.textContent = "Escolha todas as opções antes de adicionar ao carrinho.";
				faltando.focus();
				return;
			}
			aviso.textContent = "";

			// Monta { id, size, color, model } e avisa o selecao.js, que salva no carrinho.
			const dados = { id: produto.id };
			for (const s of seletores) dados[s.dataset.field] = s.value;
			if (modelosEspelhados) dados.model = dados.color;
			// Só anuncia sucesso quando o item foi realmente aceito pelo carrinho.
			const evento = new CustomEvent("bf:add-to-cart", { detail: dados, cancelable:true });
			if (!document.dispatchEvent(evento)) {
				aviso.textContent = "Não foi possível adicionar. Confira as opções selecionadas.";
				return;
			}

			botao.textContent = "ADICIONADO ✓";
			setTimeout(() => { botao.textContent = "ADICIONAR AO CARRINHO +"; }, 1400);
		});

		// Comprar agora: o mesmo caminho do botão acima (o carrinho valida) e segue direto para o pedido.
		const comprar = el("button", "produto-comprar-agora", "COMPRAR AGORA");
		comprar.type = "button";
		comprar.addEventListener("click", () => {
			const faltando = seletores.find(s => !s.value);
			if (faltando) {
				aviso.textContent = "Escolha todas as opções antes de comprar.";
				faltando.focus();
				return;
			}
			const dados = { id: produto.id };
			for (const s of seletores) dados[s.dataset.field] = s.value;
			if (modelosEspelhados) dados.model = dados.color;
			if (!document.dispatchEvent(new CustomEvent("bf:add-to-cart", { detail: dados, cancelable: true }))) {
				aviso.textContent = "Não foi possível adicionar. Confira as opções selecionadas.";
				return;
			}
			location.href = "pedido.html";
		});

		const carrinho = el("a", "produto-ver-carrinho", "VER CARRINHO ↗");
		carrinho.href = "pedido.html";
		info.append(botao, comprar, aviso, carrinho);
	} else if (ehDrop) {
		info.append(el("p", "produto-indisponivel", "EM BREVE"),
			el("p", "produto-em-breve", "Este modelo ainda não está liberado para compra. As vendas abrem assim que a produção for confirmada."));
	} else {
		info.append(el("p", "produto-indisponivel", "PRODUTO INDISPONÍVEL"));
	}

	// Vantagens da loja
	const vantagens = el("ul", "produto-vantagens");
	const promo = window.BFPromo;
	const campanha = window.BFCampanha?.info();
	if (campanha) vantagens.append(el("li", "", `${campanha.nome}: ${campanha.percentual}% OFF já aplicado no preço${campanha.freteGratis ? " e frete grátis" : ""}`));
	else if (promo?.active()) vantagens.append(el("li", "", `Use ${promo.code}: ${promo.percent}% OFF nas peças (frete à parte)`));
	vantagens.append(el("li", "", "Pagamento seguro ao finalizar o pedido"),
		el("li", "", "Confira as fotos e opções antes de comprar"));
	info.append(vantagens);

	area.append(visual, info);
}

mostrarProduto();

// Se o # mudar sem recarregar a página (ex.: link para outro produto), atualiza.
window.addEventListener("hashchange", mostrarProduto);
