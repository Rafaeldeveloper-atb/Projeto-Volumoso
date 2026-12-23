/** @OnlyCurrentDoc */
/*
 * VOLUMOSO · API da planilha: stage zones, saída para a vaga e chegada com baixa
 *
 * Este script fica anexado à planilha "Volumoso" e é publicado como App da Web
 * (executar como: eu · quem pode acessar: qualquer pessoa). Ele NÃO tem tela:
 * recebe o bip do site (GitHub Pages), aplica as regras com trava e devolve JSON.
 *
 *   GET  ?a=estado&k=CHAVE&desde=SEQ     estado do dia (resposta mínima se nada mudou)
 *   GET  ?a=rota&k=CHAVE&raw=ETIQUETA    onde a rota está agora
 *   GET  ?a=gaiola&k=CHAVE&raw=QR         o que o QR de uma gaiola diz agora (rota, onde, situação)
 *   GET  ?a=ping[&k=CHAVE]               teste de vida; diz se a chave vale
 *   POST {a, k, uid, dados}               corpo em texto (Content-Type: text/plain)
 *        a = stage | saida | chegada | desfazer | novoDia | trocarChave
 *
 * Abas que o sistema cria nesta planilha:
 *   Painel           o link do painel, já com a chave (não compartilhe)
 *   Gaiolas          uma linha por gaiola do dia (onde está, saída, chegada, QR da gaiola e vaga)
 *   Eventos          uma linha por bip: quem, quando, onde
 *   Arquivo gaiolas  os dias anteriores, guardados pelo "Começar novo dia"
 *   Arquivo eventos  idem, para os bips
 *   Sistema          uso interno (fica oculta); não edite
 */
var VERSAO = '3.10';

// Endereço do site no GitHub Pages. Serve só para escrever o link do painel na aba "Painel".
var SITE = 'https://project-rafael-antonio.github.io/ProjetovolumososSSP025/';

// ============================================================================================================
// Stage zones fixos — exatamente os registros dos QR das placas ({"id":778744,"name":"SR1-3-1-1"}). NÃO ALTERAR.
// ============================================================================================================
var _B = [[1, 778744, 'SR1-3-1-1', 778751, 'SR1-3-1-2'], [2, 778752, 'SR1-3-1-3', 778753, 'SR1-3-1-4'],
          [3, 778754, 'SR1-3-1-5', 778755, 'SR1-3-1-6'], [4, 778756, 'SR1-3-1-7', 778757, 'SR1-3-1-8'],
          [5, 778758, 'SR1-3-1-9', 778759, 'SR1-3-1-10'], [6, 778760, 'SR1-3-1-11', 778761, 'SR1-3-1-12'],
          [7, 778762, 'SR1-3-1-13', 778763, 'SR1-3-1-14']];
var _A_RUAS = [[1, 778764, 'SR1-3-1-15'], [2, 778766, 'SR1-3-1-17'], [3, 778768, 'SR1-3-1-19'], [4, 778770, 'SR1-3-1-21'],
               [5, 778772, 'SR1-3-1-23'], [6, 778774, 'SR1-3-1-25'], [7, 778776, 'SR1-3-1-27']];
var _A_SOMBRA = [778765, 'SR1-3-1-16'];
var _TVS = [[778779, 'SR1-3-1-30', 'A1'], [778781, 'SR1-3-1-32', 'A2'], [778783, 'SR1-3-1-34', 'A3'], [778785, 'SR1-3-1-36', 'A4'],
            [778787, 'SR1-3-1-38', 'A5'], [778789, 'SR1-3-1-40', 'A6'], [778791, 'SR1-3-1-42', 'A7'], [778793, 'SR1-3-1-44', 'A8'],
            [778795, 'SR1-3-1-46', 'A9'], [778778, 'SR1-3-1-29', 'B1'], [778780, 'SR1-3-1-31', 'B2'], [778782, 'SR1-3-1-33', 'B3'],
            [778784, 'SR1-3-1-35', 'B4'], [778786, 'SR1-3-1-37', 'B5'], [778788, 'SR1-3-1-39', 'B6'], [778790, 'SR1-3-1-41', 'B7'],
            [778792, 'SR1-3-1-43', 'B8'], [778794, 'SR1-3-1-45', 'Revisar caso'], [778796, 'SR1-3-1-47', 'Revisar caso']];
