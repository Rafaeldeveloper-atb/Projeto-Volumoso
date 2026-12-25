// O Galpão 4D: a página abre no computador e no celular sem erro nem aviso, cada botão leva à vista dele, as cenas estão registradas e,
// aberta pelo painel (?painel), ela vem sem botões e sem turno de exemplo. As pessoas pisam firme e seguram as coisas sem atravessar; as
// cenas do stage e da saída vão até o fim e, paradas em qualquer passo, devolvem tudo; e nenhuma gaiola que sai encosta em nada, com o mapa
// cheio. Uma página por vez: o 3D aqui é feito por software.
//   node telas/galpao.test.js [paginas corpo cenas ar peso placa passeio luz sair bugs]     sem nada, todas as partes; as partes rodam sozinhas, e várias podem ir ao mesmo tempo
'use strict';
const fs = require('fs'), path = require('path'), {abrirGalpao, medidor, RAIZ} = require('./galpao');
const so = process.argv.slice(2), PARTES = {}; let ok = 0, falhas = 0, g, pg;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 600)); } };
const CENAS = ['pedestres', 'stage', 'saida', 'parada', 'conversa', 'reprocesso', 'area-big', 'tintas', 'area-ps', 'lideres', 'recebimento', 'veiculos', 'abertura'];
const LEVE = {rapido: 1, semao: 1};
/** Dentro da página: leva a câmera a cada vista e diz quais não cabem na parte livre da tela, pela projeção do que cada uma tem de mostrar. */
async function medidas(livre) {
  const W = innerWidth, H = innerHeight, l = livre || {x0: 0, y0: 0, x1: W, y1: H}, GA = V3.gaiolas, gw = V3.GAIOLA.w / 2, gd = V3.GAIOLA.d / 2, C = V3.CASA, v = new THREE.Vector3(), fora = [], vazias = []; V3.areaLivre = () => l; V3.cena.visible = false; await V3.adiantar(2, 0.1);
  const de = (r, a) => a.flatMap(a => GA.lugares(r, a).map((q, k) => q && GA.lugar(r, a, k)).filter(Boolean)), cantos = l => l.flatMap(c => [-gw, gw].flatMap(i => [-gd, gd].flatMap(j => [0, V3.GAIOLA.h].map(y => [c.x + i, y, c.z + j])))), casa = [C.X0, C.X1].flatMap(x => [C.Z0, C.Z1].flatMap(z => [0, 7].map(y => [x, y, z]))), tudo = ['r', 'i', 's'], pontos = [[-5, -10], [9, 4]], placa = lado => { const h = V3.G.xpt[lado].head, x = V3.X((h[0] + h[2]) / 2), z = V3.Z((h[1] + h[3]) / 2); return [-1.6, 1.6].flatMap(i => [-0.55, 0.55].map(k => [x + i, 0, z + k])); };      // placa: a palavra XPT, no chão
  const casos = [[{tipo: 'geral'}, casa], [{tipo: 'planta'}, casa], [{tipo: 'pontos', pontos}, cantos(pontos.map(([x, z]) => ({x, z})))]]; for (const lado of ['A', 'B']) casos.push([{tipo: 'lado', lado}, cantos(V3.RUAS.filter(r => r.lado === lado).flatMap(r => de(r, tudo)))], [{tipo: 'xpt', lado}, [...cantos(de({lado, n: 0}, ['x'])), ...placa(lado)]], ...[1, 4, 7].map(n => [{tipo: 'rua', lado, rua: n}, cantos(de(V3.RUAS.find(r => r.lado === lado && r.n === n), tudo))]));
  for (const [vista, pts] of casos) {
    const ok = await V3.vistas.ir(vista, {ja: true}); V3.cam.updateMatrixWorld(); const x = [], y = []; for (const p of pts) { v.set(...p).project(V3.cam); x.push((v.x + 1) / 2 * W); y.push((1 - v.y) / 2 * H); }
    const b = [Math.min(...x) - l.x0, l.x1 - Math.max(...x), Math.min(...y) - l.y0, l.y1 - Math.max(...y)], nome = Object.values(vista).join(' '); if (!ok || b.some(q => q < 0)) fora.push([nome, ok, b.map(Math.round)]); if (vista.tipo !== 'pontos' && (b[0] + b[1]) / (l.x1 - l.x0) > 0.3 && (b[2] + b[3]) / (l.y1 - l.y0) > 0.3) vazias.push([nome, b.map(Math.round)]);
  } V3.cena.visible = true; return {fora, vazias};
}

