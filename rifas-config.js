"use strict";

// BLACK FORGE — configuração das campanhas (rifas.html)
// ---------------------------------------------------------------------------
// ESTE ARQUIVO É PÚBLICO (qualquer visitante pode lê-lo no navegador).
// Por isso, aqui NÃO entram: chave Pix, dados de participantes, senhas,
// tokens ou chaves do Supabase/Stripe. Esses dados ficam somente no backend.
//
// A campanha só sai do modo "Campanha em preparação" quando:
//   1. `ativa` for true, E
//   2. `modalidade` for "gratuita" ou "paga", E
//   3. TODOS os campos de `conformidade` estiverem preenchidos com dados reais.
// Não preencha nada com valores de exemplo ou inventados.
//
// Modalidade "paga" só deve ser usada se houver autorização legal específica
// que permita cobrança por número. Se a autorização obtida exigir participação
// gratuita, use "gratuita": o site retira automaticamente qualquer valor e cobrança.
// ---------------------------------------------------------------------------
window.BF_RIFAS = {
	// Backend de controle dos números (não existe ainda — ver LEIA-ME-RIFAS.md).
	// Enquanto `null`, a cartela é apenas demonstrativa e nada é reservado.
	api: null, // ex.: "https://black-forge-pagamentos.onrender.com/api/rifas"

	whatsapp: "5549991729078",

	campanhas: [
		{
			slug: "vale-compras-250",
			titulo: "RIFA BLACK FORGE",
			premio: "R$ 250 EM VALE-COMPRAS",
			premioDescricao: "R$ 250,00 em vale-compras para usar na loja Black Forge.",
			descricao: "A primeira campanha da Black Forge. Uma cartela, cinquenta números e um vale-compras para escolher suas próximas peças.",

			// Imagem de divulgação: preencher SOMENTE com a arte aprovada.
			// Ex.: "./RIFA-VALE-250.jpg". Enquanto null, aparece um espaço reservado.
			imagem: null,
			imagemAlt: "",

			totalNumeros: 50,

			// Valor PLANEJADO. Só aparece na prévia interna (?previa=1)
			// e só será usado publicamente se `modalidade` for "paga".
			valorUnitarioPlanejadoCentavos: 500,

			// Data do sorteio (fuso America/Sao_Paulo). O horário fica em branco até ser definido.
			// Nada é sorteado automaticamente nesta data: a apuração é feita pelo administrador
			// (ferramentas/apurar-rifa.mjs) e o resultado é publicado neste arquivo.
			sorteio: {
				data: "2026-12-10",
				horario: null,            // ex.: "19:00" quando for definido
				fuso: "America/Sao_Paulo",
				// Regra de apuração. Fica null até o regulamento aprovado definir o método.
				// Única regra implementada: "loteria-federal-dezena" (ver rifas-apuracao.js).
				regra: null,
				// Extração da Loteria Federal usada na apuração (nº do concurso). Definir no regulamento.
				concursoLoteria: null
			},

			// Resultado oficial. Fica null até uma apuração válida.
			// Preenchido com o bloco gerado por ferramentas/apurar-rifa.mjs — nunca à mão.
			// Não colocar telefone, CPF, endereço ou nome completo do contemplado.
			resultado: null,

			// null | "gratuita" | "paga"
			modalidade: null,

			// Liga/desliga geral. Mesmo true, nada é liberado sem a conformidade completa.
			ativa: false,

			conformidade: {
				entidadeOrganizadora: "",     // razão social + CNPJ da organizadora
				modalidadeLegal: "",          // modalidade enquadrada na legislação
				autorizacao: "",              // nº do certificado/autorização, quando exigido
				exigeAutorizacao: true,       // mude para false SOMENTE com parecer que dispense
				regulamentoUrl: "",           // página do regulamento publicado
				apuracaoData: "2026-12-10",   // data do sorteio informada pela Black Forge
				apuracaoMetodo: "",           // ex.: extração da Loteria Federal de DD/MM/AAAA
				condicoesPremio: "",          // como o vale-compras é entregue e usado
				criteriosParticipacao: "",    // quem pode participar e como
				politicaDadosUrl: ""          // política que cubra os dados da campanha (a atual não cobre)
			}
		}
	]
};
