// As rotas escritas em cima do mapa, na planta e no 4D: o mapa abre limpo; "Ver rotas no mapa" mostra as letras de cada rua (no início) ou a rota
// de cada gaiola (num lado, numa rua, no XPT), e o mesmo botão esconde; "Ver no mapa" mostra só o que falta expedir; a busca funciona em tudo;
// nenhum rótulo cobre outro, em nenhum tamanho de tela; e a rua fora de uso fica sombreada, sem mudar mais nada.
//   node telas/rotulos.test.js
'use strict';
const {montar, criarVigia, esperar, qrDe, EXPED, QRG} = require('./comum'), {abrirGalpao} = require('./galpao'), DIA = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), rua = (lado, n) => qrDe('rua', lado, n);
const arruma = t => t.split(' ').sort().join(' ');
const LETRAS = ['B', 'A'].flatMap(l => DIA.JUNTAS[l].map((x, i) => l + (i + 1) + ' ' + x.join(' ')));

// ================= na planta =================
async function naPlanta() {
  const {sujeira, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40}), pg = await d.abrir('planta', 'computador', d.PAINEL + '&mapa=2d&rapido');
  await esperar(pg, () => figurasProntas && document.body.classList.contains('ready'));
  const por = dia => pg.evaluate(o => { o.ini = Date.now() + 9e6; o.seq += 5000; aplicarEstado(o); render(); syncSprites(''); novas.clear(); rotular(); }, dia);
  const ver = f => pg.evaluate(f), espera = ms => pg.waitForTimeout(ms), faixas = () => ver(() => [...document.querySelectorAll('#rot .gl')].map(e => e.dataset.lado + e.dataset.r + ' ' + [...e.querySelectorAll('span')].map(s => s.textContent).filter(t => t !== '–').join(' '))), rotulos = () => ver(() => [...document.querySelectorAll('#rot .gr')].filter(e => e.offsetWidth).map(e => e.textContent));
  /** Quantos rótulos entram um no outro (os vizinhos da mesma faixa só se encostam) e quantos ficam embaixo de uma placa. */
  const cobertos = () => ver(() => { const l = [...document.querySelectorAll('#rot .gr, #rot .gl, #rot .gj, .zp .plate')].filter(e => e.offsetWidth && getComputedStyle(e).opacity !== '0').map(e => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (Math.min(l[i].right, l[j].right) - Math.max(l[i].left, l[j].left) > 1.2 && Math.min(l[i].bottom, l[j].bottom) - Math.max(l[i].top, l[j].top) > 0.8) n++; return n; });
  const botao = () => ver(() => { const b = document.querySelector('#bRotas'); return [b.offsetWidth > 0, [...b.querySelectorAll('span')].filter(s => s.offsetWidth).map(s => s.textContent).join(), b.getAttribute('aria-pressed')]; }), tocar = s => pg.click(s), onde = () => ver(() => [st.v, st.side || '', st.r || st.code || '']);

  await por(DIA.varias()); await espera(1500);
  chk('o mapa abre limpo', igual(await ver(() => [document.querySelector('#rot').textContent, document.querySelectorAll('.zp').length]), ['', 4]) && igual(await botao(), [true, 'Ver rotas no mapa', 'false']), [await botao(), await rotulos()]);
  await tocar('#bRotas'); await espera(900);
  chk('Ver rotas no mapa: as letras de cada rua, sem repetir', igual((await faixas()).map(arruma), LETRAS.map(arruma)), await faixas());
  chk('a letra que está ali fora do lugar fica em laranja, no fim', igual(await ver(() => [...document.querySelectorAll('#rot .gl .f')].map(e => e.closest('.gl').dataset.lado + e.closest('.gl').dataset.r + e.textContent)), ['B6H', 'B6L', 'A2H', 'A2L', 'A5H', 'A5L', 'A7VP', 'A7VQ']), await ver(() => [...document.querySelectorAll('#rot .gl .f')].map(e => e.closest('.gl').dataset.lado + e.closest('.gl').dataset.r + e.textContent)));
  chk('o mesmo botão vira Esconder rotas', igual(await botao(), [true, 'Esconder rotas', 'true']), await botao());
  chk('nenhuma faixa cobre outra nem as placas', await cobertos() === 0, await cobertos());
  await tocar('#bRotas'); await espera(500); chk('Esconder rotas limpa o mapa', igual(await faixas(), []) && (await botao())[1] === 'Ver rotas no mapa', await faixas());
  await tocar('#bRotas'); await tocar('#rot .gl[data-lado="A"][data-r="5"]'); chk('tocar na faixa abre a rua', igual(await onde(), ['rua', 'A', 5]), await onde());
  chk('na rua, a rota de cada gaiola dela', (await rotulos()).length === 18, await rotulos()); await ver(() => { go({v: 'xpt', side: 'A'}); }); await espera(300); chk('o XPT vazio fica sem rótulo', igual(await rotulos(), []), await rotulos());
  await ver(() => { go({v: 'side', side: 'B'}); }); await espera(1000); const doB = await rotulos();
  chk('no lado, a rota de cada gaiola do lado', doB.length === 126 && igual(doB.slice().sort(), DIA.varias().cages.filter(c => c.side === 'B').map(c => c.r[0]).sort()), doB.length); chk('sem um cobrir o outro', await cobertos() === 0, await cobertos());
  await pg.fill('#q', 'VQ2'); await pg.press('#q', 'Enter'); await espera(300); chk('a busca funciona com as rotas à vista', igual(await onde(), ['route', '', 'VQ2']) && igual(await rotulos(), []), await onde());
  await ver(() => { go({v: 'side', side: 'B'}); }); await espera(300); await tocar('#rot .gr[data-id="1"]'); chk('tocar no rótulo abre a rota da gaiola', (await onde())[0] === 'route', await onde());

  // ---------- o que falta expedir ----------
  await por(DIA.expedicao()); const noStage = DIA.expedicao().cages.filter(c => c.st === 'arm').length;
  for (const [de, abre] of [['#exped', '#bExp'], ['#tudo', '#bTudo']]) {
    await ver(() => { go({v: 'home'}); }); await tocar(abre); await tocar(de + ' [data-mapa]'); await espera(900);
    chk(de + ': Ver no mapa mostra só o que falta', (await rotulos()).length === noStage && igual(await onde(), ['falta', '', '']) && (await ver(() => [document.querySelector('#faltaT').textContent, location.hash, document.querySelector('#bRotas').offsetWidth, document.querySelector('#q').offsetWidth > 0])).join() === [`Faltam ${noStage} gaiolas para expedir`, '#falta-expedir', 0, true].join(), [await rotulos().then(l => l.length), await ver(() => document.querySelector('#faltaT').textContent)]);
    chk('sem um cobrir o outro ali', await cobertos() === 0, await cobertos()); await tocar('#falta [data-lado="A"]'); await espera(700); chk('um lado só', (await rotulos()).length === DIA.expedicao().cages.filter(c => c.st === 'arm' && c.side === 'A').length, null);
    await tocar('#bBack'); await tocar('#bBack'); chk('Voltar devolve à janela de onde veio', await ver(d => !document.querySelector(d).hidden, de).catch(() => null) !== false && await pg.evaluate(d => !document.querySelector(d).hidden, de), await onde()); await pg.evaluate(d => { document.querySelector(d).hidden = true; }, de);
  }
  await ver(() => { verNoMapa('exped'); }); await pg.fill('#q', 'VD5'); await pg.press('#q', 'Enter'); await espera(200); const foi = await onde(); await tocar('#bBack'); chk('a busca também funciona ali, e o Voltar volta para ali', igual(foi, ['route', '', 'VD5']) && igual(await onde(), ['falta', '', '']), [foi, await onde()]);
  const sai = DIA.expedicao(); DIA.sair(sai, sai.cages.find(c => c.st === 'arm')); sai.seq += 9000; await pg.evaluate(o => { o.ini = S.ini; o.seq += 9000; aplicarEstado(o); render(); }, sai); chk('a saída tira a gaiola dali na hora', (await rotulos()).length === noStage - 1 && (await ver(() => document.querySelector('#faltaT').textContent)).includes(String(noStage - 1)), await rotulos().then(l => l.length));
  await tocar('#falta .xb'); chk('o × volta ao mapa inteiro', igual(await onde(), ['home', '', '']), await onde());

  // ---------- rua fora de uso ----------
  const sombras = () => ver(() => [...document.querySelectorAll('#uso i:not(.sai)')].filter(e => e.offsetWidth).map(e => e.dataset.k).sort()), contas = () => ver(() => [...document.querySelectorAll('.zp [data-n]')].map(e => e.dataset.n).join()), antes = await contas();
  chk('nenhuma rua sombreada', igual(await sombras(), []), await sombras()); await ver(() => { go({v: 'rua', side: 'B', r: 7}); }); await espera(400); await tocar('[data-mais]'); await tocar('.uso'); chk('a chave liga', await ver(() => document.querySelector('.uso').getAttribute('aria-checked')) === 'true' && igual(await sombras(), ['B7', 'B7']), await sombras());
  await ver(() => { go({v: 'home'}); }); await espera(500); chk('a rua e a sombra dela ficam sombreadas no mapa, com as mesmas contas', igual(await sombras(), ['B7', 'B7']) && await contas() === antes, [await sombras(), await contas(), antes]);
  await ver(() => { go({v: 'side', side: 'A'}); }); chk('olhando o outro lado, não escurece duas vezes', igual(await sombras(), []), await sombras());
  await pg.reload(); await esperar(pg, () => document.body.classList.contains('ready')); await ver(() => { go({v: 'home'}); }); await espera(300); chk('continua depois de abrir de novo', igual(await sombras(), ['B7', 'B7']), await sombras());
  await por(DIA.comeco()); chk('e depois de Começar novo dia', igual(await sombras(), ['B7', 'B7']), await sombras()); await ver(() => { go({v: 'rua', side: 'B', r: 7}); }); await tocar('[data-mais]'); await tocar('.uso'); await espera(500); chk('a chave desliga', igual(await sombras(), []) && await ver(() => document.querySelectorAll('#uso i').length) === 0, await sombras());

  // ---------- a gaiola que acabou de entrar, com o mapa limpo ----------
  await ver(() => { verRotas = false; go({v: 'home'}); }); await por(DIA.comeco()); const dia = DIA.comeco(); DIA.stagear(dia, 'B', 2, 'r', 8, 'VG1'); await pg.evaluate(o => { o.ini = S.ini; o.seq += 20000; o.ev[0].seq = o.seq; aoMudar(o); }, dia); chk('a que acabou de entrar mostra a rota', igual(await rotulos(), ['VG1']), await rotulos());
  await pg.evaluate(() => { for (const k of novas.keys()) novas.set(k, 0); rotular(); }); await espera(300); chk('e depois some', igual(await rotulos(), []), await rotulos());

  // ---------- no celular ----------
  const cel = await d.abrir('celular', 'celular', d.PAINEL + '&painel&mapa=2d&rapido'); await esperar(cel, () => document.body.classList.contains('ready')); await cel.evaluate(o => { o.ini = Date.now() + 9e6; o.seq += 5000; aplicarEstado(o); render(); }, DIA.varias());
  const visivel = s => cel.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 && b.top >= 0; }, s);
  await cel.waitForTimeout(1300); await esperar(cel, () => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity), null, 8000);      // as barras acabaram de entrar
  chk('celular: o botão cabe ao lado da busca', await visivel('#bRotas') && await visivel('#q'), null); await cel.evaluate(() => { go({v: 'side', side: 'B'}); }); await cel.waitForTimeout(900); chk('num lado, o botão fica no painel', await visivel('[data-rotas]') && await cel.evaluate(() => document.body.classList.contains('pon')), null);
  await cel.click('[data-rotas]'); await cel.waitForTimeout(900); chk('ele dá lugar ao mapa, com as rotas', await cel.evaluate(() => !document.body.classList.contains('pon') && [...document.querySelectorAll('#rot .gr, #rot .gj')].some(e => e.offsetWidth)) && await visivel('#bRotas'), null); await cel.click('#bRotas'); await cel.waitForTimeout(300); chk('Esconder rotas traz o painel de volta', await cel.evaluate(() => document.body.classList.contains('pon')), null);
  chk('planta: console limpo', sujeira.length === 0, sujeira); await d.fechar();
}

