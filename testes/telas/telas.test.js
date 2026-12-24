// Testes de tela com o Playwright e o Google simulado (testes/telas/servidor.js roda o servidor/Codigo.gs de verdade).
// Um dia de operação: o painel no computador, um coletor Zebra e um celular com câmera, nas etapas stage (QR da gaiola,
// rota digitada e QR da rua), saída (QR da gaiola e QR da expedição), chegada (corredor, vaga e tela verde) e expedição;
// (o ritmo dos bips, a vaga que o coletor aprende e o novo dia em todos os aparelhos ficam em fluxo.test.js; o que sai do normal, em imprevistos.test.js)
// tela vermelha, bloqueios, Desfazer, novo dia, planilha do Excel, Ordenar por, Chegou com a vaga, Vagas, sem internet, resposta perdida, script fora do ar, chave inválida,
// troca de chave, dois coletores ao mesmo tempo, site sem o endereço do script e a página de teste.
// As quatro entradas do bip: leitor (teclado), câmera ao vivo (vídeo falso), foto e digitar.
// Tira os prints (testes/telas/prints) nos 3 tamanhos: computador 1440×900, coletor 360×640 e celular 412×860.
// Falha com qualquer erro ou aviso no console. Só passam as linhas de rede do próprio navegador nos trechos em que
// o teste corta a rede de propósito (sem internet e rede que bloqueia o Google).
'use strict';
const fs = require('fs'), path = require('path');
const {iniciar} = require('./servidor');
const {criarVideo, criarFoto, cameraFalsa} = require('./camera');
const {scriptLocal, clienteDe, resposta} = require('../gas/google');
const {TAM, qrDe, QRG, nomeG, EXPED, navegador, txt, texto, esperar, conectado, criarVigia, tocar} = require('./comum');

const PRINTS = path.join(__dirname, 'prints');
const ATRASO = 500;              // tempo de cada resposta do Google simulado, em ms
const LIMITE_PAINEL = 3000;      // o painel tem de mostrar o bip sozinho em até 3 s
const RUA3B = qrDe('rua', 'B', 3), SOM3B = qrDe('sombra', 'B', 3), RUA4B = qrDe('rua', 'B', 4), RUA5B = qrDe('rua', 'B', 5), RUA6B = qrDe('rua', 'B', 6);
const RUA1A = qrDe('rua', 'A', 1), RUA2A = qrDe('rua', 'A', 2);

const chromium = navegador();
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => {
  if (cond) ok++;
  else { falhas++; console.log('FALHA', nome, got === undefined ? '' : (typeof got === 'string' ? got : JSON.stringify(got)).slice(0, 500)); }
};

const {sujeira, aceitar, vigiar} = criarVigia();

