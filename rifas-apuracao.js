"use strict";

// BLACK FORGE — regra de apuração da campanha (código compartilhado)
// ---------------------------------------------------------------------------
// Usado em dois lugares, com o MESMO código:
//   - ferramentas/apurar-rifa.mjs (o administrador apura, no computador dele)
//   - rifas.js (a página refaz a conta e mostra se o resultado confere)
//
// Não há aleatoriedade nem escolha manual: o número contemplado sai do
// resultado OFICIAL da Loteria Federal, que é público e qualquer pessoa confere.
//
// REGRA "loteria-federal-dezena" (PROPOSTA — só vale se constar no regulamento aprovado):
//   1. Pega a dezena final (dois últimos algarismos) do 1º prêmio da extração indicada.
//   2. Converte para a cartela de N números:  n = dezena % N;  se n = 0, n = N.
//      Com N = 50, cada número corresponde a exatamente duas dezenas (ex.: 07 ↔ 07 e 57;
//      50 ↔ 00 e 50), então todos têm a mesma chance.
//   3. Se esse número não tiver participação válida (confirmada), repete com o
//      2º prêmio, depois o 3º, 4º e 5º.
//   4. Se nenhum dos cinco prêmios levar a uma participação válida, NÃO há
//      contemplado automático: o regulamento precisa dizer o que acontece.
// ---------------------------------------------------------------------------
(function (raiz, fabrica) {
	const api = fabrica();
	if (typeof module === "object" && module.exports) module.exports = api;
	else raiz.BF_APURACAO = api;
})(typeof self !== "undefined" ? self : this, function () {
	const REGRAS = {
		"loteria-federal-dezena": "Dezena final do 1º ao 5º prêmio da Loteria Federal, convertida para a cartela (dezena % N; 0 = N), na ordem dos prêmios, até encontrar um número com participação confirmada."
	};

	// premios: array de strings com os bilhetes premiados, na ordem (1º ao 5º).
	// validos: números com participação válida (confirmada).
	// total: quantidade de números da cartela.
	function apurar({ regra, premios, validos, total }) {
		if (!REGRAS[regra]) throw new Error(`Regra de apuração desconhecida: ${regra}`);
		const N = Number(total);
		if (!Number.isInteger(N) || N < 2 || N > 100) throw new Error("Total de números inválido para esta regra (2 a 100).");
		if (100 % N !== 0) throw new Error(`Com ${N} números a regra da dezena não dá a mesma chance a todos. Use um total que divida 100 (ex.: 50, 25, 20, 100).`);
		if (!Array.isArray(premios) || premios.length < 1 || premios.length > 5) throw new Error("Informe de 1 a 5 bilhetes premiados, na ordem.");

		const bilhetes = premios.map(p => String(p).trim());
		for (const b of bilhetes) if (!/^\d{2,6}$/.test(b)) throw new Error(`Bilhete inválido: "${b}". Use só algarismos.`);

		const lista = [...validos].map(Number);
		if (lista.some(n => !Number.isInteger(n) || n < 1 || n > N)) throw new Error("Há número válido fora da cartela.");
		if (new Set(lista).size !== lista.length) throw new Error("O mesmo número aparece mais de uma vez nas participações válidas.");
		const conjunto = new Set(lista);

		const passos = [];
		for (let i = 0; i < bilhetes.length; i++) {
			const dezena = Number(bilhetes[i].slice(-2));
			const numero = dezena % N === 0 ? N : dezena % N;
			const valido = conjunto.has(numero);
			passos.push({ premio: i + 1, bilhete: bilhetes[i], dezena: bilhetes[i].slice(-2), numero, valido });
			if (valido) return { contemplado: numero, passos };
		}
		return { contemplado: null, passos };
	}

	// Impressão digital da lista de números válidos, para provar depois que a
	// lista não mudou. Mesma entrada → mesmo texto, em qualquer computador.
	function listaCanonica(validos) {
		return [...validos].map(Number).sort((a, b) => a - b).join(",");
	}

	return { REGRAS, apurar, listaCanonica };
});
