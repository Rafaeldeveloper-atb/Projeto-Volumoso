// Vários coletores bipando ao mesmo tempo. Cada pedido roda numa execução separada (threads de verdade),
// e o lado do Google responde com atrasos aleatórios, para as execuções se misturarem como no Apps Script.
// O mesmo trabalho roda também SEM a trava: ali o teste tem de pegar a perda de bips (prova que ele enxerga o problema).
'use strict';
const path = require('path');
const {Worker, MessageChannel} = require('worker_threads');
const {criarGoogle, scriptLocal, pedidoGet, pedidoPost} = require('./gas/google');

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 400)); } };
const Z = (i, n) => `{"id":${i},"name":"${n}"}`;
const RUAS_B = [Z(778744, 'SR1-3-1-1'), Z(778752, 'SR1-3-1-3'), Z(778754, 'SR1-3-1-5'), Z(778756, 'SR1-3-1-7'), Z(778758, 'SR1-3-1-9'), Z(778760, 'SR1-3-1-11')];
const RUAS_A = [Z(778764, 'SR1-3-1-15'), Z(778766, 'SR1-3-1-17'), Z(778768, 'SR1-3-1-19'), Z(778770, 'SR1-3-1-21'), Z(778772, 'SR1-3-1-23'), Z(778774, 'SR1-3-1-25')];
const FILL_R = [8, 7, 6, 5, 4, 3, 2, 1, 0, 17, 16, 15, 14, 13, 12, 11, 10, 9];
const N = 6, BIPS = 15;

