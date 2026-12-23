// A lista de conferência do encaixe, que se confere sozinha: abre o painel de verdade com o mapa 4D, bipa como um coletor e diz, item por item,
// o que já está como o dono pediu e o que falta. Não entra em todos.js: é para usar enquanto se encaixa, e no fim tudo tem de dar OK.
//   node telas/encaixe.js              com o galpao/js/diretor.js que estiver na pasta
//   node telas/encaixe.js --receita    com a receita do diretor que está em equipe/LEVAR-PARA-O-PAINEL.md
'use strict';
const fs = require('fs'), path = require('path');
const {montar, criarVigia, esperar, qrDe, EXPED, QRG} = require('./comum');
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/, rua = (lado, n) => qrDe('rua', lado, n);
let falta = 0; const diz = (nome, certo, veio) => { if (!certo) falta++; console.log(`${certo ? 'OK   ' : 'FALTA'} ${nome}${certo || veio === undefined ? '' : '  ' + JSON.stringify(veio).slice(0, 260)}`); };
const receita = () => { const t = fs.readFileSync(path.join(__dirname, '..', '..', 'equipe', 'LEVAR-PARA-O-PAINEL.md'), 'utf8'), i = t.indexOf('```js\n// galpao/js/diretor.js'); return t.slice(i + 6, t.indexOf('```', i + 6)); };

