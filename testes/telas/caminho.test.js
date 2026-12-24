// O caminho pelo painel: a gaiola que a pessoa toca é a que abre (e a que sai); o Voltar devolve a cada lugar por onde ela passou; o mapa e o endereço
// acompanham o lugar que acaba sozinho; e nenhum botão que já saiu da tela responde.
//   node telas/caminho.test.js
'use strict';
const {montar, criarVigia, esperar, qrDe, QRG, EXPED} = require('./comum'), DIA = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Rua 3 do Lado B: a VS1 na fileira e duas vezes na sombra, a VS4 só na sombra. A VS5 é da rua 3 e tem uma gaiola na rua 4. A VS6 é da rua 3 e tem uma no Lado A. */
function umDia() {
  const d = DIA.comeco(), g = {};
  g.fileira = DIA.stagear(d, 'B', 3, 'r', 8, 'VS1'); g.sombra0 = DIA.stagear(d, 'B', 3, 's', 0, 'VS1'); g.sombra1 = DIA.stagear(d, 'B', 3, 's', 1, 'VS1'); g.soSombra = DIA.stagear(d, 'B', 3, 's', 2, 'VS4');
  g.casa5 = DIA.stagear(d, 'B', 3, 'r', 7, 'VS5'); g.fora5 = DIA.stagear(d, 'B', 4, 'r', 8, 'VS5'); g.casa6 = DIA.stagear(d, 'B', 3, 'r', 6, 'VS6'); g.fora6 = DIA.stagear(d, 'A', 5, 'r', 8, 'VS6'); g.b1 = DIA.stagear(d, 'B', 1, 'r', 8, 'VF1');
  return {d, g};
}
/** A página com um dia posto na mão. por: o dia entra direto; chega: ele chega como a planilha manda, com os avisos do que mudou. */
async function abrir(d, nome, tela, busca = '') {
  const pg = await d.abrir(nome, 'computador', 'about:blank', {viewport: tela}); await pg.goto(d.PAINEL + '&mapa=2d&rapido' + busca); await esperar(pg, () => document.body.classList.contains('ready') && figurasProntas); let soma = 0;
  const jeito = o => { soma += 5000; return Object.assign({}, o, {ini: 9e15, seq: o.seq + soma, ev: o.ev.map(e => Object.assign({}, e, {seq: e.seq + soma}))}); }, ver = (f, x) => pg.evaluate(f, x);
  return {pg, ver, por: o => ver(o => { aplicarEstado(o); render(); syncSprites(''); }, jeito(o)), chega: o => ver(o => { aoMudar(o); }, Object.assign(jeito(o), {ev: jeito(o).ev.slice(-2).map(e => Object.assign(e, {seq: e.seq, cage: o.cages.find(c => c.id === e.ids[0])}))})),
    onde: () => ver(() => [st.v, st.side || '', st.r || st.code || '']), ir: v => ver(v => { go(v); }, v), toca: s => ver(s => { document.querySelector(s).click(); }, s), espera: ms => pg.waitForTimeout(ms),
    mapa: () => ver(async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); return [s, tx, ty].map(v => +v.toFixed(2)); })};      // onde a câmera está, ou para onde ela já está indo
}

/** Qual gaiola está escolhida: a da ficha, a que o botão grande vai mandar para a vaga, e de onde ele diz que ela sai. */
const escolhida = pg => pg.evaluate(() => { const b = document.querySelector('.panel .ck.on'), s = document.querySelector('.panel [data-act="baixa"]'); return [st.v, st.code || '', b ? +b.dataset.id : 0, selId, s ? s.textContent.split('·').pop().trim() : '']; });

