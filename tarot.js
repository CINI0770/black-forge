"use strict";
// BLACK FORGE — página de tarot: arcano pessoal, tiragem de três cartas e compra do Meu Ano em Cartas 2027.
// Preço, prazo da oferta e liberação são do servidor (digital.js no black-forge-pagamentos).
// O nome e a data ficam só neste aparelho: não são enviados, guardados nem repassados ao Pixel.
(() => {
  const API = "https://black-forge-pagamentos.onrender.com";
  const CHEIO = 29.9, OFERTA = 19.9, FIM = Date.parse("2026-12-31T23:59:59-03:00"); // iguais aos do servidor
  const { cartas: CARTAS, verso: VERSO } = window.BF_TAROT;
  const $ = id => document.getElementById(id), todos = s => [...document.querySelectorAll(s)];
  const no = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
  const ofertaAberta = () => Date.now() <= FIM;
  let revelou = false;
  const comOferta = () => revelou && ofertaAberta();

  // ---------- Arcano ----------
  const soma = n => [...String(n)].reduce((a, c) => a + Number(c), 0);
  function reduzir(n) { const passos = [n]; while (n > 22) { n = soma(n); passos.push(n); } return { n, passos }; }
  function lerData(v) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v.trim()); if (!m) return null;
    const [d, me, a] = m.slice(1).map(Number), t = new Date(a, me - 1, d);
    return a >= 1900 && t.getFullYear() === a && t.getMonth() === me - 1 && t.getDate() === d && t <= new Date() ? m[1] + m[2] + m[3] : null;
  }
  const letras = v => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
  const carta = n => CARTAS[n === 22 ? 0 : n]; // 22 = O Louco
  function bloco(titulo, r, conta) {
    const c = carta(r.n), a = no("article", null, "tr-arc"), fig = no("div"), t = no("div");
    fig.innerHTML = c.svg; // desenho fixo de tarot-cartas.js
    t.append(no("p", titulo, "k"), no("h2", c.nome), no("p", c.chaves, "k"), no("p", c.texto), no("p", c.perg, "q"), no("p", conta + (r.n === 22 ? " (22 é O Louco)" : ""), "c"));
    a.append(fig, t); return a;
  }
  const A = $("trA"), B = $("trB");
  B.addEventListener("input", () => { const d = B.value.replace(/\D/g, "").slice(0, 8); B.value = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/"); });
  function erro(texto, campo) { $("trErro").textContent = texto; $("trErro").hidden = !texto; if (campo) campo.focus(); }
  function revelar() {
    const nome = letras(A.value), data = lerData(B.value);
    if (nome.length < 2 || A.value.trim().split(/\s+/).length < 2) return erro("Escreva seu nome completo, com sobrenome.", A);
    if (!data) return erro("Confira a data de nascimento. Use dia, mês e ano, como 12/03/2001.", B);
    erro("");
    const rd = reduzir(soma(data)), rn = reduzir([...nome].reduce((s, l) => s + (l.charCodeAt(0) - 65) % 9 + 1, 0));
    $("trDupla").replaceChildren(
      bloco("Seu arcano pessoal", rd, "Data: " + [...data].join("+") + " = " + rd.passos.join(" → ")),
      bloco("O arcano do seu nome", rn, "Letras do nome: " + rn.passos.join(" → ")));
    $("trZap").href = "https://wa.me/?text=" + encodeURIComponent(`Meu arcano pessoal é ${carta(rd.n).nome}. Descubra o seu, é de graça: https://lojablackforge.com.br/tarot.html`);
    A.value = ""; B.value = "";
    revelou = true; $("trEntrada").hidden = true; $("trResultado").hidden = false; precos();
    $("trResultado").focus({ preventScroll: true }); requestAnimationFrame(() => scrollTo({ top: 0, behavior: "instant" }));
    pixel("ViewContent", { value: comOferta() ? OFERTA : CHEIO });
  }
  $("trRevelar").addEventListener("click", revelar);
  [A, B].forEach(c => c.addEventListener("keydown", e => { if (e.key === "Enter") revelar(); }));
  $("trOutra").addEventListener("click", () => { $("trResultado").hidden = true; $("trEntrada").hidden = false; A.focus(); });

  // ---------- Preço e prazo ----------
  const reais = v => "R$ " + v.toFixed(2).replace(".", ",");
  function precos() {
    const o = comOferta(), aberta = ofertaAberta();
    todos("[data-preco]").forEach(e => { e.textContent = reais(o ? OFERTA : CHEIO); });
    const dica = document.querySelector("[data-dica]");
    if (!aberta) dica.hidden = true;
    else if (o) dica.textContent = "Oferta de quem descobriu o arcano. O preço normal é R$ 29,90. Vale até 31/12, às 23h59.";
    if (!aberta) { document.querySelector(".tr-oferta-preco").firstElementChild.textContent = "Pagamento único:"; document.querySelector(".tr-oferta strong").textContent = reais(CHEIO); document.querySelector(".tr-prazo").hidden = true; }
    if (!ocupado) todos("[data-comprar]").forEach(b => { b.textContent = "Quero o app por " + reais(o ? OFERTA : CHEIO); });
    const b = document.querySelector("[data-barra]");
    b.textContent = o ? "Quero o app por R$ 19,90" : revelou ? "Quero o app" : "Descobrir meu arcano"; b.href = revelou ? "#comprar" : "#arcano";
  }
  function relogio() {
    const s = Math.floor((FIM - Date.now()) / 1000); if (s < 0) return precos();
    const d = Math.floor(s / 86400), z = n => String(n).padStart(2, "0");
    document.querySelector("[data-conta]").textContent = `Faltam ${d ? d + (d === 1 ? " dia e " : " dias e ") : ""}${z(Math.floor(s / 3600) % 24)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`;
  }

  // ---------- Compra ----------
  let ocupado = false;
  const q = new URLSearchParams(location.search);
  const origem = [q.get("utm_source"), q.get("utm_content")].filter(Boolean).join("_").slice(0, 60);
  async function comprar(e) {
    if (ocupado) return;
    const aviso = e.currentTarget.parentElement.querySelector(".tr-aviso"), diz = t => { aviso.textContent = t; aviso.hidden = !t; };
    const oferta = comOferta();
    ocupado = true; todos("[data-comprar]").forEach(b => { b.disabled = true; b.textContent = "Abrindo o pagamento…"; }); diz("");
    const lento = setTimeout(() => diz("O servidor está acordando. Pode levar até 1 minuto."), 5000);
    const solta = () => { ocupado = false; todos("[data-comprar]").forEach(b => { b.disabled = false; }); precos(); };
    try {
      const r = await fetch(API + "/api/digital/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ oferta: oferta ? "ARCANO" : "", origem }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !/^https:\/\/checkout\.stripe\.com\//.test(d.checkout_url || "")) { diz(d.error || "Não foi possível abrir o pagamento agora. Nada foi cobrado. Tente de novo em instantes."); if (d.offer_ended) revelou = false; solta(); return; }
      if (pixel("InitiateCheckout", { value: oferta ? OFERTA : CHEIO, num_items: 1 })) await new Promise(f => setTimeout(f, 350));
      location.href = d.checkout_url;
    } catch { diz("Não foi possível abrir o pagamento agora. Nada foi cobrado. Tente de novo em instantes."); solta(); }
    finally { clearTimeout(lento); }
  }
  todos("[data-comprar]").forEach(b => b.addEventListener("click", comprar));
  addEventListener("pageshow", e => { if (e.persisted) { ocupado = false; todos("[data-comprar]").forEach(b => { b.disabled = false; }); todos(".tr-aviso").forEach(a => { a.hidden = true; }); precos(); } });

  // ---------- Pixel (só com aceite; nunca leva nome, data nem arcano) ----------
  const pixel = (evento, extra) => typeof window.blackForgeMetaTrack === "function" &&
    window.blackForgeMetaTrack(evento, { content_ids: ["BF-DIG-001"], content_type: "product", content_name: "Meu Ano em Cartas 2027", currency: "BRL", ...extra });

  // ---------- Três cartas ----------
  const POS = ["O que deixo", "Onde estou", "O que cultivo"];
  function sorteia(n) { const m = CARTAS.map((_, i) => i); for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } return m.slice(0, n); }
  function mesa() {
    $("trMesa").replaceChildren(...sorteia(3).map((id, i) => {
      const c = CARTAS[id], col = no("div"), b = no("button", null, "tr-vira"), f = no("span", null, "tr-faces"), lido = no("div", null, "tr-lido");
      b.type = "button"; b.setAttribute("aria-label", "Virar a carta: " + POS[i]);
      const x = no("span"), y = no("span"); x.innerHTML = VERSO; y.innerHTML = c.svg; f.append(x, y); b.append(f); lido.setAttribute("aria-live", "polite");
      b.addEventListener("click", () => { if (b.classList.contains("v")) return; b.classList.add("v"); b.setAttribute("aria-label", POS[i] + ": " + c.nome); lido.append(no("h3", c.nome), no("p", c.perg)); });
      col.append(no("p", POS[i], "tr-pos"), b, lido); return col;
    }));
  }
  $("trEmbaralhar").addEventListener("click", mesa);

  // ---------- Enfeites ----------
  $("trFlutua").innerHTML = [VERSO, VERSO, CARTAS[19].svg].map(s => `<i>${s}</i>`).join("");
  $("trFita").innerHTML = [...CARTAS, ...CARTAS].map(c => c.svg).join("");
  const barra = $("trBarra");
  if ("IntersectionObserver" in window) {
    const vis = new Set(), obs = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); barra.hidden = vis.size > 0; });
    [$("trEntrada"), document.querySelector("[data-oferta]"), $("comprar")].forEach(s => obs.observe(s));
  }

  mesa(); precos(); relogio(); setInterval(relogio, 1000);
  fetch(API + "/api/digital/status").catch(() => {}); // acorda o servidor antes do clique
})();