(async () => {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 60, args: EM_3D}), pg = await d.abrir('painel', 'computador', 'about:blank', {viewport: {width: 960, height: 480}}); aceitar.set(pg, DO_SOFTWARE);
  if (process.argv.includes('--receita')) await pg.route('**/galpao/js/diretor.js*', r => r.fulfill({contentType: 'text/javascript', body: receita()}));
  for (const [n, rota, r] of [[1, 'VF1', rua('B', 1)], [2, 'VF2', rua('B', 1)], [3, 'VC4', rua('A', 1)], [4, 'VG1', rua('B', 2)], [5, 'VG2', rua('B', 2)]]) d.noStage(n, rota, r);
  await pg.goto(`${d.PAINEL}&mapa=4d&rapido&semao`); diz('o painel abre com o galpão no lugar da planta', await esperar(pg, () => MAPA4D.vivo(), null, 60000));
  await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 5, null, 8000);
  await pg.evaluate(() => {                                            // dentro do galpão: anota, a cada quadro, quem está em frente a cada rua e o que está andando
    const V = window.G4 = document.querySelector('iframe').contentWindow.V3, r = window.REG = {bips: [], maisDeUm: 0, sumiu: 0, picoAndando: 0}; V.ren.setPixelRatio(0.25);
    window.naFrente = (lado, n) => { const f = V.frenteDaRua(V.RUAS.find(r => r.lado === lado && r.n === n)); return V.pessoas.filter(p => !p.some && p.vulto > 0.5 && Math.hypot(p.x - f.x, p.z - f.z) < 0.7).length; };
    const manda = V.ponte.estado; V.ponte.estado = e => { r.chegou = performance.now(); manda(e); };
    V.animar(() => { r.picoAndando = Math.max(r.picoAndando, V.diretor.andando()); }, true);
  });
  const conta = () => pg.evaluate(() => G4.ponte.retrato().length), ate = (f, a, ms) => esperar(pg, f, a, ms), desde = () => pg.evaluate(() => Math.round(performance.now() - REG.chegou));

  // ---------- stage ----------
  d.noStage(6, 'VG3', rua('B', 2)); await ate(() => G4.ponte.retrato().length === 6, null, 8000); let veio = await ate(() => naFrente('B', 2) === 1, null, 4000), ms = await desde();
  diz('bip de stage: em até 1 segundo, uma pessoa em frente à rua certa', veio && ms < 1000 + 400, {veio, ms}); diz('a gaiola do bip mostra a rota', await pg.evaluate(() => G4.ponte.retrato().some(c => c.r.includes('VG3'))));
  d.noStage(7, 'VG4', rua('B', 2)); await ate(() => G4.ponte.retrato().length === 7, null, 8000); await pg.waitForTimeout(2500); diz('outro bip na mesma rua: continua uma pessoa só, no mesmo lugar', await pg.evaluate(() => naFrente('B', 2)) === 1, await pg.evaluate(() => naFrente('B', 2)));
  await pg.waitForTimeout(6000); diz('quem bipou não some: continua ali', await pg.evaluate(() => naFrente('B', 2)) === 1);

  // ---------- saída ----------
  const antes = await pg.evaluate(() => G4.fluidez.refez.fixa), t0 = Date.now(); d.outro('saida', {gaiola: QRG(3), expedicao: EXPED, dev: 'X2', nome: 'Mais um coletor'}); await ate(() => G4.ponte.retrato().length === 6, null, 8000);
  veio = await ate(() => naFrente('A', 1) === 1, null, 4000); ms = await desde(); diz('bip de saída: em até 1 segundo, a pessoa em frente à rua da gaiola', veio && ms < 1400, {veio, ms});
  veio = await ate(() => G4.diretor.andando() === 1, null, 9000); diz('outra pessoa leva a gaiola, por V3.saida', veio); const levando = veio && await ate(() => { const o = G4.diretor.indo()[0]; return !!o && G4.pessoas.some(p => !p.some && p.vulto > 0.5 && Math.hypot(p.x - o.x, p.z - o.z) < 3); }, null, 9000); diz('ela vai junto da gaiola, com a rota escrita', levando);
  d.noStage(8, 'VF5', rua('B', 1)); diz('no meio da saída, o bip de outro coletor, em outra rua, entra na hora', await ate(() => G4.ponte.retrato().length === 7, null, 8000) && (levando ? await ate(() => naFrente('B', 1) === 1, null, 4000) : false));
  diz('o coletor que mudou de rua leva a pessoa junto: ela não fica em duas', await ate(() => naFrente('B', 2) === 0, null, 3000));
  veio = levando && await ate(() => G4.diretor.andando() === 0, null, 120000); const ficou = await pg.evaluate(() => [naFrente('A', 1), naFrente('B', 1)]); diz('a gaiola e quem leva somem na expedição, e quem bipou fica', veio && ficou.join() === '1,1', {veio, ficou}); const seg = (Date.now() - t0) / 1000, fixas = await pg.evaluate(() => G4.fluidez.refez.fixa) - antes;
  diz('leve: a sombra do que está parado se refaz no máximo 2 vezes por segundo', fixas / seg <= 2, {fixas, seg: Math.round(seg)});

  // ---------- o que não anima ----------
  await pg.evaluate(() => { openTudo(); }); d.outro('saida', {gaiola: QRG(1), expedicao: EXPED}); const n = await conta(); await ate(n => G4.ponte.retrato().length === n - 1, n, 8000); await pg.waitForTimeout(800);
  diz('com uma janela do painel por cima: sem animação, e o galpão em descanso', await pg.evaluate(() => G4.diretor.andando() === 0 && G4.fluidez.coberto)); await pg.evaluate(() => { closeTudo(); });
  await pg.evaluate(() => { REG.picoAndando = 0; }); await pg.evaluate(() => stageAoVivo(['VS1'], {side: 'B', rua: 3}, true)); await pg.waitForTimeout(3500); diz('stage feito no próprio painel: aparece sem ninguém em frente à rua', await pg.evaluate(() => naFrente('B', 3)) === 0);
  d.outro('saida', {gaiola: QRG(2), expedicao: EXPED}); d.novoDia(); await ate(() => G4.ponte.retrato().length === 0, null, 9000); await pg.waitForTimeout(500); diz('novo dia: tudo para, e nada fica andando', await pg.evaluate(() => G4.diretor.andando() === 0));
  diz('console limpo', !sujeira.length && await pg.evaluate(() => G4.erros.length === 0), sujeira.slice(0, 3));
  console.log(`\n${falta ? `faltam ${falta}` : 'tudo certo'}\nConfira com os olhos: a ficha da direita como o dono aprovou (placa, quadradinhos com as rotas, sombra da rua), o quadradinho que acende no mesmo instante do bip, a rua ou a gaiola escolhida destacada no 4D, e a câmera sem tampar quem bipou.`);
  await d.fechar(); process.exit(falta ? 1 : 0);
})().catch(e => { console.log('PAROU', e.message.slice(0, 500)); process.exit(1); });