async function gaiolaCerta(d) {
  const {pg, por, chega, ir, toca, ver, espera} = await abrir(d, 'gaiola', {width: 1440, height: 900}), {d: dia, g} = umDia(); await por(dia);
  const certa = (c, v, code, de) => [v, code, c.id, c.id, de];
  await ir({v: 'rua', side: 'B', r: 3}); await toca('.panel [data-p="s1"]'); chk('quadradinho da sombra: abre com aquela gaiola escolhida', igual(await escolhida(pg), certa(g.sombra1, 'som', 'VS1', 'sombra')), await escolhida(pg));
  await ir({v: 'rua', side: 'B', r: 3}); await toca('.panel [data-p="s2"]'); chk('rota que só está na sombra: abre a rota, com ela escolhida', igual(await escolhida(pg), certa(g.soSombra, 'route', 'VS4', 'sombra')), await escolhida(pg));
  await ir({v: 'rua', side: 'B', r: 3}); await toca('.panel [data-p="r8"]'); chk('quadradinho da fileira: a da fileira', igual(await escolhida(pg), certa(g.fileira, 'route', 'VS1', 'fileira')), await escolhida(pg));
  await toca(`.panel .ck[data-id="${g.sombra1.id}"]`); chk('escolher a da sombra dentro da rota', igual(await escolhida(pg), certa(g.sombra1, 'som', 'VS1', 'sombra')), await escolhida(pg));
  await toca(`.panel .ck[data-id="${g.sombra0.id}"]`); chk('trocar para a outra da sombra', igual(await escolhida(pg), certa(g.sombra0, 'som', 'VS1', 'sombra')), await escolhida(pg));
  await toca(`#ov .hs.cage[data-id="${g.sombra1.id}"]`); chk('tocar nela no mapa, com a sombra aberta', igual(await escolhida(pg), certa(g.sombra1, 'som', 'VS1', 'sombra')), await escolhida(pg));
  await toca(`.panel .ck[data-id="${g.fileira.id}"]`); chk('e voltar para a da fileira', igual(await escolhida(pg), certa(g.fileira, 'route', 'VS1', 'fileira')), await escolhida(pg));
  await ir({v: 'rua', side: 'B', r: 3}); await toca(`#ov .hs.cage[data-id="${g.sombra0.id}"]`); chk('tocar no mapa, com a rua aberta', igual(await escolhida(pg), certa(g.sombra0, 'som', 'VS1', 'sombra')), await escolhida(pg));
  await ir({v: 'side', side: 'B'}); await ver(() => { if (!verRotas) trocarRotas(); }); await espera(900); await toca(`#rot .gr[data-id="${g.sombra1.id}"]`); chk('tocar no rótulo em cima do mapa', igual(await escolhida(pg), certa(g.sombra1, 'som', 'VS1', 'sombra')), await escolhida(pg)); await ver(() => { trocarRotas(); });
  await ir({v: 'home'}); g.nova = DIA.stagear(dia, 'B', 3, 's', 3, 'VS1'); await chega(dia); await toca('#tact'); chk('o "Ver" do aviso abre a gaiola que acabou de entrar', igual(await escolhida(pg), certa(g.nova, 'som', 'VS1', 'sombra')), await escolhida(pg));
  await pg.context().close();
}

async function voltar(d) {
  const {pg, por, onde, ir, toca, ver} = await abrir(d, 'voltar', {width: 1440, height: 900}), {d: dia, g} = umDia(); await por(dia); const volta = async () => { await toca('#bBack'); return onde(); };
  await ir({v: 'rua', side: 'B', r: 4}); await toca('.panel [data-p="r8"]'); const abriu = await onde(); chk('gaiola fora do lugar: a rota abre, e o Voltar devolve à rua em que a pessoa estava', igual(abriu, ['route', '', 'VS5']) && igual(await volta(), ['rua', 'B', 4]), [abriu, await onde()]);
  chk('e dali para o lado e o início', igual([await volta(), await volta()], [['side', 'B', ''], ['home', '', '']]), await onde());
  await ver(() => { verNoMapa(''); }); await toca('#ov .hs.rua[data-side="B"][data-r="3"]'); await toca('.panel [data-p="r8"]'); await toca('[data-act="som"]'); let l = [await onde(), await volta(), await volta(), await volta()];
  chk('de dentro do "Ver no mapa": sombra → rota → rua → o que falta expedir', igual(l, [['som', '', 'VS1'], ['route', '', 'VS1'], ['rua', 'B', 3], ['falta', '', '']]), l);
  await toca('#ov .hs.rua[data-side="B"][data-r="3"]'); await toca('#ov .hs.rua[data-side="A"][data-r="5"]'); l = [await onde(), await volta()]; chk('de uma rua para outra, o Voltar vai para o que falta expedir', igual(l, [['rua', 'A', 5], ['falta', '', '']]), l);
  await toca('#ov .hs.rua[data-side="B"][data-r="3"]'); await toca('.panel [data-p="r8"]'); await toca('[data-act="som"]'); await toca('[data-act="rota"]'); l = [await onde(), await volta(), await volta()]; chk('ir e vir entre a rota e a sombra não alonga o caminho', igual(l, [['route', '', 'VS1'], ['rua', 'B', 3], ['falta', '', '']]), l);
  await toca('#bHome'); await ir({v: 'rua', side: 'B', r: 3}); l = [await volta(), await volta()]; chk('o Início esquece o caminho', igual(l, [['side', 'B', ''], ['home', '', '']]), l);
  await pg.context().close();
}

