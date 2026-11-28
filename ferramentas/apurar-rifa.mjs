#!/usr/bin/env node
// BLACK FORGE — apuração da campanha (uso exclusivo do administrador)
// ---------------------------------------------------------------------------
// Roda no computador do administrador, nunca no navegador do visitante.
// Não sorteia "na hora" e não aceita escolher o ganhador: o número sai do
// resultado oficial da Loteria Federal, pela regra de rifas-apuracao.js.
//
// Uso:
//   node ferramentas/apurar-rifa.mjs \
//     --campanha vale-compras-250 \
//     --participacoes caminho/participacoes.json \
//     --concurso 06012 \
//     --premios 12345,67890,11111,22222,33333 \
//     --admin "Nome de quem apurou" \
//     [--exibicao "Ana S."]   (opcional: primeiro nome + inicial, nada mais)
//
// participacoes.json = exportação do controle de números, só número e status:
//   [{ "numero": 7, "status": "confirmado" }, { "numero": 15, "status": "reservado" }, ...]
// Não guarde esse arquivo no repositório se ele tiver dados pessoais.
//
// O que a ferramenta recusa:
//   - campanha não regularizada (ativa + modalidade + conformidade completa)
//   - regra ou concurso não definidos no rifas-config.js (regulamento)
//   - concurso diferente do previsto no regulamento
//   - antes da data (e do horário, se definido) do sorteio, em America/Sao_Paulo
//   - resultado já publicado ou registro de apuração já existente (sem repetição)
//   - número repetido, fora da cartela ou com status desconhecido
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import vm from "node:vm";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { REGRAS, apurar, listaCanonica } = require(join(raiz, "rifas-apuracao.js"));

const STATUS_VALIDOS = new Set(["disponivel", "reservado", "confirmado", "cancelado"]);
const ROTULOS = ["entidadeOrganizadora", "modalidadeLegal", "autorizacao", "regulamentoUrl", "apuracaoData", "apuracaoMetodo", "condicoesPremio", "criteriosParticipacao", "politicaDadosUrl"];

function parar(msg) {
	console.error(`\n✖ APURAÇÃO RECUSADA: ${msg}\n`);
	process.exit(1);
}

function argumentos() {
	const a = {};
	const v = process.argv.slice(2);
	for (let i = 0; i < v.length; i++) {
		if (!v[i].startsWith("--")) parar(`argumento inesperado: ${v[i]}`);
		a[v[i].slice(2)] = v[i + 1];
		i++;
	}
	return a;
}

function carregarConfig() {
	const contexto = { window: {} };
	vm.runInNewContext(readFileSync(join(raiz, "rifas-config.js"), "utf8"), contexto);
	return contexto.window.BF_RIFAS;
}

// Data e hora "agora" no fuso da campanha, como "AAAA-MM-DD" e "HH:MM"
function agoraNoFuso(fuso) {
	const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
		timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit",
		hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
	}).formatToParts(new Date()).map(x => [x.type, x.value]));
	return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}`, iso: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}` };
}

const args = argumentos();
for (const k of ["campanha", "participacoes", "concurso", "premios", "admin"]) if (!args[k]) parar(`falta --${k}`);

const cfg = carregarConfig();
const c = (cfg.campanhas || []).find(x => x.slug === args.campanha);
if (!c) parar(`campanha "${args.campanha}" não existe no rifas-config.js`);

// 1. Regularidade
const conf = c.conformidade || {};
const faltando = ROTULOS.filter(k => !(k === "autorizacao" && conf.exigeAutorizacao === false) && !String(conf[k] || "").trim());
if (c.ativa !== true) parar("a campanha não está ativa (ativa: true).");
if (!["gratuita", "paga"].includes(c.modalidade)) parar("modalidade legal não definida.");
if (faltando.length) parar(`conformidade incompleta: ${faltando.join(", ")}.`);

// 2. Método definido no regulamento
const s = c.sorteio || {};
if (!s.regra || !REGRAS[s.regra]) parar("regra de apuração não definida no rifas-config.js (sorteio.regra).");
if (!s.concursoLoteria) parar("concurso da Loteria Federal não definido no rifas-config.js (sorteio.concursoLoteria).");
if (String(args.concurso).trim() !== String(s.concursoLoteria).trim()) parar(`concurso informado (${args.concurso}) é diferente do previsto no regulamento (${s.concursoLoteria}).`);