PARTES.paginas = async () => {
  // ---------- a página do galpão, no computador ----------
  pg = await g.pagina({passo: true, tam: {width: 640, height: 360}, busca: LEVE});
  chk('computador: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  chk('as cenas estão registradas', await pg.evaluate(l => l.every(n => V3.cenas.lista.has(n)), CENAS), await pg.evaluate(() => [...V3.cenas.lista.keys()]));
  chk('o turno de exemplo tem gaiolas nas ruas', await pg.evaluate(() => V3.tempo.conta().stage > 150), await pg.evaluate(() => V3.tempo.conta()));
  for (const v of ['geral', 'planta', 'B', 'A', 'esteira', 'flow', 'big']) {
    const q = await pg.evaluate(async v => { document.querySelector(`[data-v="${v}"]`).click(); await V3.adiantar(2.2, 0.1); return {marcado: document.querySelector(`[data-v="${v}"]`).getAttribute('aria-pressed'), alvo: V3.ctl.target.toArray().map(n => +n.toFixed(1))}; }, v);
    chk(`botão ${v}: a câmera foi`, q.marcado === 'true' && q.alvo.every(Number.isFinite), q);
  }
  const vistas = await pg.evaluate(async () => {
    const r = {}; for (const [nome, v] of [['rua', {tipo: 'rua', lado: 'B', rua: 3}], ['xpt', {tipo: 'xpt', lado: 'A'}], ['pontos', {tipo: 'pontos', pontos: [[0, 0], [10, 5]]}]]) { let chegou = null; V3.vistas.ir(v).then(ok => { chegou = ok; }); await V3.adiantar(2, 0.1); r[nome] = [chegou, V3.ctl.target.toArray().map(n => +n.toFixed(1))]; }
    const a = V3.vistas.ir({tipo: 'lado', lado: 'A'}); V3.vistas.parar(); r.interrompida = await a; return r;
  });
  chk('V3.vistas.ir leva à rua, ao XPT e a um grupo de pontos', ['rua', 'xpt', 'pontos'].every(k => vistas[k][0] === true) && Math.abs(vistas.pontos[1][0] - 5) < 1, vistas);
  chk('V3.vistas.parar interrompe o voo', vistas.interrompida === false, vistas);
  await pg.context().close();

  // ---------- no celular ----------
  pg = await g.pagina({passo: true, celular: true, busca: LEVE});
  chk('celular: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  chk('celular: botões e linha do tempo na tela', await pg.isVisible('#tBarra') && await pg.isVisible('[data-v="geral"]'), null);
  await pg.context().close();

  // ---------- aberta pelo painel ----------
  pg = await g.pagina({passo: true, tam: {width: 640, height: 360}, busca: Object.assign({painel: 1}, LEVE)});
  await pg.evaluate(async () => { window.recados = []; for (const f of ['tocou', 'tecla', 'saiu']) V3.ponte[f] = o => recados.push([f, o && (o.tipo || o)]); await V3.adiantar(1, 0.1); });
  await pg.mouse.click(5, 5); await pg.keyboard.press('Escape'); await pg.mouse.wheel(0, 120); await pg.waitForFunction(() => recados.some(r => r[0] === 'saiu'));
  const p = await pg.evaluate(() => {
    return {recados, erros: V3.erros, plano: V3.tempo.plano.length, comRota: V3.gaiolas.lista.filter(g => g && g.rota).length, livre: V3.areaLivre(), dia: [V3.dia.fase(), V3.dia.ruas().length], indo: V3.diretor.indo(), visivel: [...document.querySelectorAll('.topo, .baixo, .info')].some(e => e.offsetParent !== null)};
  });
  chk('painel: tudo montou', p.erros.length === 0, p);
  chk('painel: sem turno de exemplo e sem os botões do galpão', p.plano === 0 && p.comRota === 0 && !p.visivel, p);
  chk('painel: a área livre começa como a tela inteira', p.livre.x1 === 640 && p.livre.y1 === 360, p);
  chk('painel: toque no vazio, Esc e roda do mouse chegam à ponte', JSON.stringify(p.recados.slice(0, 3)) === '[["tocou","nada"],["tecla","Escape"],["saiu",null]]', p.recados);
  // cada vista cabe inteira na parte da tela que o painel não cobre, e se encaixa de novo quando essa parte muda
  for (const [nome, w, h, livre] of [['1920×1080', 1920, 1080, null], ['1366×768 com o painel aberto', 1366, 768, {x0: 90, y0: 64, x1: 946, y1: 748}], ['412×860', 412, 860, null], ['412×860 com o painel aberto', 412, 860, {x0: 0, y0: 70, x1: 412, y1: 430}]]) {
    await pg.setViewportSize({width: w, height: h}); const r = await pg.evaluate(medidas, livre); chk(`vistas em ${nome}: todas chegam e cabem inteiras`, r.fora.length === 0, r.fora); chk(`vistas em ${nome}: aproveitam a tela`, r.vazias.length === 0, r.vazias);
  }
  const mexer = await pg.evaluate(async () => {
    V3.areaLivre = () => ({x0: 0, y0: 0, x1: innerWidth, y1: innerHeight}); recados.length = 0; const dist = () => V3.cam.position.distanceTo(V3.ctl.target), onde = () => V3.cam.position.toArray(), longe = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), r = {};
    await V3.adiantar(1, 0.1); await Promise.all([V3.vistas.ir({tipo: 'rua', lado: 'B', rua: 3}), V3.adiantar(3, 0.1)]); const a = onde(); V3.areaLivre = () => ({x0: 0, y0: 0, x1: innerWidth, y1: innerHeight * 0.6}); await V3.adiantar(2, 0.1); r.reencaixou = longe(a, onde()) > 1;
    const d0 = dist(); V3.vistas.aproximar(1); V3.vistas.aproximar(1); await V3.adiantar(2, 0.1); r.perto = dist() / d0; V3.vistas.aproximar(-1); await V3.adiantar(2, 0.1); r.volta = dist() / d0; const b = onde(); V3.areaLivre = () => ({x0: 0, y0: 0, x1: innerWidth, y1: innerHeight}); await V3.adiantar(2, 0.1); r.ficou = longe(b, onde()) < 0.01;
    for (let i = 0; i < 30; i++) V3.vistas.aproximar(1); await V3.adiantar(4, 0.1); r.limite = [dist(), V3.cam.position.y]; r.saiu = recados.filter(x => x[0] === 'saiu').length;
    const x = V3.vistas.ir({tipo: 'lado', lado: 'A'}); await V3.adiantar(0.3, 0.1); const y = V3.vistas.ir({tipo: 'lado', lado: 'B'}); r.trocou = await x; await V3.adiantar(3, 0.1); r.chegou = await y; r.ja = await V3.vistas.ir({tipo: 'geral'}, {ja: true}); r.atual = V3.vistas.atual().tipo; return r;
  });
  chk('a vista se encaixa de novo quando a parte livre muda, menos se a pessoa já mexeu na câmera', mexer.reencaixou && mexer.ficou, mexer); chk('aproximar e afastar somam, têm limite e avisam a ponte uma vez', Math.abs(mexer.perto - 1 / 1.35 ** 2) < 0.02 && Math.abs(mexer.volta - 1 / 1.35) < 0.02 && mexer.limite[0] > 4 && mexer.limite[1] > 0.6 && mexer.saiu === 1, mexer);
  chk('uma vista interrompe a outra, e {ja} chega na hora', mexer.trocou === false && mexer.chegou === true && mexer.ja === true && mexer.atual === 'geral', mexer);
  await pg.setViewportSize({width: 640, height: 360}); await pg.evaluate(() => Promise.all([V3.vistas.ir({tipo: 'rua', lado: 'A', rua: 2}), V3.adiantar(3, 0.1)]));
  const noChao = () => pg.evaluate(() => { const v = new THREE.Vector3(420 / innerWidth * 2 - 1, 1 - 130 / innerHeight * 2, 0.5).unproject(V3.cam).sub(V3.cam.position), k = -V3.cam.position.y / v.y; return [V3.cam.position.x + v.x * k, V3.cam.position.z + v.z * k, V3.cam.position.y, V3.ctl.target.x]; }), antes = await noChao();
  await pg.mouse.move(420, 130); await pg.evaluate(() => { window.girou = new Promise(ok => addEventListener('wheel', () => setTimeout(ok), {once: true, capture: true})); }); await pg.mouse.wheel(0, -240); await pg.evaluate(() => girou.then(() => V3.adiantar(1.5, 0.05))); const roda = await noChao(); await pg.mouse.down(); await pg.mouse.move(360, 150, {steps: 6}); await pg.mouse.up(); await pg.evaluate(() => V3.adiantar(0.5, 0.05)); const puxou = await noChao();
  chk('a roda do mouse aproxima do ponto debaixo da seta', roda[2] < antes[2] * 0.8 && Math.hypot(roda[0] - antes[0], roda[1] - antes[1]) < 0.3, [antes, roda]); chk('arrastar leva o mapa junto, sem girar', Math.abs(puxou[3] - roda[3]) > 0.5 && Math.abs(puxou[2] - roda[2]) < 0.05, [roda, puxou]);
  await pg.context().close();
};

PARTES.corpo = async () => {
  // ---------- o corpo e as mãos ----------
  pg = await g.pagina({passo: true, tam: {width: 96, height: 54}, busca: Object.assign({vista: 'geral', semui: 1}, LEVE)}); await pg.evaluate(medidor); await pg.evaluate(() => { V3.cenas.lista.get('reprocesso').roda = c => c.espera(1e9); });      // quem leva o reprocesso é medido em entorno.test.js
  const pes = await pg.evaluate(() => MEDIR.pes()); chk('o pé não escorrega nem afunda: andando, virando e trocando de pose', Object.values(pes).every(p => p.escorrega < 0.01 && p.afunda < 0.01), pes);
  const maos = await pg.evaluate(() => MEDIR.maos()); chk('a mão encosta no coletor e na prancheta sem atravessar', Object.values(maos).every(m => m.entra <= 4 && m.passa === 0 && m.encosta < 0.02), maos);
  const mira = await pg.evaluate(() => MEDIR.mira()); chk('em frente a cada rua e ao XPT, o coletor aponta para a placa', mira.pessoas === 16 && mira.erro < 1.5 && mira.longe < 3.2, mira);
  const par = await pg.evaluate(() => MEDIR.par()); chk('duas pessoas lado a lado não se mexem iguais', par.mao > 0.005 && par.cabeca > 0.01, par);
  const linhas = Array.from({length: 33}, () => 0n); for (const [, x, y, w] of fs.readFileSync(path.join(RAIZ, 'qr', 'expedicao.svg'), 'utf8').match(/<path d="([^"]+)"/)[1].matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w; i++) linhas[y - 4] |= 1n << BigInt(32 - (x - 4 + i));
  chk('o QR atrás da prancheta é o de qr/expedicao.svg', fs.readFileSync(path.join(RAIZ, 'galpao', 'js', 'pessoas.js'), 'utf8').includes(linhas.map(l => l.toString(16).padStart(9, '0')).join(' ')), linhas.slice(0, 2).map(String));

  // ---------- o corpo inteiro, com a malha de verdade, nas duas cenas ----------
  const inteiro = await pg.evaluate(async () => {
    const T = V3.tempo, acha = (l, n, a, k) => T.plano.find(p => p.g && p.rua.lado === l && p.rua.n === n && p.area === a && p.k === k), r = {maior: {}, fim: 0, n: 0}, junta = x => { r.n++; if (x.fim) r.fim++; for (const k in x.r) r.maior[k] = Math.max(r.maior[k] || 0, x.r[k]); };
    for (const l of ['B', 'A']) junta(await MEDIR.corpo('stage', {rua: V3.RUAS.find(r => r.lado === l && r.n === 4), quantas: 1})); for (const o of [['B', 3, 'r', 7], ['A', 5, 'r', 12], ['A', 3, 'r', 8], ['B', 5, 's', 0], ['A', 3, 's', 0], ['B', 6, 'r', 17]]) { const p = acha(...o); if (p) junta(await MEDIR.corpo('saida', {p})); } return r;
  });
  chk('nas cenas, nenhuma parte do corpo entra numa gaiola', inteiro.fim === inteiro.n && inteiro.n > 6 && Object.entries(inteiro.maior).every(([k, v]) => v <= (/^(tronco|cabeça)/.test(k) ? 0.06 : 0.2)), inteiro);

  // ---------- a saída de cada tipo de lugar, com o mapa cheio ----------
  for (const [nome, ilhotas, quais] of [['sem ilhotas', false, ['B2r3', 'B4r7', 'B6r8', 'B7r17', 'B1r8', 'B5s0', 'A1r8', 'A3s1', 'A5r12', 'A7r0', 'A2r17', 'B3r10', 'A7r8']], ['com ilhotas', true, ['B2i2', 'B4r1', 'B5r13', 'A3i0', 'A6r2', 'A1r17', 'B7r6']]]) {
    const cheio = await pg.evaluate(ilhotas => MEDIR.encher({ilhotas}), ilhotas), s = await pg.evaluate(l => MEDIR.saidas(l), quais);
    chk(`saída ${nome}: nenhuma gaiola encosta em outra, na carretilha, na esteira nem em gente`, cheio > 290 && Object.values(s.menor).every(m => m[0] >= 0), s.menor); chk(`saída ${nome}: todas chegam, sem salto, e as vizinhas voltam ao lugar`, s.chegou === quais.length && !s.recusou.length && !s.presas.length && !s.fora.length && s.indo === 0 && s.salto < 0.2, s);
  }
  const parou = await pg.evaluate(async () => {                        // desfazer no meio do caminho, com as vizinhas abertas
    MEDIR.encher({ilhotas: true}); const g = V3.gaiolas.lista.find(g => g && g.rua && g.rua.lado === 'B' && g.rua.n === 4 && g.area === 'i' && g.k === 1), p = V3.figurante({pose: 'parado', vulto: 0}); let fim = null;
    V3.saida.levar(g, p, {aoFim: ok => { fim = ok; }}); await V3.adiantar(2.6); const abertas = V3.gaiolas.lista.filter(q => q && (q.dx || q.dz)).length; V3.saida.parar(g); const some = p.some; await V3.adiantar(1); return {fim, abertas, sobrou: V3.gaiolas.lista.filter(q => q && (q.dx || q.dz)).length, g: V3.gaiolas.lista[g.i] === g, some, indo: V3.diretor.andando()};
  });
  chk('saída desfeita no meio: a gaiola e a pessoa somem e as vizinhas voltam', parou.fim === false && parou.abertas > 4 && parou.sobrou === 0 && !parou.g && parou.some && parou.indo === 0, parou);
  await pg.context().close();
};

PARTES.cenas = async () => {
  // ---------- as cenas do stage e da saída ----------
  for (const [nome, de, passos, tempo] of [['stage', 'B3', 6, 40], ['saida', 'B7r0', 6, 90]]) {
    pg = await g.pagina({passo: true, tam: {width: 160, height: 90}, busca: Object.assign({vista: 'geral', semui: 1, de}, LEVE)});
    const r = await pg.evaluate(async ([nome, tempo]) => {
      V3.cena.visible = false; V3.tempo.tocando = false; for (const d of V3.cenas.lista.values()) if (d.sempre) d.roda = c => c.espera(1e9); V3.cenas.parar(); await V3.adiantar(1);      // quem trabalha ou só passa por ali, sem parar, fica fora da conta
      const estado = () => ({gente: V3.pessoas.filter(p => !p.some).length, semRota: V3.gaiolas.lista.filter(g => g && g.rua && !g.rota).length, presas: V3.tempo.plano.filter(p => p.presa).length, telas: document.querySelectorAll('.replica').length, legenda: document.getElementById('legenda').hidden, tortas: V3.gaiolas.lista.filter(g => g && (g.dx || g.dz)).length, naCena: V3.cena.children.length, limpa: document.body.classList.contains('comtela')});
      const roda = async (ate = 1e9) => { const n0 = V3.cenas.diario.length; let foi = null; V3.cenas.tocar(nome, null, {ensaio: true, camera: false}).then(ok => { foi = ok; }); for (let t = 0; t < tempo * 4 && foi === null; t++) { await V3.adiantar(0.25, 0.05); if (foi === null && V3.cenas.diario.length - n0 >= ate) { V3.cenas.parar(nome); break; } if (!(t % 20)) await new Promise(ok => setTimeout(ok, 5)); } const n = V3.cenas.diario.length - n0; for (let t = 0; t < tempo && (V3.diretor.andando() || t < 1); t++) await V3.adiantar(1, 0.05); return {foi, n}; };
      await roda(); const antes = estado(), mem = () => [V3.ren.info.memory.geometries, V3.ren.info.memory.textures], m0 = mem(), cheia = await roda(), depois = estado(), m1 = mem(), cortes = []; for (let n = 1; n < cheia.n; n++) { await roda(n); const e = estado(); if (JSON.stringify(e) !== JSON.stringify(antes)) cortes.push([n, e]); }
      return {antes, depois, cheia, cortes, m0, m1};
    }, [nome, tempo]);
    chk(`cena ${nome}: vai até o fim, com todos os passos`, r.cheia.foi === true && r.cheia.n >= passos, r); chk(`cena ${nome}: no fim, tudo volta ao que era`, JSON.stringify(r.antes) === JSON.stringify(r.depois) && r.antes.semRota === 0 && r.antes.telas === 0, r);
    chk(`cena ${nome}: parada em qualquer passo, devolve tudo`, r.cortes.length === 0, r.cortes); chk(`cena ${nome}: a memória volta ao que era`, r.m1[0] <= r.m0[0] && r.m1[1] <= r.m0[1], [r.m0, r.m1]); await pg.context().close();
  }
};

PARTES.ar = async () => {
  // ---------- as duas cenas como no ar, em cada rua dos dois lados ----------
  pg = await g.pagina({passo: true, tam: {width: 160, height: 90}, busca: Object.assign({vista: 'geral', semui: 1}, LEVE)});
  const noAr = await pg.evaluate(async () => {
    V3.cena.visible = false; V3.tempo.tocando = false; const T = V3.tempo, LUGAR = [['r', 0], ['r', 4], ['r', 8], ['r', 9], ['r', 13], ['r', 17], ['s', 0]], r = {ruins: [], n: 0, maior: 0};
    const toca = async (nome, dados, ate) => { let foi = null, t = 0; const fim = V3.cenas.tocar(nome, dados, {camera: false}); if (!fim) return [null, 0]; fim.then(ok => { foi = ok; }); await new Promise(ok => setTimeout(ok, 0)); await Promise.all([...V3.carregando]); for (; t < ate && foi === null; t++) { await V3.adiantar(1, 0.1); await new Promise(ok => setTimeout(ok, 0)); } return [foi, t]; };
    for (const [i, rua] of V3.RUAS.entries()) {
      const [area, k] = LUGAR[i % 7], p = T.plano.find(p => p.g && !p.g.y && p.rua === rua && p.area === area && p.k === k) || T.plano.find(p => p.g && !p.g.y && p.rua === rua);
      for (const [nome, dados] of [['stage', {rua, quantas: 2}], ['saida', {p}]]) { const [foi, t] = await toca(nome, dados, 140); r.n++; r.maior = Math.max(r.maior, t); if (foi !== true) r.ruins.push([nome, rua.lado + rua.n + p.area + p.k, foi, t]); }
    }
    V3.novaCena('presa', {titulo: 'presa', pronta: true, limite: 3, roda: c => c.quando(() => false)}); r.presa = await toca('presa', null, 8); return r;
  });
  const ficha = await pg.evaluate(async () => {                        // a tela do sistema ao lado é só a ficha da rua, inteira no quadro, e acende o que mudou
    const t = V3.replica.abrir('painel', {ver: {v: 'rua', side: 'B', r: 3}}); await Promise.all([...V3.carregando]); t.comecar(); const w = t.pagina.contentWindow, D = w.document, some = q => [...D.querySelectorAll(q)].every(e => w.getComputedStyle(e).visibility === 'hidden' || w.getComputedStyle(e).display === 'none'), p = D.querySelector('.panel'), espera = ms => new Promise(ok => setTimeout(ok, ms)), cortadas = [];
    for (const rua of V3.RUAS) { t.ver({v: 'rua', side: rua.lado, r: rua.n}); await espera(30); const c = D.querySelector('.panel .pc'); if (!c || c.offsetHeight > p.clientHeight || c.scrollWidth > p.clientWidth || D.querySelectorAll('.panel .rg .tl').length !== 18) cortadas.push(rua.lado + rua.n); }
    const quadro = p.getBoundingClientRect(), r = {some: some('.map,.bar,.zoom,.search,#toast,.panel .mais,.panel .mm'), inteira: quadro.width === w.innerWidth && quadro.height === w.innerHeight, cortadas}, g = V3.tempo.plano.find(p => p.g && p.rua.lado === 'A' && p.rua.n === 7 && p.area === 'r' && p.k === 3);
    t.ver({v: 'rua', side: 'A', r: 7}); await espera(30); t.saida(g); await espera(200); r.acendeu = D.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.matches('.tl.e') && !a.animationName).length; t.fechar(); r.fechou = document.querySelectorAll('.replica').length; await espera(600); r.sobrou = document.querySelectorAll('.replica-sai').length; return r;
  });
  chk('a tela ao lado é só a ficha da rua, inteira, nas 14 ruas', ficha.some && ficha.inteira && !ficha.cortadas.length, ficha); chk('a ficha acende o quadradinho que mudou, e some inteira no fim', ficha.acendeu === 1 && ficha.fechou === 0 && ficha.sobrou === 0, ficha);
  chk('no ar, o stage e a saída vão até o fim nas 14 ruas dos dois lados', noAr.n === 28 && !noAr.ruins.length, noAr); chk('uma cena que não termina se desfaz sozinha', noAr.presa[0] === false && noAr.presa[1] < 6, noAr.presa); await pg.context().close();
};

