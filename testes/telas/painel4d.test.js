// O painel inteiro com o mapa 4D (?mapa=4d): cada botão, cada linha de lista e cada endereço que levava a planta para um lugar leva o galpão para
// o mesmo lugar, com tudo cabendo na parte livre da tela; e o que se faz pelo painel (stagear, sair, desfazer) aparece no galpão, na mesma vista.
//   node telas/painel4d.test.js [lugares acoes telas]
'use strict';
const {montar, criarVigia, esperar, qrDe, EXPED, QRG} = require('./comum'), DIA = require('./dia-exemplo');
const SO = process.argv.slice(2), faz = p => !SO.length || SO.includes(p);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 600)); } };
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/, rua = (lado, n) => qrDe('rua', lado, n);

/** Uma página do painel com o 4D pronto, e o que se confere nela. */
async function pronta(d, aceitar, nome, tela, aparelho = 'computador') {
  const pg = await d.abrir(nome, aparelho, 'about:blank', Object.assign({viewport: tela}, aparelho === 'computador' ? {} : {deviceScaleFactor: 1})); aceitar.set(pg, DO_SOFTWARE); await pg.goto(`${d.PAINEL}&painel&mapa=4d&rapido&semao`);
  chk(`${nome}: o 4D abriu`, await esperar(pg, () => MAPA4D.vivo(), null, 60000), await pg.evaluate(() => MAPA4D.motivo));
  await pg.evaluate(() => {
    const W = window.W = document.querySelector('iframe').contentWindow, V = window.V = W.V3; V.ren.render = () => {}; W.Math.random = () => 0.99;      // a imagem não é conferida aqui (sem desenhar, tudo anda dez vezes mais rápido), e o sorteio das ruas fechadas (1 em 12) não entra
    /** Espera a câmera chegar (o relógio do galpão anda depressa) e diz onde ela está. alvo: os lugares da planta que têm de caber na tela. */
    window.assenta = async alvo => {
      for (let n = 0; n < 12; n++) { await V.adiantar(0.8, 0.4); if (!V.voando()) { await V.adiantar(0.4, 0.2); if (!V.voando()) break; } }
      const v = V.vistas.atual(), L = V.vistas.lugar(v), c = V.vistas.guardar(), longe = Math.max(...c.p.map((n, i) => Math.abs(n - L.p[i])), ...c.a.map((n, i) => Math.abs(n - L.a[i]))), r = MAPA4D.livre();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const q = new W.THREE.Vector3(), w = V.GAIOLA.w / 2, z = V.GAIOLA.d / 2;
      for (const b of alvo) { const x = V.X((b[0] + b[2]) / 2), pz = V.Z(b[3]) - z; for (const i of [-w, w]) for (const k of [-z, z]) for (const y of [0, V.GAIOLA.h || 2.9]) { q.set(x + i, y, pz + k).project(V.cam); const X = (q.x + 1) / 2 * innerWidth, Y = (1 - q.y) / 2 * innerHeight; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
      const p = panel.getBoundingClientRect(), aberta = panel.classList.contains('on'), barra = Math.max(...[...$('.bar').children].map(e => e.getBoundingClientRect().bottom));
      return {v: {tipo: v.tipo, lado: v.lado, rua: v.rua, n: (v.pontos || []).length}, longe, voando: V.voando(), cabe: x0 >= r.x0 - 2 && x1 <= r.x1 + 2 && y0 >= r.y0 - 2 && y1 <= r.y1 + 2, enche: Math.max((x1 - x0) / (r.x1 - r.x0), (y1 - y0) / (r.y1 - r.y0)), caixa: [x0, y0, x1, y1].map(Math.round), livre: [r.x0, r.y0, r.x1, r.y1].map(Math.round),
        coberta: r.y0 < barra - 1 || (aberta && (innerWidth >= 900 ? r.x1 > p.left + 1 : r.y1 > innerHeight - p.height + 1)), st: [st.v, st.side || (st.code ? curSide() : ''), st.r || st.code || ''].join(' ').trim()};
    };
    window.daRua = (l, n) => [...G[l][n - 1].slots, ...G[l][n - 1].sslots]; window.doLado = l => G[l].flatMap((_, i) => daRua(l, i + 1)); window.doXpt = l => G.xpt[l].slots.filter(Boolean); window.das = f => S.cages.filter(c => c.st === 'arm' && f(c)).map(slotOf);
  });
  /** O painel só pede a câmera dois quadros depois do toque: espera por eles, por mais devagar que a máquina esteja, antes de medir. */
  const pediu = () => pg.evaluate(() => new Promise(fim => { let faltam = 4; const quadro = () => { if (--faltam) requestAnimationFrame(quadro); else fim(); }; requestAnimationFrame(quadro); }));
  /** Faz e confere: a vista do galpão, a câmera no lugar certo e tudo dentro da parte livre da tela. alvo: conta feita na página. */
  const leva = async (oque, f, vista, alvo, st, minimo = 0.55) => {
    await f(); await pg.waitForTimeout(60); await pediu(); const r = await pg.evaluate(a => assenta(new Function('return ' + a)()), alvo);
    chk(`${nome} · ${oque}`, Object.keys(vista).every(k => r.v[k] === vista[k]) && r.longe < 0.01 && !r.voando && r.cabe && r.enche > minimo && !r.coberta && (!st || r.st === st), r); return r;
  };
  return {pg, leva, clica: s => () => pg.click(s)};
}

// ================= cada caminho do painel, com o mouse e o teclado =================
async function lugares() {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D});
  d.noStage(1, 'VS1', rua('B', 3)); d.noStage(2, 'VS1', rua('B', 3)); d.noStage(3, 'VS1', rua('B', 3)); d.noStage(4, 'VS2', rua('B', 3)); d.noStage(5, 'VC4', rua('A', 5)); d.noStage(6, 'VC5', rua('A', 5)); d.aCaminho(7, 'VS2', rua('B', 3));
  const {pg, leva, clica} = await pronta(d, aceitar, 'computador', {width: 1240, height: 700}); await esperar(pg, () => V.ponte.retrato().length === 6, null, 6000);
  const nenhum = "[...doLado('B'), ...doLado('A'), ...doXpt('B'), ...doXpt('A')]", VS1 = "das(c => c.r.includes('VS1') && c.area !== 's')", VS1eSombra = "das(c => c.r.includes('VS1'))", tl = (r, a = '') => `.panel .tl[data-code="${r}"]:not(.foi)${a}`;

  await leva('ao abrir: a visão geral', async () => {}, {tipo: 'geral'}, nenhum, 'home', 0.4);
  await leva('tocar no chão de uma rua: o lado dela', async () => { const p = await pg.evaluate(() => { const a = V.RUAS.find(r => r.lado === 'B' && r.n === 3).area, q = new W.THREE.Vector3((a[0] + a[2]) / 2 + 2, 0.15, (a[1] + a[3]) / 2).project(V.cam); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; }); await pg.mouse.click(...p); await esperar(pg, () => st.v === 'side', null, 3000); }, {tipo: 'lado', lado: 'B'}, "doLado('B')", 'side B');
  await leva('a rua na lista', clica('.rr[data-r="3"]'), {tipo: 'rua', lado: 'B', rua: 3}, "daRua('B', 3)", 'rua B 3');
  await leva('um quadradinho da rua: as gaiolas da rota', clica(tl('VS1', ':not(.sm)')), {tipo: 'pontos', n: 1}, VS1, 'route B VS1', 0.05);
  await leva('Ver sombra: a que ficou na rua e as da sombra, juntas na tela', clica('[data-act="som"]'), {tipo: 'pontos', n: 3}, VS1eSombra, 'som B VS1');
  await leva('Voltar, da sombra para a rota', clica('#bBack'), {tipo: 'pontos', n: 1}, VS1, 'route B VS1', 0.05);
  await leva('Voltar, da rota para a rua', clica('#bBack'), {tipo: 'rua', lado: 'B', rua: 3}, "daRua('B', 3)", 'rua B 3');
  await leva('Voltar, da rua para o lado', clica('#bBack'), {tipo: 'lado', lado: 'B'}, "doLado('B')", 'side B');
  await leva('o XPT na lista', clica('.rr[data-x]'), {tipo: 'xpt', lado: 'B'}, "doXpt('B')", 'xpt B');
  await leva('Esc, do XPT para o início', () => pg.keyboard.press('Escape'), {tipo: 'geral'}, nenhum, 'home', 0.4);
  await leva('a busca e o Enter', async () => { await pg.fill('#q', 'VC4'); await pg.press('#q', 'Enter'); }, {tipo: 'pontos', n: 1}, "das(c => c.r.includes('VC4'))", 'route A VC4', 0.05);
  await leva('o caminho no alto: Rua 5', clica('#crumbs .crumb[data-i="1"]'), {tipo: 'rua', lado: 'A', rua: 5}, "daRua('A', 5)", 'rua A 5');
  await leva('o caminho no alto: Lado A', clica('#crumbs .crumb[data-i="0"]'), {tipo: 'lado', lado: 'A'}, "doLado('A')", 'side A');
  await leva('o nome no alto: o início', clica('#bHome'), {tipo: 'geral'}, nenhum, 'home', 0.4);
  await leva('uma rota do Ver tudo', async () => { await pg.click('#bTudo'); await pg.click('#tudo .tile[data-code="VS1"]'); }, {tipo: 'pontos', n: 1}, VS1, 'route B VS1', 0.05);
  await leva('uma rota da Expedição', async () => { await pg.click('#bExp'); await pg.click('#exped .xr[data-code="VS2"]'); }, {tipo: 'pontos', n: 1}, "das(c => c.r.includes('VS2'))", 'route B VS2', 0.05);
  await leva('Ver no mapa, do Ver tudo: as ruas dos dois lados', async () => { await pg.click('#bTudo'); await pg.click('#tudo [data-mapa]'); }, {tipo: 'ruas'}, "[...doLado('B'), ...doLado('A')]", 'falta');
  await leva('Ver no mapa: o Lado A', clica('#falta [data-lado="A"]'), {tipo: 'lado', lado: 'A'}, "doLado('A')", 'falta A');
  await leva('fechar a faixa: o início', clica('#falta .xb'), {tipo: 'geral'}, nenhum, 'home', 0.4);
  await leva('Ver no mapa, da Expedição', async () => { await pg.click('#bExp'); await pg.click('#exped [data-mapa]'); }, {tipo: 'ruas'}, "[...doLado('B'), ...doLado('A')]", 'falta');
  for (const [h, vista, alvo, onde] of [['lado-a', {tipo: 'lado', lado: 'A'}, "doLado('A')", 'side A'], ['xpt-b', {tipo: 'xpt', lado: 'B'}, "doXpt('B')", 'xpt B'], ['xpt-a', {tipo: 'xpt', lado: 'A'}, "doXpt('A')", 'xpt A'], ['falta-expedir', {tipo: 'ruas'}, "[...doLado('B'), ...doLado('A')]", 'falta'], ['', {tipo: 'geral'}, nenhum, 'home']]) await leva(`o endereço #${h}`, () => pg.evaluate(h => { location.hash = h; }, h), vista, alvo, onde, h ? 0.55 : 0.4);

  // ---------- zoom, janela que muda de tamanho e as áreas sem stage ----------
  await leva('a rua, para o zoom', () => pg.evaluate(() => go({v: 'rua', side: 'A', r: 5})), {tipo: 'rua', lado: 'A', rua: 5}, "daRua('A', 5)", 'rua A 5');
  const perto = () => pg.evaluate(async () => { await V.adiantar(1.6, 0.1); return V.cam.position.distanceTo(V.ctl.target); }), d0 = await perto(); await pg.click('#zIn'); const d1 = await perto(); await pg.click('#zOut'); await pg.click('#zOut'); const d2 = await perto(); chk('o + aproxima e o − afasta', d1 < d0 * 0.8 && d2 > d0 * 1.2, [d0, d1, d2]);
  await leva('o ⤢ volta ao enquadramento', clica('#zFit'), {tipo: 'rua', lado: 'A', rua: 5}, "daRua('A', 5)", 'rua A 5');
  await leva('a janela muda de tamanho: a rua se encaixa de novo', () => pg.setViewportSize({width: 1000, height: 560}), {tipo: 'rua', lado: 'A', rua: 5}, "daRua('A', 5)", 'rua A 5');
  await pg.evaluate(() => V.ponte.tocou({tipo: 'area', nome: 'tint'})); chk('Tintas e pneus: abre o aviso, e o mapa fica onde está', await pg.evaluate(() => !$('#cons').hidden && $('#consT').textContent === 'Tintas e pneus' && st.v === 'rua')); await pg.click('#cons [data-close]');
  await leva('fechou o aviso: a mesma rua', async () => {}, {tipo: 'rua', lado: 'A', rua: 5}, "daRua('A', 5)", 'rua A 5');
  await leva('o botão das vistas: a planta de cima', () => pg.evaluate(() => { zVer.click(); $('#vst [data-vista="planta"]').click(); }), {tipo: 'planta'}, nenhum, 'rua A 5', 0.4);
  chk('console limpo', !sujeira.length, sujeira.slice(0, 4)); await d.fechar();
}