function sorteio(semente) {           // números aleatórios repetíveis (mulberry32)
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Um Google com N execuções simultâneas. */
function montar(opcoes) {
  const sorte = sorteio(opcoes.semente || 7);
  const google = criarGoogle(Object.assign({sorte}, opcoes));
  scriptLocal(google).doGet({parameter: {}});                 // cria a chave antes de abrir as execuções
  const chave = google.props.get('CHAVE');
  const execs = [];
  for (let i = 0; i < N; i++) {
    const sinal = new SharedArrayBuffer(4), vez = new Int32Array(sinal), {port1, port2} = new MessageChannel();
    const w = new Worker(path.join(__dirname, 'gas', 'execucao.js'), {workerData: {sinal, porta: port2, nome: 'e' + i}, transferList: [port2]});
    port1.on('message', ({quem, pedido}) => {
      setTimeout(() => google.executar(pedido, quem, res => { port1.postMessage(res); Atomics.store(vez, 0, 1); Atomics.notify(vez, 0); }), Math.floor(sorte() * 3));
    });
    const pendentes = new Map();
    let n = 0;
    w.on('message', ({id, r}) => { pendentes.get(id)(r); pendentes.delete(id); });
    execs.push({
      pedir: (metodo, pedido) => new Promise(res => { const id = ++n; pendentes.set(id, res); w.postMessage({id, metodo, pedido}); }),
      fechar: () => { port1.close(); return w.terminate(); },
    });
  }
  const api = (i, acao, d = {}) => {
    if (acao === 'estado') return execs[i].pedir('GET', pedidoGet(Object.assign({a: acao, k: chave}, d)));
    const {uid, ...dados} = d;
    return execs[i].pedir('POST', pedidoPost({a: acao, k: chave, uid, dados}));
  };
  return {google, api, fechar: () => Promise.all(execs.map(e => e.fechar()))};
}

/** Cada coletor i bipa as suas rotas na rua dele, uma atrás da outra; os N coletores ao mesmo tempo. */
function bipagem(T, ruas, letras, bips) {
  return Promise.all(ruas.map(async (zona, i) => {
    const rs = [];
    for (let b = 1; b <= bips; b++) rs.push(await T.api(i, 'stage', {raw: letras[i] + b, zona, dev: 'C' + i, nome: 'Coletor ' + i, uid: letras[i] + '-' + b}));
    return rs;
  })).then(x => x.flat());
}

/** Confere o estado guardado: planilha, cache e Sistema contam a mesma história. */
function conferir(T, titulo, esperadas) {
  const ctx = scriptLocal(T.google), S = ctx.lerSistema(), C = ctx.cacheLer();
  const vivas = S.cages.filter(c => c.st !== 'del');
  const lugares = vivas.filter(c => c.st === 'arm').map(c => [c.side, c.rua, c.area, c.pos].join('/'));
  const ids = S.cages.map(c => c.id);
  const ev = T.google.valores('Eventos').slice(1).map(l => l[0]);
  return {
    gaiolas: vivas.length, esperadas, seq: S.seq,
    idsUnicos: new Set(ids).size === ids.length && Math.max(...ids) === ids.length,
    lugaresUnicos: new Set(lugares).size === lugares.length,
    eventosPlanilha: ev.length, eventosUnicos: new Set(ev).size === ev.length,
    linhasGaiolas: T.google.valores('Gaiolas').length - 1,
    cacheIgual: !C || JSON.stringify(C) === JSON.stringify(S),
    titulo,
  };
}

(async () => {
  const t0 = Date.now();
  // ---------- 1) seis coletores bipando ao mesmo tempo ----------
  const T = montar({semente: 11});
  const letras = ['VA', 'VB', 'VC', 'VD', 'VE', 'VF'];
  let rs = await bipagem(T, RUAS_B, letras, BIPS);
  chk('todos os bips aceitos', rs.every(r => r.status === 'ok' && r.regra === 'R2'), rs.filter(r => r.status !== 'ok' || r.regra !== 'R2').slice(0, 3));
  chk('cada bip com o seu número de evento', new Set(rs.map(r => r.evento)).size === N * BIPS, rs.map(r => r.evento));
  let c = conferir(T, 'simultâneo', N * BIPS);
  chk('nenhuma gaiola perdida', c.gaiolas === N * BIPS && c.seq === N * BIPS, c);
  chk('ids sem repetição', c.idsUnicos, c);
  chk('duas gaiolas nunca no mesmo lugar', c.lugaresUnicos, c);
  chk('aba Eventos completa e sem repetição', c.eventosPlanilha === N * BIPS && c.eventosUnicos, c);
  chk('aba Gaiolas completa', c.linhasGaiolas === N * BIPS, c);
  chk('cache igual à planilha', c.cacheIgual, c);
  const S1 = scriptLocal(T.google).lerSistema();
  chk('cada rua encheu na ordem certa', RUAS_B.every((z, i) => S1.cages.filter(g => g.rua === i + 1 && g.side === 'B').map(g => g.pos).join() === FILL_R.slice(0, BIPS).join()), null);
  chk('a trava fez execuções esperarem a vez', T.google.cont.esperasTrava > 10, T.google.cont.esperasTrava);

  // ---------- 2) o mesmo bip chegando seis vezes ao mesmo tempo (fila do coletor + rede instável) ----------
  rs = await Promise.all(RUAS_B.map((z, i) => T.api(i, 'stage', {raw: 'VZ1', zona: RUAS_B[0], dev: 'C0', uid: 'mesmo-bip'})));
  chk('mesmo bip: uma gaiola só', scriptLocal(T.google).lerSistema().cages.filter(g => g.r[0] === 'VZ1').length === 1, null);
  chk('mesmo bip: os outros cinco são reenvio', rs.filter(r => r.repetido).length === N - 1 && rs.every(r => r.status === 'ok' && r.evento === rs[0].evento), rs);

  // ---------- 3) saídas gravando enquanto painel e coletores consultam ----------
  const leitores = [3, 4, 5].map(async i => {
    let ult = -1, recuou = false, erros = 0;
    for (let k = 0; k < 25; k++) {
      const r = await T.api(i, 'estado', {desde: ult, dev: 'L' + i, origem: i === 3 ? 'painel' : 'coletor'});
      if (r.status === 'erro') erros++;
      if (r.seq < ult) recuou = true;
      ult = r.seq;
    }
    return {recuou, erros};
  });
  const saidas = [0, 1, 2].map(async i => {
    const out = [];
    for (let b = 1; b <= 8; b++) out.push(await T.api(i, 'saida', {raw: letras[i] + b, dev: 'C' + i, uid: 's' + i + '-' + b, comEstado: true}));
    return out;
  });
  const [ls, ss] = await Promise.all([Promise.all(leitores), Promise.all(saidas)]);
  chk('consultas sem erro durante as gravações', ls.every(l => l.erros === 0), ls);
  chk('o painel nunca volta no tempo', ls.every(l => !l.recuou), ls);
  chk('saídas aceitas', ss.flat().every(r => r.status === 'ok' && r.estado && r.estado.cages), ss.flat().filter(r => r.status !== 'ok').slice(0, 2));
  const S3 = scriptLocal(T.google).lerSistema();
  chk('saídas gravadas', S3.cages.filter(g => g.st === 'cam').length === 24, S3.cages.filter(g => g.st === 'cam').length);

  // ---------- 4) o cache do Google perdendo itens no meio do caminho ----------
  T.google.opcoes.despejo = 0.05;
  rs = await bipagem(T, RUAS_A, ['VM', 'VN', 'VP', 'VQ', 'VR', 'VS'], 10);
  T.google.opcoes.despejo = 0;
  chk('com o cache falhando, todos os bips aceitos', rs.every(r => r.status === 'ok'), rs.filter(r => r.status !== 'ok').slice(0, 3));
  c = conferir(T, 'cache falhando', N * BIPS + 1 + N * 10);
  chk('com o cache falhando, nada perdido', c.gaiolas === c.esperadas && c.idsUnicos && c.lugaresUnicos && c.eventosUnicos, c);
  chk('o cache falhou de verdade', T.google.cont.despejos > 5, T.google.cont.despejos);
  chk('cache igual à planilha no fim', c.cacheIgual, c);
  await T.fechar();

  // ---------- controle: o mesmo trabalho sem a trava tem de dar errado ----------
  const X = montar({semente: 11, semTrava: true});
  await bipagem(X, RUAS_B, letras, BIPS);
  const cx = conferir(X, 'sem trava', N * BIPS);
  const quebrou = cx.gaiolas < N * BIPS || !cx.idsUnicos || !cx.lugaresUnicos;
  chk('sem a trava o teste pega a perda (prova que o teste enxerga)', quebrou, cx);
  await X.fechar();

  console.log(`   sem trava: ficaram ${cx.gaiolas} de ${N * BIPS} gaiolas · com trava: ${N * BIPS} de ${N * BIPS} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log(falhas ? `concorrência: FALHAS: ${falhas}` : 'concorrência: tudo certo', '· verificações ok:', ok);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