var ZONAS = (function () {
  var z = [];
  _B.forEach(function (b) {
    z.push({id: b[1], name: b[2], tipo: 'rua', lado: 'B', rua: b[0], label: 'Rua ' + b[0] + ' · Lado B'});
    z.push({id: b[3], name: b[4], tipo: 'sombra', lado: 'B', rua: b[0], label: 'Sombra da rua ' + b[0] + ' · Lado B'});
  });
  _A_RUAS.forEach(function (a) { z.push({id: a[1], name: a[2], tipo: 'rua', lado: 'A', rua: a[0], label: 'Rua ' + a[0] + ' · Lado A'}); });
  z.push({id: _A_SOMBRA[0], name: _A_SOMBRA[1], tipo: 'sombra-area', lado: 'A', rua: null, label: 'Área de sombras · Lado A'});
  _TVS.forEach(function (t) { z.push({id: t[0], name: t[1], tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · ' + t[2]}); });
  return z;
})();
var Z_NOME = {}, Z_ID = {};
ZONAS.forEach(function (z) { Z_NOME[z.name] = z; Z_ID[z.id] = z; });

/** Identifica o stage zone pelo conteúdo do QR (tolerante a teclado do coletor trocando aspas e chaves). */
function zonaDe(raw) {
  var s = String(raw == null ? '' : raw).trim(), o = null;
  try { o = JSON.parse(s); } catch (e) { o = null; }
  if (o && typeof o === 'object') {
    if (Z_NOME[o.name]) return Z_NOME[o.name];
    if (typeof o.id === 'number' && Z_ID[o.id]) return Z_ID[o.id];
  }
  var m = s.toUpperCase().match(/SR\d+-\d+-\d+-\d+/);
  if (m && Z_NOME[m[0]]) return Z_NOME[m[0]];
  var re = /(?:^|\D)(77\d{4})(?!\d)/g, k;
  while ((k = re.exec(s))) if (Z_ID[+k[1]]) return Z_ID[+k[1]];
  return null;
}

/** Um QR de stage zone, mesmo um que não é do volumoso (ex.: SR1-3-1-26): nunca é rota nem gaiola. */
function pareceZona(raw) { return !!zonaDe(raw) || /SR\d+-\d+-\d+-\d+/.test(String(raw == null ? '' : raw).toUpperCase()); }

// ============================================================================================================
// Etiqueta da gaiola: ÚNICO lugar que decide como ler a etiqueta. Ela é guardada crua; a rota é extraída quando
// possível (VC5, "VX6 VX7", {"rota":"VC5"}, "ROTA VC5 …"). Nada de biblioteca de letras ou rotas: o stage zone
// define o sistema. O coletor tem um espelho em js/etiqueta.js, só para mostrar a rota antes da resposta;
// o teste testes/etiqueta.test.js confere que os dois leem igual. Mudou aqui, mude lá.
// ============================================================================================================
var ROTA_RE = /^[A-Z]{1,4}\d{1,4}$/;            // uma rota: 1 a 4 letras e 1 a 4 números (VC5, VS13, XPT30)
var CHAVES = ['rota', 'route', 'routeid', 'route_id', 'routename', 'name', 'nome', 'codigo', 'code', 'label', 'id'];  // campos preferidos numa etiqueta em JSON, nesta ordem

function rotaEm(o) {
  if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) { var r = rotaEm(o[i]); if (r) return r; } return null; }
  if (!o || typeof o !== 'object') return null;
  var ks = Object.keys(o).sort(function (a, b) {
    var pa = CHAVES.indexOf(a.toLowerCase()), pb = CHAVES.indexOf(b.toLowerCase());
    return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
  });
  for (var j = 0; j < ks.length; j++) { var v = o[ks[j]]; if (typeof v === 'string' && ROTA_RE.test(v.trim().toUpperCase())) return v.trim().toUpperCase(); }
  for (var k = 0; k < ks.length; k++) { var r2 = rotaEm(o[ks[k]]); if (r2) return r2; }
  return null;
}

/** Lê a etiqueta crua e devolve as rotas dela (até 4 numa gaiola mista). */
function lerEtiqueta(raw) {
  var s = String(raw == null ? '' : raw).trim();
  var toks = s.toUpperCase().split(/[\s,;·|]+/).filter(function (t) { return t; });
  if (toks.length && toks.length <= 4 && toks.every(function (t) { return ROTA_RE.test(t); })) {
    return toks.filter(function (t, i) { return toks.indexOf(t) === i; });
  }
  try { var r = rotaEm(JSON.parse(s)); if (r) return [r]; } catch (e) {}
  var m = s.toUpperCase().match(/(?:^|[^A-Z0-9])([A-Z]{1,4}\d{1,4})(?![A-Z0-9])/);
  if (m) return [m[1]];
  return s ? [s.slice(0, 40)] : [];
}

function letraDe(rota) { var m = /^([A-Z]+)\d+$/.exec(rota || ''); return m ? m[1] : null; }

function rotulo(rs) {
  if (!rs || rs.length < 2) return (rs && rs[0]) || '?';
  var p = letraDe(rs[0]);
  if (p && rs.every(function (x) { return letraDe(x) === p; })) return p + rs.map(function (x) { return x.slice(p.length); }).join('·');
  return rs.join('·');
}

// ============================================================================================================
// QR das gaiolas e QR da expedição: são nossos e nunca se confundem com a placa da rota do cliente nem com stage zone.
// QR de gaiola: {"id":1031908,"name":"G-2Z76X"}. O código é "G-" e mais 5 símbolos, sem 0, 1, I e O.
//   - O primeiro símbolo é um algarismo, então o código nunca parece rota.
//   - O último confere os outros e pega erro de digitação.
//   - Os códigos saem de um embaralhamento fixo dos números 1 a GAIOLAS, então dá para conferir sem lista.
//   - O id é o mesmo embaralhamento em número. Se o id vier junto, tem de bater com o código.
// O site tem um espelho em js/etiqueta.js e qr/gerar.js usa estas funções para gerar os QR. Mudou aqui, mude lá.
// ============================================================================================================
var MAX_APARELHOS = 10;                        // coletores e celulares ao mesmo tempo (o painel não conta): mais que isso, a planilha fica lenta
var GAIOLAS = 600;                       // quantos QR de gaiola existem (para ter mais: aumente aqui e lá, e gere de novo)
var VAGAS = 64;                          // vagas da expedição (os corredores ficam em js/dados.js)
var G_ALF = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', G_MOD = 262144, G_K = 120243, G_KINV = 57723, G_C = 173809, G_ID = 1000000;
var EXPEDICAO = {id: 3000000, name: 'G-EXPEDICAO'};   // o QR da expedição: um conteúdo só, quantas cópias quiser

function gConfere(v) { return (v[0] + 3 * v[1] + 5 * v[2] + 7 * v[3] + 11) % 32; }

/** O QR da gaiola número n (1 a GAIOLAS): {id, name}. */
function gaiolaDoNumero(n) {
  var b = (n * G_K + G_C) % G_MOD, v = [b >> 15, (b >> 10) & 31, (b >> 5) & 31, b & 31];
  return {id: G_ID + b, name: 'G-' + v.map(function (x) { return G_ALF.charAt(x); }).join('') + G_ALF.charAt(gConfere(v))};
}

/** O QR (ou o código digitado à mão) é de uma das nossas gaiolas? Devolve {codigo, id} ou null. */
function gaiolaDe(raw) {
  var s = String(raw == null ? '' : raw).toUpperCase().replace(/\s+/g, '');
  var m = /(?:^|[^A-Z0-9])G-?([2-9][2-9A-HJ-NP-Z]{4})(?![A-Z0-9])/.exec(s);
  if (!m) return null;
  var v = m[1].split('').map(function (ch) { return G_ALF.indexOf(ch); });
  if (gConfere(v) !== v[4]) return null;
  var b = v[0] * 32768 + v[1] * 1024 + v[2] * 32 + v[3], n = (b - G_C + G_MOD) % G_MOD * G_KINV % G_MOD;
  if (n < 1 || n > GAIOLAS) return null;
  var id = /"?ID"?:"?(\d+)/.exec(s);
  if (id && Number(id[1]) !== G_ID + b) return null;
  return {codigo: 'G-' + m[1], id: G_ID + b};
}

/** O QR da expedição (bipado na saída, depois do QR da gaiola). Digitado à mão também vale: "EXPEDICAO". */
function expedicaoDe(raw) {
  var s = String(raw == null ? '' : raw).toUpperCase().replace(/\s+/g, '').replace(/Ç/g, 'C').replace(/[ÃÂÁ]/g, 'A');
  return s === 'EXPEDICAO' || /(?:^|[^A-Z0-9])G-?EXPEDICAO(?![A-Z0-9])/.test(s);
}

// ============================================================================================================
// Onde fica cada gaiola
// ============================================================================================================
var FILL_R = [8, 7, 6, 5, 4, 3, 2, 1, 0, 17, 16, 15, 14, 13, 12, 11, 10, 9];   // a partir da esteira: fileira de cima, depois a de baixo
var FILL_I = [4, 3, 2, 1, 0];                                                  // ilhotas: a partir da carretilha
var AORD = {r: 0, i: 1, s: 2, n: 3};
var SITUACAO = {arm: 'No stage', cam: 'A caminho da vaga', ok: 'Chegou na vaga', del: 'Desfeita'};

function agora() { return Date.now(); }

function onde(c) {
  if (c.area === 'n' || !c.side) return 'Sem stage';
  var lado = 'Lado ' + c.side;
  if (c.area === 's') return c.side === 'A' ? 'Área de sombras · Lado A (rua ' + c.rua + ')' : 'Sombra da rua ' + c.rua + ' · ' + lado;
  if (c.area === 'i') return 'Ilhota da rua ' + c.rua + ' · ' + lado;
  return 'Rua ' + c.rua + ' · ' + lado;
}

function detalhe(c) {
  if (c.area === 'r') return 'fileira de ' + (c.pos < 9 ? 'cima' : 'baixo') + ', posição ' + (9 - (c.pos % 9)) + ' a partir da esteira';
  if (c.area === 'i') return 'ilhota ' + (5 - c.pos) + ' a partir da carretilha';
  if (c.area === 's') return 'sombra';
  return 'sem stage';
}

function ordFam(a, b) { return AORD[a.area] - AORD[b.area] || a.seq - b.seq; }
function bloq(msg, extra) { var o = {status: 'bloqueado', msg: msg}; for (var k in (extra || {})) o[k] = extra[k]; return o; }
function porId(S, id) { for (var i = 0; i < S.cages.length; i++) if (S.cages[i].id === id) return S.cages[i]; return null; }

function progresso(S, rota) {
  var cs = S.cages.filter(function (c) { return c.st !== 'del' && c.r.indexOf(rota) >= 0; });
  var arm = cs.filter(function (c) { return c.st === 'arm'; }).sort(ordFam);
  var faltam = [];
  arm.forEach(function (c) {
    var o = onde(c), f = null;
    for (var i = 0; i < faltam.length; i++) if (faltam[i].onde === o) f = faltam[i];
    if (f) f.n++; else faltam.push({onde: o, n: 1});
  });
  return {rota: rota, total: cs.length, stage: arm.length,
          caminho: cs.filter(function (c) { return c.st === 'cam'; }).length,
          chegou: cs.filter(function (c) { return c.st === 'ok'; }).length, faltam: faltam};
}

// ============================================================================================================
// Motor de regras (uma única verdade: coletores e painel só pedem)
// ============================================================================================================
function novaGaiola(S, rotas, raw, side, rua, area, pos, st, d) {
  S.id += 1;
  var t = agora();
  return {id: S.id, r: rotas, raw: String(raw == null ? '' : raw).slice(0, 400), side: side, rua: rua, area: area, pos: pos,
          st: st, t: t, ts: 0, tc: 0, seq: S.seq + 1, conf: 'prov', ns: nomeDe(d), nsa: '', nc: '', regra: '', g: '', vg: 0};
}

function nomeDe(d) { return String((d && d.nome) || '').slice(0, 40); }

function evento(tipo, d, extra) {
  var e = {tipo: tipo, nome: nomeDe(d), dev: String((d && d.dev) || '').slice(0, 40), origem: String((d && d.origem) || 'coletor').slice(0, 12),
           uid: (d && d.uid) || null, t: agora()};
  for (var k in extra) e[k] = extra[k];
  return e;
}

function sombraLivre(fam) {
  var u = {}, p = 0;
  fam.forEach(function (c) { if (c.area === 's') u[c.pos] = 1; });
  while (u[p]) p++;
  return p;
}

/** A gaiola com esse QR que está em uso agora (no stage ou a caminho da vaga). */
function gaiolaAtiva(S, codigo) {
  for (var i = S.cages.length - 1; i >= 0; i--) { var c = S.cages[i]; if (c.g === codigo && (c.st === 'arm' || c.st === 'cam')) return c; }
  return null;
}

/** Por que uma gaiola em uso não pode ser stageada (ou sair) de novo. */
function gaiolaOcupada(c) {
  return c.st === 'arm' ? 'Essa gaiola já está com ' + rotulo(c.r) + ' na ' + onde(c) + '.' : 'Essa gaiola (' + rotulo(c.r) + ') já saiu para a vaga.';
}

/** Por que uma gaiola sem uso agora não pode sair nem chegar. */
function gaiolaFora(S, codigo) {
  var ult = null;
  S.cages.forEach(function (c) { if (c.g === codigo && c.st === 'ok') ult = c; });
  if (ult) return 'Essa gaiola (' + rotulo(ult.r) + ') já chegou na vaga' + (ult.vg ? ' ' + ult.vg : '') + '.';
  return 'Essa gaiola ainda não foi stageada.';
}

/** Pedido pela etiqueta (o painel digita a rota): nunca um QR de stage zone, de gaiola ou da expedição no lugar dela. */
function semQR(raw) {
  if (pareceZona(raw)) return bloq('Isso é um QR de stage zone. Primeiro bipe a gaiola.');
  if (gaiolaDe(raw)) return bloq('Recarregue a página do coletor.', {motivo: 'coletor-antigo'});
  if (expedicaoDe(raw)) return bloq('Esse é o QR da expedição. Bipe primeiro o QR da gaiola.', {motivo: 'expedicao'});
  return null;
}

/** Bip da gaiola + bip do QR da rua (ou da sombra). Com o QR da gaiola, a rota vem digitada em raw. */
function motorStage(S, d) {
  var raw = d.raw, gq = null;
  if (d.gaiola != null && d.gaiola !== '') {
    gq = gaiolaDe(d.gaiola);
    if (!gq) return bloq('Bipe o QR da gaiola.', {motivo: 'nao-gaiola'});
    if (pareceZona(raw)) return bloq('Isso é um Stage Zone. Digite a rota da gaiola.', {motivo: 'rota'});
    var ativa = gaiolaAtiva(S, gq.codigo);
    if (ativa) return bloq(gaiolaOcupada(ativa), {motivo: 'gaiola-ocupada'});
  }
  var rotas = lerEtiqueta(raw);
  if (!rotas.length) return bloq(gq ? 'Digite a rota da gaiola.' : 'Etiqueta vazia. Bipe o QR da gaiola.');
  if (zonaDe(raw)) return bloq('Isso é um QR de stage zone. Primeiro bipe a gaiola.');
  if (gq && !rotas.every(function (x) { return ROTA_RE.test(x); })) return bloq('Digite a rota (ex.: VC4).', {motivo: 'rota'});
  var aviso = gq ? null : semQR(raw);
  if (aviso) return aviso;
  d.gq = gq ? gq.codigo : '';
  var zona = d.zona == null ? null : zonaDe(d.zona);
  if (!zona) return bloq('Esse QR não é um stage zone. Bipe o QR da rua.');
  if (zona.tipo === 'tv') return bloq('Esse é um stage zone da ' + zona.label + '. Aqui é o volumoso: bipe o QR da rua.');
  var rota = rotas[0], letra = letraDe(rota), side = zona.lado, confirmar = !!d.confirmar, origem = d.origem || 'coletor';
  var arm = S.cages.filter(function (c) { return c.st === 'arm'; });
  var porSeq = arm.slice().sort(function (a, b) { return a.seq - b.seq; });
  var tem = function (c) { return rotas.some(function (x) { return c.r.indexOf(x) >= 0; }); };
  var qual = function (c) { return rotas.filter(function (x) { return c.r.indexOf(x) >= 0; })[0] || rota; };   // gaiola mista: a rota que já está lá
  var famDe = function (r) { return arm.filter(function (c) { return c.side === side && c.rua === r; }); };
  var temLetra = function (c) { return c.r.some(function (x) { return letraDe(x) === letra; }); };
  var area, pos, regra, prev, alvo;

  if (zona.tipo === 'rua') {
    var rua = zona.rua;
    var aqui = function (c) { return c.side === side && c.rua === rua; };
    var outra = porSeq.filter(function (c) { return tem(c) && !aqui(c); })[0];
    if (outra && !confirmar) {                     // a rota já está em outra rua: tela de alerta no painel e no coletor
      return {status: 'confirmar', motivo: 'outra-rua', prefer: 'nao', msg: qual(outra) + ' já está na ' + onde(outra) + '. Guardar na ' + zona.label + ' mesmo assim?',
              sim: 'Sim, guardar na ' + zona.label.split(' · ')[0], nao: origem === 'painel' ? 'Cancelar' : 'Não, levar para a Rua ' + outra.rua};
    }
    if (letra && !confirmar && !arm.some(tem) && !arm.some(function (c) { return aqui(c) && temLetra(c); })) {
      var la = porSeq.filter(temLetra)[0];
      if (la) {
        return {status: 'confirmar', motivo: 'letra-outra-rua', prefer: 'nao',
                msg: 'A letra ' + letra + ' está na Rua ' + la.rua + ' · Lado ' + la.side + '. Guardar ' + rota + ' na rua ' + rua + '?',
                sim: 'Sim, rua ' + rua, nao: 'Bipar outra rua'};
      }
    }
    var fam = famDe(rua);
    prev = fam.filter(function (c) { return (c.area === 'r' || c.area === 'i') && tem(c); })[0] || null;
    if (prev) { area = 's'; pos = sombraLivre(fam); regra = 'R3'; }
    else {
      var ur = {}; fam.forEach(function (c) { if (c.area === 'r') ur[c.pos] = 1; });
      var pr = FILL_R.filter(function (p) { return !ur[p]; })[0];
      if (pr !== undefined) { area = 'r'; pos = pr; regra = 'R2'; }
      else {
        var ui = {}; fam.forEach(function (c) { if (c.area === 'i') ui[c.pos] = 1; });
        var pi = FILL_I.filter(function (p) { return !ui[p]; })[0];
        if (pi !== undefined) { area = 'i'; pos = pi; regra = 'R4'; } else { area = 's'; pos = sombraLivre(fam); regra = 'R5'; }
      }
    }
    return registrarStage(S, d, rotas, side, rua, area, pos, regra, prev);
  }

  // sombra da rua (lado B) ou área de sombras (lado A, uma para as 7 ruas)
  var ruas = zona.tipo === 'sombra' ? [zona.rua] : [1, 2, 3, 4, 5, 6, 7];
  alvo = ruas.filter(function (r) { return famDe(r).some(tem); })[0];
  regra = 'S1';
  if (alvo === undefined) {
    var outra2 = arm.filter(tem)[0];
    if (outra2) return bloq(qual(outra2) + ' está na Rua ' + outra2.rua + ' · Lado ' + outra2.side + '. Bipe o QR de lá.');
    if (letra) alvo = ruas.filter(function (r) { return famDe(r).some(temLetra); })[0];
    if (alvo === undefined) {
      var quem = zona.tipo === 'sombra' ? 'A rua ' + zona.rua + ' não tem nenhuma ' + (letra || 'gaiola dessa rota')
                                        : 'Nenhuma rua do lado A tem ' + (letra || 'essa rota');
      return bloq(quem + '. Sombra é só para excedente: bipe o QR da rua.');
    }
    var famA = famDe(alvo);
    var cheia = famA.filter(function (c) { return c.area === 'r'; }).length >= 18 && famA.filter(function (c) { return c.area === 'i'; }).length >= 5;
    if (!cheia && !confirmar) {
      return {status: 'confirmar', motivo: 'sombra-com-vaga', prefer: 'nao', msg: rota + ' é rota nova e a rua ' + alvo + ' tem vaga. Bipe o QR da rua ' + alvo + '.',
              sim: 'Mandar para a sombra', nao: 'Bipar a rua ' + alvo};
    }
    regra = 'S2';
  }
  var famS = famDe(alvo);
  prev = famS.filter(function (c) { return (c.area === 'r' || c.area === 'i') && tem(c); })[0] || null;
  return registrarStage(S, d, rotas, side, alvo, 's', sombraLivre(famS), regra, prev);
}

function registrarStage(S, d, rotas, side, rua, area, pos, regra, prev) {
  var c = novaGaiola(S, rotas, d.raw, side, rua, area, pos, 'arm', d);
  c.regra = regra; c.g = d.gq || '';
  S.cages.push(c);
  var L = rotulo(rotas), msg = L + ' → ' + onde(c);
  var det = {R2: detalhe(c), R3: L + ' já tinha gaiola na rua: a nova é excedente', R4: 'rua cheia: foi para a ilhota',
             R5: 'rua e ilhotas cheias: foi para a sombra', S1: 'excedente da ' + L, S2: 'sombra confirmada'}[regra];
  var pv = prev ? {side: prev.side, rua: prev.rua, area: prev.area, pos: prev.pos} : null;
  return {status: 'ok', msg: msg, detalhe: det, regra: regra, cage: c,
          _mud: [c], _ev: evento('stage', d, {ids: [c.id], antes: [{id: c.id, st: null, depois: 'arm'}], regra: regra, msg: msg, detalhe: det,
                                              cage: c, prev: pv, rotas: rotas, onde: onde(c), g: c.g})};
}

/** Saída para a vaga: o expedidor bipa a gaiola ao sair. Ela sai do stage e fica "a caminho". */
function motorSaida(S, d) {
  if (d.gaiola != null && d.gaiola !== '') return saidaPorGaiola(S, d);
  var rotas = lerEtiqueta(d.raw);
  if (!rotas.length) return bloq('Etiqueta vazia. Bipe a etiqueta da gaiola.');
  if (zonaDe(d.raw)) return bloq('Isso é um QR de stage zone. Bipe a etiqueta da gaiola.');
  var aviso = semQR(d.raw);
  if (aviso) return aviso;
  var rota = rotas[0], c = null;
  if (d.id) {
    c = porId(S, Number(d.id));
    if (!c || c.st !== 'arm') return bloq('Essa gaiola já saiu.');
  } else {
    var arm = S.cages.filter(function (x) { return x.st === 'arm' && x.r.indexOf(rota) >= 0; }).sort(ordFam);
    if (!arm.length) {
      var jaCam = S.cages.filter(function (x) { return x.st === 'cam' && x.r.indexOf(rota) >= 0; }).length;
      if (!d.confirmar) {
        return {status: 'confirmar', motivo: 'sem-stage', sim: 'Sim, registrar', nao: 'Cancelar',
                msg: jaCam ? rota + ' não tem mais gaiola no stage (' + jaCam + ' já a caminho). Registrar outra saída?'
                           : rota + ' não está no stage. Registrar a saída mesmo assim?'};
      }
      c = novaGaiola(S, rotas, d.raw, null, null, 'n', 0, 'arm', d);
      c.regra = 'sem stage';
      S.cages.push(c);
    } else {
      var lugares = [];
      arm.forEach(function (x) {
        var o = onde(x), l = null;
        for (var i = 0; i < lugares.length; i++) if (lugares[i].onde === o) l = lugares[i];
        if (l) l.n++; else lugares.push({id: x.id, onde: o, n: 1});
      });
      if (lugares.length > 1) return {status: 'escolher', msg: 'De onde saiu a ' + rota + '?', rota: rota, opcoes: lugares};
      c = arm[0];
    }
  }
  return marcarSaida(S, d, c, rota);
}

/** Saída pelo QR da gaiola: o QR diz qual gaiola é, e o QR da expedição confirma que ela saiu. */
function saidaPorGaiola(S, d) {
  var gq = gaiolaDe(d.gaiola);
  if (!gq) return bloq('Bipe o QR da gaiola.', {motivo: 'nao-gaiola'});
  if (!expedicaoDe(d.expedicao)) return bloq('Bipe o QR da expedição.', {motivo: 'sem-expedicao'});
  var c = gaiolaAtiva(S, gq.codigo);
  if (!c) return bloq(gaiolaFora(S, gq.codigo), {motivo: 'gaiola-livre'});
  if (c.st !== 'arm') return bloq(gaiolaOcupada(c), {motivo: 'ja-saiu'});
  return marcarSaida(S, d, c, c.r[0]);
}

function marcarSaida(S, d, c, rota) {
  var antes = c.area === 'n' ? null : 'arm', de = onde(c);
  c.st = 'cam'; c.ts = agora(); c.nsa = nomeDe(d);
  var p = progresso(S, rota), L = rotulo(c.r);
  var msg = L + ' a caminho da vaga', det = c.area === 'n' ? 'não estava no stage' : 'saiu da ' + de;
  return {status: 'ok', msg: msg, detalhe: det, cage: c, rota: rota, resumo: p,
          _mud: [c], _ev: evento('saida', d, {ids: [c.id], antes: [{id: c.id, st: antes, depois: 'cam'}], msg: msg, detalhe: det, rotas: c.r, onde: de, g: c.g})};
}

/** Chegada na vaga: o gestor da baixa bipa a gaiola; o sistema reconhece e dá baixa na rota. */
function motorChegada(S, d) {
  if (d.gaiola != null && d.gaiola !== '') return chegadaPorGaiola(S, d);
  var rotas = lerEtiqueta(d.raw);
  if (!rotas.length) return bloq('Etiqueta vazia. Bipe a etiqueta da gaiola.');
  if (zonaDe(d.raw)) return bloq('Isso é um QR de stage zone. Bipe a etiqueta da gaiola.');
  var aviso = semQR(d.raw);
  if (aviso) return aviso;
  var rota = rotas[0], semSaida = false, c = null, vaga = d.vaga == null || d.vaga === '' ? 0 : Number(d.vaga);
  if (vaga && !(vaga >= 1 && vaga <= VAGAS && Math.floor(vaga) === vaga)) return bloq('Escolha a vaga (1 a ' + VAGAS + ').', {motivo: 'sem-vaga'});
  if (d.id) {                                     // o painel aponta a gaiola exata
    c = porId(S, Number(d.id));
    if (!c || (c.st !== 'cam' && c.st !== 'arm')) return bloq('Essa gaiola já chegou.');
    semSaida = c.st === 'arm';
  } else {
    c = S.cages.filter(function (x) { return x.st === 'cam' && x.r.indexOf(rota) >= 0; }).sort(function (a, b) { return a.ts - b.ts; })[0];
  }
  if (!c) {
    c = S.cages.filter(function (x) { return x.st === 'arm' && x.r.indexOf(rota) >= 0; }).sort(ordFam)[0];
    if (c) semSaida = true;
    else {
      if (!d.confirmar) return {status: 'confirmar', motivo: 'sem-stage', msg: rota + ' não está no sistema. Registrar a chegada mesmo assim?', sim: 'Sim, registrar', nao: 'Cancelar'};
      c = novaGaiola(S, rotas, d.raw, null, null, 'n', 0, 'arm', d);
      c.regra = 'sem stage';
      S.cages.push(c);
    }
  }
  return marcarChegada(S, d, c, rota, semSaida, vaga);
}

/** Chegada pelo QR da gaiola: quem está na vaga bipa a gaiola e escolhe a vaga (1 a VAGAS). */
function chegadaPorGaiola(S, d) {
  var gq = gaiolaDe(d.gaiola), vaga = Number(d.vaga);
  if (!gq) return bloq('Bipe o QR da gaiola.', {motivo: 'nao-gaiola'});
  if (!(vaga >= 1 && vaga <= VAGAS && Math.floor(vaga) === vaga)) return bloq('Escolha a vaga (1 a ' + VAGAS + ').', {motivo: 'sem-vaga'});
  var c = gaiolaAtiva(S, gq.codigo);
  if (d.id && (!c || c.id !== Number(d.id))) return bloq('Essa gaiola já chegou.');
  if (!c) return bloq(gaiolaFora(S, gq.codigo), {motivo: 'gaiola-livre'});
  return marcarChegada(S, d, c, c.r[0], c.st === 'arm', vaga);
}

function marcarChegada(S, d, c, rota, semSaida, vaga) {
  var antes = c.area === 'n' && c.st === 'arm' ? null : c.st, de = onde(c);
  c.st = 'ok'; c.tc = agora(); c.nc = nomeDe(d); c.vg = vaga || 0;
  if (semSaida) c.ts = c.tc;
  var p = progresso(S, rota), L = rotulo(c.r);
  var msg = L + ' chegou' + (vaga ? ' na vaga ' + vaga : '') + ' · ' + p.chegou + ' de ' + p.total;
  var det = c.area === 'n' ? 'não estava no sistema' : semSaida ? 'sem bip de saída' : p.faltam.length || p.caminho
    ? 'falta ' + (p.stage + p.caminho) + ': ' + p.faltam.map(function (f) { return f.onde + (f.n > 1 ? ' (' + f.n + ')' : ''); }).concat(p.caminho ? [p.caminho + ' a caminho'] : []).join(' · ')
    : gaiolasProntas(S, rota, p.total);
  return {status: 'ok', msg: msg, detalhe: det, cage: c, rota: rota, resumo: p, semSaida: semSaida,
          _mud: [c], _ev: evento('chegada', d, {ids: [c.id], antes: [{id: c.id, st: antes, depois: 'ok'}], msg: msg, detalhe: det, rotas: c.r, onde: de, g: c.g})};
}

/** Todas as gaiolas do volumoso da rota chegaram: "as gaiolas VS1 do volumoso estão na vaga 3" (a rota pode ter carga de outros setores). */
function gaiolasProntas(S, rota, total) {
  var vs = [];
  S.cages.forEach(function (x) { if (x.st === 'ok' && x.vg && x.r.indexOf(rota) >= 0 && vs.indexOf(x.vg) < 0) vs.push(x.vg); });
  vs.sort(function (a, b) { return a - b; });
  var um = total === 1, ondeV = vs.length > 1 ? 'nas vagas ' + vs.slice(0, -1).join(', ') + ' e ' + vs[vs.length - 1] : vs.length ? 'na vaga ' + vs[0] : '';
  return (um ? 'a gaiola ' : 'as gaiolas ') + rota + ' do volumoso ' + (ondeV ? (um ? 'está ' : 'estão ') + ondeV : um ? 'chegou' : 'chegaram');
}

function motorDesfazer(S, d) {
  var seq = Number(d.evento), ref = null;
  for (var i = S.ev.length - 1; i >= 0; i--) if (S.ev[i].seq === seq) { ref = S.ev[i]; break; }
  if (!ref || ref.desfeito || ['stage', 'saida', 'chegada'].indexOf(ref.tipo) < 0) return bloq('Nada para desfazer.');
  if (agora() - ref.t > 10 * 60000) return bloq('Passou do tempo para desfazer (10 minutos).');
  for (var j = 0; j < ref.antes.length; j++) {
    var c0 = porId(S, ref.antes[j].id);
    if (!c0 || c0.st !== ref.antes[j].depois) return bloq('Essa gaiola já mudou de situação; não dá para desfazer.');
    var volta = ref.antes[j].st;                                     // para onde a gaiola volta
    var emUso = (volta === 'arm' || volta === 'cam') && c0.g ? gaiolaAtiva(S, c0.g) : null;
    if (emUso && emUso !== c0) return bloq('Essa gaiola já está em uso de novo (' + rotulo(emUso.r) + '). Não dá para desfazer.');
    if (volta === 'arm' && c0.side && c0.area !== 's' && S.cages.some(function (o) {
      return o !== c0 && o.st === 'arm' && o.side === c0.side && o.rua === c0.rua && o.area === c0.area && o.pos === c0.pos; })) {
      return bloq('Outra gaiola já ocupou esse lugar. Não dá para desfazer.');   // voltaria uma em cima da outra
    }
  }
  var mud = [];
  ref.antes.forEach(function (a) {
    var c = porId(S, a.id);
    c.st = a.st === null ? 'del' : a.st;
    if (ref.tipo === 'saida') { c.ts = 0; c.nsa = ''; }
    if (ref.tipo === 'chegada') { c.tc = 0; c.nc = ''; c.vg = 0; if (a.st === 'arm') c.ts = 0; }
    if (c.st === 'arm' && c.area === 's' && c.side) {                // a vaga da sombra pode ter sido reaproveitada
      var fam = S.cages.filter(function (o) { return o !== c && o.st === 'arm' && o.side === c.side && o.rua === c.rua; });
      if (fam.some(function (o) { return o.area === 's' && o.pos === c.pos; })) c.pos = sombraLivre(fam);
    }
    mud.push(c);
  });
  ref.desfeito = true;
  var msg = 'Desfeito: ' + (ref.msg || '');
  return {status: 'ok', msg: msg, _mud: mud, _ev: evento('desfazer', d, {ref: seq, ids: ref.ids, msg: msg, rotas: ref.rotas || [], onde: ref.onde || '', g: ref.g || ''})};
}

/** O que o QR de uma gaiola diz agora: para o coletor mostrar a rota e avisar antes do segundo bip. */
function motorGaiola(S, raw) {
  var gq = gaiolaDe(raw);
  if (!gq) return {gaiola: null};
  var c = gaiolaAtiva(S, gq.codigo);
  return {gaiola: gq.codigo, cage: c ? gaiolaPublica(c) : null, onde: c ? onde(c) : '', rotulo: c ? rotulo(c.r) : '',
          resumo: c ? progresso(S, c.r[0]) : null, ocupada: c ? gaiolaOcupada(c) : '', fora: c ? '' : gaiolaFora(S, gq.codigo)};
}

/** Onde está a rota agora (para o coletor mostrar depois do bip da gaiola). */
function motorRota(S, raw) {
  var rotas = lerEtiqueta(raw);
  if (!rotas.length) return {rota: null};
  var rota = rotas[0], letra = letraDe(rota);
  var arm = S.cages.filter(function (c) { return c.st === 'arm'; }).sort(ordFam);
  var cs = arm.filter(function (c) { return c.r.indexOf(rota) >= 0; });
  var mesma = cs.length ? null : arm.filter(function (c) { return letra && c.r.some(function (x) { return letraDe(x) === letra; }); })[0];
  return {rota: rota, rotulo: rotulo(rotas), letra: letra, resumo: progresso(S, rota),
          gaiolas: cs.map(function (c) { return {onde: onde(c), lado: c.side, rua: c.rua, area: c.area}; }),
          letra_em: mesma ? {onde: 'Rua ' + mesma.rua + ' · Lado ' + mesma.side} : null};
}

// ============================================================================================================
// Dados: planilha (abas Gaiolas, Eventos e Sistema) + cache para o painel e os coletores consultarem rápido
// ============================================================================================================
var CAB_G = ['ID', 'Rotas', 'Etiqueta lida', 'Lado', 'Rua', 'Local', 'Detalhe', 'Situação', 'Stage', 'Quem stage', 'Saída', 'Quem saída', 'Chegada', 'Quem chegada', 'Regra',
             'QR da gaiola', 'Vaga'];
var FMT_G = [[2, '@'], [3, '@'], [9, 'dd/MM HH:mm:ss'], [11, 'dd/MM HH:mm:ss'], [13, 'dd/MM HH:mm:ss']];
var FMT_E = [[2, 'dd/MM HH:mm:ss'], [4, '@']];
var CAB_E = ['Seq', 'Hora', 'O que', 'Rotas', 'Onde', 'Mensagem', 'Quem', 'Aparelho', 'Origem', 'QR da gaiola'];
var TIPO_TXT = {stage: 'Stage', saida: 'Saída para a vaga', chegada: 'Chegada na vaga', desfazer: 'Desfeito', 'novo-dia': 'Novo dia'};
var LOCAL_TXT = {r: 'Fileira', i: 'Ilhota', s: 'Sombra', n: 'Sem stage'};
var PEDACO = 45000, PEDACO_CACHE = 30000;
var UIDS = 1500;            // quantos bips recentes o sistema lembra para não gravar duas vezes o mesmo reenvio

function planilha() { return SpreadsheetApp.getActiveSpreadsheet(); }

/** Aba de um dia antigo, com menos colunas: ganha as colunas novas no fim (as outras não mudam de lugar). */
function garantirColunas(sh, cab) {
  var falta = cab.length - sh.getMaxColumns();
  if (falta <= 0) return;
  sh.insertColumnsAfter(sh.getMaxColumns(), falta);
  sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
}

function aba(nome, cab, formatos) {
  var ss = planilha(), sh = ss.getSheetByName(nome);
  if (sh && cab) garantirColunas(sh, cab);
  if (!sh) {
    sh = ss.insertSheet(nome);
    var nc = cab ? cab.length : 1;                  // só as colunas usadas: a planilha tem limite de células
    if (sh.getMaxColumns() > nc) sh.deleteColumns(nc + 1, sh.getMaxColumns() - nc);
    if (cab) {
      sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
      sh.setFrozenRows(1);
      (formatos || []).forEach(function (f) { sh.getRange(2, f[0], sh.getMaxRows() - 1, 1).setNumberFormat(f[1]); });
    }
  }
  return sh;
}

function hoje() { return Utilities.formatDate(new Date(), planilha().getSpreadsheetTimeZone(), 'yyyy-MM-dd'); }

function novoEstado() { return {v: 2, seq: 0, dia: hoje(), id: 0, cages: [], ev: [], u: []}; }

/** Estado gravado na aba Sistema (lido de uma vez só). null só quando nada foi gravado ainda; ilegível é erro: nunca recomeça vazio por cima do dia. */
function lerSistema() {
  var sh = planilha().getSheetByName('Sistema');
  if (!sh || sh.getLastRow() < 1) return null;
  var vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), n = Number(String(vals[0][0]).replace(/^J:/, '')), js = '', S = null;
  if (n > 0 && vals.length >= n + 1) {
    for (var i = 1; i <= n; i++) js += String(vals[i][0]).replace(/^J:/, '');
    try { S = JSON.parse(js); } catch (e) { S = null; }
  }
  if (!S || !S.cages) throw new Error('a aba Sistema está ilegível; nada foi gravado');
  return S;
}

function salvarSistema(S, js) {
  var sh = aba('Sistema');
  if (!sh.isSheetHidden()) { try { sh.hideSheet(); } catch (e) {} }
  var n = Math.ceil(js.length / PEDACO) || 1, linhas = [['J:' + n]];
  for (var i = 0; i < n; i++) linhas.push(['J:' + js.substr(i * PEDACO, PEDACO)]);   // "J:" evita que a planilha converta o texto
  if (sh.getMaxRows() < linhas.length) sh.insertRowsAfter(sh.getMaxRows(), linhas.length - sh.getMaxRows());
  sh.getRange(1, 1, linhas.length, 1).setValues(linhas);
  var sobra = sh.getLastRow() - linhas.length;
  if (sobra > 0) sh.getRange(linhas.length + 1, 1, sobra, 1).clearContent();
}

function cacheSalvar(S, js) {
  var c = CacheService.getScriptCache(), n = Math.ceil(js.length / PEDACO_CACHE) || 1, o = {v: String(S.seq), n: String(n)};
  for (var i = 0; i < n; i++) o['e' + i] = js.substr(i * PEDACO_CACHE, PEDACO_CACHE);
  c.putAll(o, 21600);
}

function cacheLer() {
  var c = CacheService.getScriptCache(), h = c.getAll(['v', 'n']);
  if (!h.v || !h.n) return null;
  var ks = [], i;
  for (i = 0; i < Number(h.n); i++) ks.push('e' + i);
  var p = c.getAll(ks), js = '';
  for (i = 0; i < ks.length; i++) { if (p[ks[i]] == null) return null; js += p[ks[i]]; }
  try { var S = JSON.parse(js); return S && S.seq === Number(h.v) ? S : null; } catch (e) { return null; }
}

/** Para quem grava (sempre com a trava na mão): cache ou planilha, e repõe o cache. */
function carregar() {
  var S = cacheLer();
  if (S) return S;
  S = lerSistema() || novoEstado();
  cacheSalvar(S, JSON.stringify(S));
  return S;
}

/** Para quem só consulta. Se o cache sumiu, espera a vez de quem grava e repõe: um estado velho nunca vai para o cache. */
function carregarLeitura() {
  var S = cacheLer();
  if (S) return S;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return lerSistema() || novoEstado();
  try { return carregar(); } finally { lock.releaseLock(); }
}

/** Texto que a planilha não pode transformar em fórmula, número ou data. */
function txt(v) { v = String(v == null ? '' : v); return /^[=+\-@']/.test(v) ? "'" + v : v; }

function linhaGaiola(c) {
  var d = function (t) { return t ? new Date(t) : ''; };
  return [c.id, txt(c.r.join(' ')), txt(c.raw), c.side || '', c.rua || '', LOCAL_TXT[c.area] || '', c.area === 'n' ? '' : detalhe(c), SITUACAO[c.st] || c.st,
          d(c.t), txt(c.ns), d(c.ts), txt(c.nsa), d(c.tc), txt(c.nc), c.regra || '', c.g || '', c.vg || ''];
}

function persistir(S, r) {
  var ev = r._ev, g = aba('Gaiolas', CAB_G, FMT_G), e = aba('Eventos', CAB_E, FMT_E);
  e.appendRow([ev.seq, new Date(ev.t), TIPO_TXT[ev.tipo] || ev.tipo, txt((ev.rotas || []).join(' ')), ev.onde || '', txt(ev.msg), txt(ev.nome), txt(ev.dev), ev.origem || '', ev.g || '']);
  (r._mud || []).forEach(function (c) {
    var row = c.id + 1;
    if (g.getMaxRows() < row) g.insertRowsAfter(g.getMaxRows(), row - g.getMaxRows() + 50);
    g.getRange(row, 1, 1, CAB_G.length).setValues([linhaGaiola(c)]);
  });
  var js = JSON.stringify(S);
  salvarSistema(S, js);
  try { cacheSalvar(S, js); } catch (e) { CacheService.getScriptCache().remove('v'); }   // cache velho nunca fica valendo: o próximo lê a planilha
}

/** Mesmo bip chegando de novo (fila do coletor, rede que caiu no meio): devolve o que já foi feito, sem gravar outra vez. */
function jaRegistrado(S, d) {
  if (!d || !d.uid || (S.u || []).indexOf(d.uid) < 0) return null;
  var ev = null;
  for (var i = S.ev.length - 1; i >= 0; i--) if (S.ev[i].uid === d.uid) { ev = S.ev[i]; break; }
  if (!ev) return {status: 'ok', msg: 'Já registrado.', repetido: true};
  var r = {status: 'ok', msg: ev.msg || 'Já registrado.', detalhe: ev.detalhe || '', repetido: true, evento: ev.seq}, c = porId(S, (ev.ids || [])[0]);
  if (ev.regra) r.regra = ev.regra;
  if (c) r.cage = c;
  if (ev.tipo !== 'stage' && ev.rotas && ev.rotas.length) { r.rota = ev.rotas[0]; r.resumo = progresso(S, ev.rotas[0]); }
  return r;
}

/** Executa uma mudança com trava: dois coletores bipando ao mesmo tempo não se atropelam. */
function escrever(fn, d) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return {status: 'erro', msg: 'Sistema ocupado. Bipe de novo.'};
  try {
    var S = carregar(), r = jaRegistrado(S, d) || foraDoDia(S, d) || fn(S);
    if (r && r._ev) {
      S.seq += 1;
      r._ev.seq = S.seq;
      S.ev.push(r._ev);
      if (S.ev.length > 300) S.ev = S.ev.slice(-300);
      if (d && d.uid) { S.u = (S.u || []).concat([d.uid]); if (S.u.length > UIDS) S.u = S.u.slice(-UIDS); }
      (r._mud || []).forEach(function (c) { if (c.seq > S.seq) c.seq = S.seq; });
      persistir(S, r);
      SpreadsheetApp.flush();                       // grava tudo antes de soltar a trava
      r.evento = S.seq;
      contarBip(d, r, S.dia);                       // o painel vê o último bip de cada aparelho
    }
    if (r) { delete r._ev; delete r._mud; if (r.cage) r.cage = gaiolaPublica(r.cage); }
    if (d && d.comEstado) r.estado = publico(S);
    return r;
  } finally {
    lock.releaseLock();
  }
}

/** Bip que ficou guardado no coletor (sem rede) desde antes do "Começar novo dia" não entra no dia novo. t0: a hora do bip. */
function foraDoDia(S, d) {
  return d && d.t0 && S.ini && Number(d.t0) < S.ini ? bloq('Bip de antes do novo dia: ficou fora.', {motivo: 'outro-dia'}) : null;
}

function gaiolaPublica(c) {
  return {id: c.id, r: c.r, side: c.side, rua: c.rua, area: c.area, pos: c.pos, st: c.st, t: c.t, ts: c.ts || 0, tc: c.tc || 0,
          seq: c.seq, conf: c.conf || 'prov', ns: c.ns || '', nsa: c.nsa || '', nc: c.nc || '', g: c.g || '', vg: c.vg || 0};
}

function eventoPublico(e) {
  var o = {seq: e.seq, t: e.t, tipo: e.tipo, msg: e.msg || '', detalhe: e.detalhe || '', regra: e.regra || '', nome: e.nome || '', dev: e.dev || '',
           origem: e.origem || '', ids: e.ids || [], rotas: e.rotas || [], onde: e.onde || '', desfeito: !!e.desfeito};
  if (e.tipo === 'stage') { o.cage = e.cage ? gaiolaPublica(e.cage) : null; o.prev = e.prev || null; }
  return o;
}

function publico(S) {
  var aps = listaAparelhos();
  return {seq: S.seq, dia: S.dia, ini: S.ini || 0, versao: VERSAO, devs: online(aps), aps: aps, pcs: computadores(), agora: agora(),
          cages: S.cages.filter(function (c) { return c.st !== 'del'; }).map(gaiolaPublica),
          ev: S.ev.slice(-30).map(eventoPublico)};
}

// ---------- aparelhos conectados (coletores e celulares; o painel não conta) ----------
// Cada aparelho tem a sua entrada no cache: dois aparelhos consultando juntos não apagam um ao outro.
function lerJson(s, padrao) { try { var v = JSON.parse(s); return v == null ? padrao : v; } catch (e) { return padrao; } }

// Cada aparelho tem um ID próprio, criado nele na primeira vez (o IP não é usado). A entrada "dv:ID" no cache guarda:
//   t visto por último · c conectado desde · n nome · nt hora do nome · nr quem deu o nome ('painel' ou 'aparelho')
//   ti coletor/celular · m modo (stage, saida, chegada) · v na tela (1) ou fora da tela (0) · f bips na fila do aparelho
//   b bips gravados · u último bip {msg, t} · sa de onde saiu a última gaiola que ele expediu {r, side, rua, dia}
//   x desconectado pelo painel (o aparelho fecha na próxima consulta)
// Situação: online (na tela, visto há menos de 90 s), fora da tela (trocou de página ou de aplicativo) ou sem sinal
// (parou de consultar). Fechou o coletor: sai da lista na hora. Sem notícia por 30 min: sai da lista.
// Os computadores (painéis) só são contados: entrada "pc:ID", vista há menos de 150 s.
var ONLINE_MS = 90000, SUMIR_MS = 30 * 60000, PC_MS = 150000;
var EU = null;                                   // nesta consulta: o nome que vale para o aparelho que consultou (vai em toda resposta)
var CAB_A = ['Hora', 'Aparelho', 'Nome', 'Tipo', 'O que aconteceu'];
var FMT_A = [[1, 'dd/MM HH:mm:ss'], [2, '@'], [3, '@']];

/** Aba Aparelhos: quando cada coletor ou celular conectou, saiu da tela, voltou, foi renomeado ou desconectado. */
function registrarAparelho(dev, info, oque) {
  try { aba('Aparelhos', CAB_A, FMT_A).appendRow([new Date(), txt(dev), txt(info.n || ''), info.ti || '', oque]); } catch (e) { /* o registro não pode parar o bip */ }
}
function lerAparelho(c, dev) { return lerJson(c.get('dv:' + dev), null); }
function gravarAparelho(c, dev, info) { c.put('dv:' + dev, JSON.stringify(info), 21600); }
function situacao(a, t) { return a.v === 0 ? 'fora' : t - a.t < ONLINE_MS ? 'online' : 'sinal'; }
function listaDe(c, chave) { var l = lerJson(c.get(chave), []); return Array.isArray(l) ? l : []; }
function tirarDaLista(c, dev) { var l = listaDe(c, 'devs'), i = l.indexOf(dev); if (i >= 0) { l.splice(i, 1); c.put('devs', JSON.stringify(l), 21600); } c.remove('dv:' + dev); }

/** Marca o aparelho que consultou: computador (painel) ou coletor/celular, com nome, tipo, modo e se está na tela.
 *  Já com MAX_APARELHOS online, um aparelho novo recebe a recusa (motivo 'limite') até um dos outros sair.
 *  Aparelho desconectado pelo painel recebe a recusa 'desligado' e fecha. */
function marcar(d) {
  if (!d || !d.dev) return null;
  var c = CacheService.getScriptCache(), t = agora();
  if (d.origem === 'painel') {                     // computador: só conta (um por navegador, mesmo com várias abas)
    if (d.pc) { var pid = String(d.pc).slice(0, 40), pl = listaDe(c, 'pcs'), pa = lerJson(c.get('pc:' + pid), 0);
      if (!pa || t - pa >= 20000) c.put('pc:' + pid, String(t), 21600);
      if (pl.indexOf(pid) < 0) c.put('pcs', JSON.stringify(pl.concat([pid]).slice(-100)), 21600); }
    return null;
  }
  var dev = String(d.dev).slice(0, 40), ant = lerAparelho(c, dev), lista = listaDe(c, 'devs');
  if (ant && ant.x) {                              // o painel mandou desconectar
    tirarDaLista(c, dev);
    return {status: 'erro', motivo: 'desligado', msg: 'Este aparelho foi desconectado pelo painel.'};
  }
  var vis = String(d.vis) === '0' ? 0 : 1, vivo = ant && t - ant.t < SUMIR_MS;
  if (vis && !(ant && ant.v !== 0 && t - ant.t < ONLINE_MS)
      && ativos(c, lista).filter(function (a) { return a.dev !== dev && a.st === 'online'; }).length >= MAX_APARELHOS) {
    return {status: 'erro', motivo: 'limite', msg: 'Já tem ' + MAX_APARELHOS + ' aparelhos conectados, o máximo. Feche o coletor num aparelho parado e este entra sozinho.'};
  }
  var nt = Number(d.nt) || 0, nomeD = String(d.nome || '').slice(0, 30);
  var fica = ant && (!nomeD || (ant.nt || 0) > nt);   // vale o nome mais recente (do painel ou do aparelho); pedido sem nome não apaga o nome
  var info = {t: t, c: vivo ? ant.c : t, n: fica ? ant.n : nomeD, nt: fica ? ant.nt : nt, nr: fica ? ant.nr : 'aparelho',
              o: String(d.origem || '').slice(0, 12), ti: d.tipo === 'celular' ? 'celular' : 'coletor', m: String(d.modo || '').slice(0, 10), v: vis,
              f: Math.max(0, Math.min(999, Number(d.fila) || 0)), b: vivo ? ant.b || 0 : 0, u: vivo ? ant.u || null : null, sa: vivo ? ant.sa || null : null};
  if (!vivo || t - ant.t >= 20000 || ['n', 'm', 'v', 'f', 'ti'].some(function (k) { return ant[k] !== info[k]; })) gravarAparelho(c, dev, info);
  if (lista.indexOf(dev) < 0) c.put('devs', JSON.stringify(lista.concat([dev]).slice(-200)), 21600);
  if (!vivo) registrarAparelho(dev, info, 'Conectou');
  else if (ant.v !== vis) registrarAparelho(dev, info, vis ? 'Voltou para a tela' : 'Saiu da tela');
  if (vivo && info.n !== ant.n) registrarAparelho(dev, info, 'Renomeado no aparelho (antes: ' + ant.n + ')');
  EU = {id: dev, n: info.n, nt: info.nt};
  return null;
}

/** Os aparelhos da lista (os desconectados e os sem notícia há 30 min ficam de fora), com a situação de cada um. */
function ativos(c, lista) {
  if (!lista.length) return [];
  var ks = lista.map(function (x) { return 'dv:' + x; }), m = c.getAll(ks), t = agora(), r = [];
  ks.forEach(function (k, i) {
    var v = lerJson(m[k], null);
    if (v && !v.x && t - v.t < SUMIR_MS && v.o !== 'painel') r.push({dev: lista[i], n: v.n || '', ti: v.ti || 'coletor', m: v.m || '', t: v.t, c: v.c || v.t, st: situacao(v, t), f: v.f || 0, b: v.b || 0, u: v.u || null, sa: v.sa || null});
  });
  return r;
}

/** Para o painel: ID, nome, tipo, modo, situação, desde quando, bips, fila, o último bip e a última saída de cada aparelho. */
function listaAparelhos() {
  var c = CacheService.getScriptCache();
  return ativos(c, listaDe(c, 'devs')).map(function (a) { return {id: a.dev, n: a.n, ti: a.ti, m: a.m, st: a.st, t: a.t, c: a.c, f: a.f, b: a.b, u: a.u, sa: a.sa}; })
    .sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : a.id < b.id ? -1 : 1; });
}
function online(aps) { return aps.filter(function (a) { return a.st === 'online'; }).length; }
/** Quantos computadores estão com o painel aberto. */
function computadores() {
  var c = CacheService.getScriptCache(), l = listaDe(c, 'pcs'), t = agora(), n = 0;
  if (!l.length) return 0;
  var m = c.getAll(l.map(function (x) { return 'pc:' + x; }));
  l.forEach(function (x) { var v = Number(m['pc:' + x]); if (v && t - v < PC_MS) n++; });
  return n;
}
/** Depois de um bip gravado (stage, saída ou chegada; o Desfazer não conta): conta o bip e guarda o último, para o painel
 *  mostrar o que o aparelho está fazendo. Na saída guarda também de onde a gaiola saiu (sa), para o painel mostrar quantas
 *  gaiolas da mesma letra ainda faltam naquela rua. */
