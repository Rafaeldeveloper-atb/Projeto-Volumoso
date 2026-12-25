// Painel · estado do dia (vem da planilha: ver aovivo.js) e as contas em cima dele: rotas, ruas, XPT e diagnóstico.
'use strict';
// gaiola: {id, r:[rotas], side, rua, area: 'r' fileira | 'i' ilhota | 's' sombra, pos, st: 'arm' no stage | 'cam' a caminho da vaga | 'ok' chegou,
//          t, ts (saída), tc (chegada), seq, conf, ns, nsa, nc (quem bipou), g (QR da gaiola), vg (vaga da chegada)}
let S = null;
const lbl = c => rotulo(c.r);                                      // gaiola mista: VX6·7·8
const familia = code => code.replace(/\d+$/, '');                  // a letra da rota: VC5 → VC
const AORD = {r: 0, x: 0, i: 1, s: 2};
const ordCage = (a, b) => AORD[a.area] - AORD[b.area] || a.seq - b.seq;
function routes() {
  const m = new Map(), get = code => { let R = m.get(code); if (!R) m.set(code, R = {code, arm: [], cam: [], exp: 0, last: 0, ls: null, vagas: [], naVaga: new Map()}); return R; };      // naVaga: vaga → quantas chegaram nela (0: chegada sem vaga)
  for (const c of S.cages) if (c.st === 'arm') for (const code of c.r) get(code).arm.push(c);
  for (const c of S.cages) if (c.st === 'cam') for (const code of c.r) get(code).cam.push(c);
  for (const e of S.expLog) { const R = get(e.code); R.exp++; R.naVaga.set(e.vg, (R.naVaga.get(e.vg) || 0) + 1); if (e.vg && R.vagas.indexOf(e.vg) < 0) R.vagas.push(e.vg); if (e.t >= R.last) { R.last = e.t; R.ls = e; } }
  for (const R of m.values()) {
    R.arm.sort(ordCage); R.N = R.arm.length;
    const ref = R.arm[0] || R.cam[0] || R.ls; R.side = ref.side; R.rua = ref.rua;
    R.som = R.arm.filter(c => c.area === 's'); R.inRua = R.arm.filter(c => c.area !== 's');
  }
  return m;
}
const nOf = (R, c) => R.arm.indexOf(c) + 1;
/** "na vaga", "na vaga 58" ou "nas vagas 58, 60": a vaga só aparece quando a chegada foi pelo QR da gaiola. */
const naVaga = R => { const v = R.vagas.slice().sort((a, b) => a - b); return v.length > 1 ? `nas vagas ${v.join(', ')}` : v.length ? `na vaga ${v[0]}` : 'na vaga'; };
/** Para onde a rota vai, quando já se sabe (a vaga onde ela chegou hoje): " da vaga 20", " das vagas 20 e 21". Vazio enquanto não se sabe. */
const eVagas = R => { const v = R.vagas.slice().sort((a, b) => a - b); return v.length > 1 ? `vagas ${v.slice(0, -1).join(', ')} e ${v[v.length - 1]}` : v.length ? `vaga ${v[0]}` : ''; };
const daVaga = R => R.vagas.length ? ` ${R.vagas.length > 1 ? 'das' : 'da'} ${eVagas(R)}` : '';
const paraVaga = R => R.vagas.length ? ` para ${R.vagas.length > 1 ? 'as' : 'a'} ${eVagas(R)}` : '';
const whereOf = c => c.rua === 0 ? `XPT · ${SIDE[c.side]}` : `${{r: 'Rua', i: 'Ilhota da rua', s: 'Sombra da rua'}[c.area]} ${c.rua} · ${SIDE[c.side]}`;
/** De onde a gaiola saiu: "da Rua 3 · Lado A", "da Sombra da rua 3 · Lado A", "do XPT · Lado B". */
const daOnde = c => (c.rua === 0 ? 'do ' : 'da ') + whereOf(c);
function ruaInfo(side, r) {
  const g = G[side][r - 1], cells = Array.from({length: 18}, () => []), ilh = Array.from({length: 5}, () => []), som = [];
  for (const c of S.cages) if (c.st === 'arm' && c.side === side && c.rua === r) (c.area === 'r' ? cells[c.pos] : c.area === 'i' ? ilh[c.pos] : som).push(c);
  som.sort((a, b) => a.pos - b.pos || a.seq - b.seq);
  const all = [...cells.flat(), ...ilh.flat(), ...som], codes = [...new Set(all.flatMap(c => c.r))].sort(byCode);
  return {g, cells, ilh, som, all, codes, color: Object.fromEntries(codes.map((c, i) => [c, PAL[i % PAL.length]])),
    nR: cells.flat().length, nI: ilh.flat().length, nS: som.length};
}
function xptInfo(side) {
  const cells = Array.from({length: 40}, () => []);
  for (const c of S.cages) if (c.st === 'arm' && c.side === side && c.rua === 0) cells[c.pos].push(c);
  const all = cells.flat(), codes = [...new Set(all.flatMap(c => c.r))].sort(byCode);
  return {cells, all, codes, color: Object.fromEntries(codes.map((c, i) => [c, PAL[i % PAL.length]])), cap: XPOS[side].length};
}
function sideStats(sd) { let arm = 0, som = 0, free = 0; for (let r = 1; r <= 7; r++) { const I = ruaInfo(sd, r); arm += I.all.length; som += I.nS; free += 18 - I.cells.filter(x => x.length).length; } return {arm, som, free}; }
function diag(I) {
  const cnt = new Map(); for (const c of I.all) for (const code of c.r) cnt.set(code, (cnt.get(code) || 0) + 1);
  const rep = [...cnt].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || byCode(a[0], b[0]));
  const fil = new Set(I.cells.flat().flatMap(c => c.r));
  const noFil = rep.filter(([code]) => !fil.has(code));
  return {rep, noFil, mix: I.all.filter(c => c.r.length > 1), over: I.som.length - I.g.sslots.length};
}

