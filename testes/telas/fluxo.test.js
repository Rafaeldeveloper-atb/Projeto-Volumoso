// O ritmo dos bips e o que o sistema aprende, com a planilha lenta de propósito (900 ms por resposta):
//  - Stage, Saída e Chegada em sequência: a tela responde na hora e a próxima gaiola não espera a planilha; cada gaiola é gravada uma vez;
//  - Chegada: a primeira gaiola da rota escolhe a vaga, as próximas ficam verdes sozinhas; "Outra vaga"; rota em duas vagas;
//  - Desfazer antes e depois de a planilha gravar; recusa e pergunta que chegam depois; sem rede; resposta perdida;
//  - câmera: a próxima gaiola é lida com o resultado ainda na tela;
//  - "Começar novo dia" limpa o painel, o outro computador e os coletores.
// Falha com qualquer erro ou aviso no console.
'use strict';
const path = require('path'), fs = require('fs');
const {criarVideo, cameraFalsa} = require('./camera');
const {qrDe, QRG, nomeG, EXPED, texto, esperar, conectado, criarVigia, montar, bipe, stage, tocar, tela, naTela, filaVazia, semConsulta} = require('./comum');

const LIMITE_TELA = 150;         // do Enter do leitor até o resultado desenhado, em ms (a planilha leva 900)
const RUA3B = qrDe('rua', 'B', 3), RUA4B = qrDe('rua', 'B', 4), RUA5B = qrDe('rua', 'B', 5);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => {
  if (cond) ok++;
  else { falhas++; console.log('FALHA', nome, got === undefined ? '' : (typeof got === 'string' ? got : JSON.stringify(got)).slice(0, 500)); }
};
const {sujeira, aceitar, vigiar} = criarVigia();
const tempos = [];

/** Mede, dentro da página, do Enter do leitor até o quadro em que o resultado aparece. */
const medirTela = co => co.evaluate(() => {
  let t0 = 0; window.ritmo = [];
  addEventListener('keydown', e => { if (e.key === 'Enter') t0 = performance.now(); }, true);
  new MutationObserver(() => {
    if (!t0 || !document.querySelector('#body .res .rt')) return;
    const t = t0; t0 = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => window.ritmo.push(Math.round(performance.now() - t))));
  }).observe(document.querySelector('#body'), {childList: true});
});
const ritmo = async (co, nome, n) => {
  await esperar(co, k => window.ritmo.length >= k, n, 2000);
  const t = await co.evaluate(() => window.ritmo.splice(0));
  tempos.push(`${nome} ${Math.max(...t)} ms`);
  chk(`${nome}: a tela responde em até ${LIMITE_TELA} ms`, t.length === n && t.every(x => x <= LIMITE_TELA), t);
};