function contarBip(d, r, dia) {
  if (!d || !d.dev || d.origem === 'painel' || !r || r.status !== 'ok' || !r._ev || r._ev.tipo === 'desfazer') return;
  var c = CacheService.getScriptCache(), dev = String(d.dev).slice(0, 40), a = lerAparelho(c, dev);
  if (!a) return;
  a.b = (a.b || 0) + 1; a.u = {msg: String(r.msg || '').slice(0, 80), t: agora()};
  if (r._ev.tipo === 'saida' && r.cage && r.cage.side) a.sa = {r: r.cage.r, side: r.cage.side, rua: r.cage.rua, dia: dia};
  gravarAparelho(c, dev, a);
}

/** Novo dia: cada aparelho conectado começa sem bips, sem último bip e sem última saída. */
function zerarAparelhos() {
  var c = CacheService.getScriptCache(), l = listaDe(c, 'devs'), novos = {};
  if (!l.length) return;
  var m = c.getAll(l.map(function (x) { return 'dv:' + x; }));
  l.forEach(function (x) { var a = lerJson(m['dv:' + x], null); if (a) { a.b = 0; a.u = null; a.sa = null; novos['dv:' + x] = JSON.stringify(a); } });
  if (Object.keys(novos).length) c.putAll(novos, 21600);
}

