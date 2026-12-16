/* BLACK FORGE — CAMPANHA E PREÇOS (fonte única).
   ESTE MESMO ARQUIVO roda no site e no servidor de pagamentos (black-forge-pagamentos/campanha.js).
   O site usa estas regras só para MOSTRAR preços; quem cobra é o servidor, com estas mesmas regras.
   Ao editar, copie o arquivo para os dois repositórios (o teste testes/campanha.test.js do servidor confere se são iguais).

   COMO CONTROLAR
   - Ligar/desligar a campanha ............ CAMPANHA.ativa (true/false)
   - Percentual de desconto ............... CAMPANHA.percentual (sobre o preço praticado: campo "price")
   - Frete grátis durante a campanha ...... CAMPANHA.freteGratis
   - Produtos fora da campanha ............ CAMPANHA.excluirIds / CAMPANHA.excluirColecoes
   - Restaurar preços ..................... basta desligar: os preços do catálogo nunca são alterados
   - Promoções conflitantes ............... com a campanha ativa, cupons (ex.: BLACK15) não valem e o
                                            "de" das coleções (compareAtPrice) não aparece; só existe um desconto.
   - Reajuste de 10% (futuro) ............. REAJUSTE.ativo. Só pode ser ligado com a campanha DESLIGADA
                                            e com aprovação do dono; a tabela prevista está em precos/.

   Preço anterior anunciado na campanha = preço praticado até hoje (campo "price"), nunca o reajustado.
   Arredondamento: centavos, meio para cima, por unidade (R$ 129,90 com 45% OFF = R$ 71,45). */
(function (root) {
  "use strict";

  var CAMPANHA = {
    id: "FECHA_A_FORJA",
    nome: "FECHA A FORJA",
    ativa: true,
    percentual: 45,
    freteGratis: true,
    inicio: null,          // opcional, ISO 8601 com fuso (ex.: "2026-12-18T00:00:00-03:00"). Sem prazo anunciado.
    fim: null,             // opcional, idem. Não há contagem regressiva no site.
    excluirIds: [],
    excluirColecoes: []
  };

  var REAJUSTE = {
    percentual: 10,
    ativo: false,          // NÃO ligar durante a campanha (o arquivo recusa)
    preparadoEm: "2026-12-16"
  };

  function centavos(valor) { return Math.round(Number(valor) * 100); }
  function data(v) { return v == null ? null : Date.parse(v); }

  function validar() {
    var c = CAMPANHA, r = REAJUSTE;
    if (typeof c.ativa !== "boolean" || typeof c.freteGratis !== "boolean") throw new Error("Campanha: ativa/freteGratis inválidos");
    if (!Number.isInteger(c.percentual) || c.percentual < 1 || c.percentual > 90) throw new Error("Campanha: percentual deve ser inteiro de 1 a 90");
    if (!Array.isArray(c.excluirIds) || !Array.isArray(c.excluirColecoes)) throw new Error("Campanha: listas de exclusão inválidas");
    [c.inicio, c.fim].forEach(function (d) {
      if (d != null && (typeof d !== "string" || !/(?:Z|[+-]\d{2}:\d{2})$/.test(d) || !Number.isFinite(Date.parse(d))))
        throw new Error("Campanha: datas em ISO 8601 com fuso");
    });
    if (c.inicio && c.fim && data(c.inicio) >= data(c.fim)) throw new Error("Campanha: início depois do fim");
    if (!Number.isInteger(r.percentual) || r.percentual < 0 || r.percentual > 50 || typeof r.ativo !== "boolean") throw new Error("Reajuste inválido");
    if (r.ativo && c.ativa) throw new Error("Reajuste e campanha não podem ficar ligados ao mesmo tempo");
    return true;
  }

  function ativa(agora) {
    var t = (agora instanceof Date ? agora : new Date()).getTime();
    return CAMPANHA.ativa === true &&
      (CAMPANHA.inicio == null || t >= data(CAMPANHA.inicio)) &&
      (CAMPANHA.fim == null || t < data(CAMPANHA.fim));
  }

  function elegivel(produto, agora) {
    return !!produto && ativa(agora) && produto.active === true && !produto.placeholder && !produto.discontinued &&
      CAMPANHA.excluirIds.indexOf(produto.id) < 0 && CAMPANHA.excluirColecoes.indexOf(produto.collection) < 0;
  }

  // Preço praticado (base) em centavos. Com o reajuste ligado no futuro, já reajustado.
  function precoBaseCentavos(unitario) {
    var base = centavos(unitario);
    if (REAJUSTE.ativo && !ativa()) return Math.round(base * (100 + REAJUSTE.percentual) / 100);
    return base;
  }
  // Preço com o desconto da campanha (centavos, por unidade).
  function precoCampanhaCentavos(baseCentavos) {
    return Math.round(baseCentavos * (100 - CAMPANHA.percentual) / 100);
  }
  // Tudo o que uma tela precisa para mostrar o preço de um produto (ou de uma variante dele).
  function preco(produto, unitario, agora) {
    var base = precoBaseCentavos(unitario == null ? produto && produto.price : unitario);
    var emCampanha = elegivel(produto, agora);
    var final = emCampanha ? precoCampanhaCentavos(base) : base;
    return { emCampanha: emCampanha, percentual: emCampanha ? CAMPANHA.percentual : 0,
      regularCentavos: base, finalCentavos: final, regular: base / 100, final: final / 100 };
  }
  // Valor previsto do reajuste (para a tabela de auditoria; não muda preço nenhum).
  function reajustePrevistoCentavos(unitario) {
    return Math.round(centavos(unitario) * (100 + REAJUSTE.percentual) / 100);
  }

  validar();
  var publico = {
    id: CAMPANHA.id, nome: CAMPANHA.nome, percentual: CAMPANHA.percentual, freteGratis: CAMPANHA.freteGratis,
    inicio: CAMPANHA.inicio, fim: CAMPANHA.fim, excluirIds: CAMPANHA.excluirIds.slice(), excluirColecoes: CAMPANHA.excluirColecoes.slice()
  };
  root.BLACK_FORGE_CAMPANHA = {
    config: publico, reajuste: { percentual: REAJUSTE.percentual, ativo: REAJUSTE.ativo, preparadoEm: REAJUSTE.preparadoEm },
    ativa: ativa, elegivel: elegivel, preco: preco, centavos: centavos,
    precoBaseCentavos: precoBaseCentavos, precoCampanhaCentavos: precoCampanhaCentavos,
    reajustePrevistoCentavos: reajustePrevistoCentavos, freteGratis: function (agora) { return ativa(agora) && CAMPANHA.freteGratis; },
    validar: validar
  };
})(typeof window !== "undefined" ? window : this);
