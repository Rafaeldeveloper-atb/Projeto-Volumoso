// O ritmo do galpão 4D (galpao/js/fluidez.js) em telas que se renovam de 30 a 144 vezes por segundo, com e sem o relógio da placa de vídeo.
// Não abre navegador: o arquivo de verdade roda num relógio de faz de conta, com uma placa que demora o que mandam. node ritmo.test.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(path.join(__dirname, '..', 'galpao', 'js', 'fluidez.js'), 'utf8');
let ok = 0, falhas = 0; const chk = (nome, certo, extra) => { if (certo) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(extra)); } };
const nada = () => {}, vazio = new Proxy({}, {get: () => function () { return new Proxy(nada, {get: (o, k) => (k === 'set' || k === 'add' ? nada : 0)}); }});

/** Um minuto e meio com a câmera andando. custo(nível, nitidez): quantos ms a placa leva em cada quadro. A cada tique ela só volta quando acabou o quadro anterior. */
async function andar({hz, custo, relogio, seg = 90, painel = false}) {
  let t = 1000, ini = 0, raf = [], gasto = 0; const tique = 1000 / hz, R = {TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2};
  const gl = {RENDERER: 9, QUERY_RESULT: 5, QUERY_RESULT_AVAILABLE: 6, getExtension: n => (relogio && n === 'EXT_disjoint_timer_query_webgl2' ? R : null), getParameter: k => (k === 2 ? false : 'Placa'), createQuery: () => ({}), beginQuery(_, q) { gl.q = q; }, endQuery() { gl.q.v = gasto * 1e6; }, getQueryParameter: (q, k) => (k === 6 ? true : q.v), isContextLost: () => false};
  const caiu = [], V3 = {cfg: {painel}, ponte: {caiu: m => caiu.push([m, Math.round((t - ini) / 1000)])}, imagem: {esc: 1}, sol: {shadow: {radius: 0}}, cam: {position: {x: 0, y: 0, z: 0}, quaternion: {x: 0, y: 0, z: 0, w: 1}, fov: 40}, cenas: {ocupado: () => false}, areaLivre: () => ({}), cena: {traverse: nada}, regioes: []};
  const mundo = {window: {V3}, THREE: vazio, performance: {now: () => t}, document: {hidden: false, addEventListener: nada, createElement: () => ({getContext: () => null})}, location: {search: ''}, sessionStorage: {getItem: () => null, setItem: nada}, URLSearchParams, matchMedia: () => ({matches: false}), innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1, addEventListener: nada, requestAnimationFrame: f => raf.push(f), setTimeout: nada, clearTimeout: nada, console,
    localStorage: {getItem: () => JSON.stringify({prova: 1, placa: 'Placa', nivel: 3, forca: 10, mexendo: 1, parado: 1}), setItem: nada}};
  vm.runInContext(src, vm.createContext(mundo)); const F = V3.fluidez, ren = {getContext: () => gl, getRenderTarget: () => null, capabilities: {isWebGL2: true}, domElement: {addEventListener: nada}}; F.iniciar(ren); F.montado();
  const medindo = F.aquecer(ren, {}, {}); for (let i = 0; i < 40 && raf.length; i++) { t += tique; for (const f of raf.splice(0)) f(t); } await medindo;
  let antes = t, livre = t, menor = 1; const fim = t + seg * 1000, l = []; ini = t;
  while (t < fim) {
    do t += tique; while (t < livre - 0.01); V3.cam.position.x += 0.01; if (!F.vez(t)) continue; const dt = (t - antes) / 1000; antes = t; gasto = custo(F.nivel, V3.imagem.esc); F.passar(t, dt, nada, nada); livre = t + gasto; menor = Math.min(menor, F.nitidez); if (t > fim - 10000) l.push(dt * 1000);
  }
  return {nivel: F.nivel, nitidez: +F.nitidez.toFixed(2), menor: +menor.toFixed(2), fps: +(l.length / l.reduce((a, b) => a + b, 0) * 1000).toFixed(1), pior: +Math.max(...l).toFixed(1), seg: (t - ini) / 1000, caiu};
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
  }
  console.log(falhas ? `ritmo: FALHAS: ${falhas}` : 'ritmo: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})();
