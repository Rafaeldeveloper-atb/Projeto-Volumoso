// A abertura do mapa 4D: um voo só, de cinco segundos, do Flow até a visão geral. Sem tranco, sem atravessar nada, com o dia se
// atualizando no meio, e sempre fácil de pular. No painel, as barras esperam e entram de cima para baixo quando a câmera está chegando.
//   node telas/abertura.test.js [voo liso painel pular semvoo queda]
'use strict';
const {montar, criarVigia, esperar, qrDe} = require('./comum');
const {abrirGalpao} = require('./galpao');
const SO = process.argv.slice(2), faz = p => !SO.length || SO.includes(p);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 500)); } };
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/;

(async () => {
  // ---------- o voo não engasga: num computador ocupado, a conta de cada quadro começa fora de hora e um ou outro quadro se perde, e a câmera segue lisa ----------
  if (faz('liso')) {
    const G = await abrirGalpao(); try {
      for (const perde of [false, true]) {
        const ctx = await G.br.newContext({viewport: {width: 640, height: 360}}), pg = await ctx.newPage(), erros = []; pg.on('pageerror', e => erros.push(e.message));
        await pg.addInitScript(perde => {      // a tela se renova de 16,7 em 16,7 ms, no relógio do teste; a conta de cada quadro começa até 9 ms depois. perde: de 47 em 47 quadros, um não aparece
          let tela = 0, agora = 0, s = 7, n = 0; const fila = [], sorte = () => (s = s * 16807 % 2147483647) / 2147483647, VOO = window.VOO = []; window.requestAnimationFrame = f => fila.push(f); performance.now = () => agora;
          const canal = new MessageChannel(); canal.port1.onmessage = () => {
            const V = window.V3, voa = V && V.cenas && V.cenas.tocando && V.cenas.tocando('abertura'); if (V && V.quadros > 2) V.ren.render = () => {}; tela += 1000 / 60; if (perde && voa && ++n % 47 === 0) tela += 1000 / 60; agora = tela + sorte() * 9;
            for (const f of fila.splice(0)) f(tela); if (voa) VOO.push([tela, ...V.cam.position.toArray()]); if (!voa && VOO.length) window.ACABOU = true; else canal.port2.postMessage(0); }; canal.port2.postMessage(0);
        }, perde);
        await pg.goto(`http://127.0.0.1:${G.porta}/galpao/?painel=1&abertura=1&rapido=1&semao=1`); await pg.waitForFunction(() => window.ACABOU, null, {timeout: 120000, polling: 100}); const l = await pg.evaluate(() => VOO); await ctx.close();
        const p = l.slice(14, -8), anda = p.slice(1).map((q, i) => ({t: q[0] - p[i][0], d: Math.hypot(q[1] - p[i][1], q[2] - p[i][2], q[3] - p[i][3])})), meio = anda.slice(1, -1).map((q, i) => ({v: q.d / q.t, viz: (anda[i].d / anda[i].t + anda[i + 2].d / anda[i + 2].t) / 2, pulo: q.d / ((anda[i].d + anda[i + 2].d) / 2)}));
        const treme = Math.max(...meio.map(q => Math.abs(q.v / q.viz - 1))), pulo = Math.max(...meio.map(q => q.pulo)), r = {quadros: l.length, treme: +treme.toFixed(3), pulo: +pulo.toFixed(2), erros};
        if (!perde) chk('abertura lisa: com a conta começando fora de hora, cada quadro anda exatamente o que a tela andou', l.length > 280 && r.treme < 0.03 && !erros.length, r); else chk('abertura lisa: quando um quadro se perde, o seguinte não dá o salto dobrado', l.length > 270 && r.pulo > 1.1 && r.pulo < 1.65 && !erros.length, r);
      }
    } finally { await G.fechar(); }
    if (SO.length === 1) return acabar();
  }

  // ---------- o voo inteiro, passo a passo, sem desenhar ----------
  if (faz('voo')) {
    const G = await abrirGalpao(); try {
      for (const [nome, tam] of [['computador', {width: 1366, height: 768}], ['celular', {width: 412, height: 860}]]) {
        const pg = await G.pagina({passo: true, tam, busca: {painel: 1, rapido: 1, semao: 1}});
        const r = await pg.evaluate(async () => {
          const l = [], anota = () => { const c = V3.cam.position, e = V3.cam.matrixWorld.elements; let perto = 1e9; for (const g of V3.gaiolas.lista) if (g) perto = Math.min(perto, Math.hypot(Math.max(0, Math.abs(c.x - g.x) - 1.06), Math.max(0, c.y - 3.4), Math.max(0, Math.abs(c.z - g.z) - 0.86))); l.push({t: V3.agora(), p: c.toArray(), y: c.y, incl: Math.asin(e[9]) * 180 / Math.PI, alvo: V3.ctl.target.toArray(), fov: V3.cam.fov, perto, em: V3.cenas.tocando('abertura'), placas: document.querySelector('.rotulos').classList.contains('inicio')}); };
          V3.animar(anota, true); V3.rotulos.mostrar({contas: {A: 2, B: 3, xA: 0, xB: 1}}); let acabou = null; const fim = V3.vistas.abertura().then(v => { acabou = v; }); await V3.adiantar(6, 1 / 30); await fim;
          const G = V3.vistas.lugar({tipo: 'geral'}), c = V3.vistas.guardar(), voo = l.filter(q => q.em); const d = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), passo = voo.slice(1).map((q, i) => d(q.p, voo[i].p)), tranco = passo.slice(1).map((v, i) => d(voo[i + 2].p.map((v, k) => v - voo[i + 1].p[k]), voo[i + 1].p.map((v, k) => v - voo[i].p[k])) / Math.max(1, voo[i + 2].y / 12));
          const raio = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), teto = [-38, -12, 12, 38].flatMap(x => [-30, 0, 30].flatMap(z => { raio.camera = V3.cam; raio.ray.origin.set(x, 12, z); return raio.intersectObjects(V3.cena.children, true); })).filter(h => h.object.name !== 'ceu').length;      // o que há por cima das paredes, à vista ou escondido, fora o céu
          return {dura: (voo[voo.length - 1].t - voo[0].t) / 1000, acabou, vista: c.vista.tipo, erra: Math.max(d(c.p, G.p), d(c.a, G.a)), partida: voo[0].alvo, baixo: Math.min(...voo.map(q => q.y)), incl: Math.min(...voo.map(q => q.incl)), teto, perto: Math.min(...voo.map(q => q.perto)), tranco: Math.max(...tranco), parou: Math.min(...passo.slice(30, -30)) * 30, passos: V3.cenas.diario.filter(p => p.cena === 'abertura').length, placas: (voo[voo.length - 1].t - (voo.find(q => q.placas) || voo[0]).t) / 1000, erros: V3.erros};
        });
        chk(`${nome}: o voo dura cinco segundos e vai até o fim`, r.dura > 4.5 && r.dura <= 5.2 && r.acabou === true, r);
        chk(`${nome}: as placas dos lados entram com a câmera chegando, nem antes nem depois`, r.placas > 0.8 && r.placas < 1.4, r);
        chk(`${nome}: sai do fundo do galpão, onde o Flow trabalha`, r.partida[2] < -30 && r.passos === 4, r);
        chk(`${nome}: termina exatamente na visão geral`, r.vista === 'geral' && r.erra < 0.01, r);
        chk(`${nome}: sem tranco e sem parar no meio`, r.tranco < 0.04 && r.parou > 3, r);
        chk(`${nome}: passa por cima das pessoas e das gaiolas, sem encostar`, r.baixo > 5 && r.perto > 1.4, r);
        chk(`${nome}: a câmera nunca desce demais, e por cima das paredes não existe telhado`, r.teto === 0 && r.incl > 21.6, r);
        chk(`${nome}: nenhum erro`, !r.erros.length, r.erros); await pg.close();
      }
      const calma = await G.pagina({passo: true, calmo: true, tam: {width: 960, height: 540}, busca: {painel: 1, rapido: 1, semao: 1, abertura: 1}});
      const c = await calma.evaluate(async () => { await V3.adiantar(0.2, 0.1); const G = V3.vistas.lugar({tipo: 'geral'}), g = V3.vistas.guardar(); return [V3.cenas.tocando('abertura'), g.vista.tipo, Math.hypot(...g.p.map((v, i) => v - G.p[i]))]; });
      chk('quem pede pouco movimento no aparelho começa na visão geral', !c[0] && c[1] === 'geral' && c[2] < 0.01, c); await calma.close();
      chk('galpão: nada no console', !G.sujeira.length, G.sujeira);
    } finally { await G.fechar(); }
  }

  if (!['painel', 'pular', 'semvoo', 'queda'].some(faz)) return acabar();
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 60, args: EM_3D});
  const abrir = async (nome, busca = '', extra) => {                    // a cada mudança da tela de carregamento, anota onde a câmera estava
    const pg = await d.abrir(nome, 'computador', 'about:blank', Object.assign({viewport: {width: 960, height: 540}}, extra)); aceitar.set(pg, DO_SOFTWARE);
    await pg.addInitScript(() => { if (window === top) { const r = setInterval(() => { const f = document.querySelector('iframe'), V = f && f.contentWindow.V3; if (!V || !V.ren || !V.cenas) return; V.ren.setPixelRatio(0.25); const c = f.contentDocument.querySelector('#carga'); if (!c) return; clearInterval(r); new f.contentWindow.MutationObserver(() => { if (window.SAIU || !c.classList.contains('fora')) return; window.SAIU = {alvo: V.ctl.target.toArray(), voando: V.cenas.tocando('abertura')}; }).observe(c, {attributes: true}); }, 5); } });
    await pg.goto(`${d.PAINEL}&mapa=4d&rapido&semao${busca}`); return pg;
  };
  const barras = pg => pg.evaluate(() => ({barra: getComputedStyle($('.bar')).visibility === 'visible', busca: getComputedStyle($('#search')).visibility === 'visible', zoom: getComputedStyle($('.zoom')).visibility === 'visible', sair: !sair4d.hidden, onde: st.v, corpo: document.body.className}));
  const voando = pg => esperar(pg, () => { const f = document.querySelector('iframe'), V = f && f.contentWindow.V3; return !!(V && V.cenas && V.cenas.tocando('abertura')) && MAPA4D.vivo(); }, null, 60000);
  const camera = pg => pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3, G = V.vistas.lugar({tipo: 'geral'}), g = V.vistas.guardar(); return {vista: g.vista.tipo, longe: Math.hypot(...g.p.map((v, i) => v - G.p[i])), voando: V.voando(), abre: V.cenas.tocando('abertura')}; });
  const chegou = pg => esperar(pg, () => { const V = document.querySelector('iframe').contentWindow.V3; return !V.cenas.tocando('abertura') && !V.voando(); }, null, 15000);
  for (let n = 1; n < 4; n++) d.noStage(n, 'VF' + n, qrDe('rua', 'B', 3));

  // ---------- no painel ----------
  if (faz('painel')) {
    const pg = await abrir('painel', '&abertura'); await esperar(pg, () => typeof booted !== 'undefined' && booted, null, 10000);
    let b = await barras(pg); chk('enquanto carrega, a tela é só do galpão: as barras esperam', !b.barra && !b.busca && !b.zoom && !b.sair, b);
    chk('o voo começa sozinho quando o sistema carrega', await voando(pg), await pg.evaluate(() => [MAPA4D.motivo, document.body.className])); const saiu = await pg.evaluate(() => window.SAIU);
    chk('quando a tela de carregamento sai, a câmera já está no Flow: a visão geral não pisca antes', saiu && saiu.voando && saiu.alvo[2] < -20, saiu);
    d.noStage(20, 'VF7', qrDe('rua', 'B', 3)); const entrou = await esperar(pg, () => { const V = document.querySelector('iframe').contentWindow.V3; return V.ponte.retrato().length === 4 && (V.cenas.tocando('abertura') ? 'no voo' : 'depois'); }, null, 9000);
    chk('um bip no meio do voo entra no mapa na hora, e o voo continua', entrou && await pg.evaluate(() => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length) === 4, entrou);
    const cedo = await esperar(pg, () => { const V = document.querySelector('iframe').contentWindow.V3; return getComputedStyle($('.bar')).visibility === 'visible' && (V.cenas.tocando('abertura') ? 'antes' : 'depois'); }, null, 12000); chk('as barras do painel voltam', cedo, cedo);
    const ordem = await pg.evaluate(() => ['.bar', '#zIn', '#zOut', '#zFit', '#zVer', '.search'].map(q => { const e = getComputedStyle($(q)); return Math.round((parseFloat(e.animationDelay) + parseFloat(e.animationDuration) * 0.5) * 1000); }));      // a que altura do segundo cada um está no meio da entrada
    chk('as barras entram do topo ao rodapé: a barra, os botões um a um e a busca, tudo antes de a câmera parar', ordem.every((v, i) => !i || v > ordem[i - 1]) && ordem[5] < 1100, ordem);
    await chegou(pg); const c = await camera(pg); b = await barras(pg); chk('no fim: a visão geral, o início e as barras', c.vista === 'geral' && c.longe < 0.01 && b.barra && b.busca && b.zoom && b.onde === 'home' && !/m4d-abre|m4d-filme/.test(b.corpo), [c, b]);
    chk('a planta de reserva fica pronta para entrar', await esperar(pg, () => !!planta, null, 5000)); await pg.close();
  }

  // ---------- pular ----------
  if (faz('pular')) for (const [como, f] of [['um clique no galpão', pg => pg.mouse.click(480, 300)], ['uma tecla', pg => pg.keyboard.press('b')], ['um clique duplo', pg => pg.mouse.dblclick(480, 300)],
    ['a roda do mouse, que manda muitos avisos de uma vez', pg => pg.evaluate(async () => { const W = document.querySelector('iframe').contentWindow, cv = W.V3.ren.domElement, t0 = W.performance.now(), gira = i => cv.dispatchEvent(Object.defineProperty(new W.WheelEvent('wheel', {deltaY: 100, clientX: 480, clientY: 300, bubbles: true, cancelable: true}), 'timeStamp', {value: t0 + i * 16})); for (let i = 0; i < 12; i++) { gira(i); if (i % 3 === 2) await new Promise(W.requestAnimationFrame); } })]]) {
    const pg = await abrir('pular', '&abertura'); if (!await voando(pg)) { chk(`${como}: o voo começou`, false); continue; } await f(pg);
    chk(`${como} leva direto para o fim`, await chegou(pg)); await pg.waitForTimeout(400); const c = await camera(pg), b = await barras(pg);
    chk(`${como}: a visão geral, sem abrir nada`, c.vista === 'geral' && c.longe < 0.01 && b.barra && b.onde === 'home', [c, b]); await pg.close();
  }

  if (faz('pular')) {                                                  // o + do painel, quando as barras já voltaram e a câmera ainda está chegando
    const pg = await abrir('mais', '&abertura'); await voando(pg);
    const foi = await pg.evaluate(() => new Promise(ok => { const V = document.querySelector('iframe').contentWindow.V3, olha = () => { if (!V.cenas.tocando('abertura')) ok(false); else if (getComputedStyle($('.zoom')).visibility === 'visible') { $('#zIn').click(); ok(true); } else requestAnimationFrame(olha); }; olha(); })); await chegou(pg); await pg.waitForTimeout(700);
    const z = await pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3, G = V.vistas.lugar({tipo: 'geral'}), c = V.vistas.guardar(), d = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])); return {vista: c.vista.tipo, naMao: c.naMao, perto: d(c.p, c.a) / d(G.p, G.a)}; }); chk('o + no fim do voo aproxima, e a câmera não volta atrás', foi && z.vista === 'geral' && z.naMao && z.perto < 0.8, [foi, z]); await pg.close();
  }

  // ---------- quando não há voo ----------
  if (faz('semvoo')) for (const [caso, busca, extra] of [['quem volta para um lado, pelo endereço', '&abertura#lado-b'], ['quem pede pouco movimento no aparelho', '&abertura', {reducedMotion: 'reduce'}]]) {
    const pg = await abrir('semvoo', busca, extra); await esperar(pg, () => typeof booted !== 'undefined' && booted, null, 10000); const b = await barras(pg); chk(`${caso}: as barras já estão lá`, !/m4d-abre/.test(b.corpo), b);
    chk(`${caso}: vai direto`, await esperar(pg, () => MAPA4D.vivo(), null, 60000) && !(await camera(pg)).abre && (await pg.evaluate(() => window.SAIU || {})).voando !== true, await camera(pg)); await pg.close();
  }

  // ---------- o 4D cai no meio do voo ----------
  if (faz('queda')) {
    const pg = await abrir('queda', '&abertura'); await voando(pg); await pg.evaluate(() => MAPA4D.caiu('erro')); await esperar(pg, () => !MAPA4D.naTela(), null, 5000); await pg.waitForTimeout(500);
    const b = await barras(pg); chk('o 4D cai no meio do voo: a planta entra, com as barras', b.barra && b.busca && !/m4d/.test(b.corpo), b);
    chk('quando o 4D volta, ele entra direto, sem outro voo', await esperar(pg, () => MAPA4D.vivo(), null, 60000) && !(await camera(pg)).abre && !/m4d-abre/.test((await barras(pg)).corpo), await barras(pg)); await pg.close();
  }
  await d.fechar(); chk('nenhum erro nem aviso no console', !sujeira.length, sujeira); acabar();
})().catch(e => { console.error(e); process.exit(1); });
function acabar() { console.log(falhas ? `abertura: FALHAS: ${falhas}` : 'abertura: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0); }
