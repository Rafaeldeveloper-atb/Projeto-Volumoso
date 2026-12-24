// O painel com o mapa 4D, que é o padrão: o galpão abre no lugar da planta e mostra o dia da planilha, gaiola por gaiola, nos lugares da planta; os
// toques abrem o que abrem na planta; a chave nunca chega ao galpão; e, quando ele trava, perde a placa de vídeo ou não abre, a planta entra
// sozinha em até 3 segundos.
//   node telas/ponte.test.js
'use strict';
const {montar, criarVigia, esperar, qrDe, EXPED, QRG} = require('./comum');
const {cheio} = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), rua = (lado, n) => qrDe('rua', lado, n), TELA = {viewport: {width: 960, height: 480}};
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/;      // os avisos do próprio 3D por software (sem placa de vídeo) não são da página

(async () => {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 60, args: EM_3D});
  const abrir = async (nome, busca, antes) => { const pg = await d.abrir(nome, 'computador', 'about:blank', TELA); aceitar.set(pg, DO_SOFTWARE); if (antes) await antes(pg); await pg.goto(`${d.PAINEL}${busca}`, {waitUntil: 'domcontentloaded'}); return pg; };
  const noStage = () => d.gaiolas().filter(c => c.st === 'arm').map(c => [c.id, c.r, c.side, c.rua, c.area, c.pos]).sort((a, b) => a[0] - b[0]);
  const daTela = pg => pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3; return V.ponte.retrato().map(c => [c.id, c.r, c.side, c.rua, c.area, c.pos]).sort((a, b) => a[0] - b[0]); });
  const vivo = async (pg, ms = 60000) => { const sim = await esperar(pg, () => MAPA4D.vivo(), null, ms); if (sim) await pg.evaluate(() => { document.querySelector('iframe').contentWindow.V3.ren.setPixelRatio(0.25); }); return sim; };      // a imagem não é conferida aqui: com menos pontos, o 3D por software anda três vezes mais rápido
  const onde = pg => pg.evaluate(() => [st.v, st.side || '', st.r || st.code || '']);
  /** A planta está no lugar do galpão, com as gaiolas do stage. */
  const reserva = (pg, ms) => esperar(pg, () => !document.body.classList.contains('m4d') && !document.querySelector('.m4d iframe') && document.querySelector('.stage').offsetWidth > 0, null, ms);
  const figuras = pg => esperar(pg, () => [...SPR.values()].filter(e => !e.hidden).length === new Set(S.cages.filter(c => c.st === 'arm').map(keyOf).filter(k => SPR.has(k))).size, null, 8000);
  /** Derruba o galpão (f roda dentro dele) e conta, no relógio da página, os milissegundos até a planta aparecer. */
  const queda = (pg, f) => pg.evaluate(f => new Promise(fim => {
    const t0 = performance.now(), i = setInterval(() => { const t = performance.now() - t0; if (t > 9000 || (!document.body.classList.contains('m4d') && document.querySelector('.stage').offsetWidth > 0)) { clearInterval(i); fim(Math.round(t)); } }, 20);
    document.querySelector('iframe').contentWindow.eval(f);
  }), f);
  d.noStage(1, 'VF1', rua('B', 1)); d.noStage(2, 'VF2', rua('B', 1)); d.noStage(3, 'VC4', rua('A', 1)); d.aCaminho(4, 'VF1', rua('B', 1));

  // ---------- abrir ----------
  const pg = await abrir('painel 4D', '&mapa=4d&rapido&semao', pg => pg.addInitScript(() => { window.enviado = []; }));
  chk('o painel fica pronto antes do galpão', await esperar(pg, () => document.body.classList.contains('ready'), null, 5000) && !(await pg.evaluate(() => MAPA4D.vivo())), null);
  chk('o galpão abre no lugar da planta', await vivo(pg) && await pg.evaluate(() => document.querySelector('.stage').offsetWidth === 0 && document.querySelector('iframe').offsetWidth === innerWidth), await pg.evaluate(() => MAPA4D.motivo));
  await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 3, null, 5000);
  chk('ele mostra o dia da planilha', igual(await daTela(pg), noStage()), await daTela(pg));
  await pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3, manda = V.ponte.estado; window.visto = []; V.ponte.estado = e => { enviado.push(JSON.stringify(e)); manda(e); }; V.diretor.bipouStage = g => { visto.push('stage ' + g.rota); }; V.diretor.bipouSaida = g => { visto.push('saida ' + g.rota); return false; }; });
  const visto = () => pg.evaluate(() => visto.splice(0));

  // ---------- os bips ----------
  d.noStage(5, 'VG3', rua('B', 2)); chk('bip de outro coletor: a gaiola aparece no galpão', await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 4, null, 6000) && igual(await daTela(pg), noStage()), await daTela(pg));
  chk('e o diretor sabe na hora, uma vez só', igual(await visto(), ['stage VG3']), null);
  await pg.evaluate(() => stageAoVivo(['VG4'], {side: 'B', rua: 2}, true)); chk('stage pelo painel: aparece sem animação', await esperar(pg, () => S.seq > 0 && document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 5, null, 6000) && igual(await daTela(pg), noStage()) && igual(await visto(), []), await daTela(pg));
  await pg.evaluate(() => { openTudo(); }); d.outro('saida', {gaiola: QRG(5), expedicao: EXPED});
  chk('com o Ver tudo por cima, a gaiola sai do mapa sem animação', await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === 4, null, 6000) && igual(await visto(), []), null);
  await pg.evaluate(() => { closeTudo(); }); d.outro('saida', {gaiola: QRG(3), expedicao: EXPED});
  chk('sem nada por cima, a saída vai para o diretor', await esperar(pg, () => visto.length === 1, null, 6000) && igual(await visto(), ['saida VC4']), null);
  const chave = d.s.chave(), endereco = await pg.evaluate(() => document.querySelector('iframe').contentWindow.location.href);
  chk('a chave da planilha nunca chega ao galpão', chave.length > 3 && !endereco.includes(chave) && !endereco.includes('k=') && (await pg.evaluate(() => enviado)).every(t => !t.includes(chave)), endereco);

  // ---------- os toques: o mouse de verdade, no meio da tela do galpão ----------
  await pg.evaluate(() => { go({v: 'home'}); });
  const clicar = async f => {                                          // f: acha, no galpão parado, o ponto [x, y, z] que vai ser tocado
    await pg.evaluate(() => { window.parada = {q: 0, p: ''}; });     // três quadros seguidos com a câmera no mesmo ponto
    await esperar(pg, () => { const V = document.querySelector('iframe').contentWindow.V3, p = V.cam.position.toArray().map(n => n.toFixed(2)).join(); if (V.quadros < parada.q + 3) return false; const sim = parada.p === p; window.parada = {q: V.quadros, p}; return sim; }, null, 10000);
    const [x, y] = await pg.evaluate(f => { const w = document.querySelector('iframe').contentWindow, p = new w.THREE.Vector3(...new Function('V3', 'return ' + f)(w.V3)).project(w.V3.cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, f);
    const antes = await pg.evaluate(() => st.v); await pg.mouse.click(x, y); await esperar(pg, v => st.v !== v, antes, 3000); return onde(pg);
  };
  const chao = (l, n) => `(a => [(a[0] + a[2]) / 2 + 2, 0.15, (a[1] + a[3]) / 2])(V3.RUAS.find(r => r.lado === '${l}' && r.n === ${n}).area)`;
  let foi = await clicar(chao('B', 3)); chk('no início, tocar numa rua abre o lado', igual(foi, ['side', 'B', '']), foi);
  foi = await clicar(chao('B', 4)); chk('no lado, tocar numa rua abre a rua', igual(foi, ['rua', 'B', 4]), foi);
  const tocar = async o => { await pg.evaluate(o => document.querySelector('iframe').contentWindow.V3.ponte.tocou(o), o); return onde(pg); };
  foi = await tocar({tipo: 'gaiola', id: noStage()[0][0]}); chk('tocar numa gaiola abre a rota dela', igual(foi, ['route', '', noStage()[0][1][0]]) && await pg.evaluate(id => selId === id, noStage()[0][0]), foi);
  foi = await tocar({tipo: 'xpt', lado: 'A'}); chk('tocar no XPT abre o XPT', igual(foi, ['xpt', 'A', '']), foi);
  foi = await tocar({tipo: 'nada'}); chk('tocar no vazio não muda nada', igual(foi, ['xpt', 'A', '']), foi);
  await tocar({tipo: 'area', nome: 'big'}); chk('tocar na Área Big abre o aviso dela', await pg.evaluate(() => !document.querySelector('#cons').hidden && document.querySelector('#consT').textContent === 'Área Big'), null);
  await pg.evaluate(() => { document.querySelector('iframe').contentWindow.V3.ponte.tecla('Escape'); }); chk('Esc dentro do galpão fecha o aviso', await pg.evaluate(() => document.querySelector('#cons').hidden) && igual(await onde(pg), ['xpt', 'A', '']), null);
  await pg.evaluate(() => { document.querySelector('iframe').contentWindow.V3.ponte.tecla('Escape'); }); chk('e, sem nada aberto, volta ao início', igual(await onde(pg), ['home', '', '']), await onde(pg));

  // ---------- cada gaiola no lugar da planta do painel, com tudo cheio e com sombra além do desenho ----------
  const dia = cheio(); dia.ini = Date.now() + 9e6; dia.seq += 5000;
  const lugares = await pg.evaluate(dia => {
    aplicarEstado(dia); render(); const V = document.querySelector('iframe').contentWindow.V3, tela = new Map(V.ponte.retrato().map(c => [c.id, c])), fora = []; let vistas = 0, alem = 0;
    for (const c of S.cages) { const t = tela.get(c.id), b = slotOf(c), x = V.X((b[0] + b[2]) / 2), z = V.Z(b[3]) - V.GAIOLA.d / 2; if (!t) { fora.push(c.id); continue; } if (!t.desenhada) { alem++; if (G[c.side][c.rua - 1].sslots[c.pos]) fora.push(keyOf(c)); continue; } vistas++; if (Math.abs(t.x - x) > 0.3 || Math.abs(t.z - z) > 0.16) fora.push([keyOf(c), t.x - x, t.z - z]); }
    return {total: S.cages.length, tela: tela.size, vistas, alem, fora};
  }, dia);
  chk('tudo cheio: cada gaiola no lugar da planta', lugares.total === 366 && lugares.tela === 366 && lugares.vistas === 364 && lugares.alem === 2 && lugares.fora.length === 0, lugares);

  // ---------- a reserva: o galpão trava, e depois perde a placa de vídeo ----------
  let ms = await queda(pg, 'window.requestAnimationFrame = () => 0');
  chk('o galpão travou: a planta entra em até 3 s', ms <= 3000 && await pg.evaluate(() => MAPA4D.motivo) === 'parou', [ms, await pg.evaluate(() => MAPA4D.motivo)]);
  chk('com o aviso, e as gaiolas do dia na planta', (await pg.evaluate(() => document.querySelector('#tmsg').textContent)) === 'O mapa 4D parou. Mostrando o mapa simples.' && await figuras(pg), await pg.evaluate(() => [MAPA4D.motivo, [...SPR.values()].filter(e => !e.hidden).length]));
  chk('o painel continua funcionando na planta', await pg.evaluate(() => { go({v: 'side', side: 'A'}); return st.v === 'side' && document.querySelectorAll('.hs.rua').length > 0; }), null);
  chk('o galpão volta sozinho, com o dia certo e no mesmo lugar', await vivo(pg, 40000) && await pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3; return V.ponte.retrato().length === 366 && V.vistas.atual().tipo === 'lado' && V.vistas.atual().lado === 'A'; }), await pg.evaluate(() => MAPA4D.motivo));
  ms = await queda(pg, 'V3.ren.forceContextLoss()');
  chk('a placa de vídeo caiu: a planta entra em até 3 s', ms <= 3000 && await pg.evaluate(() => MAPA4D.motivo) === 'placa' && await figuras(pg), [ms, await pg.evaluate(() => MAPA4D.motivo)]);
  await pg.context().close();

  // ---------- a reserva: o galpão não abre, ou é de outra versão ----------
  const semGalpao = await abrir('painel sem galpão', '&mapa=4d', async pg => { aceitar.set(pg, /ERR_FAILED/); await pg.route('**/galpao/index.html*', r => r.abort()); });
  chk('o galpão não abriu: a planta entra', await reserva(semGalpao, 5000) && await figuras(semGalpao), await semGalpao.evaluate(() => MAPA4D.motivo));
  chk('e o aviso diz isso', (await semGalpao.evaluate(() => document.querySelector('#tmsg').textContent)) === 'O mapa 4D não abriu neste aparelho. Mostrando o mapa simples.', null);
  // rede lenta: a planilha responde quando só uma parte dos arquivos do galpão chegou
  const lenta = await abrir('rede lenta', '&mapa=4d&rapido&semao', pg => pg.route('**/galpao/js/dia.js*', async r => { await new Promise(ok => setTimeout(ok, 2500)); await r.continue(); }));
  chk('os arquivos chegam devagar, com a planilha já respondendo: o galpão abre assim mesmo, com o dia certo', await vivo(lenta) && await esperar(lenta, n => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === n, noStage().length, 5000), await lenta.evaluate(() => MAPA4D.motivo)); await lenta.close();
  const chegou = await abrir('rede muito lenta', '&mapa=4d&rapido&semao', async pg => { let n = 0; for (const f of ['js/camera', 'js/rotulos', 'cenas/saida']) { const espera = ++n * 6000; await pg.route(`**/galpao/${f}.js*`, async r => { await new Promise(ok => setTimeout(ok, espera)); await r.continue(); }); } });
  chk('um arquivo a cada 6 segundos: rede lenta não é galpão parado, e ele abre', await vivo(chegou, 60000) && await chegou.evaluate(() => MAPA4D.motivo) === '', await chegou.evaluate(() => MAPA4D.motivo)); await chegou.context().close();
  // um arquivo que não chega: nada de galpão pela metade
  for (const [oque, f] of [['da câmera', 'js/camera'], ['do dia', 'js/dia'], ['de uma cena', 'cenas/saida']]) {
    let n = 0; const sem = await abrir('sem o arquivo ' + oque, '&mapa=4d&rapido&semao', async pg => { aceitar.set(pg, /ERR_FAILED|GPU stall|GL Driver Message/); await pg.route(`**/galpao/${f}.js*`, r => (n++ ? r.continue() : r.abort())); });
    chk(`o arquivo ${oque} não chegou: a planta entra, com as gaiolas do dia`, await reserva(sem, 20000) && await sem.evaluate(() => MAPA4D.motivo) === 'página' && await figuras(sem), await sem.evaluate(() => [MAPA4D.motivo, MAPA4D.vivo()]));
    chk(`o arquivo ${oque}: o galpão tenta de novo sozinho e abre com o dia certo`, await vivo(sem, 60000) && await esperar(sem, n => document.querySelector('iframe').contentWindow.V3.ponte.retrato().length === n, noStage().length, 5000), await sem.evaluate(() => MAPA4D.motivo)); await sem.context().close();
  }
  await semGalpao.context().close();
  const outraVersao = await abrir('painel com outro galpão', '&mapa=4d&rapido&semao', pg => pg.route('**/galpao/js/ponte.js*', async r => { const o = await r.fetch(); await r.fulfill({response: o, body: (await o.text()).replace(/versao: \d+/, 'versao: 99')}); }));
  chk('galpão de outra versão: a planta entra', await reserva(outraVersao, 8000) && await outraVersao.evaluate(() => MAPA4D.motivo) === 'versão', await outraVersao.evaluate(() => MAPA4D.motivo));
  await outraVersao.context().close();

  // ---------- a réplica do painel, que as cenas do galpão mostram, é sempre a planta: nunca um galpão dentro do outro ----------
  const replica = await d.abrir('réplica', 'computador', `${d.s.SITE}galpao/replica/index.html?mapa=4d`, TELA);
  chk('a réplica abre com a planta, sem galpão dentro', await esperar(replica, () => window.REPLICA && REPLICA.aberta && REPLICA.aberta(), null, 8000) && await replica.evaluate(() => !document.querySelector('iframe') && !MAPA4D.naTela() && document.querySelector('.stage').offsetWidth > 0), null);
  await replica.evaluate(() => { REPLICA.comecar([{r: ['VF1'], side: 'B', rua: 1, area: 'r', pos: 0}, {r: ['VC4'], side: 'A', rua: 1, area: 'r', pos: 0}]); }); chk('e mostra as gaiolas da cena', await figuras(replica) && await replica.evaluate(() => S.cages.length === 2), null);
  await replica.context().close();

  const solta = await d.br.newContext(TELA), semDados = await solta.newPage(); await semDados.route('**/galpao/replica/planilha.js*', r => r.abort()); await semDados.goto(`${d.s.SITE}galpao/replica/index.html?mapa=4d`); await semDados.waitForTimeout(1500);      // fora do vigia: sem os dados, ela reclama no console mesmo
  chk('a réplica sem os dados de exemplo: nem assim abre um galpão dentro do outro', await semDados.evaluate(() => !!window.REPLICA && !document.querySelector('iframe')), null); await solta.close();

  // ---------- o 4D é o padrão, e a planta de antes fica de reserva ----------
  const padrao = await abrir('painel, sem escolher o mapa', '&rapido&semao'); chk('sem nada no endereço, o painel abre com o mapa 4D', await vivo(padrao) && await padrao.evaluate(() => MAPA4D.naTela()), await padrao.evaluate(() => MAPA4D.motivo));
  const vezes = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('galpao4d.pesado') || '{}').vezes || 0); await padrao.evaluate(() => MAPA4D.caiu('pesado')); chk('ficou pesado: a planta entra, com o aviso, e isso fica anotado', await reserva(padrao, 3000) && await vezes(padrao) === 1 && /pesado/.test(await padrao.evaluate(() => document.querySelector('#tmsg').textContent)), await vezes(padrao)); await padrao.context().close();
  const antiga = await abrir('painel com a planta', '&mapa=2d'); await esperar(antiga, () => figurasProntas, null, 12000);
  chk('com ?mapa=2d, o painel é o de antes e o galpão nem é baixado', await antiga.evaluate(() => !document.querySelector('iframe') && document.querySelector('.stage').offsetWidth > 0 && !performance.getEntriesByType('resource').some(e => e.name.includes('/galpao/'))), null); await antiga.context().close();
  const jaPesou = (ha, vezes) => pg => pg.addInitScript(([ha, vezes]) => localStorage.setItem('galpao4d.pesado', JSON.stringify({dia: new Date(Date.now() - ha * 864e5).toDateString(), vezes})), [ha, vezes]);
  const cansado = await abrir('aparelho que não deu conta hoje', '&rapido&semao', jaPesou(0, 2)); chk('pesado duas vezes no mesmo dia: naquele dia o painel já abre com a planta, e diz por quê', await esperar(cansado, () => figurasProntas && !document.querySelector('iframe') && /simples por hoje/.test(document.querySelector('#tmsg').textContent), null, 12000), await cansado.evaluate(() => document.querySelector('#tmsg').textContent)); await cansado.context().close();
  const ontem = await abrir('aparelho que não deu conta ontem', '&rapido&semao', jaPesou(1, 2)); chk('no dia seguinte ele tenta de novo', await vivo(ontem), await ontem.evaluate(() => MAPA4D.motivo)); await ontem.context().close();

  chk('nenhum erro nem aviso no console', sujeira.length === 0, sujeira);
  await d.fechar();
  console.log(falhas ? `ponte: FALHAS: ${falhas}` : 'ponte: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('ponte: parou:', e); process.exit(1); });