// ================= o que se faz pelo painel =================
async function acoes() {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D}); for (let n = 1; n < 5; n++) d.noStage(n, 'VS' + n, rua('B', 3)); d.noStage(5, 'VS1', rua('B', 3)); d.noStage(6, 'VC4', rua('A', 5));
  const {pg, leva, clica} = await pronta(d, aceitar, 'ações', {width: 1100, height: 640}); await esperar(pg, () => V.ponte.retrato().length === 6, null, 6000);
  const B3 = [{tipo: 'rua', lado: 'B', rua: 3}, "daRua('B', 3)", 'rua B 3'], tem = r => pg.evaluate(r => V.ponte.retrato().filter(c => c.r.includes(r)).length, r), igual = () => pg.evaluate(() => JSON.stringify(V.ponte.retrato().map(c => c.id).sort()) === JSON.stringify(S.cages.filter(c => c.st === 'arm').map(c => c.id).sort()));

  await leva('a rua aberta', () => pg.evaluate(() => go({v: 'rua', side: 'B', r: 3})), ...B3);
  const stagear = async r => { await pg.click('[data-mais]'); await pg.click('[data-stage="r"]'); await pg.waitForFunction(() => document.activeElement.id === 's2q'); await pg.fill('#s2q', r); await pg.press('#s2q', 'Enter'); };
  await leva('stagear pelo ⋯ da rua: a gaiola aparece, e o mapa continua na rua', () => stagear('VS8'), ...B3); chk('a gaiola nova está no galpão', await esperar(pg, () => V.ponte.retrato().some(c => c.r.includes('VS8')), null, 4000) && await esperar(pg, () => S.cages.some(c => c.r.includes('VS8') && c.id > 0), null, 6000) && await igual(), await tem('VS8'));
  chk('sem ninguém em frente à rua: pelo painel não há bip', !(await pg.evaluate(() => V.diretor.naRua().length)));
  await leva('a rota aberta, para dar a saída', async () => { await pg.fill('#q', 'VS2'); await pg.press('#q', 'Enter'); }, {tipo: 'pontos', n: 1}, "das(c => c.r.includes('VS2'))", 'route B VS2', 0.05);
  /** Dá a saída pelo painel: quem bipa aparece ao lado da rua, outro empurra a gaiola, e a câmera fica com eles até ela ir embora dali. */
  const daSaida = async nome => {
    await clica('[data-act="baixa"]')(); const r = await pg.evaluate(async () => { await V.adiantar(1, 0.1); const r = {comela: MAPA4D.comSaida(), vista: V.vistas.atual().tipo, andando: V.diretor.andando(), rua: V.diretor.naRua().join()}; for (let i = 0; i < 80 && MAPA4D.comSaida(); i++) await V.adiantar(0.5, 0.1); r.fim = !MAPA4D.comSaida(); r.aindaAnda = V.diretor.andando(); return r; });
    chk(`${nome}: quem bipa aparece, a gaiola sai andando e a câmera fica com ela até ela ir embora da rua`, r.comela && r.vista === 'pontos' && r.andando > 0 && r.rua === 'B3' && r.fim && r.aindaAnda > 0, r);
  };
  await daSaida('Saiu para a vaga'); await leva('a gaiola foi embora: o mapa volta para a rua', async () => {}, ...B3); chk('ela já não conta no galpão', !(await tem('VS2')), await tem('VS2'));
  await esperar(pg, () => /vaga|caminho/.test($('#tmsg').textContent) && $('#toast').classList.contains('on') && !gravando, null, 6000); await pg.click('#tact'); chk('Desfazer: ela volta ao mesmo lugar', await esperar(pg, () => V.ponte.retrato().some(c => c.r.includes('VS2')), null, 6000) && await esperar(pg, () => !gravando, null, 6000) && await igual(), await tem('VS2'));
  await leva('desfeito: o mapa continua na rua', async () => {}, ...B3);
  await leva('uma rota com gaiola na rua e na sombra', clica('.panel .tl[data-code="VS1"]:not(.sm)'), {tipo: 'pontos', n: 1}, "das(c => c.r.includes('VS1') && c.area !== 's')", 'route B VS1', 0.05);
  await daSaida('saiu a da rua'); await leva('e a câmera vai para a da sombra', async () => {}, {tipo: 'pontos', n: 1}, "das(c => c.r.includes('VS1'))", 'route B VS1', 0.05); await esperar(pg, () => !gravando, null, 6000);
  await daSaida('saiu a última, da sombra'); await leva('e o mapa volta para a rua', async () => {}, ...B3); await esperar(pg, () => !gravando, null, 6000); chk('e o galpão ficou igual à planilha', await igual());
  // a saída dada com o stage da mesma gaiola ainda sendo gravado: ela espera o número de verdade, e a planilha fica certa
  d.s.estado.atraso = 1200; await stagear('VS9'); await pg.waitForFunction(() => S.cages.some(c => c.r[0] === 'VS9' && c.id < 0)); await pg.evaluate(() => { const c = S.cages.find(c => c.r[0] === 'VS9'); saidaAoVivo([c], 'VS9'); saidaAoVivo([c], 'VS9'); }); chk('saída com o stage ainda gravando: o aviso sai na hora', /Gravando o stage de VS9/.test(await pg.evaluate(() => $('#tmsg').textContent)));
  await esperar(pg, () => S.cages.some(c => c.r[0] === 'VS9' && c.id > 0 && c.st === 'cam') && !gravando, null, 15000); d.s.estado.atraso = 40; const vs9 = d.planilha('estado'); chk('e a planilha guarda uma gaiola só, a caminho, com uma saída só', JSON.stringify(vs9.cages.filter(c => c.r[0] === 'VS9').map(c => c.st)) === '["cam"]' && vs9.ev.filter(e => e.tipo === 'saida' && e.rotas.includes('VS9')).length === 1, [vs9.cages.filter(c => c.r[0] === 'VS9'), vs9.ev.slice(-3)]);

  // ---------- os outros aparelhos ----------
  const r = d.noStage(20, 'VC9', rua('A', 5)); await esperar(pg, () => V.ponte.retrato().some(c => c.r.includes('VC9')), null, 6000);
  await leva('a rota que outro aparelho stageou', async () => { await pg.fill('#q', 'VC9'); await pg.press('#q', 'Enter'); }, {tipo: 'pontos', n: 1}, "das(c => c.r.includes('VC9'))", 'route A VC9', 0.05);
  await leva('outro aparelho desfez esse stage: o início, com o galpão inteiro', async () => { d.outro('desfazer', {evento: r.evento}); await esperar(pg, () => st.v === 'home', null, 6000); }, {tipo: 'geral'}, "[...doLado('B'), ...doLado('A')]", 'home', 0.4);
  await leva('a rua 5 do Lado A', () => pg.evaluate(() => go({v: 'rua', side: 'A', r: 5})), {tipo: 'rua', lado: 'A', rua: 5}, "daRua('A', 5)", 'rua A 5');
  await pg.evaluate(async () => { for (let i = 0; i < 120 && (V.diretor.andando() || V.diretor.naRua().length); i++) await V.adiantar(0.5, 0.1); });      // quem deu as saídas da rua 3 já foi embora
  d.outro('saida', {gaiola: QRG(6), expedicao: EXPED}); chk('saída no coletor, com a rua aberta: a pessoa aparece e a câmera não sai do lugar', await esperar(pg, () => V.diretor.naRua().length === 1 && V.diretor.andando() === 1, null, 8000) && await pg.evaluate(() => { const v = V.vistas.atual(); return v.tipo === 'rua' && v.rua === 5 && !V.naMao(); }), await pg.evaluate(() => [V.diretor.naRua(), V.diretor.andando()]));
  await leva('começou um novo dia: tudo volta ao começo', async () => { d.novoDia(); await esperar(pg, () => st.v === 'home', null, 8000); }, {tipo: 'geral'}, "[...doLado('B'), ...doLado('A')]", 'home', 0.4); chk('sem gaiola com rota, e quem bipava termina o gesto e vai embora', await esperar(pg, () => !V.ponte.retrato().length && !V.saida.indo().length && !V.diretor.naRua().length, null, 8000), await pg.evaluate(() => [V.ponte.retrato(), V.diretor.naRua(), V.saida.indo().length]));
  chk('console limpo', !sujeira.length, sujeira.slice(0, 4)); await d.fechar();
}

