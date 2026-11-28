"use strict";

// BLACK FORGE — página de campanhas (rifas.html)
// - Cartela, seleção e mensagem de WhatsApp montada dinamicamente.
// - Modo "preparação" por padrão: sem valores públicos, sem reserva, sem Pix.
// - Disponibilidade NUNCA vem do navegador: só do backend (BF_RIFAS.api).
//   Sem backend, todos os números aparecem como disponíveis e nada é reservado.
// - Não usa carrinho, checkout, Stripe nem Meta Pixel.
(() => {
	const cfg = window.BF_RIFAS;
	if (!cfg || !Array.isArray(cfg.campanhas) || !cfg.campanhas.length) return;

	const $ = s => document.querySelector(s);
	const params = new URLSearchParams(location.search);
	const campanha = cfg.campanhas.find(c => c.slug === params.get("campanha")) || cfg.campanhas[0];
	const previa = params.get("previa") === "1";

	const ROTULOS = {
		entidadeOrganizadora: "Identificação da entidade organizadora",
		modalidadeLegal: "Modalidade legal aplicável",
		autorizacao: "Documento / número de autorização",
		regulamentoUrl: "Regulamento publicado",
		apuracaoData: "Data da apuração",
		apuracaoMetodo: "Método de apuração",
		condicoesPremio: "Condições de entrega e uso do prêmio",
		criteriosParticipacao: "Critérios de participação",
		politicaDadosUrl: "Política de tratamento de dados pessoais"
	};
	const STATUS = {
		disponivel: "disponível",
		reservado: "reservado",
		confirmado: "confirmado",
		cancelado: "disponível" // número cancelado volta a ficar livre
	};

	const total = Math.max(1, Math.min(1000, Number(campanha.totalNumeros) || 50));
	const digitos = String(total).length < 2 ? 2 : String(total).length;
	const fmtNum = n => String(n).padStart(digitos, "0");
	const fmtBRL = c => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");

	const pendencias = listarPendencias();
	const modalidade = campanha.modalidade === "paga" || campanha.modalidade === "gratuita" ? campanha.modalidade : null;
	// regular: campanha com conformidade completa.
	// encerrada: regular + resultado oficial publicado e conferido pela própria página.
	// liberada: aberta para participação (regular e ainda sem resultado).
	const regular = campanha.ativa === true && modalidade !== null && pendencias.length === 0;
	const sorteio = campanha.sorteio || {};
	const conferencia = conferirResultado();
	const encerrada = regular && conferencia.ok;
	const liberada = regular && !encerrada;
	const cobranca = liberada && modalidade === "paga";
	const unitario = Number(campanha.valorUnitarioPlanejadoCentavos) || 0;
	const mostrarValores = cobranca || (previa && unitario > 0 && modalidade !== "gratuita");

	const estado = new Map();     // numero -> status vindo do backend
	const selecionados = new Set();

	preencherTextos();
	montarCartela();
	montarRegulamento();
	montarResultado();
	if (previa) montarPrevia();
	atualizar();
	carregarStatus();
	carregarPix();

	// ---------------------------------------------------------------- conformidade
	function listarPendencias() {
		const c = campanha.conformidade || {};
		return Object.keys(ROTULOS).filter(k => {
			if (k === "autorizacao" && c.exigeAutorizacao === false) return false;
			return !String(c[k] || "").trim();
		});
	}

	// ---------------------------------------------------------------- textos
	function preencherTextos() {
		const set = (k, v) => document.querySelectorAll(`[data-rf="${k}"]`).forEach(el => { el.textContent = v; });
		set("titulo", campanha.titulo || "RIFA BLACK FORGE");
		set("premio", (campanha.premio || "").replace(/-/g, "\u2011")); // hífen sem quebra de linha
		set("descricao", campanha.descricao || "");
		set("faixa", `${fmtNum(1)} A ${fmtNum(total)}`);

		// Data do sorteio (só a data; horário apenas quando configurado)
		if (/^\d{4}-\d{2}-\d{2}$/.test(sorteio.data || "")) {
			document.querySelectorAll('[data-rf="sorteio-data"]').forEach(el => {
				el.textContent = dataPontos(sorteio.data);
				el.setAttribute("datetime", sorteio.data);
			});
		}
		if (/^\d{2}:\d{2}$/.test(sorteio.horario || "")) {
			set("sorteio-hora", ` · ${sorteio.horario.replace(":", "H")} (BRASÍLIA)`);
		}

		if (campanha.imagem) {
			const fig = $("#rfArt");
			const img = new Image();
			img.src = campanha.imagem;
			img.alt = campanha.imagemAlt || `${campanha.titulo} — ${campanha.premio}`;
			img.decoding = "async";
			img.className = "rf-art-img";
			$("#rfArtPlaceholder").remove();
			fig.appendChild(img);
		}

		$("#rfStatusText").textContent = encerrada ? "SORTEIO REALIZADO" : liberada ? "CAMPANHA ABERTA" : "CAMPANHA EM PREPARAÇÃO";
		$("#rfStatus").classList.toggle("is-open", liberada);
		if (encerrada) {
			$("#rfDemoNote").innerHTML = "<strong>Campanha encerrada.</strong> O sorteio já foi realizado: veja o resultado oficial abaixo.";
			$("#rfWaNote").textContent = "A campanha foi encerrada. O WhatsApp continua disponível para dúvidas.";
			document.querySelectorAll(".rf-draw-note, .rf-result-wait-note").forEach(el => { el.textContent = "Resultado oficial publicado nesta página."; });
		}

		if (liberada) {
			$("#rfDemoNote").hidden = true;
			$("#rfWaNote").textContent = cobranca
				? "A disponibilidade é confirmada pela equipe. A seleção não garante o número, e o pagamento só vale depois de conferido pela Black Forge."
				: "Participação gratuita. A equipe confirma a disponibilidade dos números escolhidos.";
		}
		if (previa) {
			$("#rfPreviewBar").hidden = false;
			document.title = "PRÉVIA · " + document.title;
		}
		if (mostrarValores) {
			document.querySelectorAll(".rf-money").forEach(el => { el.hidden = false; });
			if (cobranca) { $("#rfUnitTag").textContent = ""; $("#rfTotalTag").textContent = ""; }
		}
	}

	// ---------------------------------------------------------------- cartela
	function montarCartela() {
		const grid = $("#rfGrid");
		const frag = document.createDocumentFragment();
		for (let n = 1; n <= total; n++) {
			const b = document.createElement("button");
			b.type = "button";
			b.className = "rf-cell";
			b.dataset.n = String(n);
			b.textContent = fmtNum(n);
			frag.appendChild(b);
		}
		grid.appendChild(frag);

		grid.addEventListener("click", e => {
			const b = e.target.closest(".rf-cell");
			if (!b || b.disabled) return;
			const n = Number(b.dataset.n);
			selecionados.has(n) ? selecionados.delete(n) : selecionados.add(n);
			atualizar();
		});

		// Setas do teclado navegam pela cartela
		grid.addEventListener("keydown", e => {
			const b = e.target.closest(".rf-cell");
			if (!b) return;
			const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length || 10;
			const passos = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
			if (!(e.key in passos)) return;
			e.preventDefault();
			const alvo = grid.querySelector(`.rf-cell[data-n="${Number(b.dataset.n) + passos[e.key]}"]`);
			if (alvo) alvo.focus();
		});

		$("#rfClear").addEventListener("click", () => { selecionados.clear(); atualizar(); });
	}

	function statusDe(n) {
		const s = estado.get(n);
		return s === "reservado" || s === "confirmado" ? s : "disponivel";
	}

	// ---------------------------------------------------------------- atualização
	function atualizar() {
		// Remove da seleção números que o backend marcou como ocupados
		for (const n of [...selecionados]) if (statusDe(n) !== "disponivel") selecionados.delete(n);

		document.querySelectorAll(".rf-cell").forEach(b => {
			const n = Number(b.dataset.n);
			const st = statusDe(n);
			const sel = selecionados.has(n);
			b.className = "rf-cell is-" + st + (sel ? " is-picked" : "");
			b.disabled = st !== "disponivel" || encerrada;
			b.setAttribute("aria-pressed", String(sel));
			b.setAttribute("aria-label", `Número ${fmtNum(n)}, ${sel ? "selecionado" : STATUS[st]}`);
		});

		const lista = [...selecionados].sort((a, b) => a - b).map(fmtNum);
		const qtd = lista.length;
		$("#rfPicked").textContent = qtd ? lista.join(", ") : "Nenhum número selecionado.";
		$("#rfQty").textContent = String(qtd);
		$("#rfClear").disabled = qtd === 0;
		if (mostrarValores) {
			$("#rfUnit").textContent = fmtBRL(unitario);
			$("#rfTotal").textContent = fmtBRL(unitario * qtd);
		}

		const wa = $("#rfWhats");
		const textoParticipacao = mensagemParticipacao(lista);
		const texto = liberada ? textoParticipacao : mensagemInformativa();
		if (liberada && qtd === 0) {
			wa.setAttribute("aria-disabled", "true");
			wa.classList.add("is-off");
			wa.removeAttribute("href");
		} else {
			wa.removeAttribute("aria-disabled");
			wa.classList.remove("is-off");
			wa.href = `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(texto)}`;
		}

		const prev = $("#rfMsgPreview");
		if (prev) prev.textContent = qtd ? textoParticipacao : "(selecione números na cartela para ver a mensagem)";
	}

	function juntar(lista) {
		if (lista.length <= 1) return lista.join("");
		return lista.slice(0, -1).join(", ") + " e " + lista[lista.length - 1];
	}

	function mensagemInformativa() {
		return `Olá! 🖤 Vim pelo site da Black Forge e gostaria de receber informações sobre a campanha "${campanha.titulo} — ${campanha.premio}" quando ela for aberta.`;
	}

	// Mensagem da campanha aberta. Valores só entram se a modalidade for paga
	// (ou, na prévia interna, para conferência).
	function mensagemParticipacao(lista) {
		const qtd = lista.length;
		const linhas = [
			"Olá! 🖤 Vim pelo site da Black Forge e gostaria de participar da campanha.",
			"",
			`Números escolhidos: ${juntar(lista)}.`,
			`Quantidade: ${qtd} ${qtd === 1 ? "número" : "números"}.`
		];
		if (mostrarValores) {
			linhas.push(`Valor unitário: ${fmtBRL(unitario)}.`);
			linhas.push(`Total: ${fmtBRL(unitario * qtd)}.`);
		}
		linhas.push("", "Pode confirmar a disponibilidade e me informar os próximos passos?");
		return linhas.join("\n");
	}

	// ---------------------------------------------------------------- backend
	// Espera: GET {api}/{slug}/numeros  ->  [{ "numero": 7, "status": "confirmado" }, ...]
	// Somente número e status. Nenhum dado pessoal é exposto na página pública.
	async function carregarStatus() {
		const aviso = $("#rfSync");
		if (!cfg.api) return;
		aviso.hidden = false;
		aviso.textContent = "Consultando disponibilidade…";
		try {
			const r = await fetch(`${cfg.api.replace(/\/$/, "")}/${encodeURIComponent(campanha.slug)}/numeros`, { cache: "no-store" });
			if (!r.ok) throw new Error(String(r.status));
			const dados = await r.json();
			estado.clear();
			for (const item of Array.isArray(dados) ? dados : []) {
				const n = Number(item.numero);
				if (Number.isInteger(n) && n >= 1 && n <= total && STATUS[item.status]) estado.set(n, item.status);
			}
			aviso.textContent = "Disponibilidade atualizada agora. A confirmação final é sempre feita pela equipe.";
		} catch {
			aviso.textContent = "Não foi possível consultar a disponibilidade agora. Nenhum número foi reservado.";
		}
		atualizar();
	}

	// Instruções de Pix: SÓ com campanha paga liberada. A chave vem do backend
	// (GET {api}/{slug}/pagamento -> { "chave": "...", "instrucoes": "..." }),
	// nunca deste repositório. Copiar a chave não marca nada como pago.
	async function carregarPix() {
		if (!cobranca || !cfg.api) return;
		try {
			const r = await fetch(`${cfg.api.replace(/\/$/, "")}/${encodeURIComponent(campanha.slug)}/pagamento`, { cache: "no-store" });
			if (!r.ok) return;
			const { chave, instrucoes } = await r.json();
			if (!chave) return;
			$("#rfPixKey").textContent = chave;
			$("#rfPixText").textContent = instrucoes || "";
			$("#rfPix").hidden = false;
			$("#rfPixCopy").addEventListener("click", async () => {
				const botao = $("#rfPixCopy");
				try {
					await navigator.clipboard.writeText(chave);
					botao.textContent = "CHAVE COPIADA";
				} catch {
					botao.textContent = "SELECIONE E COPIE A CHAVE";
				}
				setTimeout(() => { botao.textContent = "COPIAR CHAVE PIX"; }, 2500);
			});
		} catch { /* sem Pix se o backend não responder */ }
	}

	// ---------------------------------------------------------------- regulamento
	function montarRegulamento() {
		if (!regular) return;
		const c = campanha.conformidade;
		const corpo = $("#rfRulesBody");
		corpo.textContent = "";
		const dl = document.createElement("dl");
		dl.className = "rf-rules-list";
		for (const k of Object.keys(ROTULOS)) {
			if (k === "autorizacao" && c.exigeAutorizacao === false) continue;
			const wrap = document.createElement("div");
			const dt = document.createElement("dt");
			const dd = document.createElement("dd");
			dt.textContent = ROTULOS[k];
			const valor = String(c[k]).trim();
			if (k.endsWith("Url")) {
				const a = document.createElement("a");
				a.href = valor;
				a.textContent = k === "regulamentoUrl" ? "Ler o regulamento completo" : "Ler a política de dados";
				dd.appendChild(a);
			} else if (k === "apuracaoData" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
				const [a, m, d] = valor.split("-");
				dd.textContent = `${d}/${m}/${a}`;
			} else {
				dd.textContent = valor;
			}
			wrap.append(dt, dd);
			dl.appendChild(wrap);
		}
		const extra = document.createElement("div");
		extra.innerHTML = "<dt>Divulgação do resultado</dt><dd>Nesta página, no site oficial da BLACK FORGE.</dd>";
		dl.appendChild(extra);
		corpo.appendChild(dl);
	}

	// ---------------------------------------------------------------- prévia interna
	function montarPrevia() {
		$("#rfAdmin").hidden = false;
		const ul = $("#rfCheck");
		const itens = [
			["Campanha marcada como ativa (ativa: true)", campanha.ativa === true],
			[`Modalidade definida (${modalidade || "nenhuma"})`, modalidade !== null],
			...Object.keys(ROTULOS)
				.filter(k => !(k === "autorizacao" && campanha.conformidade?.exigeAutorizacao === false))
				.map(k => [ROTULOS[k], !pendencias.includes(k)]),
			["Imagem de divulgação aprovada", Boolean(campanha.imagem)],
			["Backend de controle dos números configurado", Boolean(cfg.api)],
			[`Data do sorteio (${sorteio.data ? dataBarras(sorteio.data) : "—"})`, Boolean(sorteio.data)],
			[`Horário do sorteio (${sorteio.horario || "a definir"})`, Boolean(sorteio.horario)],
			["Regra de apuração definida no regulamento (sorteio.regra)", Boolean(window.BF_APURACAO?.REGRAS[sorteio.regra])],
			["Concurso da Loteria Federal definido (sorteio.concursoLoteria)", Boolean(sorteio.concursoLoteria)],
			[campanha.resultado ? `Resultado publicado: ${conferencia.ok ? "confere" : "NÃO CONFERE — " + conferencia.erro}` : "Resultado ainda não publicado", conferencia.ok]
		];
		for (const [rotulo, ok] of itens) {
			const li = document.createElement("li");
			li.className = ok ? "is-ok" : "is-pending";
			li.textContent = `${ok ? "✓" : "○"} ${rotulo}`;
			ul.appendChild(li);
		}
		const resumo = document.createElement("li");
		resumo.className = "rf-check-sum";
		resumo.textContent = encerrada
			? "Situação: sorteio realizado e resultado publicado."
			: liberada
			? `Situação: campanha liberada (${modalidade}).`
			: "Situação: em preparação. Cobrança, reservas e Pix continuam desativados.";
		ul.appendChild(resumo);
	}

	// ---------------------------------------------------------------- datas
	function dataPontos(iso) { const [a, m, d] = iso.split("-"); return `${d}.${m}.${a}`; }
	function dataBarras(iso) { const [a, m, d] = iso.split("-"); return `${d}/${m}/${a}`; }

	// ---------------------------------------------------------------- resultado
	// A página refaz a apuração com os dados publicados. Se a conta não bater
	// com o número publicado, o resultado NÃO aparece (continua "aguardando").
	function conferirResultado() {
		const r = campanha.resultado;
		if (!r) return { ok: false, erro: "sem resultado" };
		const A = window.BF_APURACAO;
		if (!A) return { ok: false, erro: "regra de apuração não carregada" };
		if (!sorteio.regra || r.regra !== sorteio.regra) return { ok: false, erro: "regra diferente da definida no regulamento" };
		if (!sorteio.concursoLoteria || String(r.concursoLoteria) !== String(sorteio.concursoLoteria)) return { ok: false, erro: "concurso diferente do previsto" };
		if (r.dataSorteio !== sorteio.data) return { ok: false, erro: "data diferente da prevista" };
		try {
			const refeito = A.apurar({ regra: r.regra, premios: r.bilhetes, validos: r.numerosValidos, total });
			if (refeito.contemplado === null || refeito.contemplado !== Number(r.numero)) return { ok: false, erro: "a conta não confere com o número publicado" };
			return { ok: true, passos: refeito.passos };
		} catch (e) {
			return { ok: false, erro: e.message };
		}
	}

	function montarResultado() {
		if (!encerrada) return;
		const r = campanha.resultado;
		$("#rfResultWait").hidden = true;
		$("#rfResultDone").hidden = false;
		$("#rfResultDone").setAttribute("aria-labelledby", "rfResNum");
		$("#rfResNum").textContent = fmtNum(Number(r.numero));
		$("#rfResData").textContent = dataBarras(r.dataSorteio);
		if (r.contempladoExibicao) {
			$("#rfResWho").hidden = false;
			$("#rfResWho").textContent = `Contemplado(a): ${r.contempladoExibicao}`;
		}

		const box = $("#rfAudit");
		const p = (rotulo, texto) => {
			const el = document.createElement("p");
			const b = document.createElement("strong");
			b.textContent = rotulo + " ";
			el.append(b, document.createTextNode(texto));
			box.appendChild(el);
		};
		p("Método:", window.BF_APURACAO.REGRAS[r.regra]);
		p("Extração da Loteria Federal:", `concurso ${r.concursoLoteria}.`);
		p("Apurado em:", r.apuradoEm || dataBarras(r.dataSorteio));
		const ol = document.createElement("ol");
		ol.className = "rf-audit-steps";
		for (const s of conferencia.passos) {
			const li = document.createElement("li");
			li.textContent = `${s.premio}º prêmio ${s.bilhete} → dezena ${s.dezena} → número ${fmtNum(s.numero)} ${s.valido ? "✓ participação confirmada" : "✗ sem participação confirmada"}`;
			ol.appendChild(li);
		}
		box.appendChild(ol);
		p(`Números com participação confirmada (${r.numerosValidos.length}):`, [...r.numerosValidos].sort((a, b) => a - b).map(fmtNum).join(", ") + ".");
		if (r.comprovanteUrl) {
			const el = document.createElement("p");
			const a = document.createElement("a");
			a.href = r.comprovanteUrl;
			a.target = "_blank";
			a.rel = "noopener noreferrer";
			a.textContent = "Ver o resultado oficial da Loteria Federal";
			el.appendChild(a);
			box.appendChild(el);
		}
		p("Conferência:", "esta página refez a conta com os dados acima e o resultado confere.");
	}
})();