PARTES.peso = async () => {
  // ---------- o peso: quem deixar o galpão pesado de novo fica sabendo aqui ----------
  // Os limites têm uma folga pequena sobre o de hoje. Estourou? Antes de subir o limite, veja o que entrou: peça repetida vai em V3.lote, com longe e
  // ermo; o que anda e faz sombra avisa com V3.vivo ou V3.viva e chama V3.sombraViva(), não V3.sombra().
  pg = await g.pagina({passo: true, tam: {width: 1280, height: 720}, busca: {vista: 'geral', semui: 1, nitidez: 0.4}});
  const peso = await pg.evaluate(async () => {
    const F = V3.fluidez, R = V3.ren, r = {}, ve = async () => { await V3.adiantar(0.1, 0.05); return {milTriangulos: Math.round(F.desenhou.tri / 1000), pecas: F.desenhou.pecas}; }; await V3.adiantar(0.6, 0.1); r.geral = await ve();
    const f0 = F.refez.fixa, v0 = F.refez.viva; for (let i = 0; i < 4; i++) await V3.adiantar(0.4, 0.1); r.gente = {fixa: F.refez.fixa - f0, viva: F.refez.viva - v0};
    const p = V3.tempo.plano.find(p => p.g && p.rua.lado === 'B' && p.rua.n === 4 && p.area === 'r'), f1 = F.refez.fixa; V3.cenas.tocar('saida', {p}, {camera: false}); const v1 = F.refez.viva; for (let i = 0; i < 60; i++) await V3.adiantar(0.2, 0.05); r.saida = {fixa: F.refez.fixa - f1, viva: F.refez.viva - v1};
    // o mapa de sombras remendado a cada passo tem de ser igual a um feito do zero: nenhuma sombra esquecida no chão
    const ler = () => { const m = V3.sol.shadow.map, b = new Uint8Array(m.width * m.height * 4); R.readRenderTargetPixels(m, 0, 0, m.width, m.height, b); return b; }, nada = () => V3.adiantar(1e-6, 1e-6); await nada(); const a = ler(); V3.sombra(); await nada(); const z = ler(); r.fantasma = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i + 3] - z[i + 3] + (a[i + 2] - z[i + 2]) / 256) > 0.51) r.fantasma++; V3.cenas.parar('saida');
    const n0 = R.info.programs.length; for (const n of [0, 1, 2, 3]) { F.mudar(n); await V3.adiantar(0.05); } r.programas = R.info.programs.length - n0;
    V3.irPara('B', 1); await V3.adiantar(0.3, 0.1); r.ladoB = await ve(); r.placa = F.placa; return r;
  });
  chk('peso: a visão geral e o Lado B cabem no combinado', peso.geral.milTriangulos <= 680 && peso.geral.pecas <= 140 && peso.ladoB.milTriangulos <= 1200 && peso.ladoB.pecas <= 125, peso);
  chk('peso: gente andando não refaz a sombra do que está parado', peso.gente.fixa === 0 && peso.gente.viva > 0, peso.gente); chk('peso: numa saída, a sombra das paradas só se refaz quando uma gaiola começa a andar ou para', peso.saida.fixa > 0 && peso.saida.fixa <= 24, peso.saida);
  chk('a sombra remendada é igual à feita do zero: nenhuma fica esquecida no chão', peso.fantasma <= 20, peso.fantasma); chk('peso: trocar de nível não refaz nenhum programa da placa de vídeo', peso.programas === 0, peso.programas); await pg.context().close();
};

