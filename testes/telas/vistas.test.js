// As vistas do mapa 4D no painel: o botão da coluna do zoom, a visão geral, a planta de cima e o passeio. No passeio as barras do painel somem, e
// na saída a câmera volta ao ponto exato de onde a pessoa estava. Com a planta de sempre o botão nem aparece.
//   node telas/vistas.test.js [lista duplo passeio standby celular]
'use strict';
const {montar, criarVigia, esperar, qrDe} = require('./comum');
const {cheio} = require('./dia-exemplo');
const SO = process.argv.slice(2), faz = p => !SO.length || SO.includes(p);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 500)); } };
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/;

(async () => {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 60, args: EM_3D});
  const abrir = async (nome, aparelho, busca, extra) => { const pg = await d.abrir(nome, aparelho, 'about:blank', extra); aceitar.set(pg, DO_SOFTWARE); await pg.goto(`${d.PAINEL}${busca}&rapido&semao`); return pg; };
  const vivo = async pg => { const sim = await esperar(pg, () => MAPA4D.vivo(), null, 60000); if (sim) await pg.evaluate(() => { document.querySelector('iframe').contentWindow.V3.ren.setPixelRatio(0.25); }); return sim; };
  for (let n = 1; n < 7; n++) d.noStage(n, 'VF' + n, qrDe('rua', 'B', 3));

  if (faz('lista')) { const plana = await abrir('planta', 'computador', '&mapa=2d'); await esperar(plana, () => document.body.classList.contains('ready'), null, 8000);
  chk('com a planta de sempre o botão das vistas não aparece', await plana.evaluate(() => getComputedStyle(zVer).display === 'none' && vst.hidden && sair4d.hidden)); await plana.close(); }

  const pg = SO.join() !== 'celular' && await abrir('painel', 'computador', '&mapa=4d', {viewport: {width: 960, height: 540}}); if (pg) { chk('o 4D abriu', await vivo(pg), await pg.evaluate(() => MAPA4D.motivo)); await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 6, null, 6000); }
  if (pg) await pg.evaluate(() => { document.querySelector('iframe').contentWindow.Math.random = () => 0.99; });      // o sorteio das ruas fechadas (1 em 12) não entra nesta conferência
  /** f roda dentro do galpão. */
  const la = (f, a) => pg.evaluate(([f, a]) => document.querySelector('iframe').contentWindow.eval('(' + f + ')')(a), [String(f), a]), adiante = (s, passo = 0.4) => la(([s, p]) => V3.adiantar(s, p), [s, passo]);      // cada passo pode desenhar um quadro, e o 3D por software é lento
  const cam = () => la(() => { const g = V3.vistas.guardar(); return {n: [...g.p, ...g.a, V3.cam.fov], vista: g.vista.tipo, naMao: g.naMao, voando: V3.voando()}; }), longe = (a, b) => Math.max(...a.n.map((v, i) => Math.abs(v - b.n[i])));
  const barras = () => pg.evaluate(() => { const e = s => { const x = $(s); return x.hidden || getComputedStyle(x).visibility === 'hidden' ? 0 : 1; }; return {barra: e('.bar'), zoom: e('.zoom'), busca: e('#search'), ficha: e('#panel'), falta: e('#falta'), aviso: e('#toast'), sair: sair4d.hidden ? '' : $('#sair4d b').textContent}; });
  const limpa = async quem => { await esperar(pg, q => (sair4d.hidden ? '' : $('#sair4d b').textContent) === q && getComputedStyle($('.bar')).visibility === 'hidden', quem, 5000); const b = await barras(); return !b.barra && !b.zoom && !b.busca && !b.ficha && !b.falta && !b.aviso && b.sair === quem; };
  const voltou = async () => { await esperar(pg, () => sair4d.hidden && getComputedStyle($('.bar')).visibility === 'visible', null, 5000); await adiante(1.6); const b = await barras(); return !!(b.barra && b.zoom && b.busca && !b.sair); };
  const parou = async () => { let a = await cam(); for (let n = 0; n < 40; n++) { await adiante(0.4); const b = await cam(); if (!b.voando && longe(a, b) < 1e-4) return b; a = b; } return a; };      // a câmera assentou: ela ainda desliza um pouco depois do arrasto
  const escolher = v => pg.evaluate(v => { zVer.click(); $(`#vst [data-vista="${v}"]`).click(); }, v), onde = () => pg.evaluate(() => [st.v, st.side || '', st.r || ''].join(' ').trim());
  /** Vai para um lugar do painel e espera a câmera receber o pedido: o painel só manda dois quadros depois, e a máquina ocupada demora. */
  const irPara = async v => { await pg.evaluate(v => go(v), v); await esperar(pg, t => document.querySelector('iframe').contentWindow.V3.vistas.atual().tipo === t, v.v === 'side' ? 'lado' : 'rua', 8000); };

  let c;

  // ---------- a lista ----------
  if (faz('lista')) {
  await pg.click('#zVer'); const l = await pg.evaluate(() => ({aberta: !vst.hidden, dito: zVer.getAttribute('aria-expanded'), itens: [...vst.querySelectorAll('button')].map(b => b.textContent), cabe: (r => r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight)(vst.getBoundingClientRect())}));
  chk('o botão abre a lista, dentro da tela', l.aberta && l.dito === 'true' && l.cabe, l); chk('a lista tem exatamente três vistas, nesta ordem: Visão geral, Planta de cima e Passeio', l.itens.length === 3 && l.itens.join() === 'Visão geral,Planta de cima,Passeio', l.itens);
  await pg.keyboard.press('Escape'); chk('o Esc fecha a lista, sem sair do lugar', await pg.evaluate(() => vst.hidden && zVer.getAttribute('aria-expanded') === 'false') && await onde() === 'home');
  await pg.click('#zVer'); await pg.click('#q'); chk('um clique fora fecha a lista', await pg.evaluate(() => vst.hidden)); await pg.evaluate(() => { document.activeElement.blur(); });
  await pg.click('#zVer'); await pg.mouse.click(940, 300); chk('um clique no galpão também fecha', await esperar(pg, () => vst.hidden, null, 3000));

  // ---------- visão geral e planta de cima ----------
  await irPara({v: 'rua', side: 'B', r: 3}); await escolher('planta'); await adiante(3); c = await cam();
  chk('planta de cima: o galpão inteiro, e a ficha da rua continua aberta', c.vista === 'planta' && !c.voando && await onde() === 'rua B 3' && await la(() => V3.rotulos.aberta(V3.RUAS.find(r => r.lado === 'B' && r.n === 3))), [c.vista, await onde()]);
  await pg.click('#zFit'); await adiante(3); chk('o Enquadrar volta para a rua aberta', (await cam()).vista === 'rua');
  await escolher('geral'); await adiante(3); c = await cam(); chk('visão geral: sai da rua e mostra o galpão', c.vista === 'geral' && await onde() === 'home', [c.vista, await onde()]);

  // ---------- um endereço antigo pede a vista de andar por dentro, que não existe mais: fica na visão geral ----------
  for (const [nome, de, pede] of [["V3.vistas.ir({tipo: 'dentro'})", {v: 'rua', side: 'B', r: 3}, () => { V3.vistas.ir({tipo: 'dentro'}); }], ["V3.irPara('dentro')", {v: 'side', side: 'B'}, () => { V3.irPara('dentro'); }]]) {
    await irPara(de); await adiante(3); await la(pede); await adiante(3); c = await cam(); const b = await barras(), g = await la(() => { const g = V3.vistas.lugar({tipo: 'geral'}); return {n: [...g.p, ...g.a, V3.cam.fov], solta: V3.ctl.enabled && !V3.noPasseio(), erros: V3.erros}; });
    chk(`${nome} não quebra nada: a visão geral, com as barras na tela`, c.vista === 'geral' && !c.voando && longe(c, g) < 0.01 && g.solta && !g.erros.length && b.barra && b.zoom && b.busca && !b.sair, [c, g, b]);
  } await escolher('geral');
  const velho = await d.abrir('endereço antigo', 'computador', 'about:blank', {viewport: {width: 640, height: 360}}); aceitar.set(velho, DO_SOFTWARE); await velho.goto(`${d.s.SITE}galpao/?vista=dentro&rapido&semao&passo`); await esperar(velho, () => document.querySelector('#carga.fora, #carga.erro'), null, 60000);
  const v = await velho.evaluate(async () => { await V3.adiantar(0.5, 0.1); const g = V3.vistas.lugar({tipo: 'geral'}), c = V3.vistas.guardar(); return {vista: c.vista.tipo, longe: Math.max(...[...c.p, ...c.a].map((v, i) => Math.abs(v - [...g.p, ...g.a][i]))), botao: document.querySelector('.vistas [aria-pressed="true"]').dataset.v, botoes: [...document.querySelectorAll('.vistas button')].map(b => b.dataset.v).join(), solta: V3.ctl.enabled, erros: V3.erros}; });
  chk('o endereço antigo galpao/?vista=dentro abre a visão geral', v.vista === 'geral' && v.longe < 0.01 && v.botao === 'geral' && v.botoes === 'geral,planta,B,A,esteira,flow,big,passeio' && v.solta && !v.erros.length, v); await velho.close();
  }

  // ---------- dois cliques aproximam, como na planta ----------
  if (faz('duplo')) {
  const doInicio = async () => { await pg.evaluate(() => go({v: 'home'})); await adiante(3); await escolher('geral'); await adiante(3); return cam(); }, perto = g => Math.hypot(g.n[0] - g.n[3], g.n[1] - g.n[4], g.n[2] - g.n[5]);
  /** Um ponto do chão sem nada em cima, perto do meio da tela, e onde ele aparece. */
  const livre = () => la(() => { const r = new THREE.Raycaster(), p = new THREE.Vector2(), chao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3(); r.camera = V3.cam; for (let y = 0.35; y < 0.85; y += 0.02) for (let x = 0.2; x < 0.8; x += 0.02) { p.set(x * 2 - 1, 1 - y * 2); r.setFromCamera(p, V3.cam); if (V3.picaveis.some(q => r.intersectObjects(q.objetos, false).length)) continue; if (r.ray.intersectPlane(chao, v) && Math.abs(v.x) < 48 && Math.abs(v.z) < 38) return {tela: [x * innerWidth, y * innerHeight], chao: [v.x, v.z]}; } return null; });
  const naTela = ([x, z]) => la(([x, z]) => { V3.cam.updateMatrixWorld(); const v = new THREE.Vector3(x, 0, z).project(V3.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [x, z]);
  let antes = await doInicio(); const p = await livre(); await pg.mouse.dblclick(...p.tela); c = await parou(); const fica = await naTela(p.chao);
  chk('dois cliques no chão: o mapa se aproxima 1,8 vez, sem abrir nada', Math.abs(perto(antes) / perto(c) - 1.8) < 0.03 && await onde() === 'home', [perto(antes), perto(c), await onde()]); chk('dois cliques: o ponto clicado não sai de debaixo da seta', Math.hypot(fica[0] - p.tela[0], fica[1] - p.tela[1]) < 3, [p.tela, fica]);
  await doInicio(); const b3 = await la(() => { const r = V3.RUAS.find(r => r.lado === 'B' && r.n === 3), g = r.gaiolas.find(Boolean) || {x: 0, z: r.zc}; V3.cam.updateMatrixWorld(); const v = new THREE.Vector3(g.x, 1, g.z).project(V3.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  await pg.mouse.dblclick(...b3); await esperar(pg, () => st.v !== 'home', null, 5000); await esperar(pg, () => ['lado', 'rua', 'pontos'].includes(document.querySelector('iframe').contentWindow.V3.vistas.atual().tipo), null, 5000); c = await parou(); const certo = await la(() => { const v = V3.vistas.atual(), l = V3.vistas.lugar(v); return {tipo: v.tipo, n: [...l.p, ...l.a, V3.cam.fov], mao: V3.naMao()}; });
  chk('dois cliques numa rua: ela abre, e o segundo clique não tira a câmera do lugar certo', ['lado', 'rua', 'pontos'].includes(certo.tipo) && longe(c, certo) < 0.01 && !certo.mao, [certo, c, await onde()]);
  antes = await doInicio(); await escolher('passeio'); await limpa('Passeio'); await adiante(3); await pg.mouse.dblclick(480, 300); chk('dois cliques no passeio: ele para, e a câmera volta ao ponto exato', await voltou() && longe(await cam(), antes) < 0.01, [longe(await cam(), antes), await barras()]);

  // ---------- o Passeio pedido no último segundo da abertura ----------
  const voava = await la(async () => { window.PINTA = V3.ren.render; V3.ren.render = () => {}; V3.vistas.abertura(); await V3.adiantar(0.5, 0.1); for (let i = 0; i < 60 && !document.querySelector('.rotulos').classList.contains('inicio'); i++) await V3.adiantar(0.1, 0.1); return V3.cenas.tocando('abertura') && V3.vistas.atual().tipo === 'cena'; }); await escolher('passeio'); await limpa('Passeio'); await adiante(3); await pg.mouse.move(500, 300); await pg.click('#sair4d button'); const veio = await voltou(); c = await parou(); await la(() => { V3.ren.render = PINTA; });      // sem desenhar enquanto voa: o relógio de verdade também anda, e o 3D por software é lento
  const geral = await la(() => { const g = V3.vistas.lugar({tipo: 'geral'}); return {n: [...g.p, ...g.a, V3.cam.fov], placas: document.querySelector('.rotulos').classList.contains('inicio')}; }); chk('o Passeio pedido no fim da abertura: na saída, a visão geral certa e com as placas, e não o meio do voo', voava && veio && c.vista === 'geral' && longe(c, geral) < 0.01 && geral.placas, [voava, veio, c, geral]);
  }

  // ---------- o passeio ----------
  if (faz('passeio')) {
  await irPara({v: 'side', side: 'B'}); await adiante(3); await pg.mouse.move(400, 300); await pg.mouse.down(); await pg.mouse.move(330, 250, {steps: 6}); await pg.mouse.up(); const daqui = await parou(); chk('a pessoa arrastou o mapa', daqui.naMao && daqui.vista === 'lado', daqui);
  await escolher('passeio'); chk('passeio: as barras somem e fica só o Sair', await limpa('Passeio'), await barras()); await adiante(4); c = await cam(); chk('a câmera entrou no galpão', c.vista === 'passeio' && c.n[1] < 10 && longe(c, daqui) > 5, c.n.map(Math.round));
  chk('parado o mouse, o Sair some', await esperar(pg, () => getComputedStyle(sair4d).opacity === '0', null, 5000)); await pg.mouse.move(500, 320); chk('mexeu o mouse, ele volta', await esperar(pg, () => getComputedStyle(sair4d).opacity === '1', null, 3000));
  d.noStage(7, 'VF1', qrDe('rua', 'B', 3)); chk('os bips continuam entrando, sem ninguém na frente da câmera', await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 7, null, 8000) && await la(() => !V3.diretor.naRua().length && !V3.rotulos.caixas().length), await la(() => [V3.ponte.retrato().length, V3.diretor.naRua(), V3.rotulos.caixas()]));
  await pg.keyboard.press('Escape'); chk('Esc: as barras voltam', await voltou(), await barras()); c = await cam(); chk('e a câmera, ao ponto exato', longe(c, daqui) < 0.01 && c.naMao && c.vista === 'lado' && await onde() === 'side B', [longe(c, daqui), c.vista, await onde()]);
  await escolher('passeio'); await limpa('Passeio'); await adiante(3); await pg.mouse.move(500, 300); await pg.click('#sair4d button'); chk('Sair: tudo de volta', await voltou() && longe(await cam(), daqui) < 0.01, await barras());
  await escolher('passeio'); await limpa('Passeio'); await adiante(3); await pg.mouse.click(480, 300); chk('um toque no meio do passeio também sai, sem abrir nada', await voltou() && longe(await cam(), daqui) < 0.01 && await onde() === 'side B', await onde());
  await escolher('passeio'); await limpa('Passeio'); await adiante(3); await pg.mouse.dblclick(480, 300); chk('um clique duplo também: o segundo não abre o que estiver embaixo', await voltou() && longe(await cam(), daqui) < 0.01 && await onde() === 'side B', [await onde(), longe(await cam(), daqui)]);
  await escolher('passeio'); await limpa('Passeio'); await adiante(await la(() => V3.rotaDoPasseio.volta) + 4, 2); chk('uma volta só: acabou, tudo volta sozinho', await voltou() && longe(await cam(), daqui) < 0.01, await barras());
  await escolher('passeio'); await limpa('Passeio'); await adiante(6); await pg.mouse.move(420, 300); await pg.mouse.down(); await pg.mouse.move(360, 300, {steps: 6}); await pg.mouse.up(); chk('arrastar no meio do passeio: ele para, e a câmera fica ali', await voltou() && await la(() => !V3.noPasseio()) && longe(await cam(), daqui) > 5, await barras());
  }

  // ---------- o passeio saindo de uma rua, modo standby e o galpão que cai ----------
  if (faz('standby')) {
  await irPara({v: 'rua', side: 'B', r: 3}); await adiante(3); const daRua = await cam(); await escolher('passeio'); chk('passeio, saindo de uma rua: as barras somem, e a ficha dela também', await limpa('Passeio'), await barras()); await adiante(3);
  await pg.mouse.move(500, 300); await pg.click('#sair4d button'); chk('Sair: volta para a rua, no ponto exato', await voltou() && longe(await cam(), daRua) < 0.01 && (await cam()).vista === 'rua', await cam());
  await escolher('passeio'); await limpa('Passeio'); await adiante(3); await pg.mouse.move(400, 300); await pg.mouse.down(); await pg.keyboard.press('Escape'); await pg.mouse.move(500, 320, {steps: 4}); await pg.mouse.up();
  chk('Esc com o botão do mouse ainda apertado, e a mão que continua arrastando: a câmera volta do mesmo jeito, sem abrir nada', await voltou() && longe(await cam(), daRua) < 0.01 && await onde() === 'rua B 3', [longe(await cam(), daRua), await onde()]);
  const dorme = async () => { await pg.evaluate(() => { document.querySelector('iframe').contentWindow.V3.fluidez.semToque(600001); }); await limpa(''); await adiante(3); return la(() => V3.descansando()); }, exato = async () => await voltou() && longe(await cam(), daRua) < 0.01 && await onde() === 'rua B 3';
  let dormiu = await dorme(); await la(async () => { const t0 = performance.now(), gira = i => V3.ren.domElement.dispatchEvent(Object.defineProperty(new WheelEvent('wheel', {deltaY: 100, clientX: 400, clientY: 300, bubbles: true, cancelable: true}), 'timeStamp', {value: t0 + i * 16})); for (let i = 0; i < 15; i++) { gira(i); if (i % 3 === 2) await new Promise(requestAnimationFrame); } });      // como a roda de verdade: cada aviso traz a hora em que ela girou, por mais que a página demore para atender
  chk('a roda do mouse acorda o standby, e a câmera volta ao ponto exato', dormiu && await exato(), [dormiu, longe(await cam(), daRua), await onde()]);
  dormiu = await dorme(); await la(async () => { const dedo = (t, x) => V3.ren.domElement.dispatchEvent(new PointerEvent(t, {pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 300, button: t === 'pointermove' ? -1 : 0, buttons: 1, bubbles: true, cancelable: true})), t0 = performance.now(); dedo('pointerdown', 400); for (let x = 404; performance.now() - t0 < 1300; x += 6) { await new Promise(requestAnimationFrame); dedo('pointermove', x); } dedo('pointerup', 900); }); chk('o dedo que acorda o standby não arrasta o mapa', dormiu && await exato(), [dormiu, longe(await cam(), daRua), await onde()]);
  dormiu = await dorme(); await pg.mouse.move(300, 200); await pg.mouse.move(420, 300); await pg.mouse.click(420, 300); chk('mexer e clicar logo em seguida só acorda', dormiu && await exato(), [dormiu, longe(await cam(), daRua), await onde()]);
  await pg.evaluate(() => { document.querySelector('iframe').contentWindow.V3.fluidez.semToque(600001); }); chk('modo standby: as barras somem, e o Sair não aparece', await esperar(pg, () => getComputedStyle($('.bar')).visibility === 'hidden', null, 5000) && await limpa(''), await barras());
  d.noStage(8, 'VF8', qrDe('rua', 'B', 3)); chk('um bip durante o standby entra no mapa e não acorda a tela', await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().some(c => c.r.includes('VF8')), null, 8000) && await pg.waitForTimeout(500).then(() => la(() => V3.descansando())) && await limpa(''), await barras());
  await adiante(3); await pg.mouse.move(520, 330); await pg.mouse.move(524, 333); chk('mexeu o mouse: volta ao ponto exato, com a ficha da rua', await voltou() && longe(await cam(), daRua) < 0.01 && await pg.evaluate(() => panel.classList.contains('on')), await barras());
  await escolher('passeio'); await limpa('Passeio'); await pg.evaluate(() => MAPA4D.caiu('placa')); chk('o 4D caiu no meio do passeio: a planta entra e as barras voltam', await esperar(pg, () => !document.body.classList.contains('m4d') && !document.body.classList.contains('m4d-filme') && sair4d.hidden && getComputedStyle($('.bar')).visibility === 'visible' && getComputedStyle(zVer).display === 'none', null, 5000), await barras());
  } if (pg) await pg.close();

  // ---------- no celular ----------
  if (faz('celular')) {
  const cel = await abrir('celular', 'celular', '&painel&mapa=4d', {viewport: {width: 390, height: 844}, deviceScaleFactor: 1}); chk('o 4D abriu no celular', await vivo(cel));
  await cel.tap('#zVer'); await cel.tap('#vst [data-vista="passeio"]'); await esperar(cel, () => !sair4d.hidden && getComputedStyle($('.bar')).visibility === 'hidden', null, 5000);
  const t = await cel.evaluate(() => { const r = sair4d.getBoundingClientRect(), b = $('#sair4d b').getBoundingClientRect(), s = $('#sair4d button').getBoundingClientRect(); return {texto: $('#sair4d b').textContent, cabe: r.left >= 0 && r.right <= innerWidth && r.bottom < 120, separados: s.top >= b.bottom - 1 || s.left >= b.right, dedo: $('#sair4d button').offsetHeight}; });
  chk('no celular: o aviso do passeio cabe, o nome não encavala no Sair, e o botão é do tamanho do dedo', t.cabe && t.separados && t.texto === 'Passeio' && t.dedo >= 44, t);
  await cel.tap('#sair4d button'); chk('no celular: Sair devolve as barras', await esperar(cel, () => sair4d.hidden && getComputedStyle($('.bar')).visibility === 'visible' && !document.querySelector('iframe').contentWindow.V3.noPasseio(), null, 5000));
  await cel.waitForTimeout(1200); const cdp = await cel.context().newCDPSession(cel), dedos = (type, ...p) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: p.map(([x, y], id) => ({x, y, id}))}), fica = [230, 430]; await dedos('touchStart', [120, 430]); await dedos('touchStart', [120, 430], fica); for (let x = 116; x > 60; x -= 8) await dedos('touchMove', [x, 430], fica);
  await dedos('touchEnd', [60, 430]); await dedos('touchEnd'); await cel.waitForTimeout(300); chk('no celular: a pinça com um dedo parado não abre nada', await cel.evaluate(() => st.v) === 'home', await cel.evaluate(() => [st.v, st.side])); await cel.touchscreen.tap(...fica); chk('e um toque de um dedo só abre o lado', await esperar(cel, () => st.v === 'side', null, 3000), await cel.evaluate(() => st.v));
  }

  chk('console limpo', sujeira.length === 0, sujeira); await d.fechar();
  console.log(falhas ? `\n${falhas} falha(s), ${ok} ok` : `${ok} ok`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
