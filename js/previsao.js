// Previsão: o que o script (servidor/Codigo.gs) vai responder a um bip, pela mesma regra e com o mesmo texto dele. O painel
// e o coletor mostram o resultado na hora, sem esperar a planilha. Quem decide continua sendo o script: a resposta dele
// confirma ou corrige. Mudou a regra lá, mude aqui: testes/previsao.test.js compara os dois em milhares de situações.
// Escrito para navegadores antigos (Chrome 55): sem módulos, sem sintaxe nova.
(function () {
  'use strict';
  var FILL_R = [8, 7, 6, 5, 4, 3, 2, 1, 0, 17, 16, 15, 14, 13, 12, 11, 10, 9];   // a partir da esteira: fileira de cima, depois a de baixo
  var FILL_I = [4, 3, 2, 1, 0];                                                  // ilhotas: a partir da carretilha
  var AORD = {r: 0, i: 1, s: 2, n: 3};

  /** Onde a gaiola está. */
  function ondeEsta(c) {
    if (c.area === 'n' || !c.side) return 'Sem stage';
    var lado = 'Lado ' + c.side;
    if (c.area === 's') return c.side === 'A' ? 'Área de sombras · Lado A (rua ' + c.rua + ')' : 'Sombra da rua ' + c.rua + ' · ' + lado;
    return (c.area === 'i' ? 'Ilhota da rua ' : 'Rua ') + c.rua + ' · ' + lado;
  }
  function doStage(c) { return c.st === 'arm'; }
  function comRota(rotas) { return function (c) { return c.r.some(function (x) { return rotas.indexOf(x) >= 0; }); }; }

  /** Stage: onde a gaiola vai cair, {side, rua, area, pos, regra, prev: a gaiola da mesma rota que já estava lá, detalhe}.
   *  null quando o script vai perguntar ou recusar (rota ou letra em outra rua, sombra com vaga): aí a resposta é dele. */
  function preverStage(cages, rotas, zona, confirmado) {
    if (!zona || zona.tipo === 'tv' || !rotas.length) return null;
    var arm = (cages || []).filter(doStage), side = zona.lado, letra = window.letraDe(rotas[0]), L = window.rotulo(rotas), tem = comRota(rotas);
    var temLetra = function (c) { return c.r.some(function (x) { return window.letraDe(x) === letra; }); };
    var naRua = function (r) { return arm.filter(function (c) { return c.side === side && c.rua === r; }); };
    var sombra = function (fam) { var p = 0; while (fam.some(function (c) { return c.area === 's' && c.pos === p; })) p++; return p; };
    var livre = function (fam, area, ordem) { return ordem.filter(function (p) { return !fam.some(function (c) { return c.area === area && c.pos === p; }); })[0]; };
    var dela = function (fam) { return fam.filter(function (c) { return (c.area === 'r' || c.area === 'i') && tem(c); })[0] || null; };
    var lugar = function (rua, area, pos, regra, prev) {
      return {side: side, rua: rua, area: area, pos: pos, regra: regra, prev: prev || null, detalhe: {
        R2: 'fileira de ' + (pos < 9 ? 'cima' : 'baixo') + ', posição ' + (9 - (pos % 9)) + ' a partir da esteira', R3: L + ' já tinha gaiola na rua: a nova é excedente',
        R4: 'rua cheia: foi para a ilhota', R5: 'rua e ilhotas cheias: foi para a sombra', S1: 'excedente da ' + L, S2: 'sombra confirmada'}[regra]};
    };
    var fam, p;
    if (zona.tipo === 'rua') {
      fam = naRua(zona.rua);
      if (!confirmado && arm.some(function (c) { return tem(c) && fam.indexOf(c) < 0; })) return null;                    // a rota está em outra rua
      if (!confirmado && letra && !arm.some(tem) && !fam.some(temLetra) && arm.some(temLetra)) return null;               // a letra está em outra rua
      if (dela(fam)) return lugar(zona.rua, 's', sombra(fam), 'R3', dela(fam));
      p = livre(fam, 'r', FILL_R); if (p !== undefined) return lugar(zona.rua, 'r', p, 'R2');
      p = livre(fam, 'i', FILL_I); if (p !== undefined) return lugar(zona.rua, 'i', p, 'R4');
      return lugar(zona.rua, 's', sombra(fam), 'R5');
    }
    // sombra da rua (lado B) ou área de sombras (lado A, uma para as 7 ruas)
    var ruas = zona.tipo === 'sombra' ? [zona.rua] : [1, 2, 3, 4, 5, 6, 7], regra = 'S1';
    var alvo = ruas.filter(function (r) { return naRua(r).some(tem); })[0];
    if (alvo === undefined) {
      if (arm.some(tem)) return null;                                                                                      // a rota está em outro lugar
      if (letra) alvo = ruas.filter(function (r) { return naRua(r).some(temLetra); })[0];
      if (alvo === undefined) return null;
      fam = naRua(alvo);
      var cheia = fam.filter(function (c) { return c.area === 'r'; }).length >= 18 && fam.filter(function (c) { return c.area === 'i'; }).length >= 5;
      if (!cheia && !confirmado) return null;                                                                              // a rua ainda tem vaga
      regra = 'S2';
    }
    fam = naRua(alvo);
    return lugar(alvo, 's', sombra(fam), regra, dela(fam));
  }

  /** Quantas gaiolas a rota tem no dia: no stage (e onde), a caminho e na vaga. */
  function resumoDaRota(cages, rota) {
    var cs = (cages || []).filter(function (c) { return c.r.indexOf(rota) >= 0; }), faltam = [];
    var arm = cs.filter(doStage).sort(function (a, b) { return AORD[a.area] - AORD[b.area] || a.seq - b.seq; });
    arm.forEach(function (c) {
      var o = ondeEsta(c), f = faltam.filter(function (x) { return x.onde === o; })[0];
      if (f) f.n++; else faltam.push({onde: o, n: 1});
    });
    var n = function (st) { return cs.filter(function (c) { return c.st === st; }).length; };
    return {rota: rota, total: cs.length, stage: arm.length, caminho: n('cam'), chegou: n('ok'), faltam: faltam};
  }
  /** Todas as gaiolas do volumoso da rota chegaram: "as gaiolas VS1 do volumoso estão na vaga 3". */
  function textoProntas(rota, total, vagas) {
    var vs = vagas.slice().sort(function (a, b) { return a - b; }), um = total === 1;
    var onde = vs.length > 1 ? 'nas vagas ' + vs.slice(0, -1).join(', ') + ' e ' + vs[vs.length - 1] : vs.length ? 'na vaga ' + vs[0] : '';
    return (um ? 'a gaiola ' : 'as gaiolas ') + rota + ' do volumoso ' + (onde ? (um ? 'está ' : 'estão ') + onde : um ? 'chegou' : 'chegaram');
  }

  function mudar(c, m) { var o = {}, k; for (k in c) o[k] = c[k]; for (k in m) o[k] = m[k]; return o; }
  /** Saída: a gaiola que está no stage fica a caminho da vaga. */
  function preverSaida(cages, c, hora) {
    var d = mudar(c, {st: 'cam', ts: hora}), depois = cages.map(function (x) { return x === c ? d : x; });
    return {status: 'ok', msg: window.rotulo(c.r) + ' a caminho da vaga', detalhe: 'saiu da ' + ondeEsta(c), cage: d, rota: c.r[0], resumo: resumoDaRota(depois, c.r[0])};
  }
  /** Chegada: a gaiola (a caminho, ou que saiu do stage sem o bip) fica na vaga. */
  function preverChegada(cages, c, vaga, hora) {
    var d = mudar(c, {st: 'ok', tc: hora, vg: vaga}), depois = cages.map(function (x) { return x === c ? d : x; });
    var rota = c.r[0], p = resumoDaRota(depois, rota), vs = [], falta = p.stage + p.caminho;
    depois.forEach(function (x) { if (x.st === 'ok' && x.vg && x.r.indexOf(rota) >= 0 && vs.indexOf(x.vg) < 0) vs.push(x.vg); });
    var det = c.st === 'arm' ? 'sem bip de saída' : !falta ? textoProntas(rota, p.total, vs)
      : 'falta ' + falta + ': ' + p.faltam.map(function (f) { return f.onde + (f.n > 1 ? ' (' + f.n + ')' : ''); }).concat(p.caminho ? [p.caminho + ' a caminho'] : []).join(' · ');
    return {status: 'ok', msg: window.rotulo(c.r) + ' chegou na vaga ' + vaga + ' · ' + p.chegou + ' de ' + p.total, detalhe: det, cage: d, rota: rota, resumo: p};
  }

  /** Por que a gaiola não serve para este passo (stage, saida ou chegada), com o texto do script. Vazio quando está tudo certo. */
  function gaiolaErrada(cages, codigo, passo) {
    var uso = null, ult = null;
    (cages || []).forEach(function (c) { if (c.g !== codigo) return; if (c.st === 'arm' || c.st === 'cam') uso = c; else if (c.st === 'ok') ult = c; });
    if (uso) {
      if (passo === 'chegada' || (passo === 'saida' && uso.st === 'arm')) return '';
      return uso.st === 'arm' ? 'Essa gaiola já está com ' + window.rotulo(uso.r) + ' na ' + ondeEsta(uso) + '.' : 'Essa gaiola (' + window.rotulo(uso.r) + ') já saiu para a vaga.';
    }
    if (passo === 'stage') return '';
    return ult ? 'Essa gaiola (' + window.rotulo(ult.r) + ') já chegou na vaga' + (ult.vg ? ' ' + ult.vg : '') + '.' : 'Essa gaiola ainda não foi stageada.';
  }

  window.ondeEsta = ondeEsta;
  window.preverStage = preverStage;
  window.preverSaida = preverSaida;
  window.preverChegada = preverChegada;
  window.resumoDaRota = resumoDaRota;
  window.textoProntas = textoProntas;
  window.gaiolaErrada = gaiolaErrada;
})();