PARTES.placa = async () => {
  // ---------- o ritmo: economia parado, liso mexendo, e o aparelho lembrado ----------
  pg = await g.pagina({tam: {width: 96, height: 54}, busca: {vista: 'geral', semui: 1, nivel: 0, nitidez: 0.4}});
  const ritmo = await pg.evaluate(() => {
    const F = V3.fluidez, t = performance.now(), conta = (de, hz) => { let n = 0; for (let i = 0; i < hz * 2; i++) if (F.vez(de + i * 1000 / hz)) n++; return n / 2; }, r = {parado: conta(t + 20000, 60), descanso: conta(t + 400000, 60)};
    F.coberto = true; r.coberto = conta(t + 420000, 60); F.coberto = false; F.agir(900); r.agindo = conta(t + 430000, 60); F.acordar(900); r.mexendo = conta(t + 440000, 60); r.rapida = conta(t + 460000, 144); return Object.assign(r, {placa: F.placa});
  });
  chk('o ritmo: 60 mexendo, 30 parado, 20 no descanso, 5 com uma janela por cima', ritmo.mexendo >= 59 && ritmo.rapida <= 75 && ritmo.parado >= 28 && ritmo.parado <= 31 && ritmo.descanso >= 18 && ritmo.descanso <= 21 && ritmo.coberto >= 4 && ritmo.coberto <= 6, ritmo); chk('só um detalhe se mexe e a placa dá conta: também 60', ritmo.agindo >= 59, ritmo.agindo);
  // e, desta vez, com o navegador dizendo que prepara os programas da placa em paralelo, como nos computadores de verdade: nenhum material pode sair trocado
  await pg.context().addInitScript(() => { const P = WebGL2RenderingContext.prototype, ext = P.getExtension, ver = P.getProgramParameter; P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? {COMPLETION_STATUS_KHR: 37297} : ext.call(this, n); }; P.getProgramParameter = function (p, n) { return n === 37297 || ver.call(this, p, n); }; });
  await pg.context().addInitScript(placa => localStorage.setItem('galpao4d.aparelho', JSON.stringify({prova: 2, placa, nivel: 1, forca: 77, mexendo: 0.8, parado: 0.9})), ritmo.placa);
  await pg.goto(pg.url().replace(/nivel=0&nitidez=0.4/, 'medidor=1')); await pg.waitForSelector('#carga.fora, #carga.erro', {timeout: 120000, state: 'attached'}); await pg.waitForSelector('.medidor dl', {timeout: 60000, state: 'attached'});
  const volta = await pg.evaluate(() => ({forca: V3.fluidez.forca, nivel: V3.fluidez.nivel, fraco: V3.fraco, caixa: document.querySelector('.medidor').innerText.replace(/\s+/g, ' '), arame: (l => { V3.cena.traverse(o => { if (o.name === 'gaiola' && o.material.transparent && o.material.map) l.push(o.material.side); }); return l; })([])})); chk('os programas preparados em paralelo deixam o arame da gaiola com os dois lados', volta.arame.includes(2), volta.arame); chk('o aparelho já medido abre no nível lembrado, sem nova prova, e o medidor mostra os números', volta.forca === 77 && volta.nivel <= 1 && volta.fraco && /quadros por segundo/.test(volta.caixa), volta); await pg.context().close();

  // ---------- um ponto do galpão em cada ponto da tela: 1% de diferença já borrava a imagem inteira ----------
  for (const [nome, w, h, dpr, certo] of [['tablet, 2560 x 1350', 1445, 762, 1.7717, true], ['computador a 125%', 1536, 730, 1.25, true], ['computador', 1366, 650, 1, true], ['celular, onde o teto poupa a placa', 412, 700, 2.625, false]]) {
    const ctx = await g.br.newContext({viewport: {width: w, height: h}, deviceScaleFactor: dpr, hasTouch: dpr > 1.5}); pg = await ctx.newPage(); await pg.goto(`http://127.0.0.1:${g.porta}/galpao/?passo=1&painel=1&modulos=chao`); await pg.waitForSelector('#carga.fora, #carga.erro', {timeout: 120000, state: 'attached'});
    const r = await pg.evaluate(() => { const c = document.querySelector('#cena'), b = c.getBoundingClientRect(); return {imagem: [c.width, c.height], quadro: [V3.imagem.w, V3.imagem.h], tela: [b.width * devicePixelRatio, b.height * devicePixelRatio]}; }), exato = r.imagem.every((v, i) => Math.abs(v - r.tela[i]) < 1) && r.quadro.every((v, i) => Math.abs(v - r.imagem[i]) < 1.01);
    chk(`nitidez, ${nome}: ${certo ? 'um ponto da imagem em cada ponto da tela' : 'menos pontos do que a tela'}`, exato === certo, r); await ctx.close();
  }

  // ---------- a placa de vídeo solta a página (outro aplicativo na frente, computador que dormiu) e devolve ----------
  pg = await g.pagina({passo: true, tam: {width: 640, height: 600}, busca: {vista: 'B', semui: 1, nitidez: 0.6}});      // com menos pontos que a tela: só uma parte do quadro é usada
  // a janela muda de tamanho com a imagem a 60%: o quadro novo nasce inteiro na placa, e a imagem é a mesma, maior (704 de largura ainda usa a mesma lente)
  const fotinha = () => pg.evaluate(async () => { await V3.adiantar(1e-6, 1e-6); V3.imagem.desenhar(); const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}); c.width = 80; c.height = 75; x.drawImage(V3.ren.domElement, 0, 0, 80, 75); return [...x.getImageData(0, 0, 80, 75).data]; }), f0 = await fotinha(); await pg.setViewportSize({width: 704, height: 660}); await pg.waitForFunction(() => V3.imagem.w === 704); const f1 = await fotinha(), dif = f0.reduce((n, v, i) => n + Math.abs(v - f1[i]), 0) / f0.length;
  chk('a janela mudou de tamanho com a imagem a 60%: a mesma imagem, maior', dif < 9, dif); await pg.setViewportSize({width: 640, height: 600}); await pg.waitForFunction(() => V3.imagem.w === 640);
  const solta = () => { const e = V3.ren.getContext().getExtension('WEBGL_lose_context'); e.loseContext(); return new Promise(ok => setTimeout(() => { e.restoreContext(); ok(); }, 300)); };
  const voltou = await pg.evaluate(async solta => {
    const foto = () => { const w = V3.imagem.ew, h = V3.imagem.eh, b = new Uint8Array(w * h * 4); V3.ren.readRenderTargetPixels(V3.imagem.alvo(), 0, 0, w, h, b); return b; }, nada = () => V3.adiantar(1e-6, 1e-6), tela = () => { V3.imagem.desenhar(); const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}); c.width = 160; c.height = 150; x.drawImage(V3.ren.domElement, 0, 0, 160, 150); return x.getImageData(0, 0, 160, 150).data; }, muda = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return +(d / a.length).toFixed(2); }; const p = V3.tempo.plano.find(p => p.g && p.rua.lado === 'B' && p.rua.n === 5 && p.area === 'r'); V3.cenas.tocar('saida', {p}, {camera: false}); await V3.adiantar(6, 0.05); await nada();
    const antes = tela(), a = foto(), na = V3.pessoas.filter(q => !q.some).length; await (0, eval)(`(${solta})`)(); for (let i = 0; i < 200 && (V3.fluidez.perdida || !V3.fluidez.voltas); i++) await new Promise(ok => setTimeout(ok, 50)); await nada(); const naTela = muda(antes, tela()), dif = muda(a, foto());
    let chao = null; V3.cena.traverse(o => { if (o.name === 'chao') chao = o.material.map; }); return {dif, naTela, clara: Math.round(antes.reduce((n, v) => n + v, 0) / antes.length), voltas: V3.fluidez.voltas, gente: [na, V3.pessoas.filter(q => !q.some).length], cena: V3.cenas.tocando('saida'), guardadas: [chao, V3.M.caixa.map].map(t => t.image.getContext('2d').getContextAttributes().willReadFrequently), certo: V3.fluidez.conferir()};
  }, solta.toString());
  chk('a placa soltou e devolveu: a mesma imagem, com a cena e as pessoas no mesmo ponto', voltou.dif < 0.6 && voltou.naTela < 1.2 && voltou.clara > 60 && voltou.voltas === 1 && voltou.gente[0] === voltou.gente[1] && voltou.cena && voltou.certo, voltou); chk('as pinturas ficam na memória do computador, e não só na placa', voltou.guardadas.every(Boolean), voltou.guardadas);
  const antesDeSumir = await pg.evaluate(() => V3.cam.position.toArray()), abriu = pg.waitForEvent('framenavigated', {timeout: 60000}); await pg.evaluate(solta => { let chao = null; V3.cena.traverse(o => { if (o.name === 'chao') chao = o.material.map; }); const c = chao.image, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); (0, eval)(`(${solta})`)(); }, solta.toString());
  await abriu; await pg.waitForSelector('#carga.fora', {timeout: 120000, state: 'attached'}); const deNovo = await pg.evaluate(async () => { await V3.adiantar(0.2, 0.05); return {p: V3.cam.position.toArray(), certo: V3.fluidez.conferir(), erros: V3.erros}; });
  chk('se até a pintura se perdeu, a página se abre de novo sozinha, no mesmo lugar', deNovo.certo && !deNovo.erros.length && Math.hypot(...deNovo.p.map((v, i) => v - antesDeSumir[i])) < 1, [antesDeSumir, deNovo]); await pg.context().close();
};

