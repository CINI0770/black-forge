/* BLACK FORGE — Guia de tamanhos (camisetas da modelagem oversized do DROP ORIGINAL).
   Lê a tabela publicada em drop-original.js (produto.sizeChart) e as especificações confirmadas (produto.specs).
   Não guarda nada e não inventa medidas: sem tabela, o botão não aparece.
   Uso: BFGuiaTamanhos.botao(produto, () => tamanhoEscolhido)  → <button> que abre o guia. */
(function () {
  "use strict";
  var dialogo = null, gatilho = null;

  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function cm(v) { return String(v).replace(".", ","); }
  function disponivel(p) {
    var t = p && p.sizeChart;
    return !!(t && Array.isArray(t.colunas) && t.colunas.length && typeof t.colunas[0] === "object" && t.linhas);
  }

  // Desenho técnico: camiseta oversized aberta, com A (altura), B (tórax) e C (manga).
  var DESENHO = '' +
    '<svg viewBox="0 0 320 300" role="img" aria-labelledby="bfGuiaSvgT bfGuiaSvgD" class="bf-guia-svg">' +
    '<title id="bfGuiaSvgT">Como medir a camiseta oversized</title>' +
    '<desc id="bfGuiaSvgD">Camiseta aberta sobre uma mesa. A: altura, do ponto mais alto do ombro, junto à gola, até a barra. ' +
    'B: tórax, em linha reta de uma axila à outra. C: manga, da costura do ombro até a barra da manga.</desc>' +
    '<defs><marker id="bfGuiaPonta" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
    '<path d="M0,0 L8,4 L0,8 z" fill="currentColor"/></marker></defs>' +
    '<path class="bf-guia-peca" d="M128,40 Q160,64 192,40 L250,56 L298,128 L262,148 L236,116 L236,272 L84,272 L84,116 L58,148 L22,128 L70,56 Z"/>' +
    '<path class="bf-guia-gola" d="M136,44 Q160,58 184,44"/>' +
    '<path class="bf-guia-costura" d="M70,56 L84,116 M250,56 L236,116"/>' +
    '<g class="bf-guia-cota bf-guia-a"><line x1="134" y1="47" x2="134" y2="268" marker-start="url(#bfGuiaPonta)" marker-end="url(#bfGuiaPonta)"/>' +
    '<circle cx="134" cy="196" r="11"/><text x="134" y="200" fill="#0b0b0b" font-size="12" font-weight="700" font-family="DM Sans, Arial, sans-serif" text-anchor="middle">A</text></g>' +
    '<g class="bf-guia-cota bf-guia-b"><line x1="88" y1="122" x2="232" y2="122" marker-start="url(#bfGuiaPonta)" marker-end="url(#bfGuiaPonta)"/>' +
    '<circle cx="196" cy="122" r="11"/><text x="196" y="126" fill="#0b0b0b" font-size="12" font-weight="700" font-family="DM Sans, Arial, sans-serif" text-anchor="middle">B</text></g>' +
    '<g class="bf-guia-cota bf-guia-c"><line x1="257" y1="49" x2="305" y2="121" marker-start="url(#bfGuiaPonta)" marker-end="url(#bfGuiaPonta)"/>' +
    '<circle cx="296" cy="74" r="11"/><text x="296" y="78" fill="#0b0b0b" font-size="12" font-weight="700" font-family="DM Sans, Arial, sans-serif" text-anchor="middle">C</text></g>' +
    '</svg>';

  function sugerir(tabela, torax) {
    var col = tabela.colunas.findIndex(function (c) { return c.chave === "torax"; });
    if (col < 0 || !(torax > 0)) return null;
    var melhor = null;
    Object.keys(tabela.linhas).forEach(function (t) {
      var d = Math.abs(tabela.linhas[t][col] - torax);
      if (!melhor || d < melhor.d || (d === melhor.d)) melhor = { t: t, d: d, v: tabela.linhas[t][col] };
    });
    return melhor;
  }

  function montar(p, tamanho) {
    var tabela = p.sizeChart;
    if (!dialogo) {
      dialogo = el("dialog", "bf-guia");
      dialogo.setAttribute("aria-labelledby", "bfGuiaTitulo");
      // Clique fora do conteúdo (no fundo escurecido) fecha.
      dialogo.addEventListener("click", function (e) { if (e.target === dialogo) dialogo.close(); });
      dialogo.addEventListener("close", function () { if (gatilho) gatilho.focus(); });
      document.body.append(dialogo);
    }
    dialogo.textContent = "";
    var caixa = el("div", "bf-guia-caixa");
    var topo = el("header", "bf-guia-topo");
    var tit = el("div");
    tit.append(el("p", "bf-guia-kicker", "Camiseta oversized · DROP ORIGINAL"), el("h2", "bf-guia-titulo", "Guia de tamanhos"));
    tit.lastChild.id = "bfGuiaTitulo";
    var fechar = el("button", "bf-guia-fechar");
    fechar.type = "button";
    fechar.setAttribute("aria-label", "Fechar guia de tamanhos");
    fechar.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';
    fechar.addEventListener("click", function () { dialogo.close(); });
    topo.append(tit, fechar);

    // Desenho + legenda
    var figura = el("figure", "bf-guia-figura");
    figura.innerHTML = DESENHO;
    var legenda = el("ol", "bf-guia-legenda");
    tabela.colunas.forEach(function (c) {
      var li = el("li");
      li.append(el("b", "bf-guia-letra bf-guia-letra-" + c.letra.toLowerCase(), c.letra), el("strong", "", c.nome), el("span", "", c.como));
      legenda.append(li);
    });
    figura.append(legenda);

    // Tabela: uma linha por tamanho (lê bem no celular)
    var bloco = el("div", "bf-guia-dados");
    var t = el("table", "bf-guia-tabela");
    var cap = el("caption", "", "Medidas da peça em " + (tabela.unidade || "cm"));
    var thead = el("thead"), cab = el("tr");
    var th0 = el("th", "", "Tamanho"); th0.scope = "col"; cab.append(th0);
    tabela.colunas.forEach(function (c) {
      var th = el("th"); th.scope = "col";
      th.append(el("span", "bf-guia-letra bf-guia-letra-" + c.letra.toLowerCase(), c.letra), document.createTextNode(" " + c.nome));
      cab.append(th);
    });
    thead.append(cab);
    var tbody = el("tbody");
    Object.keys(tabela.linhas).forEach(function (tam) {
      var tr = el("tr");
      if (tam === tamanho) { tr.className = "is-sel"; tr.setAttribute("aria-current", "true"); }
      var th = el("th", "", tam); th.scope = "row"; tr.append(th);
      tabela.linhas[tam].forEach(function (v) { tr.append(el("td", "", cm(v))); });
      tbody.append(tr);
    });
    t.append(cap, thead, tbody);
    var tol = tabela.tolerancia ? " As medidas podem variar até " + tabela.tolerancia + " cm." : "";
    var nota = el("p", "bf-guia-nota", "Peça pronta, esticada numa mesa." + tol + " O tórax é a largura de axila a axila, não a circunferência do corpo.");

    // Ajuda: compara a medida de uma camiseta que a pessoa já usa com a coluna Tórax
    var ajuda = el("form", "bf-guia-ajuda");
    ajuda.noValidate = true;
    var lab = el("label", "", "Em dúvida? Estique numa mesa uma camiseta que veste bem e meça de axila a axila:");
    lab.htmlFor = "bfGuiaTorax";
    var linha = el("div", "bf-guia-ajuda-linha");
    var campo = el("input"); campo.id = "bfGuiaTorax"; campo.type = "number"; campo.inputMode = "decimal";
    campo.min = "30"; campo.max = "100"; campo.step = "0.5"; campo.placeholder = "Ex.: 62";
    var un = el("span", "bf-guia-un", "cm");
    var ok = el("button", "", "Comparar"); ok.type = "submit";
    var saida = el("output", "bf-guia-saida"); saida.setAttribute("aria-live", "polite"); saida.htmlFor = "bfGuiaTorax";
    linha.append(campo, un, ok);
    ajuda.append(lab, linha, saida);
    ajuda.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = Number(String(campo.value).replace(",", "."));
      var s = sugerir(tabela, v);
      [].forEach.call(tbody.children, function (tr) { tr.classList.remove("is-perto"); });
      if (!s || v < 30 || v > 100) { saida.textContent = "Informe a medida em centímetros (ex.: 62)."; return; }
      [].forEach.call(tbody.children, function (tr) { if (tr.firstChild.textContent === s.t) tr.classList.add("is-perto"); });
      saida.textContent = "Tórax mais próximo: tamanho " + s.t + " (" + cm(s.v) + " cm). Confira também a altura antes de escolher.";
    });

    bloco.append(t, nota, ajuda);
    if (Array.isArray(p.specs) && p.specs.length) {
      var sobre = el("div", "bf-guia-sobre");
      sobre.append(el("h3", "", "Sobre a peça"));
      var ul = el("ul");
      p.specs.forEach(function (s) { ul.append(el("li", "", s)); });
      sobre.append(ul);
      bloco.append(sobre);
    }
    if (tabela.fonte) bloco.append(el("p", "bf-guia-fonte", "Fonte: " + tabela.fonte + "."));

    var corpo = el("div", "bf-guia-corpo");
    corpo.append(figura, bloco);
    caixa.append(topo, corpo);
    dialogo.append(caixa);
  }

  function abrir(p, tamanho, origem) {
    if (!disponivel(p)) return;
    gatilho = origem || null;
    montar(p, tamanho);
    if (typeof dialogo.showModal === "function") dialogo.showModal();
    else dialogo.setAttribute("open", "");
    var f = dialogo.querySelector(".bf-guia-fechar");
    if (f) f.focus();
  }

  function botao(p, obterTamanho) {
    if (!disponivel(p)) return null;
    var b = el("button", "bf-guia-btn");
    b.type = "button";
    b.setAttribute("aria-haspopup", "dialog");
    b.innerHTML = '<svg viewBox="0 0 24 12" aria-hidden="true"><rect x="1" y="1" width="22" height="10" rx="1.5"/>' +
      '<path d="M5 1v4M9 1v6M13 1v4M17 1v6M21 1v4"/></svg>';
    b.append(document.createTextNode("Guia de tamanhos"));
    b.addEventListener("click", function () { abrir(p, obterTamanho ? obterTamanho() : "", b); });
    return b;
  }

  window.BFGuiaTamanhos = { disponivel: disponivel, botao: botao, abrir: abrir };
})();
