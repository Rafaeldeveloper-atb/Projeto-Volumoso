// Testes de tela com o Playwright e o Google simulado (testes/telas/servidor.js roda o servidor/Codigo.gs de verdade).
// Um dia de operação: o painel no computador, um coletor Zebra e um celular com câmera, nas etapas stage, saída,
// chegada e expedição; bloqueios, Desfazer, novo dia, CSV, sem internet, resposta perdida, script fora do ar,
// chave inválida, troca de chave, dois coletores ao mesmo tempo, o QR da gaiola (rota digitada, QR da expedição,
// corredor e vaga, tela vermelha e tela verde), site sem o endereço do script e a página de teste.
// As quatro entradas do bip: leitor (teclado), câmera ao vivo (vídeo falso), foto e digitar.
// Tira os prints (testes/telas/prints) nos 3 tamanhos: computador 1440×900, coletor 360×640 e celular 412×860.
// Falha com qualquer erro ou aviso no console. Só passam as linhas de rede do próprio navegador nos trechos em que
// o teste corta a rede de propósito (sem internet e rede que bloqueia o Google).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const {iniciar} = require('./servidor');
const {criarVideo, criarFoto} = require('./camera');
const {scriptLocal, clienteDe, resposta} = require('../gas/google');

let chromium;
try { ({chromium} = require('playwright')); }
catch (e) {
  console.log('telas: falta o Playwright. Na pasta testes, rode "npm install" e depois "npx playwright install chromium".');
  process.exit(1);
}

const RAIZ = path.join(__dirname, '..', '..');
const PRINTS = path.join(__dirname, 'prints');
const ATRASO = 500;              // tempo de cada resposta do Google simulado, em ms
const LIMITE_PAINEL = 3000;      // o painel tem de mostrar o bip sozinho em até 3 s
const ZEBRA = 'Mozilla/5.0 (Linux; Android 11; TC52 Build/11-49-09.00-RG-U00-STD-HEL-04; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.230 Mobile Safari/537.36';
const PIXEL = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const TAM = {
  computador: {viewport: {width: 1440, height: 900}},
  coletor: {userAgent: ZEBRA, viewport: {width: 360, height: 640}, deviceScaleFactor: 2, isMobile: true, hasTouch: true},
  celular: {userAgent: PIXEL, viewport: {width: 412, height: 860}, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true},
};

// Os QR das placas vêm de js/dados.js (a mesma lista do script): nenhum id ou nome escrito à mão aqui.
const D = {};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'js', 'dados.js'), 'utf8'), {window: D});
const qrDe = (tipo, lado, rua) => { const z = D.ZONAS.find(x => x.tipo === tipo && x.lado === lado && x.rua === rua); return JSON.stringify({id: z.id, name: z.name}); };
const RUA3B = qrDe('rua', 'B', 3), SOM3B = qrDe('sombra', 'B', 3), RUA4B = qrDe('rua', 'B', 4), RUA5B = qrDe('rua', 'B', 5), RUA6B = qrDe('rua', 'B', 6);
// Os QR das gaiolas e o da expedição vêm do próprio script (servidor/Codigo.gs), como os arquivos de qr/.
const SG = {};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'servidor', 'Codigo.gs'), 'utf8'), SG);

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => {
  if (cond) ok++;
  else { falhas++; console.log('FALHA', nome, got === undefined ? '' : (typeof got === 'string' ? got : JSON.stringify(got)).slice(0, 500)); }
};

// ---------- console: nenhum erro, nenhum aviso ----------
const sujeira = [], aceitar = new Map();      // aceitar: página → linhas de rede do navegador enquanto o teste corta a rede
function vigiar(nome, pg) {
  pg.on('console', m => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    const re = aceitar.get(pg);
    if (!(re && re.test(m.text()))) sujeira.push(`${nome} · ${m.type()}: ${m.text()}`);
  });
  pg.on('pageerror', e => sujeira.push(`${nome} · erro: ${e.message}`));
  return pg;
}

// ---------- ajudantes ----------
const txt = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.trim() : ''; }, sel);
async function esperar(pg, fn, arg, ms = 10000) {
  try { await pg.waitForFunction(fn, arg, {timeout: ms, polling: 50}); return true; } catch (e) { return false; }
}
const noMapa = pn => pn.evaluate(() => document.querySelectorAll('#cg i:not([hidden]):not(.lift)').length);
const esperarMapa = (pn, n) => esperar(pn, k => document.querySelectorAll('#cg i:not([hidden]):not(.lift)').length === k, n);
const esperarToast = (pg, t, ms) => esperar(pg, x => document.querySelector('#tmsg').textContent.includes(x), t, ms);
const esperarAvisoColetor = (pg, t, ms) => esperar(pg, x => document.querySelector('#toast').textContent === x, t, ms);
const conectado = (pg, ms) => esperar(pg, () => document.querySelector('#netT').textContent === 'conectado' && document.querySelector('#aviso').hidden, null, ms);
async function irPara(pn, hash) { await pn.evaluate(h => { location.hash = h; }, hash); await pn.waitForTimeout(800); }

function lerColetor(co) {
  return co.evaluate(() => {
    const t = s => { const e = document.querySelector(s); return e ? e.innerText.trim() : ''; };
    return {rt: t('#body .res .rt'), dest: t('#body .res .dest'), det: t('#body .res .det'), fila: !!document.querySelector('#body .res .ic.q'),
            ask: t('#body .ask p'), err: t('.err span'), escolhas: document.querySelectorAll('#body [data-escolha]').length,
            net: t('#netT'), aviso: document.querySelector('#aviso').hidden ? '' : t('#avisoT')};
  });
}
/** Bipa como o leitor do coletor: o texto chega como teclado e termina com Enter. Espera a tela responder. */
async function bipar(co, texto, alvo = '#body .res .rt, #body .ask, #body [data-escolha], .err', ms = 20000) {
  await co.evaluate(() => { const e = document.querySelector('.err'); if (e) e.remove(); });
  if (await co.$('#body [data-act=prox]')) await co.click('#body [data-act=prox]');
  await esperar(co, () => document.activeElement && document.activeElement.id === 'wedge', null, 2000);
  await co.keyboard.type(texto, {delay: 4});
  await co.keyboard.press('Enter');
  await co.waitForSelector(alvo, {timeout: ms});
  return lerColetor(co);
}
/** Stage pelo coletor: a etiqueta da gaiola e depois o QR da rua (ou da sombra). */
async function stage(co, gaiola, zona) {
  const g = await bipar(co, gaiola, '#body .gchip, #body .ask, .err');
  if (g.ask || g.err) return g;
  await esperar(co, () => !/Conferindo/.test(document.querySelector('#body .gchip').innerText));
  return bipar(co, zona);
}