PARTES.passeio = async () => {
  // ---------- quem leva a gaiola: o cotovelo sempre para baixo ----------
  pg = await g.pagina({passo: true, tam: {width: 96, height: 54}, busca: Object.assign({vista: 'geral', semui: 1}, LEVE)});
  const cotovelo = await pg.evaluate(async () => {
    V3.cena.visible = false; let menor = 9, sobe = 0, n = 0; const J = V3.modelo('pessoa').juntas, junta = (k, m) => { const j = J[k + 'D']; return V3.noCorpo(q, k + m, m === 'D' ? j[0] : -j[0], j[1], j[2]).y; }, q = V3.figurante({pose: 'leva', luva: true, vulto: 0}), p = V3.tempo.plano.find(p => p.g && p.rua.lado === 'A' && p.rua.n === 3 && p.area === 'r' && p.k === 8); V3.saida.levar(p.g, q);
    V3.animar(() => { for (const m of ['D', 'E']) if (!q.some && q.presa[m] && q.presa[m].k >= 1) { n++; const o = junta('braco', m), c = junta('antebraco', m), m1 = junta('mao', m); menor = Math.min(menor, o - c); sobe = Math.max(sobe, c - (o + m1) / 2); } }, true); await V3.adiantar(24, 0.05); return {menor: +menor.toFixed(2), sobe: +sobe.toFixed(2), n};      // menor: o quanto o cotovelo fica abaixo do ombro; sobe: o quanto ele passa da linha reta entre o ombro e a mão
  });
  chk('quem leva a gaiola fica com o cotovelo para baixo, a saída inteira', cotovelo.n > 100 && cotovelo.menor > 0.1 && cotovelo.sobe < 0.04, cotovelo); await pg.context().close();

  // ---------- o passeio: um voo baixo por dentro do galpão, que entra e gira em cada setor ----------
  pg = await g.pagina({passo: true, tam: {width: 640, height: 600}, busca: Object.assign({vista: 'B'}, LEVE)});
  const rota = await pg.evaluate(() => {
    const S = {recebimento: [36, -40, 48, -30], flow: [6, -40, 36, -29], esteira: [12, -28, 17, 33], ladoB: [-13, -28, 14, 25], xpt: [-13, 25, 42, 40], ladoA: [15, -28, 42, 25], ps: [-25, -40, -14, -30], veiculos: [-49, -41, -26, -30], big: [-49, -28, -26, 8], tintas: [-49, 9, -26, 29], reatribuicao: [-49, 30, -17, 40]};
    const DE_PASSAGEM = ['recebimento', 'ps', 'veiculos', 'reatribuicao'], r = {setores: {}, alto: 0, baixo: 99, deCima: 0, fora: 0, rapida: 0, gira: 0, picos: 0, calma: 0, volta: +V3.rotaDoPasseio.volta.toFixed(1)}, passo = 0.02, {X0, X1, Z0, Z1} = V3.CASA; let antes = null, noPico = false;
    for (let t = 0; t <= V3.rotaDoPasseio.volta; t += passo) {
      const [p, a] = V3.rotaDoPasseio.onde(t), d = Math.hypot(p[0] - a[0], p[2] - a[2]), g = Math.atan2(p[0] - a[0], p[2] - a[2]) * 180 / Math.PI; r.alto = Math.max(r.alto, p[1]); r.baixo = Math.min(r.baixo, p[1]); r.deCima = Math.max(r.deCima, Math.atan2(p[1] - a[1], d) * 180 / Math.PI); if (p[0] < X0 + 1 || p[0] > X1 - 1 || p[2] < Z0 + 1 || p[2] > Z1 - 1) r.fora++;
      const dg = antes ? Math.abs((g - antes.g + 540) % 360 - 180) : 0; if (antes) { const v = Math.hypot(...p.map((v, i) => v - antes.p[i])) / passo; r.rapida = Math.max(r.rapida, v); r.gira = Math.max(r.gira, dg / passo); if (v < 7) { r.calma += passo; noPico = false; } else if (v > 20 && !noPico) { noPico = true; r.picos++; } }
      for (const n in S) { const [x0, z0, x1, z1] = S[n]; if (a[0] < x0 || a[0] > x1 || a[2] < z0 || a[2] > z1) continue; const s = r.setores[n] = r.setores[n] || {seg: 0, giro: 0, perto: 99}; s.seg += passo; s.giro += dg; s.perto = Math.min(s.perto, d); } antes = {p, g};
    }
    r.faltam = Object.keys(S).filter(n => { const s = r.setores[n]; return !s || (DE_PASSAGEM.includes(n) ? s.seg > 1.2 || s.perto > 15 : s.seg < 1.5 || s.giro < 14 || s.perto > 14); }); r.comeca = V3.rotaDoPasseio.onde(0)[2]; r.calma = Math.round(r.calma); for (const n in r.setores) r.setores[n] = Object.values(r.setores[n]).map(v => +v.toFixed(1)).join(' '); const [p0] = V3.rotaDoPasseio.onde(0), [p1] = V3.rotaDoPasseio.onde(V3.rotaDoPasseio.volta - 1e-6); r.emenda = Math.hypot(...p0.map((v, i) => v - p1[i])); return r;
  });
  chk('o passeio entra e gira no Lado A, no Lado B, no XPT, na esteira, no Flow, na BIG e nas tintas, e só passa pelo recebimento, PS, veículos e reatribuição', rota.faltam.length === 0 && rota.comeca === 'B', rota);
  chk('o passeio é uma volta só e rápida: dispara de um setor para o outro e freia em cada um', rota.volta > 20 && rota.volta < 28 && rota.picos >= 9 && rota.calma >= 12, rota);
  chk('o passeio é baixo e por dentro: nunca de cima, nunca por fora, sem emenda', rota.alto < 10 && rota.baixo > 4.9 && rota.deCima < 38 && rota.fora === 0 && rota.rapida < 60 && rota.gira < 110 && rota.emenda < 0.01, rota);

  // ---------- modo standby: 10 minutos parado no mapa, e o passeio começa sozinho ----------
  const descanso = await pg.evaluate(async () => {
    const r = {}, placa = () => { const e = document.querySelector('#standby'), b = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && e.textContent === 'Modo standby' && b.left < 40 && b.top < 40; }, parado = async (ms, seg = 0.2) => { V3.fluidez.semToque(ms); await V3.adiantar(seg, 0.05); return V3.descansando(); };
    V3.cena.visible = false; await V3.adiantar(0.5, 0.05); V3.cam.position.x += 3.21; V3.ctl.target.x += 3.21; V3.mexeram(); await V3.adiantar(0.2, 0.05); r.cedo = await parado(590000) || placa();
    const ocioso = V3.ponte.ocioso; V3.ponte.ocioso = () => false; r.comJanela = await parado(600001); V3.ponte.ocioso = ocioso; const toca = V3.cenas.tocando; V3.cenas.tocando = n => n === 'saida' || toca(n); r.comCena = await parado(600001); V3.cenas.tocando = toca;
    window.ANTES = [...V3.cam.position.toArray(), ...V3.ctl.target.toArray(), V3.cam.fov]; r.comecou = await parado(600001) && document.body.classList.contains('filme') && placa(); await parado(600001, 2.2); r.anda = 0; let p = V3.cam.position.clone();
    for (let i = 0; i < 30; i++) { await parado(600001, 1); if (V3.cam.position.distanceTo(p) > 0.5) r.anda++; p.copy(V3.cam.position); } r.segue = V3.descansando(); return r;
  });
  await pg.mouse.move(300, 300); await pg.evaluate(() => V3.adiantar(1, 0.05)); await pg.evaluate(async () => { V3.fluidez.semToque(600001); await V3.adiantar(0.3, 0.05); }); await pg.mouse.move(302, 300); const treme = await pg.evaluate(async () => { await V3.adiantar(0.2, 0.05); return V3.descansando(); });
  await pg.mouse.move(330, 300); const acordou = await pg.evaluate(async () => { await V3.adiantar(0.1, 0.05); const r = {naHora: !V3.descansando() && getComputedStyle(document.querySelector('#standby')).display === 'none'}; await V3.adiantar(0.6, 0.05); const c = [...V3.cam.position.toArray(), ...V3.ctl.target.toArray(), V3.cam.fov]; r.longe = Math.max(...c.map((v, i) => Math.abs(v - ANTES[i]))); return Object.assign(r, {barras: !document.body.classList.contains('filme'), cartao: !document.querySelector('#info').hidden, livre: V3.ctl.enabled}); });
  chk('modo standby: começa sozinho com 10 minutos parado no mapa, com o aviso no canto, e não para', !descanso.cedo && descanso.comecou && descanso.anda > 28 && descanso.segue, descanso); chk('modo standby: não começa com uma janela aberta nem no meio de uma cena', !descanso.comJanela && !descanso.comCena, descanso);
  chk('modo standby: mexeu o mouse, para na hora e volta ao ponto exato, sem abrir nada; mesa que treme não acorda', treme && acordou.naHora && acordou.longe < 0.02 && acordou.barras && !acordou.cartao && acordou.livre, [treme, acordou]); await pg.context().close();
};