async function acaba(d) {
  const {pg, por, chega, onde, ir, toca, ver, mapa} = await abrir(d, 'acaba', {width: 1440, height: 900}), hash = () => ver(() => location.hash); let {d: dia, g} = umDia(); await por(dia); const inteiro = await mapa();
  await ver(() => { go({v: 'route', code: 'VF1'}); }); const perto = await mapa(), h0 = await hash(); DIA.desfazer(dia, g.b1); await chega(dia);
  chk('desfizeram o stage da rota aberta: volta ao início, com o mapa inteiro e o endereço limpo', !igual(perto, inteiro) && h0 === '#lado-b' && igual(await onde(), ['home', '', '']) && igual(await mapa(), inteiro) && await hash() === '', [perto, inteiro, await onde(), await mapa(), h0, await hash()]);
  ({d: dia, g} = umDia()); await por(dia); await ir({v: 'rua', side: 'B', r: 1}); const daRua = await mapa(); await toca('.panel [data-p="r8"]'); DIA.desfazer(dia, g.b1); await chega(dia); chk('se ela foi aberta numa rua, volta para a rua', igual(await onde(), ['rua', 'B', 1]) && igual(await mapa(), daRua), [await onde(), await mapa(), daRua]);
  ({d: dia, g} = umDia()); await por(dia); await ver(() => { go({v: 'route', code: 'VS1'}); }); const daRota = await mapa(); await toca('[data-act="som"]'); const daSombra = await mapa(); DIA.sair(dia, g.sombra0); DIA.sair(dia, g.sombra1); await chega(dia);
  chk('a última da sombra saiu: fica a rota, e o mapa vai junto', !igual(daSombra, daRota) && igual(await onde(), ['route', '', 'VS1']) && igual(await mapa(), daRota), [await onde(), daSombra, daRota, await mapa()]);
  ({d: dia, g} = umDia()); await por(dia); await ver(() => { go({v: 'route', code: 'VF1'}); }); await mapa(); DIA.desfazer(dia, g.b1); DIA.stagear(dia, 'A', 6, 'r', 8, 'VF1'); await chega(dia); const foi = await mapa(), h1 = await hash(); await ver(() => { go({v: 'home'}); go({v: 'route', code: 'VF1'}); });
  chk('a rota aberta foi parar em outra rua: o mapa e o endereço vão para lá', igual(foi, await mapa()) && h1 === '#lado-a', [foi, await mapa(), h1]);
  await pg.context().close();
}

