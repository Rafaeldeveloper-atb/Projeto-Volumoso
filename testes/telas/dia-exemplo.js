// Dias prontos, no formato da resposta da planilha ("estado" em servidor/Codigo.gs), para mandar ao Galpão 4D pela ponte: V3.ponte.estado(dia).
//   const {comeco, stage, expedicao, cheio, varias} = require('./dia-exemplo');
//   comeco()      nada bipado ainda
//   stage()       o meio do stage: ruas pela metade, uma ilhota, sombras e uma gaiola fora do lugar
//   expedicao()   ruas cheias e uma parte já fora: a caminho, e nas vagas
//   cheio()       um lugar de cada: todas as fileiras, ilhotas e sombras, e duas sombras além do desenho
//   varias()      ruas com mais de uma letra (de uma a seis), e a rua 6 do Lado A vazia
// Cada chamada devolve um dia novo, que o teste pode mexer. stagear(dia, …), sair(dia, …), chegar(dia, …) e desfazer(dia, …) são bips.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const G = (() => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'planta', 'geo.js'), 'utf8'), {window: w}); return w.GEO; })();
const LETRA = {B: ['VF', 'VG', 'VS', 'VU', 'VW', 'VD', 'VT'], A: ['VC', 'VJ', 'VK', 'VL', 'VM', 'VN', 'VP']}, LADOS = ['B', 'A'], RUAS = [1, 2, 3, 4, 5, 6, 7];
const DA_ESTEIRA = [8, 7, 6, 5, 4, 3, 2, 1, 0, 17, 16, 15, 14, 13, 12, 11, 10, 9], INICIO = 1798040000000;      // a ordem em que o sistema enche a fileira; a hora em que o dia começou
const QUEM = {dev: 'coletor-1', nome: 'Coletor 1', origem: 'coletor'};

const comeco = () => ({seq: 1, dia: '2026-12-23', ini: INICIO, agora: INICIO + 6e4, cages: [], ev: []});
function evento(d, tipo, c, quem) { d.seq++; d.agora += 2000; c.seq = d.seq; d.ev.push(Object.assign({seq: d.seq, t: d.agora, tipo, msg: '', detalhe: '', regra: '', ids: [c.id], rotas: c.r, onde: '', desfeito: false}, QUEM, quem)); if (d.ev.length > 30) d.ev.shift(); return c; }
/** Um bip de stage: a gaiola entra num lugar. */
function stagear(d, side, rua, area, pos, rota, quem) { const c = {id: d.cages.length + 1, r: [].concat(rota), side, rua, area, pos, st: 'arm', t: d.agora, ts: 0, tc: 0, seq: 0, conf: 'ok', ns: QUEM.nome, nsa: '', nc: '', g: 'G-' + (d.cages.length + 1), vg: 0}; d.cages.push(c); return evento(d, 'stage', c, quem); }
/** Um bip de saída, de chegada ou um desfazer, na gaiola c do dia. */
const sair = (d, c, quem) => { Object.assign(c, {st: 'cam', ts: d.agora}); return evento(d, 'saida', c, quem); };
const chegar = (d, c, vaga, quem) => { Object.assign(c, {st: 'ok', tc: d.agora, vg: vaga}); return evento(d, 'chegada', c, quem); };
function desfazer(d, c, quem) { const e = d.ev.filter(e => e.ids[0] === c.id && !e.desfeito).pop(); if (e) e.desfeito = true; if (c.st === 'arm') d.cages.splice(d.cages.indexOf(c), 1); else c.st = c.st === 'ok' && c.ts ? 'cam' : 'arm'; return evento(d, 'desfazer', c, quem); }

const rotaDe = (side, rua, i) => LETRA[side][rua - 1] + (i % 9 + 1), cheias = side => G[side].reduce((n, u) => Math.max(n, u.sslots.length), 0);      // a planta tem as sombras completas numa rua cheia do lado
function stage() {
  const d = comeco(); for (const side of LADOS) for (const rua of RUAS.slice(0, 5)) DA_ESTEIRA.slice(0, 4 + rua * 2).forEach((pos, i) => stagear(d, side, rua, 'r', pos, rotaDe(side, rua, i)));
  stagear(d, 'B', 1, 'i', 4, 'VF1'); stagear(d, 'B', 2, 's', 0, 'VG1'); stagear(d, 'A', 3, 's', 1, 'VK2'); stagear(d, 'A', 4, 'r', 17, 'VF9'); stagear(d, 'B', 5, 'r', 9, ['VW1', 'VW2']); return d;
}
function ruasCheias() { const d = comeco(); for (const side of LADOS) for (const rua of RUAS) DA_ESTEIRA.forEach((pos, i) => stagear(d, side, rua, 'r', pos, rotaDe(side, rua, i))); return d; }
function expedicao() { const d = ruasCheias(); d.cages.filter(c => c.pos % 9 < 2 && c.rua < 5).forEach((c, i) => { sair(d, c); if (i % 3) chegar(d, c, 1 + i % 64); }); return d; }
function cheio() {
  const d = ruasCheias(); for (const side of LADOS) for (const rua of RUAS) { for (let k = 0; k < 5; k++) stagear(d, side, rua, 'i', k, rotaDe(side, rua, k)); for (let k = 0; k < cheias(side); k++) stagear(d, side, rua, 's', k, rotaDe(side, rua, k)); }
  stagear(d, 'B', 3, 's', 4, 'VS1'); stagear(d, 'A', 1, 's', 5, 'VC1'); return d;
}
const JUNTAS = {B: [['VF'], ['VG', 'VH'], ['VP', 'VQ', 'VS'], ['H', 'L'], ['VW'], ['H', 'L', 'VD', 'VX'], ['VT']], A: [['VC'], ['H', 'L', 'VJ'], ['VK'], ['VL', 'VM'], ['H', 'L', 'VB', 'VR', 'VY', 'VZ'], [], ['VP', 'VQ', 'VU']]};
function varias() { const d = comeco(); for (const side of LADOS) JUNTAS[side].forEach((l, i) => { if (l.length) for (let k = 0; k < 18; k++) stagear(d, side, i + 1, 'r', k, l[k % l.length] + (k % 9 + 1)); }); return d; }
module.exports = {G, LETRA, JUNTAS, comeco, stage, expedicao, cheio, varias, stagear, sair, chegar, desfazer};