PARTES.luz = async () => {
  // ---------- nada pisca com a câmera andando: nas partes calmas do passeio, nenhuma gaiola que está na tela troca de peça; as trocas ficam para a corrida ----------
  for (const [nome, tam] of [['placa de vídeo boa', {width: 1366, height: 768}], ['computador comum', {width: 960, height: 540}]]) {
    pg = await g.pagina({passo: true, tam, busca: {painel: 1, semao: 1}});
    const r = await pg.evaluate(async () => {
      V3.ren.render = () => {}; V3.irPara('passeio'); await V3.adiantar(1.5, 0.05); const L = V3.gaiolas.lista, v = new THREE.Vector3(), r = {comum: V3.fraco, calma: 0, corrida: 0, junto: 0, arames: 0, quadros: 0, nitidez: 0}; let antes = L.map(g => g && g.n), onde = V3.cam.position.clone();
      for (let t = 0; t < V3.rotaDoPasseio.volta - 0.2; t += 1 / 20) {
        await V3.adiantar(1 / 20, 1 / 20); r.quadros++; V3.cam.updateMatrixWorld(); let agora = 0, arames = 0; const devagar = V3.cam.position.distanceTo(onde) * 20 < 5; onde.copy(V3.cam.position);
        L.forEach((g, i) => { if (!g) return; if (g.n > 2) arames++; const a = antes[i]; antes[i] = g.n; if (!a || !g.n || a === g.n) return; v.set(g.x, 1.4, g.z).project(V3.cam); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) agora++; }); r[devagar ? 'calma' : 'corrida'] += agora; if (devagar && agora) (r.quando = r.quando || []).push([+t.toFixed(2), agora]); r.junto = Math.max(r.junto, agora); r.arames = Math.max(r.arames, arames);
      } r.cabem = V3.cena.children.filter(o => o.name === 'gaiola' && o.isInstancedMesh).reduce((m, o) => (o.count > o.instanceMatrix.count ? m + 1 : m), 0); return r;
    });
    chk(`passeio, ${nome}: nas partes calmas nenhuma gaiola troca de peça na frente de quem olha`, r.comum === (tam.height < 560) && r.quadros > 400 && r.calma === 0 && r.corrida > 40, r); chk(`passeio, ${nome}: a quantidade de gaiolas com os arames de verdade respeita o limite`, r.arames > 30 && r.arames <= (r.comum ? 48 : 112) && r.cabem === 0, r); await pg.context().close();
  }
  // ---------- a sombra não cintila: o mesmo instante com a tela deslocada em 3 pontos sai igual, sem pontinhos ----------
  pg = await g.pagina({passo: true, tam: {width: 800, height: 600}, busca: {painel: 1, semao: 1}});
  await pg.evaluate(() => {
    const foto = () => { const c = V3.ren.domElement, gl = V3.ren.getContext(), b = new Uint8Array(c.width * c.height * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, b); return {W: c.width, H: c.height, b}; }, L = (b, i) => b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11;
    window.OLHAR = async (p, a) => { V3.cam.position.set(...p); V3.ctl.target.set(...a); V3.cam.lookAt(V3.ctl.target); V3.mexeram(); await V3.adiantar(0.2, 0.1); };
    window.CINTILA = async () => { const D = 3, f = []; for (const dx of [0, D]) { V3.cam.setViewOffset(innerWidth, innerHeight, dx, 0, innerWidth, innerHeight); V3.nivelar(); await V3.adiantar(0, 0); f.push(foto()); } V3.cam.clearViewOffset(); const [x, y] = f, {W, H} = x; let n = 0, pouco = 0, muito = 0; for (let j = 0; j < H; j++) for (let i = D; i < W; i++) { const d = Math.abs(L(x.b, (j * W + i) * 4) - L(y.b, (j * W + i - D) * 4)); n++; if (d > 12) pouco++; if (d > 40) muito++; } return {pouco: +(pouco / n * 1000).toFixed(2), muito: +(muito / n * 1000).toFixed(2)}; };
    /** As gaiolas que estão na distância da troca, primeiro com a peça a e depois com a b: a diferença média de claro e escuro (vies) e o quanto a imagem muda. */
    const era = V3.longeDaCamera; let forca = 0, perto = 0, longe = 0; V3.longeDaCamera = (x, y, z) => { const d = era(x, y, z); return y !== 1.4 || !forca || d < perto || d > longe ? d : (forca === 4 ? 0 : forca === 3 ? 20 : 45) + d * 0.001; };
    window.TROCA = async (a, b, de, ate) => { const f = []; perto = de; longe = ate; for (const n of [a, b]) { forca = n; V3.nivelar(); await V3.adiantar(0, 0); V3.nivelar(); await V3.adiantar(0, 0); f.push(foto()); } forca = 0; const [x, y] = f, {W, H} = x; let s = 0, v = 0; for (let i = 0; i < W * H * 4; i += 4) { const d = L(y.b, i) - L(x.b, i); s += Math.abs(d); v += d; } return {vies: +(v / W / H).toFixed(2), muda: +(s / W / H).toFixed(2)}; };
  });
  for (const t of [2, 11.5, 17]) { const r = await pg.evaluate(async t => { await OLHAR(...V3.rotaDoPasseio.onde(t)); return CINTILA(); }, t); chk(`luz: aos ${t} s do passeio, nenhum pontinho cintila na sombra`, r.muito === 0 && r.pouco < 1.5, r); }
  // ---------- a peça de longe e a de perto têm a mesma luz: a gaiola não acende nem apaga quando troca ----------
  for (const [nome, p, a] of [['de frente', [5, 9, 50], [3, 1, 10]], ['de lado', [-48, 9, 0], [-10, 1, -2]], ['por trás', [2, 9, -42], [3, 1, 0]]]) { const r = await pg.evaluate(async ([p, a]) => { await OLHAR(p, a); return TROCA(2, 3, 26, 40); }, [p, a]); chk(`luz: ${nome}, a gaiola de longe tem a mesma luz da de perto`, Math.abs(r.vies) < 3 && r.muda > 0.2, r); }
  const r = await pg.evaluate(async () => { await OLHAR([4, 5, 21], [3, 1, 10]); return TROCA(3, 4, 0, 16); }); chk('luz: ao lado da câmera, a peça completa quase não muda a imagem', Math.abs(r.vies) < 0.5 && r.muda > 0.05 && r.muda < 3, r); await pg.context().close();
};