async function escondidos(d) {
  const {pg, por, chega, onde, ir, ver, espera} = await abrir(d, 'escondidos', {width: 1440, height: 900}), {d: dia} = umDia(); await por(dia);
  const alcanca = s => ver(s => [...document.querySelectorAll(s)].filter(b => { b.focus(); return document.activeElement === b; }).length, s);
  await ir({v: 'route', code: 'VS1'}); await espera(700); const abertos = await alcanca('.panel button'); await ver(() => { document.activeElement.blur(); }); await ir({v: 'home'}); await esperar(pg, () => getComputedStyle(panel).visibility === 'hidden', null, 4000);
  chk('ficha fechada: o teclado não chega a nenhum botão dela', abertos > 3 && await alcanca('.panel button') === 0, [abertos, await alcanca('.panel button')]);
  await ver(() => { window._clicou = 0; toast('Teste', 'Ver', () => { window._clicou++; }); }); await espera(450); const b = await ver(() => { const r = document.querySelector('#tact').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await ver(() => { document.querySelector('#toast').classList.remove('on'); }); await esperar(pg, () => getComputedStyle(document.querySelector('#tact')).visibility === 'hidden', null, 4000); await pg.mouse.click(b[0], b[1]); chk('o aviso sumiu: tocar onde estava o botão dele não faz nada', await ver(() => window._clicou) === 0 && await alcanca('#tact') === 0, await ver(() => window._clicou));
  await ver(() => { toast('Teste', 'Ver', () => { window._clicou++; }); }); await espera(450); await pg.click('#tact'); chk('e na tela ele responde', await ver(() => window._clicou) === 1, await ver(() => window._clicou));

  // ---------- quem usa o teclado não perde o lugar ----------
  const foco = () => ver(() => { const a = document.activeElement; return a.dataset ? a.dataset.p || (a.hasAttribute('data-uso') ? 'uso' : a.tagName) : ''; }); await ir({v: 'rua', side: 'B', r: 1}); await espera(300); await pg.focus('.panel [data-p="r8"]'); DIA.stagear(dia, 'B', 1, 'i', 2, 'VF9'); await chega(dia); chk('um bip não tira o foco do quadradinho', await foco() === 'r8', await foco());
  // ---------- o lugar que não estava na ficha também acende ----------
  const aceso = l => ver(l => { const e = document.querySelector(`.panel [data-p="${l}"]`); return !!e && e.getAnimations().some(a => !a.animationName && a.playState === 'running'); }, l); chk('a primeira da ilhota acende na hora do bip', await aceso('i2') && !(await aceso('r8')), await aceso('i2'));
  const alem = DIA.G.B[0].sslots.length; DIA.stagear(dia, 'B', 1, 's', alem, 'VF1'); await chega(dia); chk('a da sombra além do desenho também', await aceso('s' + alem), alem);
  await pg.click('[data-mais]'); await pg.focus('[data-uso]'); await pg.keyboard.press('Enter'); chk('ligar "fora de uso" pelo teclado mantém o foco na chave', await foco() === 'uso' && await ver(() => document.querySelector('[data-uso]').getAttribute('aria-checked')) === 'true', await foco()); await pg.keyboard.press('Enter');
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); chk('e o Esc continua voltando', igual(await onde(), ['side', 'B', '']), await onde());

  // ---------- a janela muda de tamanho com o painel aberto ----------
  await ver(() => { if (!verRotas) trocarRotas(); }); await espera(300); const ficha = () => ver(() => document.querySelector('.panel').classList.contains('on')), larga = await ficha(); await pg.setViewportSize({width: 820, height: 900}); await espera(400); const estreita = await ficha(); await pg.setViewportSize({width: 1100, height: 900}); await espera(400);
  chk('girou o tablet: a ficha do lado dá lugar ao mapa com as rotas, e volta', larga && !estreita && await ficha(), [larga, estreita, await ficha()]); await pg.context().close();
}

/** Um bip de outro aparelho chega com uma janela aberta: o botão do aviso leva mesmo para onde ele diz, e nada fica por cima. */
async function avisos(d) {
  const pg = await d.abrir('avisos', 'computador', 'about:blank', {viewport: {width: 1440, height: 900}}); await pg.goto(d.PAINEL + '&mapa=2d&rapido'); await esperar(pg, () => document.body.classList.contains('ready') && figurasProntas && S && S.seq >= 0);
  const JANELAS = {tudo: () => openTudo(), exped: () => abrirExped(), vagas: () => abrirVagas(), con: () => abrirConectar(), stg: () => openStage({side: 'B', rua: 4}), cheg: () => abrirChegada(S.cages.find(c => c.st === 'cam')), alerta: () => abrirAlerta({motivo: 'outra-rua', msg: 'Teste'}, () => {}), cons: () => openCons('xpt')};
  let n = 20; const abertas = () => pg.evaluate(() => [...document.querySelectorAll('.sheet,.dlg')].filter(j => !j.hidden).map(j => j.id)), chega = async () => { await pg.evaluate(() => { document.querySelector('#toast').classList.remove('on'); agendar(0); }); return esperar(pg, () => document.querySelector('#toast').classList.contains('on') && !document.querySelector('#tact').hidden, null, 6000); };
  const porCima = id => pg.evaluate(id => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && !!e.closest('#' + id); }, id);
  d.aCaminho(19, 'VT9', qrDe('rua', 'B', 4)); await pg.evaluate(() => agendar(0)); await esperar(pg, () => S.cages.some(c => c.st === 'cam'));
  for (const j of Object.keys(JANELAS)) {
    const rota = 'VS' + (n - 19); n++; await pg.evaluate(() => { go({v: 'home'}); }); await pg.evaluate(`(${JANELAS[j]})()`); d.noStage(n, rota, qrDe('rua', 'B', 3));
    let veio = await chega(); await pg.click('#tact'); const ver = {veio, abertas: await abertas(), onde: await pg.evaluate(() => [st.v, st.code || '', location.hash])}; chk(`"Ver" com a janela ${j} aberta: ela fecha, e o mapa fica na rota`, veio && !ver.abertas.length && igual(ver.onde.slice(0, 2), ['route', rota]) && ver.onde[2] !== '#ver-tudo', ver);
    await pg.evaluate(() => { fecharJanelas(); }).catch(() => pg.evaluate(() => { for (const e of document.querySelectorAll('.sheet,.dlg')) e.hidden = true; })); await pg.evaluate(`(${JANELAS[j]})()`); d.outro('saida', {gaiola: QRG(n), expedicao: EXPED});
    veio = await chega(); await pg.click('#tact'); const exp = {veio, abertas: await abertas(), cima: await porCima('exped')}; chk(`"Expedição" com a janela ${j} aberta: só ela fica, por cima de tudo`, veio && igual(exp.abertas, ['exped']) && exp.cima, exp);
    await pg.evaluate(() => { for (const e of document.querySelectorAll('.sheet,.dlg')) e.hidden = true; });
  }
  // o mesmo botão, no aviso de uma saída de várias gaiolas feita aqui no painel
  for (const k of [60, 61]) d.noStage(k, 'VX3', qrDe('rua', 'B', 5)); await pg.evaluate(() => { document.querySelector('#toast').classList.remove('on'); agendar(0); }); await esperar(pg, () => S.cages.filter(c => c.r[0] === 'VX3' && c.st === 'arm').length === 2);
  await pg.evaluate(() => { saidaAoVivo(S.cages.filter(c => c.r[0] === 'VX3' && c.st === 'arm'), 'VX3'); }); await esperar(pg, () => document.querySelector('#tact').textContent === 'Expedição' && document.querySelector('#toast').classList.contains('on')); await pg.evaluate(() => { abrirVagas(); }); await pg.click('#tact');
  chk('saída de várias pelo painel: o "Expedição" do aviso também fecha o que está por cima', igual(await abertas(), ['exped']) && await porCima('exped'), await abertas()); await pg.context().close();
}