/** O aparelho avisa: saiu da tela (fora), fechou a página (sair) ou desconectou pelo botão (desconectar). Também o painel (sair). */
function presenca(d) {
  var c = CacheService.getScriptCache(), ev = String(d.ev || '');
  if (d.origem === 'painel') {
    if (ev === 'sair' && d.pc) { var pid = String(d.pc).slice(0, 40), pl = listaDe(c, 'pcs'), i = pl.indexOf(pid);
      if (i >= 0) { pl.splice(i, 1); c.put('pcs', JSON.stringify(pl), 21600); } c.remove('pc:' + pid); }
    return {status: 'ok'};
  }
  var dev = String(d.dev || '').slice(0, 40), a = dev ? lerAparelho(c, dev) : null;
  if (!a) return {status: 'ok'};
  if (ev === 'fora') { if (a.v !== 0) { a.v = 0; a.t = agora(); gravarAparelho(c, dev, a); registrarAparelho(dev, a, 'Saiu da tela'); } }
  else if (ev === 'sair' || ev === 'desconectar') { tirarDaLista(c, dev); registrarAparelho(dev, a, ev === 'sair' ? 'Fechou o coletor' : 'Desconectou (no aparelho)'); }
  return {status: 'ok'};
}

/** Painel: renomear um aparelho (o aparelho pega o nome novo na próxima consulta) ou desconectar (ele fecha). */
function aparelhoPeloPainel(acao, d) {
  var c = CacheService.getScriptCache(), dev = String(d.alvo || '').slice(0, 40), a = dev ? lerAparelho(c, dev) : null;
  if (!a || a.x) return {status: 'erro', msg: 'Esse aparelho já não está conectado.', aps: listaAparelhos()};
  if (acao === 'renomear') {
    var nome = String(d.nome || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!nome) return {status: 'erro', msg: 'Escreva o nome do aparelho.', aps: listaAparelhos()};
    if (nome === a.n) return {status: 'ok', aps: listaAparelhos()};   // o mesmo nome: nada muda
    var antigo = a.n; a.n = nome; a.nt = agora(); a.nr = 'painel';
    gravarAparelho(c, dev, a); registrarAparelho(dev, a, 'Renomeado no painel (antes: ' + antigo + ')');
  } else {
    a.x = 1; gravarAparelho(c, dev, a); registrarAparelho(dev, a, 'Desconectado pelo painel');
  }
  return {status: 'ok', aps: listaAparelhos()};
}