// ================= quatro tamanhos de tela, com a ficha aberta e fechada =================
async function telas() {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D}), dia = DIA.stage(), todas = "[...doLado('B'), ...doLado('A')]";
  for (const [nome, tela, aparelho] of [['tela grande', {width: 1920, height: 1080}], ['notebook', {width: 1366, height: 768}], ['tablet', {width: 1024, height: 768}], ['celular', {width: 412, height: 860}, 'celular']]) {
    const {pg, leva} = await pronta(d, aceitar, nome, tela, aparelho); await pg.evaluate(o => { o.ini = Date.now() + 9e6; o.seq += 5000; aplicarEstado(o); render(); }, dia); const vai = v => () => pg.evaluate(v => { go(v); }, v);
    await leva('fechada: a visão geral', async () => {}, {tipo: 'geral'}, todas, 'home', 0.4);
    await leva('aberta: o lado', vai({v: 'side', side: 'B'}), {tipo: 'lado', lado: 'B'}, "doLado('B')", 'side B'); await leva('aberta: a rua do Lado B', vai({v: 'rua', side: 'B', r: 5}), {tipo: 'rua', lado: 'B', rua: 5}, "daRua('B', 5)", 'rua B 5');
    await leva('aberta: a rua do Lado A', vai({v: 'rua', side: 'A', r: 3}), {tipo: 'rua', lado: 'A', rua: 3}, "daRua('A', 3)", 'rua A 3'); await leva('aberta: a rota', vai({v: 'route', code: 'VK2'}), {tipo: 'pontos'}, "das(c => c.r.includes('VK2') && c.area !== 's')", 'route A VK2', 0.05);
    await leva('aberta: o XPT', vai({v: 'xpt', side: 'A'}), {tipo: 'xpt', lado: 'A'}, "doXpt('A')", 'xpt A'); await leva('com a faixa: o que falta expedir', vai({v: 'falta', side: '', de: ''}), {tipo: 'ruas'}, todas, 'falta');
    await leva('fechou: a visão geral de novo', vai({v: 'home'}), {tipo: 'geral'}, todas, 'home', 0.4); await pg.context().close();
  }
  chk('console limpo', !sujeira.length, sujeira.slice(0, 4)); await d.fechar();
}

(async () => {
  for (const [nome, f] of Object.entries({lugares, acoes, telas})) if (faz(nome)) await f();
  console.log(falhas ? `painel 4D: FALHAS: ${falhas}` : 'painel 4D: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('painel 4D: parou:', e); process.exit(1); });