// Quanto tempo o painel leva para mostrar sozinho o que um aparelho bipou: do "ok" na tela do aparelho até o aviso no painel.
const tempos = [];
async function medir(co, pn, noPainel, acao) {
  await pn.evaluate(t => {
    window.visto = 0;
    const m = document.querySelector('#tmsg');
    const ob = new MutationObserver(() => { if (m.textContent.includes(t)) { window.visto = Date.now(); ob.disconnect(); } });
    ob.observe(m, {childList: true, characterData: true, subtree: true});
  }, noPainel);
  await co.evaluate(() => {
    window.okEm = 0;
    const b = document.querySelector('#body');
    const ob = new MutationObserver(() => { if (b.querySelector('.res .rt') && !b.querySelector('.res .ic.q')) { window.okEm = Date.now(); ob.disconnect(); } });
    ob.observe(b, {childList: true, subtree: true});
  });
  const r = await acao();
  const viu = await esperar(pn, () => window.visto > 0, null, 10000);
  const ms = viu ? await pn.evaluate(() => window.visto) - await co.evaluate(() => window.okEm) : null;
  tempos.push(ms);
  return {r, ms};
}

(async () => {
  fs.mkdirSync(PRINTS, {recursive: true});
  for (const f of fs.readdirSync(PRINTS)) if (f.endsWith('.png')) fs.unlinkSync(path.join(PRINTS, f));
  const s = await iniciar({atraso: ATRASO});
  const estadoPlanilha = () => resposta(scriptLocal(s.estado.google).doGet({parameter: {a: 'estado', k: s.chave()}}));
  const contar = rota => estadoPlanilha().cages.filter(c => c.r.includes(rota)).length;
  const video = criarVideo([['VT1', 2], ['', 0.5], [RUA3B, 2.5]]);
  const fotoSemQR = criarFoto('', path.join(path.dirname(video), 'sem-qr.bmp')), fotoVT1 = criarFoto('VT1', path.join(path.dirname(video), 'vt1.bmp'));
  const br = await chromium.launch({args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`]});
  const print = async (pg, nome, inteira) => {                 // do topo da tela, com as animações paradas (prints iguais a cada vez)
    await pg.evaluate(() => window.scrollTo(0, 0));
    return pg.screenshot({path: path.join(PRINTS, nome + '.png'), fullPage: !!inteira, animations: 'disabled'});
  };
  const abertas = [];
  async function abrir(nome, tam, url, extra) {
    const ctx = await br.newContext(Object.assign({}, TAM[tam], extra || {}));
    const pg = vigiar(nome, await ctx.newPage());
    abertas.push([nome, pg]);
    await pg.goto(url);
    return pg;
  }
  const fechar = async pg => { abertas.splice(abertas.findIndex(x => x[1] === pg), 1); await pg.context().close(); };
  let r, m, t;

  try {
    // ===================== 1. painel no computador do coordenador =====================
    const pn = await abrir('painel', 'computador', `${s.SITE}?k=${s.chave()}`);
    await pn.waitForSelector('body.ready', {timeout: 30000});
    chk('painel ao vivo', await esperar(pn, () => /^Ao vivo/.test(document.querySelector('#liveT').textContent)), await txt(pn, '#liveT'));
    chk('a chave sai da barra de endereço do painel', !pn.url().includes('k='), pn.url());
    chk('dia vazio', await noMapa(pn) === 0, await noMapa(pn));
    await pn.waitForTimeout(2500);
    await print(pn, 'g1_painel_vazio');

    // ===================== 2. coletor Zebra: stage =====================
    const co = await abrir('coletor', 'coletor', `${s.SITE}coletor/?k=${s.chave()}`);
    chk('coletor conectado', await conectado(co), await lerColetor(co));
    chk('a chave sai da barra de endereço do coletor', !co.url().includes('k='), co.url());
    chk('três modos', await co.locator('.modes button').count() === 3);
    m = await medir(co, pn, 'VS1 → Rua 3', () => stage(co, 'VS1', RUA3B));
    chk('stage pelo coletor', m.r.rt === 'VS1' && m.r.dest === '→ Rua 3 · Lado B', m.r);
    await print(co, 'c3_ok');
    chk(`painel mostra o stage em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('painel: a gaiola cai no mapa', await esperarMapa(pn, 1), await noMapa(pn));
    await pn.waitForTimeout(700);
    await print(pn, 'g2_painel_bipe');

    r = await bipar(co, 'VS1', '#body .gchip, #body .ask, .err');
    chk('mesma etiqueta logo em seguida pergunta', r.ask.startsWith('Mesma etiqueta de agora há pouco (VS1)'), r);
    await co.click('#body .ask [data-act=sim]');
    await co.waitForSelector('#body .gchip');
    await esperar(co, () => !/Conferindo/.test(document.querySelector('#body .gchip').innerText));
    r = await bipar(co, RUA3B);
    chk('a segunda VS1 vira excedente na sombra', r.rt === 'VS1' && r.dest === '→ Sombra da rua 3 · Lado B', r);
    r = await stage(co, 'VS2', RUA3B);
    chk('VS2 na rua 3', r.dest === '→ Rua 3 · Lado B', r);
    r = await stage(co, 'VU1', RUA4B);
    chk('VU1 na rua 4', r.dest === '→ Rua 4 · Lado B', r);
    chk('quatro gaiolas no painel', await esperarMapa(pn, 4), await noMapa(pn));

    // ===================== 3. saída para a vaga =====================
    await co.click('[data-mode=saida]');
    chk('lista do expedidor', await esperar(co, () => { const l = document.querySelector('#lista').innerText; return l.includes('VS1') && l.includes('Rua 4'); }), await txt(co, '#lista'));
    await print(co, 'g3_saida_lista', true);
    r = await bipar(co, 'VS1');
    chk('rota em dois lugares: escolher de onde saiu', r.escolhas === 2 && r.ask === 'De onde saiu a VS1?', r);
    await print(co, 'g4_escolher');
    m = await medir(co, pn, 'VS1 a caminho da vaga', async () => { await co.click('#body [data-escolha]'); await co.waitForSelector('#body .res .rt'); return lerColetor(co); });
    chk('saída ok', m.r.dest === 'A caminho da vaga' && m.r.det === 'saiu da Rua 3 · Lado B', m.r);
    await print(co, 'g5_saida_ok');
    chk(`painel mostra a saída em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('painel: a gaiola sai do mapa', await esperarMapa(pn, 3), await noMapa(pn));
    chk('painel: selo da expedição', await esperar(pn, () => { const b = document.querySelector('#expN'); return !b.hidden && b.textContent === '1'; }));
    chk('lista do expedidor atualizada', await esperar(co, () => { const c = document.querySelector('#lista [data-r="VS1"]'); return c && c.innerText.trim() === 'VS1'; }), await txt(co, '#lista'));

    // ===================== 4. chegada na vaga =====================
    await co.click('[data-mode=chegada]');
    chk('a caminho na lista da chegada', await esperar(co, () => { const l = document.querySelector('#lista').innerText; return l.includes('VS1') && l.includes('0 de 2'); }), await txt(co, '#lista'));
    await print(co, 'g6_chegada_lista', true);
    m = await medir(co, pn, 'VS1 chegou · 1 de 2', () => bipar(co, 'VS1'));
    chk('chegou 1 de 2', m.r.dest === 'Chegou · 1 de 2' && m.r.det.includes('Sombra da rua 3'), m.r);
    await print(co, 'g7_chegou');
    chk(`painel mostra a chegada em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('falta buscar', await esperar(co, () => { const l = document.querySelector('#lista').innerText; return l.includes('Falta buscar') && l.includes('Sombra da rua 3'); }), await txt(co, '#lista'));
    r = await bipar(co, 'ZZ9');
    chk('chegada de rota fora do sistema pergunta', r.ask === 'ZZ9 não está no sistema. Registrar a chegada mesmo assim?', r);
    await co.click('#body [data-act=nao]');

    // ===================== 5. painel: expedição, saída, desfazer e chegada pelo painel =====================
    chk('expedição sem nada a caminho', await esperar(pn, () => document.querySelector('#expN').hidden));
    await pn.click('#bExp');
    await pn.waitForSelector('#expB .xr');
    t = await txt(pn, '#expB');
    chk('expedição mostra o que falta', t.includes('VS1') && t.includes('falta: Sombra da rua 3'), t);
    await pn.waitForTimeout(700);
    await print(pn, 'g8_expedicao');
    await pn.click('#expB .xr[data-code="VS1"]');
    chk('rota VS1 no mapa', await esperar(pn, () => { const c = document.querySelector('.panel .rc'); return c && c.textContent === 'VS1' && document.querySelector('.panel').innerText.includes('chegou'); }), await txt(pn, '.panel'));
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');
    await pn.click('.rr[data-r="3"]');
    chk('rua 3 no painel', await esperar(pn, () => document.querySelector('.panel').innerText.includes('2 gaiolas · 2 rotas')), await txt(pn, '.panel'));
    await pn.fill('#q', 'VS2'); await pn.keyboard.press('Enter');
    chk('busca VS2', await esperar(pn, () => { const c = document.querySelector('.panel .rc'); return c && c.textContent === 'VS2'; }), await txt(pn, '.panel'));
    chk('botão "saiu para a vaga"', (await txt(pn, '[data-act=baixa]')).toLowerCase().includes('saiu para a vaga'), await txt(pn, '[data-act=baixa]'));
    await pn.click('[data-act=baixa]');
    chk('saída pelo painel', await esperarToast(pn, 'VS2 a caminho da vaga') && await txt(pn, '#tact') === 'Desfazer', await txt(pn, '#tmsg'));
    chk('painel: VS2 sai do mapa', await esperarMapa(pn, 2), await noMapa(pn));
    await pn.click('#tact');
    chk('desfazer pelo painel', await esperarToast(pn, 'Desfeito') && await esperarMapa(pn, 3), [await txt(pn, '#tmsg'), await noMapa(pn)]);
    await pn.fill('#q', 'VS2'); await pn.keyboard.press('Enter');          // a saída levou o painel para a rua: volta à rota
    await pn.click('[data-act=baixa]');
    chk('saída pelo painel de novo', await esperarToast(pn, 'VS2 a caminho da vaga') && await esperarMapa(pn, 2), await txt(pn, '#tmsg'));
    await pn.click('#bExp');
    await pn.click('#expB [data-chegou]');
    chk('chegada pelo painel', await esperarToast(pn, 'VS2 chegou · 1 de 1'), await txt(pn, '#tmsg'));
    await pn.keyboard.press('Escape');

    // ===================== 6. stage pelo painel =====================
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');
    await pn.click('.rr[data-r="4"]');
    await pn.click('[data-stage="r"]');
    await pn.waitForSelector('#stg:not([hidden]) #s2q');
    chk('sem rotas inventadas no painel', await pn.locator('#stgB [data-chip]').count() === 0);
    await pn.fill('#s2q', 'VU2'); await pn.keyboard.press('Enter');
    chk('stage pelo painel', await esperarToast(pn, 'VU2 → Rua 4') && await esperarMapa(pn, 3), await txt(pn, '#tmsg'));

    // ===================== 7. conectar coletor (logo depois do stage pelo painel, como na foto aprovada) =====================
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) .qc svg');
    const link1 = await txt(pn, '#con code');
    chk('QR do coletor leva a chave', link1 === `${s.SITE}coletor/?k=${s.chave()}`, link1);
    t = await txt(pn, '#con .ft');
    chk('conectar mostra o dia e os aparelhos', /^Dia \d\d\/\d\d\/\d{4} · 1 aparelho conectado/.test(t), t);
    await print(pn, 'g9_conectar');
    await pn.keyboard.press('Escape');

    // ===================== 8. XPT (área em construção) com a grade intacta =====================
    await irPara(pn, '#xpt-b');
    await pn.waitForSelector('.panel .xr');
    const xr = await pn.evaluate(() => { const cs = getComputedStyle(document.querySelector('.panel .xr')); return {display: cs.display, colunas: cs.gridTemplateColumns.split(' ').length, linhas: document.querySelectorAll('.panel .xr').length}; });
    chk('XPT: grade de 10 colunas (o estilo da Expedição não vaza)', xr.display === 'grid' && xr.colunas === 10 && xr.linhas === 4, xr);
    await pn.click('[data-stage],[data-add]');
    chk('XPT: stagear avisa que a área está em construção', await esperar(pn, () => !document.querySelector('#cons').hidden), await txt(pn, '#cons'));
    await pn.waitForTimeout(600);
    await print(pn, 'x1_xpt');
    await pn.keyboard.press('Escape');

    // ===================== 9. CSV =====================
    await irPara(pn, '#lado-b');
    await pn.click('#bTudo');
    await pn.waitForSelector('#tudo:not([hidden]) [data-csv]');
    const [baixado] = await Promise.all([pn.waitForEvent('download'), pn.click('#tudo [data-csv]')]);
    const csv = fs.readFileSync(await baixado.path(), 'utf8');
    chk('CSV: nome com o dia', /^volumoso-\d{4}-\d{2}-\d{2}\.csv$/.test(baixado.suggestedFilename()), baixado.suggestedFilename());
    chk('CSV: BOM e cabeçalho', csv.startsWith('\uFEFFRota;Lado;Local;Gaiolas no stage;Na sombra;A caminho da vaga;Chegaram na vaga\r\n'), csv.slice(0, 120));
    chk('CSV: uma linha por rota', ['VS1;Lado B;Rua 3;1;1;0;1', 'VS2;Lado B;Rua 3;0;0;0;1', 'VU1;Lado B;Rua 4;1;0;0;0', 'VU2;Lado B;Rua 4;1;0;0;0']
      .every(l => csv.includes('\r\n' + l + '\r\n')) && csv.trim().split('\r\n').length === 5, csv);
    chk('CSV: aviso no painel', await esperarToast(pn, 'CSV baixado: 4 rotas'), await txt(pn, '#tmsg'));
    await pn.keyboard.press('Escape');

    // ===================== 10. novo dia =====================
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) [data-dia=pedir]');
    await pn.click('#con [data-dia=pedir]');
    await pn.click('#con [data-dia=sim]');
    chk('novo dia limpa o mapa', await esperarToast(pn, 'Novo dia: mapa limpo') && await esperarMapa(pn, 0), [await txt(pn, '#tmsg'), await noMapa(pn)]);
    const g = s.estado.google;
    chk('planilha: o dia anterior fica no arquivo', g.abas.has('Arquivo eventos') && g.abas.has('Arquivo gaiolas'), [...g.abas.keys()]);
    chk('planilha: aba Sistema escondida', g.abas.get('Sistema').oculta === true);
    chk('coletor: as listas também zeram', await esperar(co, () => document.querySelector('#lista').innerText.includes('Nenhuma gaiola a caminho agora.')), await txt(co, '#lista'));

    // ===================== 11. rua 3 cheia, como na foto aprovada =====================
    // 25 bips seguidos do coletor, gravados direto no script (sem esperar a tela): VS1 a VS20 e de novo VS1 a VS5.
    const [devCo, nomeCo] = await co.evaluate(() => [DEV, NOME]);
    const bipeDireto = clienteDe(scriptLocal(s.estado.google), s.chave());
    const rotas3 = Array.from({length: 20}, (_, i) => 'VS' + (i + 1)).concat(['VS1', 'VS2', 'VS3', 'VS4', 'VS5']);
    const regras = rotas3.map((x, i) => {
      const resp = bipeDireto('stage', {raw: x, zona: RUA3B, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `rua3-${i}`});
      return resp.status === 'ok' ? resp.regra : resp.status;
    });
    chk('rua 3 cheia: 18 nas fileiras, 2 nas ilhotas e 5 excedentes na sombra',
      regras.join() === Array(18).fill('R2').concat(['R4', 'R4'], Array(5).fill('R3')).join(), regras);
    chk('painel: os 25 bips chegam juntos num aviso só', await esperarToast(pn, `VS5 → Sombra da rua 3 · Lado B · ${nomeCo} (+24)`), await txt(pn, '#tmsg'));
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');
    await pn.click('.rr[data-r="3"]');
    chk('painel: 25 gaiolas e 20 rotas na rua 3', await esperar(pn, () => document.querySelector('.panel').innerText.includes('25 gaiolas · 20 rotas')), await txt(pn, '.panel'));
    t = await txt(pn, '.panel');
    chk('painel: diagnóstico da rua', t.includes('5 rotas repetidas') && t.includes('Sombra com 5: o desenho tem 4 vagas'), t);
    chk('o aviso some sozinho', await esperar(pn, () => !document.querySelector('#toast').classList.contains('on'), null, 10000));
    await print(pn, 'g11_rua3');
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) [data-dia=pedir]');
    await pn.click('#con [data-dia=pedir]');
    await pn.click('#con [data-dia=sim]');
    chk('outro novo dia limpa a rua 3', await esperarToast(pn, 'Novo dia: mapa limpo') && await esperarMapa(pn, 0), [await txt(pn, '#tmsg'), await noMapa(pn)]);

    // ===================== 12. celular: câmera ao vivo =====================
    const cel = await abrir('celular', 'celular', `${s.SITE}coletor/?k=${s.chave()}`, {permissions: ['camera']});
    chk('celular começa na câmera', await esperar(cel, () => !!document.querySelector('[data-modo=camera][aria-pressed=true]')));
    m = await medir(cel, pn, 'VT1 → Rua 3', async () => {
      await cel.waitForFunction(() => { const e = document.querySelector('#body .res .rt'); return e && e.textContent === 'VT1'; }, null, {timeout: 30000, polling: 100});
      return lerColetor(cel);
    });
    chk('a câmera leu a gaiola e a rua', m.r.rt === 'VT1' && m.r.dest === '→ Rua 3 · Lado B', m.r);
    await print(cel, 'g10_camera');
    chk(`painel mostra o bip da câmera em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    await fechar(cel);
    chk('painel: VT1 no mapa', await esperarMapa(pn, 1), await noMapa(pn));

    // ===================== 13. bloqueios e desfazer no coletor =====================
    await co.click('[data-mode=stage]');
    r = await bipar(co, RUA3B, '#body .gchip, .err');
    chk('placa da rua no lugar da gaiola', r.err === 'Isso é o QR da Rua 3 · Lado B. Bipe a etiqueta da gaiola.', r);
    await co.click('[data-modo=foto]');                                    // foto: a câmera do aparelho tira e o coletor lê o QR
    await co.setInputFiles('#foto', fotoSemQR);
    chk('foto sem QR: bip ilegível', await esperar(co, () => { const e = document.querySelector('.err span'); return !!e && e.textContent === 'Não achei QR na foto. Chegue mais perto e tente de novo.'; }), await lerColetor(co));
    await co.evaluate(() => document.querySelector('.err').remove());
    await co.setInputFiles('#foto', fotoVT1);
    chk('foto com QR: lê a gaiola', await esperar(co, () => { const e = document.querySelector('#body .gchip .tag'); return !!e && e.textContent === 'VT1' && !/Conferindo/.test(document.querySelector('#body .gchip').innerText); }), await lerColetor(co));
    await co.click('[data-modo=leitor]');
    r = await bipar(co, RUA4B);
    chk('bloqueio: rota já está em outra rua', r.err === 'VT1 já está na Rua 3 · Lado B. Leve para lá e bipe o QR dessa rua.', r);
    await co.click('#body [data-act=trocar]');
    await co.click('[data-act=digitar]');                                  // digitar: etiqueta que o leitor não pega
    await co.fill('#digV', 'VZ1'); await co.press('#digV', 'Enter');
    chk('digitar a gaiola', await esperar(co, () => { const e = document.querySelector('#body .gchip .tag'); return !!e && e.textContent === 'VZ1' && !/Conferindo/.test(document.querySelector('#body .gchip').innerText); }), await lerColetor(co));
    r = await bipar(co, SOM3B);
    chk('bloqueio: sombra só para excedente', r.err === 'A rua 3 não tem nenhuma VZ. Sombra é só para excedente: bipe o QR da rua.', r);
    await print(co, 'x2_bloqueio');
    r = await bipar(co, 'VZ2', '.err');
    chk('gaiola no lugar da rua oferece trocar', r.err === 'Isso não é QR de rua. Bipe o QR da rua.' && await txt(co, '.err [data-troca]') === 'Usar VZ2', r);
    await co.click('.err [data-troca]');
    chk('trocou para VZ2', await esperar(co, () => { const e = document.querySelector('#body .gchip .tag'); return e && e.textContent === 'VZ2' && !/Conferindo/.test(document.querySelector('#body .gchip').innerText); }));
    r = await bipar(co, RUA4B);
    chk('VZ2 na rua 4', r.rt === 'VZ2' && r.dest === '→ Rua 4 · Lado B', r);
    chk('painel: VZ2 no mapa', await esperarMapa(pn, 2), await noMapa(pn));
    await co.click('#body [data-act=desfazer]');
    chk('desfazer no coletor', await esperarAvisoColetor(co, 'Desfeito: VZ2 → Rua 4 · Lado B'), await txt(co, '#toast'));
    chk('painel: VZ2 sai do mapa', await esperarMapa(pn, 1), await noMapa(pn));
    chk('desfeito some da planilha', contar('VZ2') === 0, contar('VZ2'));

    // ===================== 14. sem internet: fila no coletor =====================
    aceitar.set(co, /net::ERR_INTERNET_DISCONNECTED/);
    await co.context().setOffline(true);
    r = await stage(co, 'VZ3', RUA4B);
    chk('sem internet: o bip fica guardado', r.fila && r.det === 'Sem conexão: guardado no coletor, envia quando a rede voltar.' && r.net === '1 na fila', r);
    await print(co, 'x3_fila');
    r = await stage(co, 'VZ4', RUA4B);
    chk('sem internet: segundo bip na fila', r.fila && r.net === '2 na fila', r);
    await co.context().setOffline(false);
    chk('a rede volta e a fila é enviada', await conectado(co, 15000), await lerColetor(co));
    aceitar.delete(co);
    chk('fila: cada gaiola gravada uma vez', contar('VZ3') === 1 && contar('VZ4') === 1, [contar('VZ3'), contar('VZ4')]);
    chk('painel: as gaiolas da fila', await esperarMapa(pn, 3), await noMapa(pn));

    // ===================== 15. resposta perdida: o reenvio não duplica =====================
    s.estado.modo = 'perder1';
    r = await stage(co, 'VZ5', RUA4B);
    chk('resposta perdida: o coletor reenvia e mostra ok', r.rt === 'VZ5' && !r.fila, r);
    chk('resposta perdida: uma gaiola só na planilha', contar('VZ5') === 1, contar('VZ5'));

    // ===================== 16. script fora do ar =====================
    s.estado.modo = 'fora';
    r = await stage(co, 'VZ6', RUA4B);
    chk('script fora do ar: aviso e fila', r.fila && r.aviso === 'O script da planilha não respondeu direito.', r);
    s.estado.modo = 'normal';
    chk('script voltou: fila enviada e aviso some', await conectado(co, 15000), await lerColetor(co));
    chk('fora do ar: gravou uma vez', contar('VZ6') === 1, contar('VZ6'));
    chk('painel: VZ5 e VZ6 no mapa', await esperarMapa(pn, 5), await noMapa(pn));

    // ===================== 17. dois coletores ao mesmo tempo =====================
    const co2 = await abrir('coletor 2', 'coletor', `${s.SITE}coletor/?k=${s.chave()}`);
    chk('segundo coletor conectado', await conectado(co2), await lerColetor(co2));
    const lote = async (pg, rotas) => { const out = []; for (const x of rotas) out.push(await stage(pg, x, RUA5B)); return out; };
    const [la, lb] = await Promise.all([lote(co, ['VW1', 'VW2', 'VW3', 'VW4']), lote(co2, ['VW5', 'VW6', 'VW7', 'VW8'])]);
    chk('dois coletores: todos os bips ok', [...la, ...lb].every(x => x.rt && !x.fila && x.dest === '→ Rua 5 · Lado B'), [...la, ...lb]);
    const na5 = estadoPlanilha().cages.filter(c => c.st === 'arm' && c.side === 'B' && c.rua === 5);
    chk('dois coletores: 8 gaiolas, nenhuma perdida ou repetida', na5.length === 8 && new Set(na5.map(c => c.r[0])).size === 8 && new Set(na5.map(c => c.area + c.pos)).size === 8,
      na5.map(c => `${c.r[0]}@${c.area}${c.pos}`));
    chk('painel: as 8 no mapa', await esperarMapa(pn, 13), await noMapa(pn));
    await fechar(co2);

    // ===================== 18. chave inválida =====================
    const co3 = await abrir('coletor com chave errada', 'coletor', `${s.SITE}coletor/?k=00000000000000000000`);
    chk('chave inválida: aviso vermelho', await esperar(co3, () => !document.querySelector('#aviso').hidden && document.querySelector('#avisoT').textContent === 'Chave inválida. Conecte este aparelho pelo QR do painel.'), await lerColetor(co3));
    await print(co3, 'x4_chave_invalida');
    await co3.keyboard.type(link1, {delay: 4}); await co3.keyboard.press('Enter');
    chk('bipar o QR do painel conecta o coletor', await esperarAvisoColetor(co3, 'Coletor conectado.'), await txt(co3, '#toast'));
    chk('o aviso some depois de conectar', await conectado(co3), await lerColetor(co3));
    await fechar(co3);

    // ===================== 19. trocar a chave =====================
    await pn.click('#bLive');
    await pn.click('#con [data-chave=pedir]');
    await pn.click('#con [data-chave=sim]');
    chk('trocar chave', await esperarToast(pn, 'Chave trocada. Conecte os aparelhos de novo pelo QR.'), await txt(pn, '#tmsg'));
    const link2 = await txt(pn, '#con code');
    chk('QR novo com a chave nova', link2 !== link1 && link2 === `${s.SITE}coletor/?k=${s.chave()}`, [link1, link2]);
    await pn.keyboard.press('Escape');
    chk('o painel segue ao vivo com a chave nova', await esperar(pn, () => /^Ao vivo/.test(document.querySelector('#liveT').textContent), null, 6000), await txt(pn, '#liveT'));
    r = await stage(co, 'VZ7', RUA4B);
    chk('chave velha: o bip fica guardado e o coletor avisa', r.fila && r.det === 'Chave inválida. Conecte este aparelho pelo QR do painel.' && r.aviso === r.det, r);
    await co.keyboard.type(link2, {delay: 4}); await co.keyboard.press('Enter');
    chk('o coletor volta pelo QR novo', await esperarAvisoColetor(co, 'Coletor conectado.'), await txt(co, '#toast'));
    chk('e manda o que estava na fila', await conectado(co, 15000) && contar('VZ7') === 1, [await lerColetor(co), contar('VZ7')]);
    chk('painel: VZ7 no mapa', await esperarMapa(pn, 14), await noMapa(pn));

    // ===================== 20. QR da gaiola: o painel liga o QR obrigatório e o coletor segue o fluxo novo =====================
    const QRG = n => { const g = SG.gaiolaDoNumero(n); return JSON.stringify({id: g.id, name: g.name}); }, nomeG = n => SG.gaiolaDoNumero(n).name;
    const EXPED = JSON.stringify(SG.EXPEDICAO);
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) .qrg');
    chk('painel: QR da gaiola começa desligado', await txt(pn, '#con .qrg b') === 'QR da gaiola obrigatório: desligado', await txt(pn, '#con .qrg'));
    await pn.click('#con [data-qr=pedir]');
    chk('ligar o QR pede confirmação', (await txt(pn, '#con .ft span')).startsWith('Ligar o QR obrigatório?'), await txt(pn, '#con .ft'));
    await pn.click('#con [data-qr=sim]');
    chk('painel liga o QR obrigatório', await esperarToast(pn, 'QR da gaiola ligado: o coletor só aceita o QR colado na gaiola') && await esperar(pn, () => !!document.querySelector('#con .qrg.on')), await txt(pn, '#tmsg'));
    await print(pn, 'q1_painel_qr_ligado');
    await pn.keyboard.press('Escape');
    // o coletor no Stage só consulta a cada 45 s: o primeiro bip pela placa já volta bloqueado do script
    r = await stage(co, 'VQ9', RUA6B);
    chk('placa da rota com o QR ligado: o script bloqueia (tela vermelha)', r.rt === 'Bloqueado' && r.dest === 'Bipe o QR colado na gaiola. A placa da rota não vale aqui.', r);
    await co.click('#body [data-act=prox]');
    chk('o coletor passa a pedir o QR da gaiola', await esperar(co, () => document.querySelector('#vtag').textContent === 'QR da gaiola'), await txt(co, '#vtag'));
    r = await bipar(co, '{"id":123456,"name":"VQ9"}', '#body .res.vermelha');
    chk('placa da rota no coletor: tela vermelha na hora', r.rt === 'Bloqueado' && r.dest === 'Esse QR é da placa da rota VQ9' && r.det === 'A placa é do cliente. Bipe o QR colado na gaiola.', r);
    await print(co, 'q2_vermelha_placa');
    await bipar(co, QRG(1), '#rota:not([hidden])');
    chk('QR da gaiola: pede a rota', await txt(co, '#rotaG .tag') === nomeG(1), await txt(co, '#rotaG'));
    await print(co, 'q3_rota');
    await co.fill('#rotaV', 'vq1'); await co.press('#rotaV', 'Enter');
    await esperar(co, () => { const g = document.querySelector('#body .gchip'); return g && !/Conferindo/.test(g.innerText); });
    m = await medir(co, pn, 'VQ1 → Rua 6', () => bipar(co, RUA6B));
    chk('stage pelo QR da gaiola com a rota digitada', m.r.rt === 'VQ1' && m.r.dest === '→ Rua 6 · Lado B', m.r);
    chk(`painel mostra o stage pelo QR em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('planilha: a gaiola guarda o QR', estadoPlanilha().cages.some(c => c.g === nomeG(1) && c.r[0] === 'VQ1' && c.st === 'arm'), null);
    r = await bipar(co, QRG(1), '#body .res.vermelha');
    chk('a mesma gaiola de novo: tela vermelha', r.rt === 'Bloqueado' && r.dest === `A gaiola ${nomeG(1)} já está no stage com VQ1 (Rua 6 · Lado B). Para corrigir, use Desfazer.`, r);
    await bipar(co, QRG(2), '#rota:not([hidden])');
    await co.fill('#rotaV', 'VQ1'); await co.press('#rotaV', 'Enter');
    await esperar(co, () => { const g = document.querySelector('#body .gchip'); return g && !/Conferindo/.test(g.innerText); });
    r = await bipar(co, RUA6B);
    chk('outra gaiola da mesma rota vai sozinha para a sombra', r.rt === 'VQ1' && r.dest === '→ Sombra da rua 6 · Lado B', r);
    // saída: o QR da gaiola e depois o QR da expedição
    await co.click('[data-mode=saida]');
    await bipar(co, QRG(1), '#body .gchip');
    chk('saída: depois da gaiola, o QR da expedição', await esperar(co, () => /de Rua 6 · Lado B/.test(document.querySelector('#body .gchip').innerText)) && await txt(co, '#body .ttl') === 'Agora, bipe o QR da expedição', await txt(co, '#body'));
    await print(co, 'q4_saida_expedicao');
    r = await bipar(co, RUA6B, '.err');
    chk('saída: QR da rua no lugar da expedição avisa', r.err === 'Esse é o QR da Rua 6 · Lado B. Na saída, bipe o QR da expedição.', r);
    m = await medir(co, pn, 'VQ1 a caminho da vaga', () => bipar(co, EXPED));
    chk('saída pelo QR da expedição', m.r.dest === 'A caminho da vaga' && m.r.det === 'saiu da Rua 6 · Lado B', m.r);
    chk(`painel mostra a saída pelo QR em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    // chegada no celular de quem está na vaga: chegou? → corredor → vaga → tela verde
    const ctxQ = await br.newContext(Object.assign({}, TAM.celular));
    await ctxQ.addInitScript(() => { localStorage.setItem('vol-modo', '"leitor"'); localStorage.setItem('vol-modo-escolhido', 'true'); localStorage.setItem('vol-mode', '"chegada"'); });
    const cq = vigiar('celular na vaga', await ctxQ.newPage());
    abertas.push(['celular na vaga', cq]);
    await cq.goto(`${s.SITE}coletor/?k=${s.chave()}`);
    chk('celular na vaga conectado', await conectado(cq), await lerColetor(cq));
    await bipar(cq, QRG(1), '#body [data-act=chegou]');
    chk('chegada: pergunta se chegou', await esperar(cq, () => document.querySelector('#body .ask p').textContent === 'VQ1 chegou na vaga?'), await txt(cq, '#body'));
    await print(cq, 'q5_chegou');
    await cq.click('#body [data-act=chegou]');
    await cq.waitForSelector('#body [data-corredor]');
    t = (await cq.$$eval('#body [data-corredor] span', es => es.map(e => e.textContent))).join(' | ');
    chk('os quatro corredores', t === 'Vagas 1 a 15 | Vagas 16 a 44 | Vagas 45 a 54 | Vagas 55 a 64', t);
    await print(cq, 'q6_corredor');
    await cq.click('#body [data-corredor="3"]');
    await cq.waitForSelector('#body [data-vaga]');
    t = (await cq.$$eval('#body [data-vaga]', es => es.map(e => e.dataset.vaga))).join();
    chk('corredor 55 a 64: as 10 vagas', t === '55,56,57,58,59,60,61,62,63,64', t);
    await print(cq, 'q7_vagas');
    m = await medir(cq, pn, 'VQ1 chegou na vaga 58', async () => { await cq.click('#body [data-vaga="58"]'); await cq.waitForSelector('#body .res.verde'); return lerColetor(cq); });
    chk('tela verde: na vaga e expedida', m.r.rt === 'VQ1' && m.r.dest === 'Na vaga 58 · expedida' && m.r.det.startsWith('1 de 2 chegou'), m.r);
    chk(`painel mostra a chegada pelo QR em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    await print(cq, 'q8_expedida');
    chk('planilha: a vaga fica na gaiola', estadoPlanilha().cages.some(c => c.g === nomeG(1) && c.st === 'ok' && c.vg === 58), null);
    await fechar(cq);
    chk('painel: a gaiola que chegou sai da expedição', await esperar(pn, () => document.querySelector('#expN').hidden), await txt(pn, '#expN'));
    await pn.fill('#q', 'VQ1'); await pn.keyboard.press('Enter');
    chk('painel: a rota diz a vaga', await esperar(pn, () => document.querySelector('.panel').innerText.includes('1 chegou na vaga 58')), await txt(pn, '.panel'));
    await pn.waitForTimeout(600);
    await print(pn, 'q9_painel_rota');
    await pn.click('#bLive');
    await pn.click('#con [data-qr=pedir]');
    await pn.click('#con [data-qr=sim]');
    chk('painel desliga o QR obrigatório', await esperarToast(pn, 'QR da gaiola desligado: o coletor aceita também a placa da rota'), await txt(pn, '#tmsg'));
    await pn.keyboard.press('Escape');

    // ===================== 21. site publicado sem o endereço do script =====================
    s.estado.semEndereco = true;
    const pn2 = await abrir('painel sem endereço', 'computador', s.SITE);
    await pn2.waitForSelector('body.ready', {timeout: 30000});
    chk('painel sem endereço: selo e aviso', await esperar(pn2, () => document.querySelector('#liveT').textContent === 'Falta configurar') && await esperarToast(pn2, 'Falta o endereço do script em js/config.js.'), await txt(pn2, '#liveT'));
    await pn2.click('#bLive');
    chk('conectar sem endereço explica o que falta', await txt(pn2, '#con .pb') === 'Falta o endereço do script em js/config.js.', await txt(pn2, '#con'));
    await fechar(pn2);
    const co4 = await abrir('coletor sem endereço', 'coletor', `${s.SITE}coletor/`);
    chk('coletor sem endereço: aviso', await esperar(co4, () => !document.querySelector('#aviso').hidden && document.querySelector('#avisoT').textContent === 'Falta o endereço do script em js/config.js.'), await lerColetor(co4));
    await fechar(co4);
    s.estado.semEndereco = false;

    // ===================== 22. página de teste, nos 3 tamanhos =====================
    const GOOGLE = /^https:\/\/(script\.google\.com|script\.googleusercontent\.com|docs\.google\.com)\//;
    for (const [tam, nome] of [['coletor', 't1_teste_coletor'], ['celular', 't2_teste_celular'], ['computador', 't3_teste_computador']]) {
      const ctx = await br.newContext(Object.assign({}, TAM[tam], {permissions: ['clipboard-read', 'clipboard-write']}));
      await ctx.route(GOOGLE, rota => rota.fulfill({status: 200, body: ''}));        // a rede da operação deixa o Google passar
      const tp = vigiar(`teste (${tam})`, await ctx.newPage());
      abertas.push([`teste (${tam})`, tp]);
      await tp.goto(`${s.SITE}teste/?k=${s.chave()}`);
      chk(`teste (${tam}): pronto para usar`, await esperar(tp, () => document.querySelector('#verT').textContent === 'Pronto para usar', null, 15000), await txt(tp, '#res'));
      t = await txt(tp, '#rede');
      chk(`teste (${tam}): os três endereços do Google liberados`, ['script.google.com', 'script.googleusercontent.com', 'docs.google.com'].every(d => t.includes(d)) && !t.includes('bloqueado'), t);
      await tp.click('#leitor');
      await tp.keyboard.type(RUA3B, {delay: 4}); await tp.keyboard.press('Enter');
      chk(`teste (${tam}): o campo do leitor mostra o texto e o Enter`, await esperar(tp, x => { const b = document.querySelector('#bipe').innerText; return b.includes(x) && b.includes('Enter chegou'); }, RUA3B), await txt(tp, '#bipe'));
      await print(tp, nome, true);
      if (tam === 'coletor') {
        await tp.click('#bCopiar');
        chk('copiar resultado', await esperar(tp, () => document.querySelector('#toast').textContent === 'Resultado copiado'), await txt(tp, '#toast'));
        const copiado = await tp.evaluate(() => navigator.clipboard.readText());
        chk('o resultado copiado tem o veredito e o leitor', copiado.includes('Resultado: Pronto para usar') && copiado.includes('Enter chegou') && copiado.includes('Android 11 · TC52'), copiado);
      }
      await fechar(tp);
    }
    const ctxB = await br.newContext(TAM.coletor);
    await ctxB.route(/\/macros\/s\/|^https:\/\/[a-z.]*google(usercontent)?\.com\//, rota => rota.abort('connectionrefused'));   // a rede bloqueia o Google
    const tb = vigiar('teste (rede bloqueada)', await ctxB.newPage());
    abertas.push(['teste (rede bloqueada)', tb]);
    aceitar.set(tb, /net::ERR_CONNECTION_REFUSED/);
    await tb.goto(`${s.SITE}teste/?k=${s.chave()}`);
    chk('rede bloqueada: veredito', await esperar(tb, () => document.querySelector('#verT').textContent === 'A rede bloqueia o Google', null, 20000), await txt(tb, '#res'));
    chk('rede bloqueada: texto para a TI com os endereços', !(await tb.$eval('#ti', e => e.hidden)) && (await txt(tb, '#tiT')).includes('script.google.com, script.googleusercontent.com, docs.google.com'), await txt(tb, '#ti'));
    await print(tb, 't4_teste_bloqueado', true);
    await fechar(tb);

    // ===================== 23. como os pedidos saem =====================
    chk('nenhuma pré-consulta (CORS simples)', s.estado.preconsultas === 0, s.estado.preconsultas);
    const posts = s.estado.pedidos.filter(p => p.metodo === 'POST');
    chk('gravações por POST com corpo text/plain', posts.length > 20 && posts.every(p => /^text\/plain/.test(p.tipo)), [...new Set(posts.map(p => p.tipo))]);
    chk('leituras por GET', s.estado.pedidos.filter(p => p.metodo === 'GET').every(p => ['estado', 'rota', 'gaiola', 'ping'].includes(p.a)), [...new Set(s.estado.pedidos.filter(p => p.metodo === 'GET').map(p => p.a))]);
  } catch (e) {
    falhas++;
    console.log('FALHA (o teste parou)', e.message.split('\n').slice(0, 4).join(' | '));
    for (const [nome, pg] of abertas) await pg.screenshot({path: path.join(PRINTS, `erro_${nome.replace(/\W+/g, '_')}.png`)}).catch(() => {});
  }
  chk('console sem erros nem avisos em todas as telas', sujeira.length === 0, sujeira.join('\n  '));

  await br.close();
  await s.fechar();
  fs.rmSync(path.dirname(video), {recursive: true, force: true});
  console.log(`  painel mostrou o bip sozinho em: ${tempos.map(x => x === null ? 'nunca' : (x / 1000).toFixed(2) + ' s').join(' · ')} (Google simulado: ${ATRASO} ms por resposta)`);
  console.log(`  prints: ${fs.readdirSync(PRINTS).filter(f => f.endsWith('.png')).length} em testes/telas/prints`);
  console.log(falhas ? `telas: FALHAS: ${falhas}` : 'telas: tudo certo', '· verificações ok:', ok);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