/** Com a ficha aberta, os avisos mais compridos do sistema: {cobre: os botões da esquerda que ficaram embaixo de algum, fora: os que saem da tela, encostam na ficha ou têm texto cortado}. */
async function avisoLivre(ver) {
  await ver(() => { document.body.classList.add('m4d-vivo'); }); const r = {cobre: [], fora: []};      // com o botão das vistas também, como no mapa 4D
  for (const [msg, botao] of [['VS8 em Rua 3 · Lado B · lugar 5 · pelo coletor 1', 'Ver'], ['VS8 mudou de lugar: Rua 3 · Lado B · Sombra · lugar 12', 'Desfazer'], ['VC14 a caminho da vaga · saiu da Rua 3 · Lado B · sombra', 'Expedição']]) {
    await ver(([m, b]) => { toast(m, b, () => {}); return Promise.all(['#toast', '.panel'].flatMap(q => document.querySelector(q).getAnimations()).map(a => a.finished.catch(() => {}))).then(() => {}); }, [msg, botao]);      // o aviso e a ficha já pararam
    const v = await ver(() => { const t = document.querySelector('#toast').getBoundingClientRect(), p = document.querySelector('.panel').getBoundingClientRect(), m = document.querySelector('#tmsg'), l = [...document.querySelectorAll('.zoom>button')].filter(b => b.offsetWidth); return {n: l.length, cobre: l.filter(b => { const c = b.getBoundingClientRect(); return t.left < c.right && t.right > c.left && t.top < c.bottom && t.bottom > c.top; }).map(b => b.id), dentro: t.left >= 0 && t.right <= innerWidth && t.top >= 0 && t.bottom <= p.top && m.scrollWidth <= m.clientWidth + 1}; });
    if (v.n !== 4 || v.cobre.length) r.cobre.push([v.n, ...v.cobre]); if (!v.dentro) r.fora.push(msg);
  }
  await ver(() => { document.querySelector('#toast').classList.remove('on'); document.body.classList.remove('m4d-vivo'); }); return r;
}