// ================= no 4D, em cada tamanho de tela =================
async function noGalpao() {
  const G = await abrirGalpao(); try {
    await Promise.all([[1920, 1080], [1366, 768], [1366, 625], [412, 860]].map(async ([w, h]) => {
      const pg = await G.pagina({passo: true, tam: {width: w, height: h}, celular: w < 700, busca: {painel: 1, rapido: 1, semao: 1}}), nome = `${w}x${h}`;
      const r = await pg.evaluate(async ([w, h, dias]) => {
        const larga = w >= 900, sai = {}, contas = {B: 1, A: 1, xB: 0, xA: 0}; V3.ren.setPixelRatio(0.2); let topo = 84, direita = 20; V3.areaLivre = () => ({x0: larga ? 76 : 16, y0: topo, x1: w - direita, y1: h - 94});
        const cena = async (id, mostrar, ver) => { topo = mostrar.falta ? 140 : 84; direita = larga && mostrar.lado ? 432 : 20; V3.ponte.mostrar(Object.assign({contas}, mostrar)); V3.ponte.ver(ver, {ja: true}); await V3.adiantar(2.2, 0.1); const l = V3.rotulos.caixas(); let bate = 0; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (Math.abs(l[i].x - l[j].x) < (l[i].w + l[j].w) / 2 - 0.4 && Math.abs(l[i].y - l[j].y) < (l[i].h + l[j].h) / 2 - 0.4) bate++; sai[id] = {n: l.length, bate, menor: Math.min(...l.map(r => r.f)), tipos: [...new Set(l.map(r => r.tipo))].sort().join(), txt: l.map(r => r.id + ' ' + r.txt), fora: l.filter(r => r.x - r.w / 2 < 0 || r.x + r.w / 2 > w).length}; };
        for (const [dia, d] of Object.entries(dias)) {
          V3.ponte.estado(d); await V3.adiantar(0.3, 0.1); for (const g of V3.gaiolas.lista) if (g) g.novo = 0;
          await cena(dia + ' limpo', {}, {tipo: 'geral'}); await cena(dia + ' lista', {nomes: true}, {tipo: 'geral'}); await cena(dia + ' lado', {lado: 'B', nomes: true}, {tipo: 'lado', lado: 'B'}); await cena(dia + ' rua', {lado: 'A', rua: 5, nomes: true}, {tipo: 'rua', lado: 'A', rua: 5}); await cena(dia + ' falta', {falta: true}, {tipo: 'ruas'});
        }
        // ruas fora de uso: o véu escurece a rua e a sombra dela, e sai aos poucos
        const veu = V3.cena.getObjectByName('veu'); V3.ponte.mostrar({contas, paradas: [{lado: 'B', rua: 7}]}); V3.ponte.ver({tipo: 'geral'}, {ja: true}); await V3.adiantar(2); sai.parada = [veu.visible, veu.material.uniforms.quantas.value, +veu.material.uniforms.quanto.value[0].toFixed(2)]; V3.ponte.mostrar({contas}); await V3.adiantar(2); sai.usada = [veu.visible, veu.material.uniforms.quantas.value]; sai.erros = V3.erros; return sai;
      }, [w, h, {varias: DIA.varias(), stage: DIA.stage(), cheio: DIA.cheio()}]);
      const {parada, usada, erros, ...cenas} = r; for (const [id, c] of Object.entries(cenas)) {
        const [dia, que] = id.split(' '); chk(`${nome} ${id}: nenhum rótulo cobre outro nem sai da tela`, c.bate === 0 && (c.fora === 0 || que === 'rua'), [c.bate, c.fora]);
        if (que === 'limpo') chk(`${nome} ${id}: sem rótulo nenhum`, c.n === 0, c.txt); else chk(`${nome} ${id}: dá para ler (${c.menor.toFixed(1)})`, c.n > 0 && c.menor >= (w < 700 ? 5.8 : 8), c.menor);
        if (que === 'lista') chk(`${nome} ${id}: uma faixa por rua`, c.n === 14 && c.tipos === 'lista', [c.n, c.tipos]);
      }
      chk(`${nome}: as letras de cada rua`, igual(cenas['varias lista'].txt.map(t => t.replace(/ \d( |$)/, '$1')), LETRAS.map(t => t.trim())) || w < 700, cenas['varias lista'].txt); chk(`${nome}: a rua fora de uso escurece, e volta`, igual(parada, [true, 2, 0.6]) && igual(usada, [false, 0]), [parada, usada]); chk(`${nome}: sem erro`, erros.length === 0, erros);
    })); chk('4D: console limpo', G.sujeira.length === 0, G.sujeira);
  } finally { await G.fechar(); }
}