// 3. Data e horário
const fuso = s.fuso || "America/Sao_Paulo";
const agora = agoraNoFuso(fuso);
if (!/^\d{4}-\d{2}-\d{2}$/.test(s.data || "")) parar("data do sorteio inválida.");
if (agora.data < s.data) parar(`hoje é ${agora.data} (${fuso}); o sorteio é em ${s.data}.`);
if (s.horario && agora.data === s.data && agora.hora < s.horario) parar(`ainda são ${agora.hora}; o sorteio está marcado para ${s.horario} (${fuso}).`);

// 4. Sem repetição
const pastaRegistros = join(raiz, "ferramentas", "registros");
const arquivoRegistro = join(pastaRegistros, `${c.slug}-apuracao.json`);
if (c.resultado) parar("já existe um resultado publicado para esta campanha.");
if (existsSync(arquivoRegistro)) parar(`já existe um registro de apuração: ${arquivoRegistro}. Uma nova apuração só com decisão documentada (apague o registro conscientemente).`);

// 5. Participações válidas
let participacoes;
try { participacoes = JSON.parse(readFileSync(resolve(args.participacoes), "utf8")); }
catch (e) { parar(`não foi possível ler ${args.participacoes}: ${e.message}`); }
if (!Array.isArray(participacoes)) parar("participacoes.json precisa ser uma lista.");
const vistos = new Set();
const validos = [];
for (const p of participacoes) {
	const n = Number(p.numero);
	if (!Number.isInteger(n) || n < 1 || n > c.totalNumeros) parar(`número fora da cartela: ${p.numero}`);
	if (!STATUS_VALIDOS.has(p.status)) parar(`status desconhecido para o número ${n}: ${p.status}`);
	if (vistos.has(n)) parar(`o número ${n} aparece mais de uma vez no arquivo de participações.`);
	vistos.add(n);
	if (p.status === "confirmado") validos.push(n);
}
if (!validos.length) parar("nenhuma participação confirmada.");

// 6. Exibição do contemplado (opcional): só letras, espaço e ponto
if (args.exibicao && !/^[\p{L} .'-]{2,40}$/u.test(args.exibicao)) parar("--exibicao aceita só primeiro nome e inicial (sem números, telefone ou documento).");

// 7. Apuração
const premios = String(args.premios).split(",").map(x => x.trim()).filter(Boolean);
let r;
try { r = apurar({ regra: s.regra, premios, validos, total: c.totalNumeros }); }
catch (e) { parar(e.message); }

const registro = {
	campanha: c.slug,
	premio: c.premio,
	dataSorteio: s.data,
	horarioPrevisto: s.horario,
	fuso,
	apuradoEm: `${agora.iso} (${fuso})`,
	apuradoPor: args.admin,
	regra: s.regra,
	metodo: REGRAS[s.regra],
	concursoLoteria: String(s.concursoLoteria),
	bilhetes: premios,
	passos: r.passos,
	numerosValidos: validos.sort((a, b) => a - b),
	listaCanonica: listaCanonica(validos),
	totalValidos: validos.length,
	contemplado: r.contemplado,
	contempladoExibicao: args.exibicao || null
};

mkdirSync(pastaRegistros, { recursive: true });
writeFileSync(arquivoRegistro, JSON.stringify(registro, null, 2) + "\n", { flag: "wx" });

console.log("\nPassos:");
for (const p of r.passos) console.log(`  ${p.premio}º prêmio ${p.bilhete} → dezena ${p.dezena} → número ${String(p.numero).padStart(2, "0")} ${p.valido ? "✓ participação confirmada" : "✗ sem participação confirmada"}`);

if (r.contemplado === null) {
	console.log("\n⚠ Nenhum dos prêmios levou a uma participação confirmada. NÃO há contemplado automático:");
	console.log("  siga o que o regulamento prevê para este caso. Registro salvo em:", arquivoRegistro, "\n");
	process.exit(2);
}

const resultado = {
	numero: r.contemplado,
	dataSorteio: s.data,
	apuradoEm: registro.apuradoEm,
	regra: s.regra,
	concursoLoteria: registro.concursoLoteria,
	bilhetes: premios,
	numerosValidos: registro.numerosValidos,
	contempladoExibicao: registro.contempladoExibicao,
	comprovanteUrl: "" // link da página oficial da CAIXA com o resultado do concurso
};

console.log(`\n✔ NÚMERO CONTEMPLADO: ${String(r.contemplado).padStart(2, "0")}`);
console.log(`  Registro de auditoria salvo em: ${arquivoRegistro}`);
console.log("\nPara publicar, cole este bloco em `resultado:` no rifas-config.js, preencha comprovanteUrl e abra um Pull Request:\n");
console.log("resultado: " + JSON.stringify(resultado, null, 2).replace(/\n/g, "\n\t\t\t") + ",\n");