PARTES.sair = async () => {
  // ---------- prever: antes de a câmera sair do lugar, tudo o que o passeio usa já está na placa de vídeo ----------
  pg = await g.pagina({passo: true, tam: {width: 96, height: 54}, busca: {vista: 'geral', semui: 1, nitidez: 0.4}});
  const subiu = await pg.evaluate(async () => {
    const P = WebGL2RenderingContext.prototype, n = {}; for (const f of ['bufferData', 'texStorage2D', 'texImage2D', 'linkProgram']) { const era = P[f]; P[f] = function () { n[f] = (n[f] || 0) + 1; return era.apply(this, arguments); }; }
    V3.irPara('passeio'); for (let t = 0; t < V3.rotaDoPasseio.volta + 2; t += 0.2) await V3.adiantar(0.2, 0.1); return n;
  });
  chk('prever: no passeio inteiro nenhuma peça, pintura ou programa novo sobe para a placa de vídeo', !Object.keys(subiu).length, subiu); await pg.context().close();

  // ---------- sair: o mouse mexe em 20 instantes sorteados, do voo até a primeira rua (segundos negativos) ao fim da volta ----------
  // O quadro que está na tela é comparado com o mesmo instante desenhado de novo sem deixar nada de fora por não estar à vista. Quem ficou faltando aparece como
  // uma mancha: um quadradinho de 3 por 3 pontos quase todo trocado. Uma gaiola lá longe que passou da peça simples para a outra só troca o contorno, e não conta.
  pg = await g.pagina({passo: true, tam: {width: 480, height: 300}, busca: {vista: 'B', nitidez: 0.75}});
  await pg.evaluate(() => {
    const foto = () => { const q = V3.imagem.alvo(), b = new Uint8Array(q.width * q.height * 4); V3.ren.readRenderTargetPixels(q, 0, 0, q.width, q.height, b); return b; }, onde = () => [...V3.cam.position.toArray(), ...V3.ctl.target.toArray(), V3.cam.fov];
    window.FALTA = async () => {      // V3.adiantar(0, 0) desenha de novo sem o tempo andar
      const a = foto(), era = V3.naVista, troca = V3.podeTrocar; V3.naVista = () => true; V3.podeTrocar = () => false; V3.nivelar(); await V3.adiantar(0, 0); const b = foto(); V3.naVista = era; V3.podeTrocar = troca; V3.nivelar();      // cada uma com a peça que tem: só conta quem faltou
      const W = V3.imagem.alvo().width, d = new Uint8Array(a.length / 4); let manchas = 0; for (let i = 0; i < d.length; i++) d[i] = Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]) > 30;
      for (let i = W + 1; i < d.length - W - 1; i++) if (d[i - W - 1] + d[i - W] + d[i - W + 1] + d[i - 1] + d[i] + d[i + 1] + d[i + W - 1] + d[i + W] + d[i + W + 1] > 5) manchas++; return manchas; };
    window.COMECAR = async (vista, t) => { V3.irPara(vista, 1); V3.cena.visible = false; await V3.adiantar(0.3, 0.1); V3.cam.position.x += 1.37; V3.ctl.target.x += 1.37; V3.mexeram(); await V3.adiantar(0.2, 0.1); window.ERA = onde(); V3.fluidez.semToque(600001); await V3.adiantar(1.6 + t, 0.1); V3.cena.visible = true; await V3.adiantar(0.05, 0.05); return {t: +t.toFixed(1), vista, noPasseio: V3.descansando(), falta: [await FALTA()]}; };
    window.SAIR = async () => { const r = {falta: []}; await V3.adiantar(1 / 30, 1 / 30); r.naHora = !V3.descansando() && !document.body.classList.contains('filme'); r.falta.push(await FALTA()); await V3.adiantar(0.2, 0.05); r.falta.push(await FALTA()); await V3.adiantar(0.5, 0.05); r.falta.push(await FALTA()); r.longe = Math.max(...onde().map((v, i) => Math.abs(v - ERA[i]))); r.livre = V3.ctl.enabled && !V3.voando() && document.querySelector('#info').hidden; return r; };
  });
  const cego = await pg.evaluate(async () => { const era = V3.naVista, a = V3.cam.position.clone(); V3.naVista = (x, y, z, ...r) => Math.hypot(x - a.x, z - a.z) < 30 && era(x, y, z, ...r); V3.nivelar(); await V3.adiantar(0.05, 0.05); const n = await FALTA(); V3.naVista = era; V3.nivelar(); return n; }); chk('sair: a conta do que falta enxerga quem ficou de fora', cego > 200, cego);
  const VISTAS = ['B', 'A', 'geral', 'big', 'esteira', 'flow'], l = []; for (let i = 0; i < 20; i++) {
    const a = await pg.evaluate(([vista]) => COMECAR(vista, Math.random() * (V3.rotaDoPasseio.volta + 1.5) - 1.5), [VISTAS[i % VISTAS.length]]); await pg.mouse.move(60 + i * 17, 60 + i % 2 * 40); const b = await pg.evaluate(() => SAIR()); l.push(Object.assign(a, b, {falta: a.falta.concat(b.falta)}));
  }
  chk('sair: em 20 instantes sorteados, o standby para no primeiro quadro', l.every(q => q.noPasseio && q.naHora && q.livre), l.filter(q => !q.noPasseio || !q.naHora || !q.livre)); chk('sair: não falta nada em nenhum quadro, nem no do passeio, nem no primeiro depois do mouse, nem no caminho de volta', l.every(q => q.falta.length === 4 && q.falta.every(n => !n)), l.filter(q => q.falta.some(n => n)));
  chk('sair: a câmera volta ao ponto exato', l.every(q => q.longe < 0.001), l.map(q => [q.t, q.vista, q.longe])); chk('sair: nenhum erro nem aviso no console', !g.sujeira.length, g.sujeira); await pg.context().close();
};

