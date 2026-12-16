"use strict";
// Gera, a partir do catálogo atual, o backup dos preços praticados e as tabelas da campanha e do reajuste.
// Uso (na raiz do site): node ferramentas/precos/gerar-tabelas.js 2026-12-16
// Não altera nenhum preço: só lê catalogo.js, anime-catalogo.js, drop-original.js e campanha.js.
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = path.join(__dirname, "..", "..");
const dataRef = process.argv[2] || new Date().toISOString().slice(0, 10);
const sandbox = { window: {} };
for (const f of ["catalogo.js", "anime-catalogo.js", "drop-original.js", "campanha.js"])
  vm.runInNewContext(fs.readFileSync(path.join(raiz, f), "utf8"), sandbox, { filename: f });
const C = sandbox.window.BLACK_FORGE_CAMPANHA;
// Mesma regra do descontinuados.js: a Anime District está encerrada (não vende).
const ENCERRADAS = ["anime-district"];
const produtos = sandbox.window.BLACK_FORGE_ITEMS.map(p => ({ ...p,
  vendendo: p.active === true && !p.placeholder && !ENCERRADAS.includes(p.collection) }));
const reais = c => (c / 100).toFixed(2);
const csv = linhas => linhas.map(l => l.map(v => { const s = String(v ?? ""); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(";")).join("\n") + "\n";
const variantes = p => Array.isArray(p.variantPrices) && p.variantPrices.length
  ? p.variantPrices.map((v, i) => ({ nome: (p.variants[i] && (p.variants[i].name || p.variants[i])) || String(i + 1), preco: v })) : [];
const nomeVar = (p, v) => v ? `${p.name} — ${v.nome}` : p.name;
const linhasPorPreco = p => variantes(p).length ? variantes(p).map(v => [v, v.preco]) : [[null, p.price]];
const ativos = produtos.filter(p => p.vendendo);

fs.writeFileSync(path.join(raiz, "precos", `precos-praticados-${dataRef}.json`), JSON.stringify({
  gerado_em: dataRef, fonte: "catalogo.js, anime-catalogo.js e drop-original.js (campo price = preço praticado)",
  observacao: "Backup feito antes da campanha FECHA A FORJA. Nenhum preço do catálogo foi alterado pela campanha.",
  total_produtos: produtos.length, vendendo: ativos.length,
  produtos: produtos.map(p => ({ id: p.id, nome: p.name, categoria: p.category, colecao: p.collection || null, vendendo: p.vendendo,
    preco: p.price, ...(p.variantPrices ? { precos_por_variante: variantes(p) } : {}),
    ...(p.compareAtPrice ? { compareAtPrice: p.compareAtPrice } : {}), ...(p.originalPrice ? { originalPrice: p.originalPrice } : {}) }))
}, null, 2) + "\n");

fs.writeFileSync(path.join(raiz, "precos", `precos-praticados-${dataRef}.csv`), csv([
  ["id", "nome", "categoria", "colecao", "vendendo", "preco_praticado", "compareAtPrice", "originalPrice"],
  ...produtos.flatMap(p => linhasPorPreco(p).map(([v, preco]) => [p.id, nomeVar(p, v), p.category, p.collection || "", p.vendendo ? "sim" : "nao",
    Number(preco).toFixed(2), p.compareAtPrice ? Number(p.compareAtPrice).toFixed(2) : "", p.originalPrice ? Number(p.originalPrice).toFixed(2) : ""]))
]));

fs.writeFileSync(path.join(raiz, "precos", `campanha-${C.config.id.toLowerCase()}-${C.config.percentual}.csv`), csv([
  ["id", "nome", "preco_anterior_praticado", `preco_campanha_${C.config.percentual}off`, "desconto"],
  ...ativos.flatMap(p => linhasPorPreco(p).map(([v, preco]) => {
    const r = C.preco(p, preco);
    return [p.id, nomeVar(p, v), reais(r.regularCentavos), reais(r.finalCentavos), reais(r.regularCentavos - r.finalCentavos)];
  }))
]));

fs.writeFileSync(path.join(raiz, "precos", `reajuste-${C.reajuste.percentual}-previsto.csv`), csv([
  ["id", "nome", "preco_atual", `preco_com_reajuste_${C.reajuste.percentual}`, "diferenca", "situacao"],
  ...ativos.flatMap(p => linhasPorPreco(p).map(([v, preco]) => {
    const atual = C.centavos(preco), novo = C.reajustePrevistoCentavos(preco);
    return [p.id, nomeVar(p, v), reais(atual), reais(novo), reais(novo - atual), "previsto, NÃO aplicado"];
  }))
]));
console.log(`ok: ${produtos.length} produtos (${ativos.length} vendendo) — arquivos em precos/`);