/** Progresso da rota no dia: quantas gaiolas tem, quantas chegaram na vaga e quantas faltam chegar. */
const progressoDe = R => { const total = R.N + R.cam.length + R.exp; return {total, chegaram: R.exp, faltam: total - R.exp}; };
// "Faltam N" pisca em amarelo, mais devagar quando falta pouco. O atraso negativo mantém tudo no mesmo compasso a cada redesenho.
const RITMO = {3: 900, 2: 1200, 1: 1800};
const piscar = faltam => { const k = Math.min(3, faltam); return faltam > 0 ? {c: ` pisca f${k}`, s: `--pd:-${Date.now() % RITMO[k]}ms`} : {c: '', s: ''}; };
const gaiolasTxt = n => `${n} ${n === 1 ? 'gaiola' : 'gaiolas'}`;
/** Todas as gaiolas do volumoso da rota chegaram: "As gaiolas VS1 do volumoso estão na vaga 3." */
const gaiolasProntas = (code, total, vagas) => { const t = textoProntas(code, total, vagas); return t[0].toUpperCase() + t.slice(1) + '.'; };

/** Gaiolas fora do lugar: stageadas numa rua (com a confirmação do alerta) quando a mesma rota, ou a mesma letra, já estava
 *  em outra rua. id → {texto, casa}: a casa é a primeira gaiola stageada da rota ou da letra. O XPT fica de fora. */
function foraDoLugar() {
  const arm = S.cages.filter(c => c.st === 'arm' && c.side && c.rua > 0).sort((a, b) => a.seq - b.seq);
  const casaR = new Map(), casaL = new Map(), fora = new Map(), rua = c => c.side + c.rua, onde = c => `Rua ${c.rua} · ${SIDE[c.side]}`;
  for (const c of arm) for (const r of c.r) { if (!casaR.has(r)) casaR.set(r, c); if (!casaL.has(familia(r))) casaL.set(familia(r), c); }
  for (const c of arm) {
    const r = c.r.find(x => rua(casaR.get(x)) !== rua(c));
    if (r) { fora.set(c.id, {texto: `A ${r} já está na ${onde(casaR.get(r))}`, casa: casaR.get(r)}); continue; }
    const L = c.r.map(familia).find(x => rua(casaL.get(x)) !== rua(c));
    if (L) fora.set(c.id, {texto: `A letra ${L} está na ${onde(casaL.get(L))}`, casa: casaL.get(L)});
  }
  return fora;
}