PARTES.bugs = async () => {
  // ---------- bugs que já aconteceram e não podem voltar ----------
  pg = await g.pagina({passo: true, tam: {width: 1280, height: 720}, busca: {}}); await pg.evaluate(() => V3.adiantar(0.5));
  const peca = () => pg.evaluate(async () => {
    const im = V3.cena.children.filter(o => o.isInstancedMesh && o.name.startsWith('lote:') && o.geometry.attributes.pele && o.count > 40)[0], v = {}, p = im.geometry.attributes.pele.array, m = im.instanceMatrix.array;
    for (let k = 0; k < im.count; k++) v[[12, 13, 14].map(j => m[k * 16 + j].toFixed(3)).join()] = [0, 1, 2, 3].map(j => p[k * 4 + j].toFixed(4)).join(); return v;
  });
  const cx1 = await peca(); await pg.evaluate(async () => { V3.irPara('B', 1); await V3.adiantar(0.3); }); const cx2 = await peca(), comuns = Object.keys(cx1).filter(k => cx2[k]);
  chk('a caixa é a mesma de qualquer lugar: nem o tom nem a forma mudam quando a câmera anda', comuns.length > 20 && comuns.every(k => cx1[k] === cx2[k]), [comuns.length, comuns.filter(k => cx1[k] !== cx2[k]).length]);
  await pg.evaluate(async () => { V3.irPara('geral', 1); await V3.adiantar(0.2); V3.mexeram(); window.refez = 0; const tam = V3.imagem.tamanho; V3.imagem.tamanho = (...o) => { window.refez++; return tam(...o); }; document.querySelector('#bSaida').click(); await V3.adiantar(1.5, 1 / 15); });
  await pg.mouse.click(420, 330); const cenaBotao = await pg.evaluate(async () => {
    await V3.adiantar(0.3, 1 / 15); const r = {fechar: getComputedStyle(document.querySelector('#bFechar')).display, camera: V3.naMao(), ficha: !!document.querySelector('#info:not([hidden])'), refez: window.refez};
    document.querySelector('#bFechar').click(); await V3.adiantar(4, 1 / 15); r.voltou = V3.vistas.atual().tipo === 'geral' && !V3.voando(); r.limpo = !document.body.classList.contains('comtela'); return r;
  });
  chk('durante a cena, um toque no galpão não rouba a câmera nem abre ficha, e Fechar volta para a visão geral', cenaBotao.fechar === 'block' && !cenaBotao.camera && !cenaBotao.ficha && cenaBotao.voltou && cenaBotao.limpo, cenaBotao);
  chk('abrir a ficha ao lado não refaz a imagem inteira a cada quadro', cenaBotao.refez === 0, cenaBotao.refez);
  await pg.route('**/replica/**', r => r.abort()); const semRede = await pg.evaluate(async () => {
    const r = {}; document.querySelector('#bSaida').click(); await V3.adiantar(8, 1 / 15); r.gente = V3.cenas.tocando('saida'); r.fechar = getComputedStyle(document.querySelector('#bFechar')).display; r.semFicha = !document.querySelector('.replica.on');
    document.querySelector('#bFechar').click(); await V3.adiantar(2.5, 1 / 15); r.acabou = !V3.cenas.tocando('saida') && !document.body.classList.contains('comtela'); return r;
  });
  chk('sem rede, a cena segue sem a ficha, e o Fechar continua na tela', semRede.gente && semRede.fechar === 'block' && semRede.semFicha && semRede.acabou, semRede);
  g.sujeira.splice(0, g.sujeira.length, ...g.sujeira.filter(t => !/ERR_FAILED|Failed to load resource/.test(String(t)))); await pg.context().close();
};

(async () => {
  g = await abrirGalpao(); for (const p of Object.keys(PARTES)) if (!so.length || so.includes(p)) await PARTES[p]();
  chk('nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
  console.log(falhas ? `galpão: FALHAS: ${falhas}` : 'galpão: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('galpão: parou:', e); process.exit(1); });