// ---------- ajudantes ----------
const noMapa = pn => pn.evaluate(() => document.querySelectorAll('#cg i:not([hidden]):not(.lift)').length);
const esperarMapa = (pn, n) => esperar(pn, k => document.querySelectorAll('#cg i:not([hidden]):not(.lift)').length === k, n);
const esperarToast = (pg, t, ms) => esperar(pg, x => document.querySelector('#tmsg').textContent.includes(x), t, ms);
const esperarAvisoColetor = (pg, t, ms) => esperar(pg, x => document.querySelector('#toast').textContent === x, t, ms);
// A gaiola desenhada muda os pixels da tela: compara o retângulo dela com e sem a camada das gaiolas (não basta estar na página).
async function gaiolaNaTela(pn, rota, area) {
  const b = await pn.evaluate(([r, a]) => { const c = S.cages.find(x => x.st === 'arm' && x.r[0] === r && (!a || x.area === a)), e = c && SPR.get(keyOf(c));
    if (!e || e.hidden) return null; const q = e.getBoundingClientRect(); return {x: q.x, y: q.y, width: Math.max(1, q.width), height: Math.max(1, q.height)}; }, [rota, area]);
  if (!b) return false;
  const com = await pn.screenshot({clip: b, animations: 'disabled'});
  await pn.evaluate(() => { document.querySelector('#cg').style.visibility = 'hidden'; });
  const sem = await pn.screenshot({clip: b, animations: 'disabled'});
  await pn.evaluate(() => { document.querySelector('#cg').style.visibility = ''; });
  return !com.equals(sem);
}
// A planilha baixada (.xlsx = zip sem compressão): {arquivo: texto}, e o valor de uma célula de uma aba.
function lerXlsx(buf) {
  const arqs = {};
  for (let p = 0; buf.readUInt32LE(p) === 0x04034b50;) {
    const tam = buf.readUInt32LE(p + 18), n = buf.readUInt16LE(p + 26), x = buf.readUInt16LE(p + 28), nome = buf.toString('utf8', p + 30, p + 30 + n);
    arqs[nome] = buf.toString('utf8', p + 30 + n + x, p + 30 + n + x + tam); p += 30 + n + x + tam;
  }
  const textos = [...(arqs['xl/sharedStrings.xml'] || '').matchAll(/<si><t[^>]*>([^<]*)<\/t><\/si>/g)].map(m => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const abas = [...(arqs['xl/workbook.xml'] || '').matchAll(/<sheet name="([^"]+)"/g)].map(m => m[1]);
  const cel = (aba, ref) => {
    const xml = arqs[`xl/worksheets/sheet${abas.indexOf(aba) + 1}.xml`] || '', m = new RegExp(`<c r="${ref}"[^>]*?( t="s")?><v>([^<]*)</v></c>`).exec(xml);
    return !m ? '' : m[1] ? textos[+m[2]] : +m[2];
  };
  return {arqs, abas, cel};
}
async function irPara(pn, hash) { await pn.evaluate(h => { location.hash = h; }, hash); await pn.waitForTimeout(800); }

function lerColetor(co) {
  return co.evaluate(() => {
    const t = s => { const e = document.querySelector(s); return e ? e.innerText.trim() : ''; };
    return {rt: t('#body .res .rt'), dest: t('#body .res .dest'), det: t('#body .res .det'), fila: !!document.querySelector('#body .res .ic.q'),
            ask: t('#body .ask p'), err: t('.err span'),
            net: t('#netT'), aviso: document.querySelector('#aviso').hidden ? '' : t('#avisoT')};
  });
}
/** O resultado aparece antes de a planilha responder: aqui o teste espera ela gravar (ou o bip ficar guardado no aparelho). */
const gravou = (co, ms = 20000) => esperar(co, () => !FILA.length || FILA.some(x => x.off || x.perg), null, ms);
/** Bipa como o leitor do coletor: o texto chega como teclado e termina com Enter. Espera a tela responder e a planilha gravar. */
async function bipar(co, texto, alvo = '#body .res .rt, #body .ask, .err', ms = 20000) {
  await co.evaluate(() => { const e = document.querySelector('.err'); if (e) e.remove(); });
  await co.evaluate(() => { const b = document.querySelector('#body [data-act=prox]'); if (b) b.click(); });   // de uma vez: a tela de ok pode sumir sozinha
  await esperar(co, () => document.activeElement && document.activeElement.id === 'wedge', null, 2000);
  await co.keyboard.type(texto, {delay: 4});
  await co.keyboard.press('Enter');
  await co.waitForSelector(alvo, {timeout: ms});
  const antes = await lerColetor(co);
  await gravou(co);
  const depois = await lerColetor(co);                         // o resultado sai da tela sozinho: vale o que apareceu nela
  return depois.rt || depois.ask || depois.err ? depois : Object.assign(antes, {net: depois.net, aviso: depois.aviso});
}
/** O resultado fica na tela até o próximo bip: os testes e os prints sem pressa (o tempo certo é conferido em fluxo.test.js). */
const demorado = co => co.evaluate(() => { for (const k of Object.keys(TTL)) TTL[k] = 20000; });
// Cada stage usa uma gaiola ainda não usada no dia (um QR novo). gaiolas: rota → números das gaiolas, na ordem.
let proxGaiola = 1;
const gaiolas = {};
/** Digita a rota na folha que abre depois do QR da gaiola e espera a tela pedir o QR da rua. */
async function digitarRota(co, rota) {
  await co.fill('#rotaV', rota); await co.press('#rotaV', 'Enter');
  await esperar(co, () => { const c = document.querySelector('#body .gchip'); return !!c && !/Conferindo/.test(c.innerText); });
}
/** Stage pelo coletor: o QR da gaiola, a rota digitada e o QR da rua (ou da sombra). */
async function stage(co, rota, zona, n = proxGaiola++) {
  const g = await bipar(co, QRG(n), '#rota:not([hidden]), #body .res.vermelha');
  if (g.rt) return g;
  (gaiolas[rota] = gaiolas[rota] || []).push(n);
  await digitarRota(co, rota);
  return bipar(co, zona);
}

/** A lista de aparelhos do Conectar, como está na tela. */
const lerAps = pn => pn.$$eval('#conAps li.ap', es => es.map(e => ({nome: e.querySelector('.apnome') ? e.querySelector('.apnome').textContent : '', id: e.querySelector('.apl1 small').textContent,
  st: e.querySelector('.stt').textContent, atv: e.querySelector('.atv').textContent, ult: e.querySelector('.ult') ? e.querySelector('.ult').textContent : '', bips: e.querySelector('.apl3').textContent})));

// Quanto tempo o painel leva para mostrar sozinho o que um aparelho bipou: da gravação na planilha até o aviso no painel.
const tempos = [];
async function medir(co, pn, noPainel, acao) {
  await pn.evaluate(t => {
    window.visto = 0;
    const m = document.querySelector('#tmsg');
    const ob = new MutationObserver(() => { if (m.textContent.includes(t)) { window.visto = Date.now(); ob.disconnect(); } });
    ob.observe(m, {childList: true, characterData: true, subtree: true});
  }, noPainel);
  await co.evaluate(() => {
    window.okEm = 0; let foi = 0;
    const t = setInterval(() => { if (FILA.length) foi = 1; else if (foi) { window.okEm = Date.now(); clearInterval(t); } }, 5);
  });
  const r = await acao();
  const viu = await esperar(pn, () => window.visto > 0, null, 10000);
  const ms = viu ? await pn.evaluate(() => window.visto) - await co.evaluate(() => window.okEm) : null;
  tempos.push(ms);
  return {r, ms};
}

// ================= as quatro partes, cada uma com o seu Google simulado e o seu navegador: rodam ao mesmo tempo =================
const PARTES = {
  // o dia do começo ao fim: painel, stage, saída, chegada, conectar, planilha do Excel e novo dia
  async dia({s, br, abertas, abrir, fechar, print, estadoPlanilha, contar}) {
    let r, m, t;
    // ===================== 1. painel no computador do coordenador =====================
    const pn = await abrir('painel', 'computador', `${s.SITE}?k=${s.chave()}&mapa=2d`);
    await pn.waitForSelector('body.ready', {timeout: 30000});
    chk('painel ao vivo', await esperar(pn, () => /^Ao vivo/.test(document.querySelector('#liveT').textContent)), await txt(pn, '#liveT'));
    chk('a chave sai da barra de endereço do painel', !pn.url().includes('k='), pn.url());
    chk('dia vazio', await noMapa(pn) === 0, await noMapa(pn));
    // a abertura não é cortada quando a planilha responde: as placas terminam de entrar e os anéis amarelos seguem piscando
    chk('abertura: as quatro placas entram e piscam em amarelo, mesmo com o mapa redesenhado pela planilha',
      await esperar(pn, () => document.querySelector('#ov').classList.contains('quieto') && document.querySelectorAll('.zp').length === 4
        && [...document.querySelectorAll('.zp')].every(z => getComputedStyle(z).animationName === 'placa')
        && document.getAnimations().filter(a => a.animationName === 'halo' && a.playState === 'running').length === 4, null, 6000),
      await pn.evaluate(() => document.getAnimations().map(a => a.animationName || 'js').join(' ')));
    chk('consulta ao vivo: as placas ficam na página (a animação não recomeça), só os números mudam', await pn.evaluate(() => {
      const antes = [...document.querySelectorAll('.zp')]; render(); const depois = [...document.querySelectorAll('.zp')];
      return antes.length === 4 && depois.length === 4 && antes.every((z, i) => z === depois[i]); }), null);
    chk('abertura: sem desfoque na planta', await pn.evaluate(() => getComputedStyle(document.querySelector('#stage')).filter === 'none'), null);
    await pn.waitForTimeout(2500);
    await print(pn, 'g1_painel_vazio');

    // ===================== 2. coletor Zebra: stage pelo QR da gaiola =====================
    const co = await abrir('coletor', 'coletor', `${s.SITE}?k=${s.chave()}`);         // o endereço principal leva o coletor ao coletor
    chk('no coletor, o endereço principal abre o coletor', /\/coletor\/$/.test(co.url()), co.url());
    chk('coletor conectado', await conectado(co), await lerColetor(co));
    chk('a chave sai da barra de endereço do coletor', !co.url().includes('k='), co.url());
    chk('três modos', await co.locator('.modes button').count() === 3);
    await demorado(co);
    m = await medir(co, pn, 'VS1 → Rua 3', () => stage(co, 'VS1', RUA3B));
    chk('stage: QR da gaiola, rota digitada e QR da rua', m.r.rt === 'VS1' && m.r.dest === '→ Rua 3 · Lado B', m.r);
    await print(co, 'c3_ok');
    chk(`painel mostra o stage em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('painel: a gaiola cai no mapa', await esperarMapa(pn, 1), await noMapa(pn));
    await pn.waitForTimeout(700);
    chk('painel: a gaiola aparece de verdade na tela (pixels)', await gaiolaNaTela(pn, 'VS1'), null);
    await print(pn, 'g2_painel_bipe');
    chk('planilha: a gaiola guarda o QR', estadoPlanilha().cages.some(c => c.g === nomeG(gaiolas.VS1[0]) && c.r[0] === 'VS1'), null);
    r = await stage(co, 'VS1', RUA3B);
    chk('outra gaiola da VS1 vai sozinha para a sombra', r.rt === 'VS1' && r.dest === '→ Sombra da rua 3 · Lado B', r);
    r = await stage(co, 'VS2', RUA3B);
    chk('VS2 na rua 3', r.dest === '→ Rua 3 · Lado B', r);
    r = await stage(co, 'VU1', RUA4B);
    chk('VU1 na rua 4', r.dest === '→ Rua 4 · Lado B', r);
    chk('quatro gaiolas no painel', await esperarMapa(pn, 4), await noMapa(pn));
    chk('placa do Lado B: o número rola até 4 gaiolas', await esperar(pn, () => (document.querySelector('.zp [data-k="B"]') || {}).textContent === '4'), await txt(pn, '.zp'));

    // ===================== 3. saída para a vaga: QR da gaiola e QR da expedição =====================
    await co.click('[data-mode=saida]');
    chk('lista do expedidor', await esperar(co, () => { const l = document.querySelector('#lista').innerText; return l.includes('VS1') && l.includes('Rua 4'); }), await txt(co, '#lista'));
    await print(co, 'g3_saida_lista', true);
    await bipar(co, QRG(gaiolas.VS1[0]), '#body .gchip');
    chk('saída: depois da gaiola, o QR da expedição', await esperar(co, () => /de Rua 3 · Lado B/.test(document.querySelector('#body .gchip').innerText)) && await txt(co, '#body .ttl') === 'Agora, bipe o QR da expedição', await txt(co, '#body'));
    await print(co, 'g4_saida_expedicao');
    r = await bipar(co, RUA3B, '.err');
    chk('saída: stage zone no lugar da expedição avisa', r.err === 'Isso é um Stage Zone. Bipe o QR da expedição.', r);
    m = await medir(co, pn, 'VS1 a caminho da vaga', () => bipar(co, EXPED));
    chk('saída ok: "VS1 expedida!"', m.r.rt === 'VS1 expedida!' && m.r.dest === '' && m.r.det === '', m.r);
    // logo abaixo, no pé do cartão: quantas gaiolas da letra ainda estão na rua de onde ela saiu (VS1 da sombra e VS2), numa linha só
    const lerFaltam = () => co.evaluate(() => { const e = document.querySelector('#faltam'), s = e && e.querySelector('span');
      return e && !e.hidden && s ? {t: s.textContent, umaLinha: s.scrollWidth <= s.clientWidth, px: parseFloat(getComputedStyle(s).fontSize), zero: e.classList.contains('zero')} : null; });
    const faltamNoColetor = x => esperar(co, x => { const e = document.querySelector('#faltam span'); return !!e && !document.querySelector('#faltam').hidden && e.textContent === x; }, x);
    let fal = await lerFaltam();
    chk('pé do cartão: "Faltam 2 gaiolas da VS na Rua 3 · Lado B", numa linha só e com letra boa', !!fal && fal.t === 'Faltam 2 gaiolas da VS na Rua 3 · Lado B' && fal.umaLinha && fal.px >= 16 && !fal.zero, fal);
    await print(co, 'g5_saida_ok');
    chk(`painel mostra a saída em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('painel: a gaiola sai do mapa', await esperarMapa(pn, 3), await noMapa(pn));
    chk('painel: selo da expedição', await esperar(pn, () => { const b = document.querySelector('#expN'); return !b.hidden && b.textContent === '1'; }));
    chk('lista do expedidor atualizada', await esperar(co, () => { const c = document.querySelector('#lista [data-r="VS1"]'); return c && c.innerText.trim() === 'VS1'; }), await txt(co, '#lista'));
    await co.evaluate(() => { const b = document.querySelector('#body [data-act=prox]'); if (b) b.click(); });
    chk('de volta à tela de bipar, o pé do cartão continua', await esperar(co, () => !document.querySelector('#view').hidden) && await faltamNoColetor('Faltam 2 gaiolas da VS na Rua 3 · Lado B'), await lerFaltam());
    await print(co, 'g5b_saida_pe_do_cartao');
    // a próxima saída é de outra rua (a VU1 está na rua 4): o pé do cartão passa para ela; acabou a VU ali, fica verde
    await bipar(co, QRG(gaiolas.VU1[0]), '#body .gchip');
    r = await bipar(co, EXPED);
    fal = await lerFaltam();
    chk('saída de outra rua: o pé do cartão passa para a Rua 4 e diz que não falta mais VU', r.rt === 'VU1 expedida!' && !!fal && fal.t === 'Não faltam gaiolas da VU na Rua 4 · Lado B' && fal.zero && fal.umaLinha, [r, fal]);
    await co.click('#body [data-act=desfazer]');
    chk('Desfazer: a VU1 volta para a rua 4 e o pé do cartão acompanha', await faltamNoColetor('Falta 1 gaiola da VU na Rua 4 · Lado B') && await gravou(co), await lerFaltam());
    // outro coletor põe mais uma VU na rua 4: o pé do cartão se atualiza sozinho; desfeito, volta
    const outro = clienteDe(scriptLocal(s.estado.google), s.chave());
    const vu2 = outro('stage', {raw: 'VU2', gaiola: QRG(470), zona: RUA4B, origem: 'coletor', uid: 'vu2-outro'});
    chk('outro aparelho põe uma VU na rua 4: o pé do cartão acompanha sozinho', vu2.status === 'ok' && await faltamNoColetor('Faltam 2 gaiolas da VU na Rua 4 · Lado B'), [vu2.msg, await lerFaltam()]);
    outro('desfazer', {evento: vu2.evento, origem: 'coletor', uid: 'vu2-desfeito'});
    chk('e volta quando ele desfaz', await faltamNoColetor('Falta 1 gaiola da VU na Rua 4 · Lado B') && await esperarMapa(pn, 3), [await lerFaltam(), await noMapa(pn)]);

    // ===================== 4. chegada na vaga: QR da gaiola, corredor, vaga e tela verde =====================
    await co.click('[data-mode=chegada]');
    chk('a caminho na lista da chegada', await esperar(co, () => { const l = document.querySelector('#lista').innerText; return l.includes('VS1') && l.includes('0 de 2'); }), await txt(co, '#lista'));
    await print(co, 'g6_chegada_lista', true);
    await bipar(co, QRG(gaiolas.VS1[0]), '#body [data-corredor]');
    chk('chegada: a primeira gaiola da rota pergunta o corredor', await texto(co, '#body .ask p') === 'Em qual corredor ficou a VS1?', await txt(co, '#body'));
    t = (await co.$$eval('#body [data-corredor] span', es => es.map(e => e.textContent))).join(' | ');
    chk('os quatro corredores', t === 'Vagas 1 a 15 | Vagas 16 a 44 | Vagas 45 a 54 | Vagas 55 a 64', t);
    await print(co, 'q6_corredor');
    await co.click('#body [data-corredor="3"]');
    await co.waitForSelector('#body [data-vaga]');
    t = (await co.$$eval('#body [data-vaga]', es => es.map(e => e.dataset.vaga))).join();
    chk('corredor 55 a 64: as 10 vagas, com os outros corredores em cima', t === '55,56,57,58,59,60,61,62,63,64' && (await co.$$eval('#body .abas button', es => es.map(e => e.textContent + (e.getAttribute('aria-pressed') === 'true' ? '*' : '')))).join() === '1 a 15,16 a 44,45 a 54,55 a 64*', t);
    await print(co, 'q7_vagas');
    await co.waitForTimeout(350);                                     // o toque logo que a tela aparece não escolhe a vaga
    m = await medir(co, pn, 'VS1 chegou na vaga 58 · 1 de 2', async () => { await co.click('#body [data-vaga="58"]'); await co.waitForSelector('#body .res.verde'); return lerColetor(co); });
    chk('tela verde: na vaga e expedida', m.r.rt === 'VS1' && m.r.dest === 'Na vaga 58 · expedida' && m.r.det.includes('Sombra da rua 3'), m.r);
    await print(co, 'g7_chegou');
    chk(`painel mostra a chegada em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    chk('planilha: a vaga fica na gaiola', estadoPlanilha().cages.some(c => c.g === nomeG(gaiolas.VS1[0]) && c.st === 'ok' && c.vg === 58), null);
    chk('falta buscar', await esperar(co, () => { const l = document.querySelector('#lista').innerText; return l.includes('Falta buscar') && l.includes('Sombra da rua 3'); }), await txt(co, '#lista'));
    r = await bipar(co, QRG(599), '#body .res.vermelha');
    chk('chegada de gaiola que ninguém stageou: tela vermelha', r.rt === 'Essa gaiola ainda não foi stageada.', r);

    // ===================== 5. painel: expedição, saída, desfazer e chegada pelo painel =====================
    chk('expedição sem nada a caminho', await esperar(pn, () => document.querySelector('#expN').hidden));
    await pn.click('#bExp');
    await pn.waitForSelector('#expB .xr');
    t = await txt(pn, '#expB');
    chk('expedição mostra o que falta', t.includes('VS1') && t.includes('Falta 1 gaiola: 1 no stage (Sombra da rua 3 · Lado B)'), t);
    await pn.waitForTimeout(700);
    await print(pn, 'g8_expedicao');
    await pn.click('#expB .xr[data-code="VS1"]');
    chk('rota VS1 no mapa', await esperar(pn, () => { const c = document.querySelector('.panel .rc'); return c && c.textContent === 'VS1' && document.querySelector('.panel').innerText.includes('chegou'); }), await txt(pn, '.panel'));
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');
    await pn.click('.rr[data-r="3"]');
    chk('rua 3 no painel', await esperar(pn, () => /Faltam 2 gaiolas\s*1 expedida$/m.test(document.querySelector('.panel').innerText)), await txt(pn, '.panel .where'));
    await pn.fill('#q', 'VS2'); await pn.keyboard.press('Enter');
    chk('busca VS2', await esperar(pn, () => { const c = document.querySelector('.panel .rc'); return c && c.textContent === 'VS2'; }), await txt(pn, '.panel'));
    chk('botão "saiu para a vaga"', (await txt(pn, '[data-act=baixa]')).toLowerCase().includes('saiu para a vaga'), await txt(pn, '[data-act=baixa]'));
    await pn.click('[data-act=baixa]');
    chk('saída pelo painel: some na hora', await esperarToast(pn, 'VS2 a caminho da vaga', 400) && await txt(pn, '#tact') === 'Desfazer', await txt(pn, '#tmsg'));
    chk('painel: VS2 sai do mapa', await esperarMapa(pn, 2), await noMapa(pn));
    await pn.click('#tact');
    chk('desfazer pelo painel', await esperarToast(pn, 'Desfeito') && await esperarMapa(pn, 3), [await txt(pn, '#tmsg'), await noMapa(pn)]);
    await pn.fill('#q', 'VS2'); await pn.keyboard.press('Enter');          // a saída levou o painel para a rua: volta à rota
    await pn.click('[data-act=baixa]');
    chk('saída pelo painel de novo', await esperarToast(pn, 'VS2 a caminho da vaga') && await esperarMapa(pn, 2), await txt(pn, '#tmsg'));
    await pn.click('#bExp');
    await pn.click('#expB [data-chegou]');
    await pn.waitForSelector('#cheg:not([hidden]) [data-corredor]');
    t = (await pn.$$eval('#chegB [data-corredor] b', es => es.map(e => e.textContent))).join(' | ');
    chk('Chegou pergunta a vaga: os quatro corredores', t === '1 a 15 | 16 a 44 | 45 a 54 | 55 a 64', t);
    chk('confirmar só depois de escolher a vaga', await pn.$eval('#chegB [data-confirmar]', b => b.disabled));
    await pn.click('#chegB [data-corredor="1"]');
    t = (await pn.$$eval('#chegB [data-vaga]', es => es.map(e => +e.dataset.vaga))).join();
    chk('o corredor abre os quadradinhos das vagas 16 a 44', t === Array.from({length: 29}, (_, i) => i + 16).join(), t);
    await pn.click('#chegB [data-vaga="20"]');
    chk('vaga escolhida: o botão diz qual', await texto(pn, '#chegB [data-confirmar]') === 'Confirmar · vaga 20', await texto(pn, '#chegB [data-confirmar]'));
    await pn.waitForTimeout(300);
    await print(pn, 'x6_chegou_vaga');
    await pn.click('#chegB [data-confirmar]');
    chk('chegada pelo painel com a vaga', await esperarToast(pn, 'VS2 chegou na vaga 20 · 1 de 1'), await txt(pn, '#tmsg'));
    chk('planilha: a vaga da chegada pelo painel', estadoPlanilha().cages.some(c => c.r[0] === 'VS2' && c.st === 'ok' && c.vg === 20), null);
    await pn.keyboard.press('Escape');

    // ===================== 6. stage pelo painel =====================
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');
    await pn.click('.rr[data-r="4"]');
    await pn.click('[data-mais]'); await pn.click('[data-stage="r"]');
    await pn.waitForSelector('#stg:not([hidden]) #s2q');
    chk('sem rotas inventadas no painel', await pn.locator('#stgB [data-chip]').count() === 0);
    await pn.fill('#s2q', 'VU2'); await pn.keyboard.press('Enter');
    chk('stage pelo painel: a gaiola cai na hora', await esperarToast(pn, 'VU2 → Rua 4', 1500) && await esperarMapa(pn, 3), await txt(pn, '#tmsg'));
    chk('e o script confirma o lugar', await esperarToast(pn, 'VU2 → Rua 4 · Lado B · fileira de cima, posição 2 a partir da esteira'), await txt(pn, '#tmsg'));
    // rota que já está em outra rua: tela de alerta; stageada mesmo assim, a gaiola ganha o contorno laranja
    await pn.click('[data-mais]'); await pn.click('[data-stage="r"]');
    await pn.waitForSelector('#stg:not([hidden]) #s2q');
    await pn.fill('#s2q', 'VS1'); await pn.keyboard.press('Enter');
    chk('painel: rota em outra rua abre a tela de alerta, com o "não" marcado', await esperar(pn, () => !document.querySelector('#alerta').hidden) && await texto(pn, '#alT') === 'Essa rota já está em outra rua'
      && (await texto(pn, '#alM')).startsWith('VS1 já está na Sombra da rua 3 · Lado B') && await esperar(pn, () => document.activeElement.hasAttribute('data-nao')), [await texto(pn, '#alT'), await texto(pn, '#alM')]);
    await pn.waitForTimeout(450);
    await print(pn, 'x8_alerta_painel');
    await pn.click('#alB [data-sim]');
    chk('stagear mesmo assim: a VS1 cai na rua 4', await esperarToast(pn, 'VS1 → Rua 4'), await txt(pn, '#tmsg'));
    chk('a gaiola fora do lugar ganha o contorno laranja no mapa', await esperar(pn, () => document.querySelectorAll('#ov .anel').length === 1), await pn.$$eval('#ov .anel', es => es.length));
    await pn.click('[data-mais]');
    chk('e o aviso no diagnóstico da rua', (await txt(pn, '.panel .mm:not([hidden]) .dg')).includes('VS1 fora do lugar: A VS1 já está na Rua 3 · Lado B. Leve para lá.'), await txt(pn, '.panel .dg'));
    await pn.keyboard.press('Escape');
    chk('o quadradinho dela fica na grade, do tamanho dos outros, com o contorno laranja', await pn.evaluate(() => { const f = document.querySelector('.panel .tl.fora'), o = document.querySelector('.panel .rg .tl:not(.fora)');
      return !!f && !!o && getComputedStyle(f).position !== 'absolute' && f.offsetWidth === o.offsetWidth && f.offsetHeight === o.offsetHeight && getComputedStyle(f).outlineColor === 'rgb(255, 122, 0)'; }), null);
    await pn.waitForTimeout(500);
    await print(pn, 'x9_fora_do_lugar');
    await pn.click('#tact');
    chk('Desfazer tira a gaiola e o contorno', await esperarToast(pn, 'Desfeito') && await esperar(pn, () => !document.querySelector('#ov .anel')), await txt(pn, '#tmsg'));

    // ===================== 7. conectar coletor (logo depois do stage pelo painel, como na foto aprovada) =====================
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) .qc svg');
    const link1 = await txt(pn, '#con code');
    chk('QR do coletor leva a chave', link1 === `${s.SITE}coletor/?k=${s.chave()}`, link1);
    t = await txt(pn, '#con .ft');
    chk('conectar mostra o dia e os aparelhos', /^Dia \d\d\/\d\d\/\d{4} · 1 aparelho conectado/.test(t), t);
    chk('o selo ao vivo diz só quantos computadores', await texto(pn, '#liveT') === 'Ao vivo · 1 computador conectado', await texto(pn, '#liveT'));
    chk('"Coletores conectados": diz quantos, de 10, e começa fechado', await texto(pn, '#conApsN') === '1 de 10'
      && await pn.evaluate(() => document.querySelector('#conAps').hidden && document.querySelector('[data-aps]').getAttribute('aria-expanded') === 'false'), await texto(pn, '#conApsN'));
    await print(pn, 'g9_conectar');
    await pn.click('#con [data-aps]');
    await pn.waitForSelector('#conAps li.ap');
    const [nomeCol, devCol] = await co.evaluate(() => [NOME, DEV]);
    const aps = await lerAps(pn);
    const apSrv = estadoPlanilha().aps.find(a => a.id === devCol);
    chk('a lista abre: nome, ID, coletor, online, o que está fazendo, o último bip e quantos', aps.length === 1 && aps[0].nome === nomeCol && aps[0].id === `ID ${devCol} · coletor` && aps[0].st === 'online'
      && aps[0].atv === 'Chegada na vaga' && apSrv.b > 1 && aps[0].ult.startsWith(`último: ${apSrv.u.msg} · `) && new RegExp(`^${apSrv.b} bips · conectado desde \\d\\d:\\d\\d$`).test(aps[0].bips), [aps, apSrv]);
    chk('script antigo (lista sem ID): só a conta e o aviso para atualizar', await pn.evaluate(() => {
      const g = [APS, DEVS]; APS = [{n: 'Coletor', ti: 'coletor', m: 'stage', t: Date.now()}]; DEVS = 1; desenharAparelhos();
      const r = `${document.querySelector('#conApsN').textContent} | ${document.querySelector('#conAps').textContent.trim()}`; [APS, DEVS] = g; desenharAparelhos(); return r;
    }) === '1 de 10 | 1 aparelho conectado. Para ver a lista, atualize o script da planilha.', null);
    await pn.click('#conAps [data-ren]');
    chk('renomear abre o nome para escrever', await pn.evaluate(() => document.activeElement && document.activeElement.id === 'apNome'), null);
    await pn.fill('#apNome', 'Coletor  Lado B ');
    await pn.press('#apNome', 'Enter');
    chk('renomear no painel', await esperarToast(pn, 'Renomeado: Coletor Lado B. O aparelho também passa a se chamar assim.')
      && await esperar(pn, () => { const e = document.querySelector('#conAps .apnome'); return !!e && e.textContent === 'Coletor Lado B'; }), [await txt(pn, '#tmsg'), await lerAps(pn)]);
    chk('o coletor passa a se chamar assim, sozinho', await esperar(co, () => document.querySelector('#foot').textContent === 'Coletor Lado B', null, 20000), await txt(co, '#foot'));
    const atividade = a => esperar(pn, x => { const e = document.querySelector('#conAps .atv'); return !!e && e.textContent === x; }, a);
    await co.click('.modes [data-mode=saida]');
    chk('trocou de modo no coletor: o painel mostra na hora', await atividade('Expedição: saída para a vaga'), await lerAps(pn));
    const faltaVU = 'Faltam 2 gaiolas da VU na Rua 4 · Lado B';                // a VU1 do coletor e a VU2 que o painel pôs na rua 4
    chk('na Saída, o painel mostra o mesmo "faltam" do pé do cartão do coletor', await esperar(pn, x => { const e = document.querySelector('#conAps .apf'); return !!e && e.textContent === x; }, faltaVU)
      && await texto(co, '#faltam span') === faltaVU, [await lerAps(pn), await texto(co, '#faltam')]);
    await co.click('.modes [data-mode=stage]');
    chk('stage zone (o "faltam" é só da Saída)', await atividade('Stage zone') && !(await pn.$('#conAps .apf')) && await co.evaluate(() => document.querySelector('#faltam').hidden), await lerAps(pn));
    await co.click('.modes [data-mode=chegada]');
    chk('e chegada de novo', await atividade('Chegada na vaga'), await lerAps(pn));
    await co.click('#bCfg');
    await co.fill('#cfgNome', 'Zebra 1');
    await co.click('#cfg [data-close]');
    chk('renomear no coletor: o painel mostra na hora', await esperar(pn, () => { const e = document.querySelector('#conAps .apnome'); return !!e && e.textContent === 'Zebra 1'; }), await lerAps(pn));
    await pn.waitForTimeout(400);
    await print(pn, 'g9b_coletores_conectados');
    await pn.keyboard.press('Escape');

    // ===================== 8. XPT (área em construção) com a grade intacta =====================
    await irPara(pn, '#xpt-b');
    chk('XPT: o feixe de luz passa uma vez sobre o XPT', await esperar(pn, () => document.querySelectorAll('#fx .feixe').length === 1, null, 4000), null);
    await pn.waitForSelector('.panel .xr');
    const xr = await pn.evaluate(() => { const cs = getComputedStyle(document.querySelector('.panel .xr')); return {display: cs.display, colunas: cs.gridTemplateColumns.split(' ').length, linhas: document.querySelectorAll('.panel .xr').length}; });
    chk('XPT: grade de 10 colunas (o estilo da Expedição não vaza)', xr.display === 'grid' && xr.colunas === 10 && xr.linhas === 4, xr);
    await pn.click('[data-stage],[data-add]');
    chk('XPT: stagear avisa que a área está em construção', await esperar(pn, () => !document.querySelector('#cons').hidden), await txt(pn, '#cons'));
    await pn.waitForTimeout(600);
    await print(pn, 'x1_xpt');
    await pn.keyboard.press('Escape');

    // ===================== 9. planilha do Excel =====================
    await irPara(pn, '#lado-b');
    await pn.click('#bTudo');
    await pn.waitForSelector('#tudo:not([hidden]) [data-planilha]');
    const [baixado] = await Promise.all([pn.waitForEvent('download'), pn.click('#tudo [data-planilha]')]);
    const xl = lerXlsx(fs.readFileSync(await baixado.path()));
    chk('planilha: nome com o dia e a hora', /^volumoso-\d{4}-\d{2}-\d{2}-\d{4}\.xlsx$/.test(baixado.suggestedFilename()), baixado.suggestedFilename());
    chk('planilha: as quatro abas', xl.abas.join() === 'Resumo,Gaiolas,Rotas,Vagas', xl.abas);
    chk('planilha: título e retrato do sistema', xl.cel('Resumo', 'A1') === 'Volumoso · retrato do sistema' && xl.cel('Resumo', 'A7') === 'A caminho da vaga' && xl.cel('Resumo', 'B8') === 2,
      [xl.cel('Resumo', 'A1'), xl.cel('Resumo', 'A7'), xl.cel('Resumo', 'B8')]);
    const linhaRota = n => ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map(c => xl.cel('Rotas', c + n)).join(';');
    t = [2, 3, 4, 5].map(linhaRota);
    chk('planilha: uma linha por rota, com a vaga', t.join(' | ') === 'VS1;Lado B;Rua 3;1;1;0;1;2;58;Saindo | VS2;Lado B;Rua 3;0;0;0;1;1;20;Completa | VU1;Lado B;Rua 4;1;0;0;0;1;;No stage | VU2;Lado B;Rua 4;1;0;0;0;1;;No stage', t);
    chk('planilha: as vagas 1 a 64', xl.cel('Vagas', 'A65') === 64 && xl.cel('Vagas', 'C21') === 'VS2' && xl.cel('Vagas', 'C59') === 'VS1', [xl.cel('Vagas', 'C21'), xl.cel('Vagas', 'C59')]);
    chk('planilha: cabeçalho fixo, filtro e cores', /<pane ySplit="1"/.test(xl.arqs['xl/worksheets/sheet2.xml']) && /<autoFilter ref="A1:M\d+"\/>/.test(xl.arqs['xl/worksheets/sheet2.xml']) && /FF2D3277/.test(xl.arqs['xl/styles.xml']), null);
    chk('planilha: aviso no painel', await esperarToast(pn, 'Planilha baixada'), await txt(pn, '#tmsg'));
    await pn.keyboard.press('Escape');

    // ===================== 10. novo dia =====================
    // um coletor que bipou e ficou desligado durante o novo dia (a mesma memória do aparelho volta quando ele liga de novo)
    const ctxR = await br.newContext(TAM.coletor);
    let coR = vigiar('coletor desligado', await ctxR.newPage());
    abertas.push(['coletor desligado', coR]);
    await coR.goto(`${s.SITE}coletor/?k=${s.chave()}`);
    r = await stage(coR, 'VR1', RUA5B);
    chk('antes do novo dia: o coletor bipou e a bipagem está na lista dele', await conectado(coR) && r.dest === '→ Rua 5 · Lado B' && await esperar(coR, () => !!document.querySelector('#hist .hi')), r);
    aceitar.set(coR, /net::ERR_INTERNET_DISCONNECTED/);
    await ctxR.setOffline(true);
    r = await stage(coR, 'VR2', RUA5B);
    chk('e guardou um bip sem rede', r.fila && r.net === '1 na fila', r);
    abertas.splice(abertas.findIndex(x => x[1] === coR), 1);
    await new Promise(ok => { coR.once('close', ok); coR.close({runBeforeUnload: true}); });
    chk('o coletor aberto tem as últimas bipagens antes do novo dia', await co.evaluate(() => !!document.querySelector('#hist .hi')), null);
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) [data-dia=pedir]');
    await pn.click('#con [data-dia=pedir]');
    await pn.click('#con [data-dia=sim]');
    chk('novo dia limpa o mapa', await esperarToast(pn, 'Novo dia: mapa limpo') && await esperarMapa(pn, 0), [await txt(pn, '#tmsg'), await noMapa(pn)]);
    const g = s.estado.google;
    chk('planilha: o dia anterior fica no arquivo', g.abas.has('Arquivo eventos') && g.abas.has('Arquivo gaiolas'), [...g.abas.keys()]);
    chk('planilha: aba Sistema escondida', g.abas.get('Sistema').oculta === true);
    chk('coletor: as listas também zeram', await esperar(co, () => document.querySelector('#lista').innerText.includes('Nenhuma gaiola a caminho agora.')), await txt(co, '#lista'));
    chk('coletor aberto: as últimas bipagens somem na hora, com o aviso', await esperar(co, () => !document.querySelector('#hist .hi'), null, 8000)
      && await texto(co, '#toast') === 'Novo dia: o coletor recomeçou.', [await txt(co, '#hist'), await texto(co, '#toast')]);
    chk('painel: os aparelhos começam o dia sem bips, sem último bip e sem última saída', estadoPlanilha().aps.every(a => a.b === 0 && !a.u && !a.sa), estadoPlanilha().aps);
    await ctxR.setOffline(false);
    coR = vigiar('coletor ligado de novo', await ctxR.newPage());
    abertas.push(['coletor ligado de novo', coR]);
    await coR.goto(`${s.SITE}coletor/`);
    chk('coletor desligado no novo dia: ligou de novo e não tem mais nada de antes', await conectado(coR, 15000) && await esperar(coR, () => !document.querySelector('#hist .hi') && FILA.length === 0),
      [await txt(coR, '#hist'), await lerColetor(coR)]);
    chk('e diz que o bip guardado ficou fora', await texto(coR, '#toast') === 'Novo dia: o coletor recomeçou. 1 bip guardado de antes ficou fora.', await texto(coR, '#toast'));
    chk('o bip guardado sem rede antes do novo dia não entrou no dia novo', contar('VR2') === 0 && contar('VR1') === 0, [contar('VR1'), contar('VR2')]);
    await fechar(coR);
  },
  // rua cheia, Expedição (ordem, só a letra), Chegou com a vaga, Vagas, Ver tudo e sombra do Lado A
  async expedicao({s, abrir, print, estadoPlanilha}) {
    let r, t;
    const pn = await abrir('painel', 'computador', `${s.SITE}?k=${s.chave()}&mapa=2d`);
    const co = await abrir('coletor', 'coletor', `${s.SITE}coletor/?k=${s.chave()}`);
    await pn.waitForSelector('body.ready', {timeout: 30000});
    chk('painel e coletor conectados', await conectado(co) && await esperar(pn, () => /^Ao vivo/.test(document.querySelector('#liveT').textContent)), await lerColetor(co));
    await demorado(co);
    // ===================== 11. rua 3 cheia, como na foto aprovada =====================
    // 25 bips seguidos do coletor (25 gaiolas), gravados direto no script sem esperar a tela: VS1 a VS20 e de novo VS1 a VS5.
    const [devCo, nomeCo] = await co.evaluate(() => [DEV, NOME]);
    const bipeDireto = clienteDe(scriptLocal(s.estado.google), s.chave());
    const rotas3 = Array.from({length: 20}, (_, i) => 'VS' + (i + 1)).concat(['VS1', 'VS2', 'VS3', 'VS4', 'VS5']);
    const regras = rotas3.map((x, i) => {
      const resp = bipeDireto('stage', {raw: x, gaiola: QRG(300 + i), zona: RUA3B, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `rua3-${i}`});
      return resp.status === 'ok' ? resp.regra : resp.status;
    });
    chk('rua 3 cheia: 18 nas fileiras, 2 nas ilhotas e 5 excedentes na sombra',
      regras.join() === Array(18).fill('R2').concat(['R4', 'R4'], Array(5).fill('R3')).join(), regras);
    chk('painel: os 25 bips chegam juntos num aviso só', await esperarToast(pn, `VS5 → Sombra da rua 3 · Lado B · ${nomeCo} (+24)`), await txt(pn, '#tmsg'));
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');
    // o feixe de luz passa sobre o lado que abriu e as gaiolas acendem quando ele passa por elas
    chk('Lado B: o feixe de luz passa e as gaiolas acendem', await esperar(pn, () => document.querySelectorAll('#fx .feixe').length === 1
      && document.getAnimations().some(a => a.constructor.name === 'Animation' && a.effect && a.effect.target && a.effect.target.parentNode === document.querySelector('#cg')), null, 4000), null);
    chk('o feixe some sozinho', await esperar(pn, () => !document.querySelector('#fx .feixe'), null, 4000), null);
    await irPara(pn, '#lado-a'); await irPara(pn, '#lado-b');      // de novo, e sair no meio do feixe: o brilho das gaiolas sai junto
    chk('Lado B de novo: o feixe passa e as gaiolas acendem', await esperar(pn, () => document.querySelectorAll('#fx .feixe').length === 1
      && document.getAnimations().some(a => a.constructor.name === 'Animation'), null, 4000), null);
    await pn.evaluate(() => { go({v: 'home'}); });
    chk('saiu no meio do feixe: nenhuma gaiola continua acendendo no lugar novo',
      await pn.evaluate(() => !document.querySelector('#fx .feixe') && !document.getAnimations().some(a => a.constructor.name === 'Animation')), null);
    await irPara(pn, '#lado-b');
    await pn.click('.rr[data-r="3"]');
    chk('rua 3: o feixe passa na rua e continua na sombra dela', await esperar(pn, () => document.querySelectorAll('#fx .feixe').length === 2, null, 4000), null);
    chk('painel: 25 gaiolas e 20 rotas na rua 3', await esperar(pn, () => document.querySelector('.panel').innerText.includes('25 gaiolas · 20 rotas')), await txt(pn, '.panel'));
    await pn.click('[data-mais]'); t = await txt(pn, '.panel .mm:not([hidden])');
    chk('painel: diagnóstico da rua', t.includes('5 rotas repetidas') && t.includes('Sombra com 5: o desenho tem 4 vagas'), t);
    await pn.keyboard.press('Escape');
    chk('o aviso some sozinho', await esperar(pn, () => !document.querySelector('#toast').classList.contains('on'), null, 10000));
    await print(pn, 'g11_rua3');
    // muitas gaiolas a caminho: a Expedição filtra pela letra e depois pela rota, sempre em ordem
    for (const i of [0, 1, 2]) bipeDireto('saida', {gaiola: QRG(300 + i), expedicao: EXPED, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `exp-${i}`});
    for (const [i, x] of [['VJ6', 331], ['VJ1', 330]]) {
      bipeDireto('stage', {raw: i, gaiola: QRG(x), zona: RUA6B, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `vj-${x}`});
      bipeDireto('saida', {gaiola: QRG(x), expedicao: EXPED, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `vjs-${x}`});
    }
    bipeDireto('stage', {raw: 'VJ6', gaiola: QRG(332), zona: RUA6B, dev: devCo, nome: nomeCo, origem: 'coletor', uid: 'vj-332'});
    chk('cinco gaiolas a caminho no selo da Expedição', await esperar(pn, () => document.querySelector('#expN').textContent === '5'), await txt(pn, '#expN'));
    await pn.click('#bExp');
    await pn.waitForSelector('#expB [data-menu]');
    const emOrdem = l => l.join() === l.slice().sort((x, y) => x.localeCompare(y, 'pt', {numeric: true})).join();
    t = (await pn.$$eval('#expB .fh', es => es.map(e => e.textContent))).join(' ');
    chk('Expedição em ordem de rota: um título por letra nas duas listas', t === 'VJ VS VJ VS', t);
    t = await pn.$$eval('#expB .xa .xrr', es => es.map(e => e.textContent));
    chk('Expedição: a caminho em ordem de rota', t.length === 5 && emOrdem(t) && t.slice(0, 2).join() === 'VJ1,VJ6', t);
    await pn.click('#expB [data-menu]');
    t = (await pn.$$eval('#expB .om [data-ord] span', es => es.map(e => e.textContent))).join(' | ');
    chk('Ordenar por: as ordens e as letras que estão a caminho', t === 'Rota (A → Z) | Saída mais recente | Saída mais antiga | Vaga de destino (1 → 64) | Falta menos para completar | VJ | VS', t);
    await pn.waitForTimeout(300);
    await print(pn, 'x5_expedicao_ordenar');
    await pn.click('#expB [data-ord="L:VS"]');
    t = await pn.$$eval('#expB .xa .xrr', es => es.map(e => e.textContent));
    chk('só a letra VS: as outras gaiolas somem, e as VS ficam em ordem', t.length === 3 && t.every(x => x.startsWith('VS')) && emOrdem(t), t);
    t = await pn.$$eval('#expB .xr .xc', es => es.map(e => e.textContent));
    chk('e as rotas embaixo também são só as VS', t.length === 3 && t.every(x => x.startsWith('VS')), t);
    chk('o título e o botão dizem a letra', await texto(pn, '#expB .xtop .grp') === 'VS a caminho da vaga · 3' && await texto(pn, '#expB [data-menu]') === 'Só a letra VS' && (await pn.$$('#expB .fh')).length === 0, await txt(pn, '#expB .xtop'));
    await pn.waitForTimeout(300);
    await print(pn, 'x5b_expedicao_so_a_letra');
    await pn.click('#expB .ob.so');
    chk('"Mostrar todas" volta para a lista inteira', (await pn.$$('#expB .xa')).length === 5 && await texto(pn, '#expB [data-menu] b') === 'Rota (A → Z)' && !(await pn.$('#expB .ob.so')), await txt(pn, '#expB .xtop'));
    await pn.click('#expB [data-menu]'); await pn.click('#expB [data-ord="recente"]');
    t = await pn.$$eval('#expB .xa .xrr', es => es.map(e => e.textContent));
    chk('saída mais recente primeiro', t[0] === 'VJ1' && t.length === 5, t);
    await pn.click('#expB [data-menu]'); await pn.click('#expB [data-ord="rota"]');
    // Chegou com a vaga, a vaga sugerida e o aviso de engano
    const chegou = async rota => {
      const id = await pn.evaluate(x => S.cages.concat(SEM).find(c => c.st === 'cam' && c.r[0] === x).id, rota);
      await pn.click(`#expB [data-chegou="${id}"]`); await pn.waitForSelector('#cheg:not([hidden]) [data-confirmar]');
    };
    await chegou('VJ6');
    await pn.click('#chegB [data-corredor="2"]'); await pn.click('#chegB [data-vaga="50"]'); await pn.click('#chegB [data-confirmar]');
    chk('VJ6 chegou na vaga 50', await esperarToast(pn, 'VJ6 chegou na vaga 50'), await txt(pn, '#tmsg'));
    chk('Expedição: VJ6 em andamento pisca devagar (falta 1) e diz o que falta', await esperar(pn, () => { const c = document.querySelector('#expB .xr[data-code="VJ6"]');
      return !!c && c.querySelector('.xc').classList.contains('pisca') && c.querySelector('.xc').classList.contains('f1') && c.querySelector('.xf').textContent === 'Falta 1 gaiola: 1 no stage (Rua 6 · Lado B)'
        && c.querySelectorAll('.segs i.k').length === 1 && c.querySelectorAll('.segs i.s').length === 1 && c.querySelector('.xw').textContent.includes('→ vaga 50'); }), await txt(pn, '#expB .xr[data-code="VJ6"]'));
    bipeDireto('saida', {gaiola: QRG(332), expedicao: EXPED, dev: devCo, nome: nomeCo, origem: 'coletor', uid: 'vjs-332'});
    chk('a outra VJ6 sai do stage e aparece a caminho', await esperar(pn, () => S.cages.some(c => c.st === 'cam' && c.r[0] === 'VJ6')), null);
    await chegou('VJ6');
    chk('rota que já chegou: a vaga vem marcada, é só confirmar', await texto(pn, '#chegB [data-confirmar]') === 'Confirmar · vaga 50' && (await txt(pn, '#chegB .dica')).includes('vaga 50'), await txt(pn, '#chegB'));
    await pn.click('#chegB [data-confirmar]');
    chk('VJ6: 2 de 2 na vaga 50, e o script diz que as gaiolas do volumoso estão lá', await esperarToast(pn, 'VJ6 chegou na vaga 50 · 2 de 2 · as gaiolas VJ6 do volumoso estão na vaga 50'), await txt(pn, '#tmsg'));
    chk('Expedição: a legenda não tem texto de piscada', !(await txt(pn, '#expB .xleg')).includes('piscando'), await txt(pn, '#expB .xleg'));
    chk('Expedição: depois de redesenhar (bip ou relógio), o que falta continua piscando de verdade', await pn.evaluate(() => { redesenharFolhas();
      const p = [...document.querySelectorAll('#expB .pisca')]; return document.querySelector('#expB').classList.contains('quieto') && p.length > 0 && p.every(e => getComputedStyle(e).animationName === 'pisca'); }), null);
    await chegou('VJ1');
    await pn.click('#chegB [data-corredor="2"]'); await pn.click('#chegB [data-vaga="50"]');
    chk('vaga com outra rota: avisa antes de confirmar', await txt(pn, '#chegB .warn') === 'A vaga 50 já tem VJ6.' && (await texto(pn, '#chegB [data-confirmar]')).startsWith('Confirmar mesmo assim'), await txt(pn, '#chegB'));
    await pn.keyboard.type('51');                                        // no computador, dá para digitar o número da vaga
    chk('digitar 51 escolhe a vaga 51, sem aviso', await texto(pn, '#chegB [data-confirmar]') === 'Confirmar · vaga 51' && !(await pn.$('#chegB .warn')), await txt(pn, '#chegB'));
    await pn.keyboard.press('Enter');
    chk('VJ1 chegou na vaga 51 (Enter confirma)', await esperarToast(pn, 'VJ1 chegou na vaga 51'), await txt(pn, '#tmsg'));
    await pn.click('#expB [data-menu]'); await pn.click('#expB [data-ord="vaga"]');
    t = (await pn.$$eval('#expB .fh', es => es.map(e => e.textContent))).join(' | ');
    chk('ordenar pela vaga de destino: títulos por vaga', t.includes('Vaga ainda não definida') && await txt(pn, '#expB .ob b') === 'Vaga de destino (1 → 64)', t);
    await pn.click('#expB [data-menu]'); await pn.click('#expB [data-ord="rota"]');
    await pn.keyboard.press('Escape');
    // Vagas: a planilha ao vivo das 64 vagas
    await pn.click('#bVag');
    await pn.waitForSelector('#vagas:not([hidden]) .vc');
    const ocupadas = () => pn.$eval('#vagB', e => [...e.querySelectorAll('.vc:not(.livre)')].map(x => x.querySelector('b').textContent + ':' + [...x.querySelectorAll('.vrc')].map(y => y.textContent).join('+')).join(' '));
    chk('Vagas: as 64 vagas nos quatro corredores', await pn.$$eval('#vagB .vc', es => es.length) === 64, null);
    t = await ocupadas();
    chk('Vagas: cada vaga com a rota que chegou', t === '50:VJ6 51:VJ1', t);
    const cartaoVaga = v => pn.evaluate(n => { const c = [...document.querySelectorAll('#vagB .vc')].find(x => x.querySelector('b').textContent === String(n));
      return c ? {cls: c.className, nota: [...c.querySelectorAll('.vn')].map(x => x.textContent).join(' | ')} : null; }, v);
    let cv = await cartaoVaga(50);
    chk('vaga 50: as gaiolas VJ6 do volumoso estão nela', /\bfeita\b/.test(cv.cls) && cv.nota === 'As gaiolas VJ6 do volumoso estão na vaga 50.', cv);
    cv = await cartaoVaga(51);
    chk('vaga 51: a gaiola única da VJ1', /\bfeita\b/.test(cv.cls) && cv.nota === 'A gaiola VJ1 do volumoso está na vaga 51.', cv);
    bipeDireto('chegada', {gaiola: QRG(300), vaga: 3, dev: devCo, nome: nomeCo, origem: 'coletor', uid: 'vg-300'});
    chk('Vagas ao vivo: a chegada do coletor aparece sozinha', await esperar(pn, () => [...document.querySelectorAll('#vagB .vc:not(.livre) b')].some(b => b.textContent === '3')), await ocupadas());
    bipeDireto('saida', {gaiola: QRG(320), expedicao: EXPED, dev: devCo, nome: nomeCo, origem: 'coletor', uid: 'vs1-320'});
    chk('Vagas: a outra VS1 a caminho aparece na vaga 3, com o Chegou', await esperar(pn, () => /1 a caminho · Chegou/.test(document.querySelector('#vagB').innerText)), await txt(pn, '#vagB'));
    cv = await cartaoVaga(3);
    chk('vaga 3 pisca devagar: falta 1 gaiola da VS1', /\bfalta\b/.test(cv.cls) && /\bpisca\b/.test(cv.cls) && /\bf1\b/.test(cv.cls) && cv.nota === 'Falta 1 gaiola', cv);
    chk('Vagas: depois de redesenhar, a vaga continua piscando de verdade', await pn.evaluate(() => { redesenharFolhas();
      const c = [...document.querySelectorAll('#vagB .vc.pisca')]; return document.querySelector('#vagB').classList.contains('quieto') && c.length > 0 && c.every(e => getComputedStyle(e).animationName === 'piscaCard'); }), null);
    await pn.click('#vagB [data-corr="0"]');
    chk('corredor 1 a 15: só as vagas dele', await pn.$$eval('#vagB .vc', es => es.length) === 15, null);
    await pn.waitForTimeout(300);
    await print(pn, 'x7_vagas');
    const [planilha2] = await Promise.all([pn.waitForEvent('download'), pn.click('#vagB [data-planilha]')]);
    const xl2 = lerXlsx(fs.readFileSync(await planilha2.path()));
    chk('planilha das Vagas: vaga 50 com a VJ6 e 2 gaiolas, vaga 3 com 1 a caminho', xl2.cel('Vagas', 'C51') === 'VJ6' && xl2.cel('Vagas', 'D51') === 2 && xl2.cel('Vagas', 'F4') === 1,
      [xl2.cel('Vagas', 'C51'), xl2.cel('Vagas', 'D51'), xl2.cel('Vagas', 'F4')]);
    const camVagas = await txt(pn, '#expN');
    await pn.dblclick('#vagB [data-chegou]');
    chk('duplo clique no Chegou das Vagas: abre com a vaga 3 marcada e não grava sozinho', await esperar(pn, () => !document.querySelector('#cheg').hidden)
      && await texto(pn, '#chegB [data-confirmar]') === 'Confirmar · vaga 3' && (await pn.waitForTimeout(1500), await txt(pn, '#expN')) === camVagas,
      [await texto(pn, '#chegB [data-confirmar]'), camVagas, await txt(pn, '#expN')]);
    await pn.keyboard.press('Escape');
    chk('Esc fecha só a janela de cima (o Chegou); as Vagas continuam', await pn.evaluate(() => document.querySelector('#cheg').hidden && !document.querySelector('#vagas').hidden), null);
    await pn.keyboard.press('Escape');
    // Ver tudo: a vaga da rota em cada situação (na vaga, a caminho, no stage e o que falta chegar)
    const noTudo = async rota => { await pn.click('#bTudo'); await pn.click('#tudo [data-sort="exp"]'); const x = await texto(pn, `#tudoB .tile[data-code="${rota}"]`); await pn.waitForTimeout(350); return x; };
    t = await noTudo('VS1');
    chk('Ver tudo: a rota diz para qual vaga vai, quantas estão nela e quantas estão a caminho dela', ['→ vaga 3', '1 a caminho da vaga 3', '1 na vaga 3', 'Falta 1 gaiola para a vaga 3'].every(x => t.includes(x)), t);
    await print(pn, 'x7b_ver_tudo_com_a_vaga');
    await pn.keyboard.press('Escape');
    // coletor: outro aparelho já deixou uma VS1 na vaga 3, então a próxima VS1 vai sozinha para ela
    await co.click('[data-mode=chegada]');
    r = await bipar(co, QRG(320), '#body .res.verde');
    chk('coletor: rota que já chegou vai sozinha para a mesma vaga, sem nenhum toque', r.rt === 'VS1' && r.dest === 'Na vaga 3 · expedida' && r.det === '2 de 2 chegaram · as gaiolas VS1 do volumoso estão na vaga 3', r);
    chk('e a planilha tem a vaga', estadoPlanilha().cages.filter(c => c.r[0] === 'VS1' && c.st === 'ok' && c.vg === 3).length === 2, null);
    await co.click('[data-mode=stage]');
    // sombra do Lado A nas ruas 1 e 2 (onde a parede da doca encosta): a gaiola aparece e o foco abre ali
    for (const [x, rota, zona] of [[340, 'VK1', RUA1A], [341, 'VK1', RUA1A], [342, 'VK1', RUA1A], [343, 'VW3', RUA2A], [344, 'VW3', RUA2A]]) {
      r = bipeDireto('stage', {raw: rota, gaiola: QRG(x), zona, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `vk-${x}`});
      if (r.status !== 'ok') chk(`stage ${rota} no Lado A`, false, r);
    }
    const pecas = ['A-1-s-0', 'A-1-s-1', 'A-2-s-0'];
    chk('sombra do Lado A, ruas 1 e 2: as gaiolas aparecem na planta', await esperar(pn, ks => ks.every(k => { const e = document.querySelector(`#cg i[data-k="${k}"]`); return e && !e.hidden; }), pecas), pecas);
    await irPara(pn, '#lado-a'); await pn.waitForTimeout(900);
    chk('sombra do Lado A: a gaiola aparece de verdade na tela (pixels)', await gaiolaNaTela(pn, 'VK1', 's'), null);
    chk('sem bolinha de "sombra acima do desenho" no Lado A', !(await pn.$('.ovf')), await txt(pn, '#ov'));
    await pn.click('.rr[data-r="1"]');
    chk('rua 1 do Lado A: foco na rua e na sombra', await esperar(pn, () => document.querySelectorAll('#holes rect').length === 2), await pn.$$eval('#holes rect', es => es.length));
    t = await txt(pn, '.panel .slbl');
    chk('painel: a sombra da rua 1 tem 2 de 2', t.includes('Sombra da rua 1') && t.includes('2 de 2'), t);
    await pn.fill('#q', 'VK1'); await pn.keyboard.press('Enter');
    await pn.click('[data-act=som]');
    chk('ver sombra da VK1: as duas gaiolas da sombra acesas', await esperar(pn, () => ['A-1-s-0', 'A-1-s-1'].every(k => document.querySelector(`#cg i[data-k="${k}"]`).classList.contains('hot'))), null);
    const furo = await pn.evaluate(() => [...document.querySelectorAll('#holes rect')].map(e => [+e.getAttribute('x') / VB[0], +e.getAttribute('y') / VB[1]]));
    chk('o foco abre na sombra, ao lado da rua 1', furo.some(([x, y]) => x > .95 && y > .18 && y < .24), furo);
    await pn.waitForTimeout(1200);
    await print(pn, 'g12_sombra_lado_a');
    // a sombra esvazia com o painel olhando para ela (saída por outro aparelho): volta para a rota e segue ao vivo
    for (const x of [341, 342]) bipeDireto('saida', {gaiola: QRG(x), expedicao: EXPED, dev: devCo, nome: nomeCo, origem: 'coletor', uid: `vks-${x}`});
    chk('a sombra esvaziou: o painel volta para a rota, sem erro', await esperar(pn, () => { const c = document.querySelector('.panel .rc');
      return c && c.textContent === 'VK1' && !document.querySelector('#crumbs').textContent.includes('Sombra'); }), await txt(pn, '#crumbs'));
    bipeDireto('stage', {raw: 'VK5', gaiola: QRG(345), zona: RUA1A, dev: devCo, nome: nomeCo, origem: 'coletor', uid: 'vk-345'});
    chk('e continua recebendo os bips', await esperarToast(pn, 'VK5 →'), await txt(pn, '#tmsg'));
    // duplo clique em "Chegou" dá a chegada de uma gaiola só
    let camAntes = +(await txt(pn, '#expN'));
    await pn.click('#bExp');
    await pn.waitForSelector('#expB [data-chegou]');
    await pn.dblclick('#expB [data-chegou]');
    chk('duplo clique em Chegou: a janela abre uma vez', await esperar(pn, () => !document.querySelector('#cheg').hidden), null);
    await pn.click('#chegB [data-corredor="0"]'); await pn.click('#chegB [data-vaga="7"]');
    await pn.dblclick('#chegB [data-confirmar]');
    chk('duplo clique em Confirmar: só uma gaiola chega', await esperar(pn, n => +document.querySelector('#expN').textContent === n - 1, camAntes)
      && (await pn.waitForTimeout(2500), +(await txt(pn, '#expN')) === camAntes - 1), [camAntes, await txt(pn, '#expN')]);
    await pn.keyboard.press('Escape');
    await pn.click('#bLive');
    await pn.waitForSelector('#con:not([hidden]) [data-dia=pedir]');
    await pn.click('#con [data-dia=pedir]');
    await pn.click('#con [data-dia=sim]');
    chk('outro novo dia limpa a rua 3', await esperarToast(pn, 'Novo dia: mapa limpo') && await esperarMapa(pn, 0), [await txt(pn, '#tmsg'), await noMapa(pn)]);
  },
  // celular com câmera, bloqueios, sem internet, resposta perdida, script fora do ar, dois coletores e as chaves
  async aparelhos({s, abrir, fechar, print, estadoPlanilha, contar, fotoSemQR, fotoGaiola}) {
    let r, m;
    const pn = await abrir('painel', 'computador', `${s.SITE}?k=${s.chave()}&mapa=2d`);
    const co = await abrir('coletor', 'coletor', `${s.SITE}coletor/?k=${s.chave()}`);
    await pn.waitForSelector('body.ready', {timeout: 30000});
    chk('painel e coletor conectados', await conectado(co) && await esperar(pn, () => /^Ao vivo/.test(document.querySelector('#liveT').textContent)), await lerColetor(co));
    await demorado(co);
    const link1 = `${s.SITE}coletor/?k=${s.chave()}`;
    // ===================== 12. celular: câmera ao vivo =====================
    const cel = await abrir('celular', 'celular', `${s.SITE}coletor/?k=${s.chave()}`, {permissions: ['camera']});
    chk('celular começa na câmera', await esperar(cel, () => !!document.querySelector('[data-modo=camera][aria-pressed=true]')));
    await pn.click('#bLive'); await pn.click('#con [data-aps]');
    chk('painel: 1 coletor e 1 celular conectados', await esperar(pn, () => document.querySelector('#conApsN').textContent === '2 de 10'
      && [...document.querySelectorAll('#conAps .apl1 small')].map(e => e.textContent.split(' · ')[1]).sort().join() === 'celular,coletor'), await lerAps(pn));
    await pn.keyboard.press('Escape');
    await cel.waitForSelector('#rota:not([hidden])', {timeout: 30000});
    chk('a câmera leu o QR da gaiola', await txt(cel, '#rotaG .tag') === nomeG(500), await txt(cel, '#rotaG'));
    await digitarRota(cel, 'VT1');
    m = await medir(cel, pn, 'VT1 → Rua 3', async () => {
      // tudo lido no mesmo instante: o vídeo recomeça, e a gaiola 500 na frente da câmera de novo troca a tela
      const lido = await cel.waitForFunction(() => { const t = s => { const e = document.querySelector('#body .res ' + s); return e ? e.innerText.trim() : ''; }; return t('.rt') === 'VT1' && {rt: t('.rt'), dest: t('.dest')}; }, null, {timeout: 30000, polling: 100});
      return lido.jsonValue();
    });
    chk('a câmera leu a rua', m.r.rt === 'VT1' && m.r.dest === '→ Rua 3 · Lado B', m.r);
    await print(cel, 'g10_camera');
    chk(`painel mostra o bip da câmera em até ${LIMITE_PAINEL / 1000} s`, m.ms !== null && m.ms <= LIMITE_PAINEL, m.ms);
    await fechar(cel);
    chk('painel: VT1 no mapa', await esperarMapa(pn, 1), await noMapa(pn));

    // ===================== 13. bloqueios e desfazer no coletor =====================
    await co.click('[data-mode=stage]');
    r = await bipar(co, RUA3B, '#body .res.vermelha');
    chk('stage zone no lugar da gaiola: tela vermelha', r.rt === 'Você bipou um Stage Zone' && r.det === 'Primeiro bipe o QR da gaiola.', r);
    await print(co, 'q2_vermelha');
    r = await bipar(co, '{"id":778775,"name":"SR1-3-1-26"}', '#body .res.vermelha');
    chk('stage zone que não é do volumoso também é stage zone (nunca a rota "SR1")', r.rt === 'Você bipou um Stage Zone', r);
    r = await bipar(co, '{"id":123456,"name":"VC4"}', '#body .res.vermelha');
    chk('placa da rota ou qualquer outro QR: bipe o QR da gaiola', r.rt === 'Bipe o QR da gaiola' && r.det === '', r);
    r = await bipar(co, QRG(500), '#body .res.vermelha');
    chk('gaiola que já está no stage: tela vermelha', r.rt === 'Essa gaiola já está com VT1 na Rua 3 · Lado B.', r);
    chk('a tela vermelha não grava nada', contar('VC4') === 0 && estadoPlanilha().cages.filter(c => c.g === nomeG(500)).length === 1, null);
    await co.click('#body [data-act=prox]');
    await co.click('[data-modo=foto]');                                    // foto: a câmera do aparelho tira e o coletor lê o QR
    await co.setInputFiles('#foto', fotoSemQR);
    chk('foto sem QR: bip ilegível', await esperar(co, () => { const e = document.querySelector('.err span'); return !!e && e.textContent === 'Não achei QR na foto. Chegue mais perto e tente de novo.'; }), await lerColetor(co));
    await co.evaluate(() => document.querySelector('.err').remove());
    await co.setInputFiles('#foto', fotoGaiola);
    chk('foto com QR: lê a gaiola', await esperar(co, x => !document.querySelector('#rota').hidden && document.querySelector('#rotaG .tag').textContent === x, nomeG(501)), await lerColetor(co));
    await co.fill('#rotaV', 'xyz'); await co.press('#rotaV', 'Enter');
    chk('rota digitada errada avisa', await txt(co, '#rotaE') === 'Digite a rota (ex.: VC4).', await txt(co, '#rotaE'));
    await co.fill('#rotaV', 'SR1-3-1-26'); await co.press('#rotaV', 'Enter');
    chk('stage zone digitado no lugar da rota avisa', await txt(co, '#rotaE') === 'Isso é um Stage Zone. Digite a rota (ex.: VC4).', await txt(co, '#rotaE'));
    await co.fill('#rotaV', RUA4B); await co.press('#rotaV', 'Enter');              // o leitor bipou a rua com a folha da rota aberta
    chk('QR da rua dentro do campo da rota: avisa e limpa o campo', await txt(co, '#rotaE') === 'Isso é um Stage Zone. Primeiro digite a rota (ex.: VC4).'
      && await co.inputValue('#rotaV') === '', [await txt(co, '#rotaE'), await co.inputValue('#rotaV')]);
    await co.fill('#rotaV', QRG(501)); await co.press('#rotaV', 'Enter');          // bip duplo da mesma gaiola: ignora, sem sujar o campo
    chk('bip duplo da gaiola na folha da rota: campo limpo', !(await co.$eval('#rota', e => e.hidden)) && await co.inputValue('#rotaV') === '', await co.inputValue('#rotaV'));
    await digitarRota(co, 'VT1');
    await co.click('[data-modo=leitor]');
    await bipar(co, RUA4B, '#body .ask');
    chk('rota em outra rua: tela de alerta no coletor, com o "não" primeiro', await texto(co, '#body .ask.alerta .at') === 'Essa rota já está em outra rua'
      && (await texto(co, '#body .ask.alerta')).includes('VT1 já está na Rua 3 · Lado B. Guardar na Rua 4 · Lado B mesmo assim?')
      && (await co.$$eval('#body .ask [data-act]', es => es.map(e => e.dataset.act + ':' + e.textContent))).join() === 'nao:Não, levar para a Rua 3,sim:Sim, guardar na Rua 4', await txt(co, '#body'));
    await print(co, 'q8_alerta');
    await tocar(co, '#body [data-act=nao]');
    await tocar(co, '#body [data-act=trocar]');
    await tocar(co, '[data-act=digitar]');                                 // digitar: o código escrito em cima do QR
    await co.fill('#digV', nomeG(502).toLowerCase().replace('-', '')); await co.press('#digV', 'Enter');
    chk('digitar o código da gaiola', await esperar(co, x => !document.querySelector('#rota').hidden && document.querySelector('#rotaG .tag').textContent === x, nomeG(502)), await lerColetor(co));
    await digitarRota(co, 'VZ1');
    r = await bipar(co, SOM3B);
    chk('bloqueio: sombra só para excedente', r.err === 'A rua 3 não tem nenhuma VZ. Sombra é só para excedente: bipe o QR da rua.', r);
    await print(co, 'x2_bloqueio');
    r = await bipar(co, QRG(503), '.err');
    chk('outra gaiola no lugar da rua oferece trocar', r.err === 'Esse é o QR de outra gaiola. Bipe o QR da rua.' && await txt(co, '.err [data-troca]') === `Usar ${nomeG(503)}`, r);
    await co.click('.err [data-troca]');
    chk('trocou de gaiola', await esperar(co, x => !document.querySelector('#rota').hidden && document.querySelector('#rotaG .tag').textContent === x, nomeG(503)));
    await digitarRota(co, 'VZ2');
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
    chk('resposta perdida: o coletor mostra o resultado e reenvia sozinho', r.rt === 'VZ5' && await esperar(co, () => !FILA.length) && await conectado(co), [r, await lerColetor(co)]);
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
    // a lista do Conectar acompanha cada coletor: saiu da tela, voltou, desconectado pelo painel, conectou de novo, desconectou nele
    const dev2 = await co2.evaluate(() => DEV);
    const situacaoDe = (d, x) => esperar(pn, ([d, x]) => { const b = document.querySelector(`#conAps [data-desl="${d}"]`); return x === null ? !b : !!b && b.closest('li').querySelector('.stt').textContent === x; }, [d, x], 20000);
    await pn.click('#bLive');
    await pn.waitForSelector(`#conAps [data-desl="${dev2}"]`);
    chk('a lista mostra os dois coletores', (await lerAps(pn)).length === 2, await lerAps(pn));
    await co2.evaluate(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
    chk('o coletor 2 saiu da tela: "fora da tela"', await situacaoDe(dev2, 'fora da tela'), await lerAps(pn));
    chk('e o botão conta os de fora', await texto(pn, '#conApsN') === '1 de 10 · 1 fora', await texto(pn, '#conApsN'));
    await co2.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    chk('voltou para a tela: online de novo', await situacaoDe(dev2, 'online'), await lerAps(pn));
    await pn.click(`#conAps [data-desl="${dev2}"]`);
    chk('desconectar pergunta antes, no painel', /^Desconectar .+\? A tela dele fecha sozinha\.$/.test(await texto(pn, '#conAps .apq')), await texto(pn, '#conAps .apq'));
    await pn.click('#conAps [data-desl-nao]');
    chk('"Não" não desconecta', !(await pn.$('#conAps .apq')) && !!(await pn.$(`#conAps [data-desl="${dev2}"]`)), await lerAps(pn));
    await pn.click(`#conAps [data-desl="${dev2}"]`);
    await pn.click('#conAps [data-desl-sim]');
    chk('desconectado pelo painel: sai da lista na hora', await esperarToast(pn, 'desconectado: a tela dele fecha sozinha.') && await situacaoDe(dev2, null), await lerAps(pn));
    chk('e o coletor 2 fecha, com o aviso', await esperar(co2, () => !document.querySelector('#fim').hidden && document.querySelector('#fimT').textContent === 'Desconectado pelo painel', null, 20000), await txt(co2, '#fim'));
    await print(co2, 'x10_desconectado_pelo_painel');
    await co2.click('#fimB');
    chk('"Conectar de novo": o coletor 2 volta para a lista', await conectado(co2, 15000) && await situacaoDe(dev2, 'online'), [await lerColetor(co2), await lerAps(pn)]);
    await co2.click('#bCfg');
    await co2.click('#cfg [data-desc]');
    chk('"Desconectar este aparelho" no coletor pergunta se tem certeza', (await texto(co2, '#cfgT')).startsWith('Desconectar?') && !!(await co2.$('#cfg [data-desc-sim]')), await txt(co2, '#cfg'));
    await print(co2, 'x11_desconectar_no_coletor');
    await co2.click('#cfg [data-desc-sim]');
    chk('o coletor 2 fecha: Desconectado', await esperar(co2, () => !document.querySelector('#fim').hidden && document.querySelector('#fimT').textContent === 'Desconectado'), await txt(co2, '#fim'));
    chk('e sai da lista do painel na hora', await situacaoDe(dev2, null), await lerAps(pn));
    await pn.keyboard.press('Escape');
    await fechar(co2);
    // um segundo computador com o painel: o selo conta os dois; fechou, volta para um
    const pnB = await abrir('painel 2', 'computador', `${s.SITE}?k=${s.chave()}&mapa=2d`);
    await pnB.waitForSelector('body.ready', {timeout: 30000});
    chk('dois computadores com o painel aberto', await esperar(pn, () => document.querySelector('#liveT').textContent === 'Ao vivo · 2 computadores conectados'), await texto(pn, '#liveT'));
    await fechar(pnB);
    chk('fechou o painel no outro computador: volta para um', await esperar(pn, () => document.querySelector('#liveT').textContent === 'Ao vivo · 1 computador conectado'), await texto(pn, '#liveT'));

    // ===================== 18. chave inválida =====================
    const co3 = await abrir('coletor com chave errada', 'coletor', `${s.SITE}coletor/?k=00000000000000000000`);
    chk('chave inválida: aviso vermelho', await esperar(co3, () => !document.querySelector('#aviso').hidden && document.querySelector('#avisoT').textContent === 'Chave inválida. Conecte este aparelho pelo QR do painel.'), await lerColetor(co3));
    await print(co3, 'x4_chave_invalida');
    await co3.keyboard.type(link1, {delay: 4}); await co3.keyboard.press('Enter');
    chk('bipar o QR do painel conecta o coletor', await esperarAvisoColetor(co3, 'Coletor conectado.'), await txt(co3, '#toast'));
    chk('o aviso some depois de conectar', await conectado(co3), await lerColetor(co3));
    const dev3 = await co3.evaluate(() => DEV);
    chk('e entra na lista do painel', await esperar(pn, d => APS.some(a => a.id === d), dev3), await pn.evaluate(() => APS));
    await fechar(co3);
    chk('fechou a página do coletor: sai da lista do painel', await esperar(pn, d => !APS.some(a => a.id === d), dev3), await pn.evaluate(() => APS));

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
  },
  // site sem o endereço do script e a página de teste
  async teste({s, br, abertas, abrir, fechar, print}) {
    let t;
    // ===================== 20. site publicado sem o endereço do script =====================
    s.estado.semEndereco = true;
    const pn2 = await abrir('painel sem endereço', 'computador', s.SITE + '?mapa=2d');
    await pn2.waitForSelector('body.ready', {timeout: 30000});
    chk('painel sem endereço: selo e aviso', await esperar(pn2, () => document.querySelector('#liveT').textContent === 'Falta configurar') && await esperarToast(pn2, 'Falta o endereço do script em js/config.js.'), await txt(pn2, '#liveT'));
    await pn2.click('#bLive');
    chk('conectar sem endereço explica o que falta', await txt(pn2, '#con .pb') === 'Falta o endereço do script em js/config.js.', await txt(pn2, '#con'));
    await fechar(pn2);
    const co4 = await abrir('coletor sem endereço', 'coletor', `${s.SITE}coletor/`);
    chk('coletor sem endereço: aviso', await esperar(co4, () => !document.querySelector('#aviso').hidden && document.querySelector('#avisoT').textContent === 'Falta o endereço do script em js/config.js.'), await lerColetor(co4));
    await fechar(co4);
    s.estado.semEndereco = false;

    // ===================== 21. página de teste, nos 3 tamanhos =====================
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
  }
};

async function rodar(nome, midia) {
  const s = await iniciar({atraso: ATRASO}), abertas = [];
  const estadoPlanilha = () => resposta(scriptLocal(s.estado.google).doGet({parameter: {a: 'estado', k: s.chave()}}));
  const contar = rota => estadoPlanilha().cages.filter(c => c.r.includes(rota)).length;
  const br = await chromium.launch({args: cameraFalsa(midia.video)});
  const print = async (pg, arq, inteira) => {                  // do topo da tela, com as animações paradas (prints iguais a cada vez)
    await pg.evaluate(() => window.scrollTo(0, 0));
    return pg.screenshot({path: path.join(PRINTS, arq + '.png'), fullPage: !!inteira, animations: 'disabled'});
  };
  async function abrir(quem, tam, url, extra) {
    const ctx = await br.newContext(Object.assign({}, TAM[tam], extra || {}));
    const pg = vigiar(quem, await ctx.newPage());
    abertas.push([quem, pg]);
    await pg.goto(url);
    return pg;
  }
  const fechar = async pg => {                                  // fecha a aba como a pessoa fecha (a página avisa que saiu) e depois o navegador
    abertas.splice(abertas.findIndex(x => x[1] === pg), 1);
    await new Promise(pronto => { pg.once('close', pronto); pg.close({runBeforeUnload: true}); });
    await new Promise(pronto => setTimeout(pronto, 300));
    await pg.context().close();
  };
  try {
    await PARTES[nome](Object.assign({s, br, abertas, abrir, fechar, print, estadoPlanilha, contar}, midia));
    // como os pedidos saem
    const posts = s.estado.pedidos.filter(p => p.metodo === 'POST'), gets = s.estado.pedidos.filter(p => p.metodo === 'GET');
    chk(`${nome}: nenhuma pré-consulta (CORS simples)`, s.estado.preconsultas === 0, s.estado.preconsultas);
    chk(`${nome}: gravações por POST com corpo text/plain`, (posts.length > 0 || nome === 'teste') && posts.every(p => /^text\/plain/.test(p.tipo)), [...new Set(posts.map(p => p.tipo))]);
    chk(`${nome}: leituras por GET`, gets.length > 0 && gets.every(p => ['estado', 'ping'].includes(p.a)), [...new Set(gets.map(p => p.a))]);
  } catch (e) {
    falhas++;
    console.log(`FALHA (${nome}: o teste parou)`, e.stack.split('\n').slice(0, 6).join(' | '));
    for (const [quem, pg] of abertas) await pg.screenshot({path: path.join(PRINTS, `erro_${nome}_${quem.replace(/\W+/g, '_')}.png`)}).catch(() => {});
  }
  await br.close();
  await s.fechar();
}

(async () => {
  const quais = process.argv.slice(2).filter(x => PARTES[x]);                       // node telas.test.js expedicao: só uma parte
  fs.mkdirSync(PRINTS, {recursive: true});
  if (!quais.length) for (const f of fs.readdirSync(PRINTS)) if (f.endsWith('.png')) fs.unlinkSync(path.join(PRINTS, f));
  const video = criarVideo([[QRG(500), 2], ['', 0.5], [RUA3B, 2.5], ['', 3]], 5), pasta = path.dirname(video);      // o celular filma a gaiola 500, a rua 3 e, por 3 segundos, mais nada
  const midia = {video, fotoSemQR: criarFoto('', path.join(pasta, 'sem-qr.bmp')), fotoGaiola: criarFoto(QRG(501), path.join(pasta, 'gaiola.bmp'))};
  await Promise.all((quais.length ? quais : Object.keys(PARTES)).map(n => rodar(n, midia)));
  chk('console sem erros nem avisos em todas as telas', sujeira.length === 0, sujeira.join('\n  '));
  fs.rmSync(pasta, {recursive: true, force: true});
  console.log(`  painel mostrou o bip sozinho em: ${tempos.map(x => x === null ? 'nunca' : (x / 1000).toFixed(2) + ' s').join(' · ')} (Google simulado: ${ATRASO} ms por resposta)`);
  console.log(`  prints: ${fs.readdirSync(PRINTS).filter(f => f.endsWith('.png')).length} em testes/telas/prints`);
  console.log(falhas ? `telas: FALHAS: ${falhas}` : 'telas: tudo certo', '· verificações ok:', ok);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