// ============================================================================================================
// Novo dia: guarda o dia nas abas de arquivo e limpa o mapa
// ============================================================================================================
function arquivar(nome, nomeArq, cab) {
  var sh = planilha().getSheetByName(nome);
  if (!sh || sh.getLastRow() < 2) return;
  garantirColunas(sh, cab);
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getValues().filter(function (l) { return l[0] !== ''; })
    .map(function (l) { return l.map(function (v) { return typeof v === 'string' ? txt(v) : v; }); });   // texto como "=..." não vira fórmula no arquivo
  if (vals.length) {
    var arq = aba(nomeArq, cab, nome === 'Gaiolas' ? FMT_G : FMT_E), ini = arq.getLastRow() + 1;
    if (arq.getMaxRows() < ini + vals.length - 1) arq.insertRowsAfter(arq.getMaxRows(), ini + vals.length - 1 - arq.getMaxRows());
    arq.getRange(ini, 1, vals.length, cab.length).setValues(vals);
  }
  sh.getRange(2, 1, sh.getMaxRows() - 1, sh.getMaxColumns()).clearContent();
}

function novoDia(d) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return {status: 'erro', msg: 'Sistema ocupado. Tente de novo.'};
  try {
    var S = carregar();
    arquivar('Eventos', 'Arquivo eventos', CAB_E);
    arquivar('Gaiolas', 'Arquivo gaiolas', CAB_G);
    var N = novoEstado();
    N.seq = S.seq + 1;
    N.ini = agora();                                // a hora em que o dia começou: os coletores apagam o que é de antes
    N.u = S.u || [];                                // um reenvio de ontem que chegar agora continua sendo ignorado
    N.ev = [{seq: N.seq, t: agora(), tipo: 'novo-dia', msg: 'Novo dia: mapa limpo', nome: nomeDe(d), dev: String((d && d.dev) || ''), origem: 'painel', ids: []}];
    var js = JSON.stringify(N);
    salvarSistema(N, js);
    cacheSalvar(N, js);
    SpreadsheetApp.flush();
    zerarAparelhos();
    return {status: 'ok', msg: 'Novo dia iniciado', estado: publico(N)};
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================================================
// Chave do aparelho: sem login. O painel abre uma vez pelo link com ?k=CHAVE (está na aba "Painel");
// o botão "Conectar coletor" mostra o QR do coletor já com a chave. "Trocar chave" desconecta os aparelhos antigos.
// A chave fica nas Propriedades do script (CHAVE) e, para não gastar a cota diária de leitura, também no cache.
// ============================================================================================================
function chaveAtual() {
  var c = CacheService.getScriptCache(), k = c.get('chave');
  if (k) return k;
  k = PropertiesService.getScriptProperties().getProperty('CHAVE') || criarChave(false);
  if (k) c.put('chave', k, 21600);
  return k;
}

function chaveValida(k) { var atual = chaveAtual(); return !!(atual && k && String(k) === atual); }

/** Cria a chave na primeira vez (ou troca, se pedido) e escreve o link do painel na aba "Painel", a primeira da planilha. */
function criarChave(trocar) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return null;
  try {
    var props = PropertiesService.getScriptProperties(), k = props.getProperty('CHAVE');
    if (!k || trocar) {
      k = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
      props.setProperty('CHAVE', k);
      var ss = planilha(), sh = ss.getSheetByName('Painel');
      if (!sh) {
        sh = ss.insertSheet('Painel', 0);
        if (sh.getMaxColumns() > 1) sh.deleteColumns(2, sh.getMaxColumns() - 1);
        sh.setColumnWidth(1, 820);
      }
      sh.getRange(1, 1, 3, 1).setValues([['Link do painel (abra no computador do painel; não compartilhe):'], [SITE + '?k=' + k],
                                          ['Chave criada em ' + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm')]]);
      SpreadsheetApp.flush();
    }
    CacheService.getScriptCache().put('chave', k, 21600);
    return k;
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================================================
// Web: só JSON, nenhuma tela. GET para consultar; POST (text/plain, sem preflight) para gravar.
// ============================================================================================================
var LEITURAS = {estado: 1, rota: 1, gaiola: 1};
var ESCRITAS = {stage: 1, saida: 1, chegada: 1, desfazer: 1, novoDia: 1, trocarChave: 1, presenca: 1, renomear: 1, desligar: 1};

function doGet(e) {
  var p = (e && e.parameter) || {};
  var d = {raw: p.raw, dev: p.dev, nome: p.nome, origem: p.origem, tipo: p.tipo, modo: p.modo, vis: p.vis, fila: p.fila, nt: p.nt, pc: p.pc,
           desde: p.desde === undefined || p.desde === '' ? null : Number(p.desde)};
  return responder(atender(String(p.a || ''), p.k, d, 'GET'));
}

function doPost(e) {
  var corpo = lerJson((e && e.postData && e.postData.contents) || '', null);
  if (!corpo || typeof corpo !== 'object') return responder({status: 'erro', msg: 'Pedido ilegível.'});
  var d = corpo.dados && typeof corpo.dados === 'object' ? corpo.dados : {};
  if (corpo.uid) d.uid = String(corpo.uid).slice(0, 60);
  return responder(atender(String(corpo.a || ''), corpo.k, d, 'POST'));
}

function responder(r) { return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON); }

/** Porta única: confere a chave e chama o motor. */
function atender(acao, k, d, metodo) {
  d = d || {};
  try {
    var ok = chaveValida(k);
    if (!acao || acao === 'ping') return {status: 'ok', sistema: 'Volumoso', versao: VERSAO, chave: ok, agora: agora()};
    if (!LEITURAS[acao] && !ESCRITAS[acao]) return {status: 'erro', msg: 'Ação desconhecida: ' + acao};
    if (!ok) return {status: 'erro', motivo: 'chave', msg: 'Chave inválida. Conecte este aparelho pelo QR do painel.'};
    if (ESCRITAS[acao] && metodo !== 'POST') return {status: 'erro', msg: 'Para gravar, use POST.'};
    if (acao === 'presenca') return presenca(d);   // saiu da tela, fechou ou desconectou: não conta como consulta
    EU = null;
    var cheio = marcar(d);                         // já com MAX_APARELHOS conectados, um aparelho novo espera a vez; desconectado pelo painel fecha
    if (cheio) return cheio;
    var r = executar(acao, d);
    if (EU && r && typeof r === 'object') r.eu = EU;   // o nome que vale para este aparelho (o painel pode ter renomeado)
    return r;
  } catch (err) {
    return {status: 'erro', msg: 'Erro no Google: ' + (err && err.message ? err.message : err)};
  }
}

/** Cada ação do site, já com a chave conferida e o aparelho marcado. */
function executar(acao, d) {
  switch (acao) {
    case 'estado': {
      var v = CacheService.getScriptCache().get('v');
      var est = v !== null && d.desde != null && Number(v) === Number(d.desde) ? {seq: Number(v), igual: true} : publico(carregarLeitura());
      if (est.igual) { var aps = listaAparelhos(); est.devs = online(aps); est.aps = aps; est.pcs = computadores(); est.agora = agora(); }
      return est;
    }
    case 'rota': return motorRota(carregarLeitura(), d.raw);
    case 'gaiola': return motorGaiola(carregarLeitura(), d.raw);
    case 'stage': return escrever(function (S) { return motorStage(S, d); }, d);
    case 'saida': return escrever(function (S) { return motorSaida(S, d); }, d);
    case 'chegada': return escrever(function (S) { return motorChegada(S, d); }, d);
    case 'desfazer': return escrever(function (S) { return motorDesfazer(S, d); }, d);
    case 'novoDia': return novoDia(d);
    case 'renomear': case 'desligar': return d.origem === 'painel' ? aparelhoPeloPainel(acao, d) : {status: 'erro', msg: 'Só o painel faz isso.'};
    default: {
      var nova = criarChave(true);
      return nova ? {status: 'ok', msg: 'Chave trocada', chave: nova} : {status: 'erro', msg: 'Sistema ocupado. Tente de novo.'};
    }
  }
}
