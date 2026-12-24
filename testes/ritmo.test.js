// O ritmo do galpão 4D (galpao/js/fluidez.js) em telas que se renovam de 30 a 144 vezes por segundo, com e sem o relógio da placa de vídeo.
// Não abre navegador: o arquivo de verdade roda num relógio de faz de conta, com uma placa que demora o que mandam. node ritmo.test.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(path.join(__dirname, '..', 'galpao', 'js', 'fluidez.js'), 'utf8');
let ok = 0, falhas = 0; const chk = (nome, certo, extra) => { if (certo) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(extra)); } };
const nada = () => {}, vazio = new Proxy({}, {get: () => function () { return new Proxy(nada, {get: (o, k) => (k === 'set' || k === 'add' ? nada : 0)}); }});

/** Um minuto e meio com a câmera andando. custo(nível, nitidez, segundo): quantos ms a placa leva em cada quadro. volta: a câmera está no passeio, e cada volta dura isso. partes: [início, fim, se é calma] de cada parte da volta. guarda: o que o aparelho lembra de uma vez para a outra. anda e age: em que segundos a câmera anda e em que segundos só um detalhe se mexe. A cada tique ela só volta quando acabou o quadro anterior. */
async function andar({hz, custo, relogio, seg = 90, painel = false, volta = 0, guarda, partes, anda = () => true, age}) {
  let t = 1000, ini = 0, raf = [], gasto = 0; const tique = 1000 / hz, R = {TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2};
  const gl = {RENDERER: 9, QUERY_RESULT: 5, QUERY_RESULT_AVAILABLE: 6, getExtension: n => (relogio && n === 'EXT_disjoint_timer_query_webgl2' ? R : null), getParameter: k => (k === 2 ? false : 'Placa'), createQuery: () => ({}), beginQuery(_, q) { gl.q = q; }, endQuery() { gl.q.v = gasto * 1e6; }, getQueryParameter: (q, k) => (k === 6 ? true : q.v), isContextLost: () => false};
  const caiu = [], V3 = {cfg: {painel}, ponte: {caiu: m => caiu.push([m, Math.round((t - ini) / 1000)])}, imagem: {esc: 1}, sol: {shadow: {radius: 0}}, cam: {position: {x: 0, y: 0, z: 0}, quaternion: {x: 0, y: 0, z: 0, w: 1}, fov: 40}, cenas: {ocupado: () => false}, areaLivre: () => ({}), cena: {traverse: nada}, regioes: []};
  const mundo = {window: {V3}, THREE: vazio, performance: {now: () => t}, document: {hidden: false, addEventListener: nada, createElement: () => ({getContext: () => null})}, location: {search: ''}, sessionStorage: {getItem: () => null, setItem: nada}, URLSearchParams, matchMedia: () => ({matches: false}), innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1, addEventListener: nada, requestAnimationFrame: f => raf.push(f), setTimeout: nada, clearTimeout: nada, console,
    localStorage: {getItem: k => (guarda && k === 'galpao4d.volta' ? guarda.volta || null : JSON.stringify({prova: 1, placa: 'Placa', nivel: 3, forca: 10, mexendo: 1, parado: 1})), setItem: (k, v) => { if (guarda && k === 'galpao4d.volta') guarda.volta = v; }}};
  vm.runInContext(src, vm.createContext(mundo)); const F = V3.fluidez, ren = {getContext: () => gl, getRenderTarget: () => null, capabilities: {isWebGL2: true}, domElement: {addEventListener: nada}}; F.iniciar(ren); F.montado();
  const medindo = F.aquecer(ren, {}, {}); for (let i = 0; i < 40 && raf.length; i++) { t += tique; for (const f of raf.splice(0)) f(t); } await medindo;
  let antes = t, livre = t, menor = 1; const fim = t + seg * 1000, l = [], quadros = []; ini = t;
  while (t < fim) {
    do t += tique; while (t < livre - 0.01); if (anda((t - ini) / 1000)) V3.cam.position.x += 0.01; if (age && age((t - ini) / 1000)) F.agir(0.2); if (!F.vez(t)) continue; const dt = (t - antes) / 1000; antes = t; const s = (t - ini) / 1000; F.passar(t, dt, volta ? () => F.passeio(s, volta, partes) : nada, () => { gasto = custo(F.nivel, V3.imagem.esc, s); }); livre = t + gasto; quadros.push([s, dt * 1000, F.nitidez]); menor = Math.min(menor, F.nitidez); if (t > fim - 10000) l.push(dt * 1000);
  }
  return {nivel: F.nivel, nitidez: +F.nitidez.toFixed(2), menor: +menor.toFixed(2), fps: +(l.length / l.reduce((a, b) => a + b, 0) * 1000).toFixed(1), pior: +Math.max(...l).toFixed(1), seg: (t - ini) / 1000, caiu, quadros: volta || age ? quadros : undefined};
}
(async () => {
  const pesa = f => (n, e) => f * [0.35, 0.5, 0.8, 1][n] * (0.25 + 0.75 * e * e);
  for (const relogio of [true, false]) for (const hz of [30, 60, 75, 90, 120, 144]) {
    const nome = `${hz} Hz, ${relogio ? 'com' : 'sem'} o relógio da placa`, leve = await andar({hz, relogio, custo: pesa(5)}), pesada = await andar({hz, relogio, custo: pesa(26)});
    chk(`${nome}: placa folgada fica no nível cheio, com a nitidez inteira`, leve.nivel === 3 && leve.menor === 1 && leve.fps >= Math.min(hz, 60) - 0.5, leve);
    chk(`${nome}: placa pesada perde nitidez até correr solta`, pesada.nitidez >= 0.6 && pesada.fps >= Math.min(hz, 44) && pesada.pior < 34, pesada);
  }
  // sem o relógio da placa, uma placa que aguenta 0,9 de nitidez e engasga com 1: tenta, volta exatamente ao que era e não insiste
  const beira = await andar({hz: 60, relogio: false, custo: (n, e) => (e > 0.97 ? 20 : 12), seg: 120}); chk('uma tentativa que não dá certo volta ao que era, sem borrar a imagem', beira.menor >= 0.7 && beira.nitidez >= 0.8 && beira.fps > 59, beira);
  // o aparelho que não dá conta nem na imagem mais simples: no painel, a planta de reserva entra. Devagar, mas andando, ele fica
  for (const relogio of [true, false]) {
    const nome = relogio ? 'com o relógio da placa' : 'sem o relógio da placa', sem = await andar({hz: 60, relogio, painel: true, custo: () => 420}), quase = await andar({hz: 60, relogio, painel: true, custo: () => 150}), pesada = await andar({hz: 60, relogio, painel: true, custo: pesa(160)}), fora = await andar({hz: 60, relogio, custo: () => 420});
    chk(`${nome}: menos de 5 quadros por segundo, já no nível mínimo: a reserva entra em menos de 40 s`, sem.caiu.length && sem.caiu[0][0] === 'pesado' && sem.caiu[0][1] >= 29 && sem.caiu[0][1] < 40 && sem.nivel === 0, sem);
    chk(`${nome}: a 6 quadros por segundo o galpão continua`, !quase.caiu.length && quase.nivel === 0, quase); chk(`${nome}: placa fraca desce de nível e corre, sem cair`, !pesada.caiu.length && pesada.fps > 28, pesada); chk(`${nome}: na página do galpão não há reserva`, !fora.caiu.length, fora);
    const preso = await andar({hz: 60, relogio, painel: true, custo: () => 3600}), dormiu = await andar({hz: 60, relogio, painel: true, custo: (n, e, s) => (s > 20 && s < 20.1 ? 60000 : 5)}); chk(`${nome}: mais de 3 segundos em cada quadro: a reserva entra no quarto`, preso.caiu.length && preso.caiu[0][0] === 'pesado' && preso.caiu[0][1] <= 24, preso.caiu); chk(`${nome}: um quadro só de um minuto, o computador que dormiu, não derruba nada`, !dormiu.caiu.length && dormiu.nivel === 3, dormiu);
  }
  // ---------- só um detalhe se mexe (quem bipou faz o gesto), com a câmera parada: a imagem inteira não perde nitidez por causa dele ----------
  for (const relogio of [true, false]) {
    const nome = relogio ? 'com o relógio da placa' : 'sem o relógio da placa', cena = {relogio, hz: 60, seg: 110, anda: s => s < 50, age: s => s >= 95}, parte = (r, a, b) => { const l = r.quadros.filter(q => q[0] >= a && q[0] < b); return {fps: Math.round(l.length / (b - a)), menor: +Math.min(...l.map(q => q[2])).toFixed(2), maior: +Math.max(...l.map(q => q[2])).toFixed(2)}; };
    const justa = await andar(Object.assign({custo: (n, e) => 24 * (0.25 + 0.75 * e * e) * [0.35, 0.5, 0.8, 1][n]}, cena)), folgada = await andar(Object.assign({custo: pesa(5)}, cena)), a = parte(justa, 40, 50), p = parte(justa, 85, 95), d = parte(justa, 95.2, 110), f = parte(folgada, 95.2, 110);
    chk(`detalhe, ${nome}: na placa que só chega a 60 baixando a nitidez, a imagem fica como estava, a 30`, a.menor < p.maior - 0.06 && d.menor >= p.menor - 0.02 && d.fps >= 28 && d.fps <= 32, {andando: a, parada: p, detalhe: d, nivel: justa.nivel}); chk(`detalhe, ${nome}: na placa folgada, 60, com a imagem inteira`, f.fps >= 58 && f.menor === 1, f);
  }
  // ---------- o passeio: a primeira volta ensina o que pesa; nas outras, a nitidez já chega ajustada ----------
  // Uma volta de 25 s, com dois pedaços que não cabem num quadro com a imagem inteira: dos 6 aos 8 s e dos 15 aos 18 s.
  const setores = pesado => (n, e, s) => (s % 25 >= 6 && s % 25 < 8 ? pesado : s % 25 >= 15 && s % 25 < 18 ? pesado * 0.9 : 8) * [0.35, 0.5, 0.8, 1][n] * (0.3 + 0.7 * e * e), VOLTAS = 6;
  for (const relogio of [true, false]) {
    const nome = relogio ? 'com o relógio da placa' : 'sem o relógio da placa', dar = custo => andar({hz: 60, relogio, volta: 25, seg: 25 * VOLTAS, custo}), atrasos = r => Array.from({length: VOLTAS}, (_, i) => r.quadros.filter(q => q[0] >= i * 25 && q[0] < (i + 1) * 25 && q[1] > 21).length);
    const r = await dar(setores(19)), a = atrasos(r), ultima = r.quadros.filter(q => q[0] >= (VOLTAS - 1) * 25), leve = Math.min(...ultima.filter(q => q[0] % 25 >= 9.5 && q[0] % 25 < 13.5).map(q => q[2])), dentro = Math.max(...ultima.filter(q => q[0] % 25 >= 6 && q[0] % 25 < 8).map(q => q[2])), antes = ultima.find(q => q[0] % 25 >= 5.9)[2];
    chk(`passeio, ${nome}: a primeira volta perde poucos quadros, e a última quase nenhum`, a[0] > 1 && a[0] < 40 && a[VOLTAS - 1] <= (relogio ? 1 : 8), a); chk(`passeio, ${nome}: a nitidez já baixou quando a câmera chega ao pedaço pesado, e só ali`, r.nivel === 3 && antes < 0.95 && dentro < 0.95 && leve > 0.97, [r.nivel, antes, dentro, leve]);
    const p = await dar(setores(60)), b = atrasos(p); chk(`passeio, ${nome}: pesado demais até na menor nitidez, desce de nível e para de atrasar`, p.nivel < 3 && b[VOLTAS - 1] <= 12 && b[VOLTAS - 1] < b[0] / 4, [p.nivel, b]);
    const guarda = {}, abre = () => andar({hz: 60, relogio, volta: 25, seg: 76, custo: setores(19), guarda}), g1 = atrasos(await abre()), g2 = atrasos(await abre()); chk(`passeio, ${nome}: da outra vez que abre, já sabe o que pesa desde a primeira volta`, g2[0] <= 3 && g2[0] < g1[0], [g1.slice(0, 3), g2.slice(0, 3)]);
    guarda.volta = JSON.stringify({onde: JSON.parse(guarda.volta).onde, aguenta: Array(50).fill(null)}); const z = await abre(); chk(`passeio, ${nome}: lembrança estragada não vale`, z.nivel === 3 && z.menor >= 0.75, [z.nivel, z.menor]);
    // as partes como as do passeio de verdade: 1,6 s calma, 0,9 s de corrida. Na calma a nitidez fica parada, para a imagem não tremer; muda só na corrida
    const partes = Array.from({length: 10}, (_, i) => [[i * 2.5, i * 2.5 + 1.6, true, [[0, 5, 0]]], [i * 2.5 + 1.6, i * 2.5 + 2.5, false, [[0, 5, 0]]]]).flat(), c = await andar({hz: 60, relogio, volta: 25, seg: 25 * VOLTAS, custo: setores(19), partes}), ac = atrasos(c), mexe = v => partes.filter(p => p[2]).filter(([de, ate]) => { const l = c.quadros.filter(q => q[0] >= v * 25 + de + 0.02 && q[0] < v * 25 + ate - 0.02).map(q => q[2]); return Math.max(...l) - Math.min(...l) > 0.001; }).length;
    chk(`passeio, ${nome}: nas partes calmas a nitidez não se mexe, e os quadros continuam em dia`, mexe(1) + mexe(2) + mexe(3) + mexe(4) + mexe(5) === 0 && c.menor < 0.95 && ac[VOLTAS - 1] <= (relogio ? 1 : 8) && c.nivel === 3, [[0, 1, 2, 3, 4, 5].map(mexe), ac, c.menor, c.nivel]);
    const f = await dar(() => 5); chk(`passeio, ${nome}: placa folgada, imagem inteira a volta toda`, f.nivel === 3 && f.menor === 1 && Math.max(...atrasos(f)) === 0, [f.nivel, f.menor]);
  }
  console.log(falhas ? `ritmo: FALHAS: ${falhas}` : 'ritmo: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})();