// ================= o painel com o 4D =================
async function noPainel() {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}); d.noStage(1, 'VF1', rua('B', 1)); d.noStage(2, 'VG2', rua('B', 2)); d.noStage(3, 'VF3', rua('B', 1)); d.noStage(4, 'VC4', rua('A', 1)); d.aCaminho(5, 'VC5', rua('A', 1));
  const pg = await d.abrir('painel 4D', 'computador', 'about:blank', {viewport: {width: 960, height: 540}}); aceitar.set(pg, /GPU stall|GL Driver Message/); await pg.goto(`${d.PAINEL}&mapa=4d&rapido&semao`); chk('o galpão abre', await esperar(pg, () => MAPA4D.vivo(), null, 60000), await pg.evaluate(() => MAPA4D.motivo));
  await pg.evaluate(() => { window.V = document.querySelector('iframe').contentWindow.V3; V.ren.setPixelRatio(0.25); }); const caixas = () => pg.evaluate(() => V.rotulos.caixas().map(r => r.txt).sort()), ate = l => esperar(pg, l => JSON.stringify(V.rotulos.caixas().map(r => r.txt).sort()) === l, JSON.stringify(l), 15000), onde = () => pg.evaluate(() => [st.v, st.side || '', st.r || st.code || '']);
  await pg.evaluate(() => { for (const g of V.gaiolas.lista) if (g) g.novo = 0; }); chk('abre limpo', await ate([]), await caixas()); await pg.click('#bRotas'); const LISTA = ['1 VC', '1 VF', '2 VG', '2', '3', '3', '4', '4', '5', '5', '6', '6', '7', '7'].sort(); chk('Ver rotas no mapa: as letras de cada rua', await ate(LISTA), await caixas());
  await pg.evaluate(() => V.ponte.tocou({tipo: 'rua', lado: 'B', rua: 1})); chk('com as rotas à vista, tocar numa rua abre a rua', igual(await onde(), ['rua', 'B', 1]) && await ate(['VF1', 'VF3']), [await onde(), await caixas()]); await pg.click('#bRotas'); chk('Esconder rotas limpa', await ate([]), await caixas());
  await pg.evaluate(() => { go({v: 'home'}); }); await pg.evaluate(() => V.ponte.tocou({tipo: 'rua', lado: 'B', rua: 1})); chk('com o mapa limpo, tocar numa rua abre o lado', igual(await onde(), ['side', 'B', '']), await onde());
  await pg.click('#bExp'); await pg.click('#exped [data-mapa]'); chk('Ver no mapa: só o que falta, dos dois lados', await ate(['VC4', 'VF1', 'VF3', 'VG2']), await caixas()); chk('com as gaiolas do cenário escondidas', await esperar(pg, () => V.gaiolas.lista.filter(g => g && g.rua && !g.rota && g.s > 0.01).length === 0, null, 8000), await pg.evaluate(() => V.gaiolas.lista.filter(g => g && g.rua && !g.rota).slice(0, 3).map(g => [g.id, g.s, g.rota])));
  d.outro('saida', {gaiola: QRG(3), expedicao: EXPED}); chk('a saída de verdade tira a gaiola dali', await ate(['VC4', 'VF1', 'VG2']) && await esperar(pg, () => document.querySelector('#faltaT').textContent === 'Faltam 3 gaiolas para expedir', null, 5000), await caixas());
  await pg.fill('#q', 'VG2'); await pg.press('#q', 'Enter'); chk('a busca funciona ali', igual(await onde(), ['route', '', 'VG2']) && await ate(['VG2']), await caixas()); await pg.click('#bHome');
  d.noStage(6, 'VF1', rua('B', 1)); const luz = l => esperar(pg, l => JSON.stringify(V.rotulos.luzes().sort((a, b) => a[0] - b[0])) === l, JSON.stringify(l), 9000), luzes = () => pg.evaluate(() => V.rotulos.luzes()); await esperar(pg, () => S.cages.some(c => c.id === 6), null, 6000); await pg.evaluate(() => { for (const g of V.gaiolas.lista) if (g) g.novo = 0; selId = 0; go({v: 'route', code: 'VF1'}); }); chk('rota aberta: as gaiolas dela em amarelo, e a escolhida na ficha em branco', await luz([[1, 'forte'], [6, 'amarela']]), await luzes());
  await pg.evaluate(() => { $('#panel .ck[data-id="6"]').click(); }); chk('escolheu a outra: a luz forte muda de gaiola', await luz([[1, 'amarela'], [6, 'forte']]), await luzes()); await pg.evaluate(() => { go({v: 'rua', side: 'B', r: 1}); }); chk('na rua em que já saiu gaiola, só a da sombra que falta pisca, e as da rua não', await luz([[6, 'pisca']]), await luzes()); await pg.evaluate(() => { go({v: 'rua', side: 'B', r: 2}); }); chk('na rua de onde nada saiu, nenhuma fica acesa à toa', await luz([]), await luzes()); await pg.evaluate(() => { go({v: 'rua', side: 'B', r: 1}); });
  await pg.hover('#panel .tl[data-code="VF1"]'); chk('o mouse num quadradinho da ficha acende a gaiola dele no mapa, com a rota', await luz([[1, 'forte'], [6, 'pisca']]) && await ate(['VF1']), [await luzes(), await caixas()]); await pg.mouse.move(400, 260); chk('saiu do quadradinho, ela apaga, e a da sombra continua piscando', await luz([[6, 'pisca']]) && await ate([]), await luzes()); await pg.click('#bHome');
  chk('no início, o cenário volta', await esperar(pg, () => V.gaiolas.lista.filter(g => g && g.rua && !g.rota && g.s > 0.9).length > 100, null, 8000) && await ate([]), await caixas());
  await pg.evaluate(() => { go({v: 'side', side: 'B'}); }); await pg.setViewportSize({width: 412, height: 860}); await pg.waitForTimeout(2500); const pedaco = (await pg.screenshot({clip: {x: 80, y: 130, width: 300, height: 200}})).length; chk('no celular, o mapa aparece inteiro atrás do painel que rola', pedaco > 15000, pedaco); await pg.setViewportSize({width: 960, height: 540});
  await pg.evaluate(() => trocarUso('A', 3)); chk('a rua fora de uso chega ao galpão', await esperar(pg, () => { const u = V.cena.getObjectByName('veu').material.uniforms; return u.quantas.value === 2 && u.quanto.value[0] > 0.5; }, null, 8000), null);
  chk('painel com o 4D: console limpo', sujeira.length === 0 && await pg.evaluate(() => V.erros.length) === 0, sujeira); await d.fechar();
}

(async () => {
  await Promise.all([naPlanta().then(noPainel), noGalpao()]);
  console.log(falhas ? `rótulos no mapa: ${falhas} FALHAS · verificações ok: ${ok}` : `rótulos no mapa: tudo certo · verificações ok: ${ok}`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