async function telaPequena(d) {
  for (const width of [412, 360, 320]) {
    const {pg, por, onde, ver, toca, espera} = await abrir(d, 'pequena' + width, {width, height: 700}, '&painel'), {d: dia, g} = umDia(); for (let k = 0; k < 18; k++) for (const [l, r] of [['B', 5], ['B', 6], ['B', 7], ['A', 2], ['A', 3], ['A', 4], ['A', 6]]) DIA.stagear(dia, l, r, 'r', k, (l === 'B' ? 'VW' : 'VJ') + (k % 9 + 1)); await por(dia);      // mais de cem: o número mais largo que a faixa mostra
    const cabe = await ver(() => { const q = document.querySelector('#q'), e = getComputedStyle(q), c = document.createElement('canvas').getContext('2d'); c.font = `500 ${e.fontSize} ${e.fontFamily}`; return [Math.ceil(c.measureText(q.placeholder).width), q.clientWidth, q.placeholder]; }); chk(`${width}: a dica da busca cabe inteira`, cabe[0] <= cabe[1], cabe);
    await ver(() => { verNoMapa(''); }); await espera(700); const faixa = await ver(() => { const c = s => document.querySelector(s).getBoundingClientRect(), f = c('#falta'), p = c('#faltaT'), x = c('#falta .xb'); return {mesma: Math.abs((p.top + p.bottom) / 2 - (x.top + x.bottom) / 2) < 6, dentro: f.left >= 0 && f.right <= innerWidth && x.right <= f.right && p.right <= x.left + 1, texto: document.querySelector('#faltaT').textContent}; }); chk(`${width}: na faixa do "Ver no mapa", o texto e o × ficam na mesma linha`, faixa.mesma && faixa.dentro, faixa);
    await ver(id => { abrirGaiola(S.cages.find(c => c.id === id), abrirDoMapa); }, g.fora6.id); chk(`${width}: o primeiro toque aproxima o lado da gaiola tocada`, igual(await onde(), ['falta', 'A', '']), await onde()); await ver(id => { abrirGaiola(S.cages.find(c => c.id === id), abrirDoMapa); }, g.fora6.id); chk(`${width}: o segundo abre a rota dela`, igual(await onde(), ['route', '', 'VS6']) && await ver(() => selId) === g.fora6.id, [await onde(), await ver(() => selId)]);
    const av = await avisoLivre(ver); chk(`${width}: com a ficha aberta, o aviso não tapa nenhum botão da esquerda`, !av.cobre.length, av.cobre); chk(`${width}: e cabe inteiro, entre a borda e a ficha`, !av.fora.length, av.fora);
    await toca('#bBack'); chk(`${width}: e o Voltar traz de volta`, igual(await onde(), ['falta', 'A', '']), await onde()); await pg.context().close();
  }
  // ---------- a barra de cima: todos os botões na tela, sem um em cima do outro, no início e com o Voltar ----------
  const {pg, por, ir, ver, espera} = await abrir(d, 'barra', {width: 541, height: 700}, '&painel'); await por(umDia().d); await espera(1500); const ruins = [];
  for (const width of [900, 700, 620, 541, 540, 520, 480, 430, 412, 390, 375, 360, 345, 330, 320]) {
    await pg.setViewportSize({width, height: 700});
    for (const v of [{v: 'home'}, {v: 'side', side: 'B'}, {v: 'rua', side: 'B', r: 3}, {v: 'route', code: 'VS1'}]) {
      await ir(v); await espera(60); const r = await ver(() => { const n = document.querySelector('#expN'); n.hidden = false; n.textContent = '128'; PCS = 12; setLive(true);
        const l = [...document.querySelectorAll('.bar button')].filter(b => !b.hidden && getComputedStyle(b).display !== 'none').map(b => ({b, r: b.getBoundingClientRect()})).filter(o => o.r.width > 0), fora = l.filter(o => o.r.left < 0 || o.r.right > innerWidth + 0.5), cima = l.filter(o => { if (o.b.closest('.crumbs')) return false; const e = document.elementFromPoint((o.r.left + o.r.right) / 2, (o.r.top + o.r.bottom) / 2); return !e || !o.b.contains(e); });      // o caminho, no meio da barra, encolhe e corta: é do desenho
        return {n: l.length, fora: fora.map(o => o.b.id || o.b.textContent), cima: cima.map(o => o.b.id || o.b.textContent), rola: document.documentElement.scrollWidth > innerWidth}; });
      if (r.n < 5 || r.fora.length || r.cima.length || r.rola) ruins.push([width, v.v, r]);
    }
  }
  chk('barra de cima: de 320 a 900 px, todos os botões dentro da tela e livres para tocar', !ruins.length, ruins); await pg.context().close();
}

(async () => {
  const {sujeira, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 20}), partes = {gaiolaCerta, voltar, acaba, escondidos, avisos, telaPequena}, so = process.argv.slice(2);
  await Promise.all(Object.keys(partes).filter(p => !so.length || so.includes(p)).map(p => partes[p](d).catch(e => { falhas++; console.log('FALHA', p, e.message.slice(0, 600)); })));
  chk('console limpo', !sujeira.length, sujeira.slice(0, 4)); await d.fechar(); console.log(falhas ? `${ok} ok, ${falhas} falha(s)` : `caminho: tudo certo · verificações ok: ${ok}`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