(async () => {
  const video = criarVideo([[QRG(200), 1.6], ['', 0.4], [RUA5B, 1.6], ['', 0.4], [QRG(201), 1.8]]);       // o celular filma uma gaiola, a rua e outra gaiola
  const {s, outro, gaiolas, vezes, daGaiola, abrir, fechar, PAINEL, COLETOR} = await montar(vigiar, {atraso: 900, args: cameraFalsa(video)});
  let t;

  try {
    const co = await abrir('coletor', 'coletor', COLETOR);
    chk('coletor conectado', await conectado(co), await tela(co));
    await medirTela(co);

    // ===================== 1. stage em sequência =====================
    for (let n = 1; n <= 5; n++) { await stage(co, n, 'VF4', RUA3B); await naTela(co, 'ok', 'VF4'); }
    chk('stage: a fila ainda está indo para a planilha e a quinta gaiola já está na tela', await co.evaluate(() => FILA.length > 1 && M.view === 'ok'), await tela(co));
    await ritmo(co, 'stage', 5);
    chk('stage: as cinco gravadas, uma vez cada, na ordem', await filaVazia(co) && [1, 2, 3, 4, 5].every(n => vezes(n) === 1) && [1, 2, 3, 4, 5].map(n => daGaiola(n).area).join('') === 'rssss', gaiolas().map(c => c.g + c.area));
    await bipe(co, QRG(5)); await co.waitForTimeout(150);
    t = await tela(co);
    chk('a mesma gaiola de novo: só avisa que já está guardada', t.toast === 'VF4 já está guardada na Sombra da rua 3 · Lado B.' && await co.evaluate(() => document.querySelector('#rota').hidden), t);

    // ===================== 2. saída em sequência =====================
    await co.click('[data-mode=saida]');
    for (let n = 1; n <= 5; n++) { await bipe(co, QRG(n)); await naTela(co, 'scan'); await bipe(co, EXPED); await naTela(co, 'ok', 'VF4 expedida!'); }
    await ritmo(co, 'saída', 5);
    chk('o resultado sai da tela sozinho e o visor volta', await naTela(co, 'scan', '', 2600), await tela(co));
    chk('o pé do cartão conta na hora, sem esperar a planilha', await texto(co, '#faltam') === 'Não faltam gaiolas da VF na Rua 3 · Lado B', await texto(co, '#faltam'));
    chk('saída: as cinco a caminho na planilha, uma vez cada', await filaVazia(co) && [1, 2, 3, 4, 5].every(n => vezes(n) === 1 && daGaiola(n).st === 'cam'), gaiolas().map(c => c.g + c.st));

    // ===================== 3. chegada: a vaga da primeira gaiola vale para as próximas =====================
    await co.click('[data-mode=chegada]');
    await bipe(co, QRG(1));
    chk('a primeira VF4 pergunta o corredor', await naTela(co, 'corredor') && (await tela(co)).p === 'Em qual corredor ficou a VF4?', await tela(co));
    await tocar(co, '[data-corredor="2"]'); await tocar(co, '#body [data-vaga="45"]');
    await naTela(co, 'ok', 'VF4'); t = await tela(co);
    chk('tela verde: a VF4 está na vaga 45, e as próximas confirmam sozinhas', t.dest === 'Na vaga 45 · expedida' && t.det === '1 de 5 chegou · faltam 4 a caminho' && t.dica === 'As próximas VF4 confirmam sozinhas: é só bipar.'
      && await co.evaluate(() => !!document.querySelector('#body .res.verde')), t);
    await co.waitForTimeout(150); await co.evaluate(() => { window.ritmo.length = 0; });               // essa esperou o toque na vaga: não conta
    const vistas = [];
    for (let n = 2; n <= 4; n++) { await bipe(co, QRG(n)); await esperar(co, k => (document.querySelector('#body .det') || {}).textContent.indexOf(`${k} de 5`) === 0, n, 3000); vistas.push(await tela(co)); }
    chk('as três seguintes ficam verdes sozinhas, na vaga 45, sem nenhum toque', vistas.every((v, i) => v.rt === 'VF4' && v.dest === 'Na vaga 45 · expedida' && v.det.startsWith(`${i + 2} de 5 chegaram`)), vistas);
    await ritmo(co, 'chegada', 3);

    // "Outra vaga": a quarta ficou na 46
    await tocar(co, '#body [data-act=outra]');
    chk('"Outra vaga" abre as vagas do mesmo corredor, com a 45 marcada', await naTela(co, 'vaga') && await texto(co, '#body .vg .sua b') === '45' && await texto(co, '#body [data-act=cancelar]') === 'Deixar na vaga 45', await tela(co));
    await tocar(co, '#body [data-vaga="46"]'); await naTela(co, 'ok', 'VF4');
    chk('a gaiola passa para a vaga 46', (await tela(co)).dest === 'Na vaga 46 · expedida', await tela(co));
    await bipe(co, QRG(5));
    chk('rota em duas vagas: pergunta em qual das duas, com quantas gaiolas cada uma tem', await naTela(co, 'opcoes') && (await co.$$eval('#body .op button', es => es.map(e => e.textContent))).join('|') === 'Vaga 45VF4 · 3 gaiolas|Vaga 46VF4 · 1 gaiola', await tela(co));
    await tocar(co, '#body [data-vaga="45"]'); await naTela(co, 'ok', 'VF4');
    t = await tela(co);
    chk('todas chegaram: diz em quais vagas estão', t.det === '5 de 5 chegaram · as gaiolas VF4 do volumoso estão nas vagas 45 e 46', t);
    await co.waitForTimeout(700); await bipe(co, QRG(5)); await co.waitForTimeout(150);
    chk('a mesma gaiola de novo: só avisa', (await tela(co)).toast === 'VF4 já está na vaga 45.', await tela(co));
    chk('chegada: a planilha tem as cinco nas vagas certas, uma vez cada', await filaVazia(co) && [45, 45, 45, 46, 45].every((v, i) => vezes(i + 1) === 1 && daGaiola(i + 1).st === 'ok' && daGaiola(i + 1).vg === v), gaiolas().map(c => c.g + c.st + c.vg));

    // outro coletor aprende com este: a vaga vem da planilha, não do aparelho
    outro('stage', {raw: 'VF9', gaiola: QRG(20), zona: RUA3B}); outro('chegada', {gaiola: QRG(20), vaga: 12});
    outro('stage', {raw: 'VF9', gaiola: QRG(21), zona: RUA3B});
    await esperar(co, () => EST.cages.some(c => c.r[0] === 'VF9' && c.vg === 12) && EST.cages.some(c => c.r[0] === 'VF9' && c.st === 'arm'));
    await bipe(co, QRG(21)); await naTela(co, 'ok', 'VF9'); t = await tela(co);
    chk('a vaga aprendida em outro aparelho vale aqui, mesmo sem o bip da saída', t.dest === 'Na vaga 12 · expedida', t);
    await filaVazia(co);

    // ===================== 4. desfazer =====================
    await co.click('[data-mode=stage]');
    await stage(co, 30, 'VG1', RUA4B); await stage(co, 31, 'VG2', RUA4B); await naTela(co, 'ok', 'VG2');
    await co.click('#body [data-act=desfazer]');
    t = await tela(co);
    chk('desfazer antes de a planilha gravar: some na hora', t.view === 'scan' && t.toast === 'Desfeito: VG2 → Rua 4 · Lado B', t);
    await filaVazia(co);
    chk('e a planilha fica só com a outra', vezes(30) === 1 && vezes(31) === 0, [vezes(30), vezes(31)]);
    await co.click('#hist .hi:nth-of-type(2)'); await co.click('#cfg [data-undo]');
    chk('desfazer pelas últimas bipagens, depois de gravado', await filaVazia(co) && vezes(30) === 0 && await texto(co, '#hist .hi:nth-of-type(2) span:nth-of-type(2)') === 'desfeito', [vezes(30), await texto(co, '#hist')]);

    // ===================== 5. a planilha recusa ou pergunta depois =====================
    await semConsulta(co);                                                                            // este coletor ainda não sabe do outro
    outro('stage', {raw: 'VK2', gaiola: QRG(40), zona: RUA3B});
    await stage(co, 40, 'VC9', RUA4B);
    chk('recusa que chega depois: aviso vermelho por cima, com o motivo', await esperar(co, () => !document.querySelector('#tarde').hidden) && (await texto(co, '#tarde')).includes('Não entrou na planilha')
      && (await texto(co, '#tarde li')) === 'VC9Essa gaiola já está com VK2 na Rua 3 · Lado B.', await texto(co, '#tarde'));
    await bipe(co, QRG(41)); await co.waitForTimeout(150);
    chk('com o aviso aberto, nada é bipado', (await tela(co)).toast === 'Responda o aviso da tela primeiro.' && await co.evaluate(() => document.querySelector('#rota').hidden), await tela(co));
    await co.waitForTimeout(500); await co.click('#tarde [data-act=ok]');
    chk('OK fecha o aviso e o resultado que não valeu sai da tela', await co.evaluate(() => document.querySelector('#tarde').hidden && M.view === 'scan'), await tela(co));
    await semConsulta(co);
    outro('stage', {raw: 'VH7', gaiola: QRG(42), zona: RUA3B});
    await stage(co, 43, 'VH7', RUA4B);
    await bipe(co, QRG(44)); await co.waitForFunction(() => document.activeElement.id === 'rotaV', null, {timeout: 5000});
    await co.keyboard.type('VC');
    chk('pergunta que chega depois: alerta por cima da rota que a pessoa digitava', await esperar(co, () => !document.querySelector('#tarde').hidden) && await texto(co, '#tarde .at') === 'Essa rota já está em outra rua', await texto(co, '#tarde'));
    await co.waitForTimeout(550); await co.click('#tarde [data-act=sim]');
    chk('respondeu: a rota digitada continua lá, com o cursor', await esperar(co, () => document.querySelector('#tarde').hidden && document.activeElement.id === 'rotaV' && document.querySelector('#rotaV').value === 'VC'), await tela(co));
    await co.keyboard.type('8'); await co.keyboard.press('Enter'); await bipe(co, RUA4B);
    chk('e o trabalho segue', await naTela(co, 'ok', 'VC8') && await filaVazia(co) && daGaiola(43).rua === 4 && daGaiola(44).rua === 4 && vezes(43) === 1 && vezes(44) === 1, [daGaiola(43), daGaiola(44)]);

    // ===================== 6. sem rede =====================
    for (const n of [50, 51]) { outro('stage', {raw: 'VB6', gaiola: QRG(n), zona: RUA5B}); outro('saida', {gaiola: QRG(n), expedicao: EXPED}); }
    await co.click('[data-mode=chegada]');
    await esperar(co, () => EST.cages.filter(c => c.r[0] === 'VB6' && c.st === 'cam').length === 2);
    aceitar.set(co, /net::ERR_INTERNET_DISCONNECTED/);
    await co.context().setOffline(true);
    await bipe(co, QRG(50)); await naTela(co, 'vaga'); await tocar(co, '#body [data-corredor="1"]'); await tocar(co, '#body [data-vaga="30"]');
    chk('sem rede: a vaga escolhida fica guardada no aparelho', await esperar(co, () => /na fila$/.test(document.querySelector('#netT').textContent)) && (await tela(co)).dest === 'Na vaga 30 · expedida', await tela(co));
    await bipe(co, QRG(51));
    chk('sem rede também aprende: a segunda VB6 vai sozinha para a vaga 30', await esperar(co, () => M.view === 'ok' && FILA.length === 2) && (await tela(co)).dest === 'Na vaga 30 · expedida' && (await tela(co)).net === '2 na fila', await tela(co));
    await co.context().setOffline(false);
    chk('a rede voltou: as duas na vaga 30, uma vez cada', await filaVazia(co) && [50, 51].every(n => vezes(n) === 1 && daGaiola(n).vg === 30), [daGaiola(50), daGaiola(51)]);
    await conectado(co); aceitar.delete(co);

    // ===================== 7. resposta perdida: 10 s sem resposta e o trabalho não para =====================
    await co.click('[data-mode=stage]');
    s.estado.modo = 'perder1';
    await stage(co, 60, 'VN1', RUA5B); await naTela(co, 'ok', 'VN1');
    await stage(co, 61, 'VN2', RUA5B);
    chk('resposta perdida: a próxima gaiola já foi bipada enquanto isso', await naTela(co, 'ok', 'VN2'), await tela(co));
    chk('e as duas entram uma vez só', await filaVazia(co) && vezes(60) === 1 && vezes(61) === 1, [vezes(60), vezes(61)]);

    // ===================== 8. câmera: lê a próxima gaiola com o resultado na tela =====================
    const cel = await abrir('celular', 'celular', COLETOR, {permissions: ['camera']});
    await cel.waitForSelector('#rota:not([hidden])', {timeout: 20000});
    await cel.fill('#rotaV', 'VP1'); await cel.press('#rotaV', 'Enter');
    chk('a câmera leu a rua', await naTela(cel, 'ok', 'VP1', 15000), await tela(cel));
    chk('no resultado, a câmera continua ligada, numa faixa menor', await cel.evaluate(() => !document.querySelector('#view').hidden && document.querySelector('#view').classList.contains('peq') && !!stream), await tela(cel));
    chk('e a próxima gaiola abre a rota sem nenhum toque', await esperar(cel, x => !document.querySelector('#rota').hidden && document.querySelector('#rotaG').textContent === x, nomeG(201), 12000), await tela(cel));
    await cel.context().close();

    // ===================== 9. novo dia: tudo volta ao começo, em todos os aparelhos =====================
    const pn = await abrir('painel', 'computador', PAINEL + '&mapa=2d'), pn2 = await abrir('painel 2', 'computador', PAINEL + '&mapa=2d');
    for (const [n, r, z] of [[70, 'VS3', RUA4B], [71, 'VB3', RUA5B], [72, 'VB3', RUA5B]]) { outro('stage', {raw: r, gaiola: QRG(n), zona: z, confirmar: true}); outro('saida', {gaiola: QRG(n), expedicao: EXPED}); }
    for (const p of [pn, pn2]) await esperar(p, () => S && S.cages.filter(c => c.r[0] === 'VB3' && c.st === 'cam').length === 2);
    // computador 1: letra escolhida, uma chegada confirmada (o corredor fica lembrado) e o Ver tudo em "Expedidas"
    await pn.click('#bExp'); await pn.click('#expB [data-menu]'); await pn.click('#expB [data-ord="L:VB"]');
    chk('só a letra VB na Expedição', (await pn.$$eval('#expB .xrr', es => es.map(e => e.textContent))).join() === 'VB3,VB3', await pn.$$eval('#expB .xrr', es => es.map(e => e.textContent)));
    await pn.click('#expB [data-chegou]'); await pn.click('#chegB [data-corredor="2"]'); await pn.click('#chegB [data-vaga="47"]'); await pn.click('#chegB [data-confirmar]');
    await esperar(pn, () => document.querySelector('#cheg').hidden); await pn.keyboard.press('Escape');
    await pn.click('#bTudo'); await pn.click('#tudo [data-sort="exp"]');
    chk('Ver tudo: a VB3 está na vaga 47 e a outra vai para lá', await esperar(pn, () => { const e = document.querySelector('#tudoB .tile[data-code="VB3"]'); return !!e && ['→ vaga 47', '1 a caminho da vaga 47', '1 na vaga 47', 'Falta 1 gaiola para a vaga 47'].every(x => e.textContent.includes(x)); }), await texto(pn, '#tudoB .tile[data-code="VB3"]'));
    await pn.keyboard.press('Escape'); await pn.fill('#q', 'VS');
    // computador 2: a janela "Chegou" aberta; coletor: parado na pergunta da vaga, com o corredor lembrado
    await pn2.click('#bExp'); await pn2.click('#expB [data-chegou]'); await pn2.waitForSelector('#cheg:not([hidden])');
    await co.click('[data-mode=chegada]'); await esperar(co, () => EST.cages.some(c => c.r[0] === 'VS3' && c.st === 'cam'));
    await bipe(co, QRG(70));
    chk('coletor parado na pergunta da vaga, no último corredor usado', await naTela(co, 'vaga') && await co.evaluate(() => HIST.length > 0 && M.corredor === 1), await tela(co));
    await pn.click('#bLive'); await pn.click('#con [data-dia=pedir]'); await pn.click('#con [data-dia=sim]');
    const painelLimpo = p => esperar(p, () => S.cages.length === 0 && expOrd === 'rota' && expTab === 'and' && sortBy === 'B' && st.v === 'home' && !document.querySelector('#q').value && document.querySelector('#expN').hidden
      && document.querySelector('#cheg').hidden && !localStorage.getItem('vol-corredor-painel') && document.querySelector('#tmsg').textContent === 'Novo dia: mapa limpo');
    chk('computador que começou o dia: mapa, letra, filtros, busca e corredor zerados', await painelLimpo(pn), await pn.evaluate(() => [S.cages.length, expOrd, expTab, sortBy, st, localStorage.getItem('vol-corredor-painel')]));
    chk('outro computador: a mesma coisa, sozinho, com a janela "Chegou" fechada', await painelLimpo(pn2), await pn2.evaluate(() => [S.cages.length, expOrd, expTab, sortBy, st, document.querySelector('#cheg').hidden]));
    chk('coletor: a pergunta fecha, as listas e as últimas bipagens zeram', await esperar(co, () => M.view === 'scan' && !HIST.length && !FILA.length && !SAIDA && !document.querySelector('#hist .hi') && document.querySelector('#lista').textContent.includes('Nenhuma gaiola a caminho agora.'))
      && (await tela(co)).toast === 'Novo dia: o coletor recomeçou.', await tela(co));
    outro('stage', {raw: 'VB3', gaiola: QRG(71), zona: RUA5B}); outro('saida', {gaiola: QRG(71), expedicao: EXPED});
    await esperar(co, () => EST.cages.length === 1 && EST.cages[0].st === 'cam');
    await bipe(co, QRG(71));
    chk('no dia novo, a vaga de ontem não vale: a primeira VB3 pergunta o corredor de novo, sem nada marcado', await naTela(co, 'corredor') && !(await co.$('#body .op .ult')), await tela(co));
    await esperar(pn, () => S.cages.length === 1 && S.cages[0].st === 'cam');
    await pn.click('#bExp'); await pn.click('#expB [data-chegou]'); await pn.waitForSelector('#cheg:not([hidden]) [data-corredor]');
    chk('e no painel o "Chegou" também começa pelos corredores', !(await pn.$('#chegB [data-vaga]')) && await pn.$eval('#chegB [data-confirmar]', b => b.disabled), await texto(pn, '#chegB'));
  } catch (e) {
    falhas++;
    console.log('FALHA (o teste parou)', e.stack.split('\n').slice(0, 6).join(' | '));
  }
  chk('console sem erros nem avisos', sujeira.length === 0, sujeira.join('\n  '));
  await fechar();
  fs.rmSync(path.dirname(video), {recursive: true, force: true});
  console.log(`  o coletor mostra o resultado em até: ${tempos.join(' · ')} (planilha simulada: 900 ms por resposta)`);
  console.log(falhas ? `fluxo: FALHAS: ${falhas}` : 'fluxo: tudo certo', '· verificações ok:', ok);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
