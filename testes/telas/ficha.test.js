// A ficha da direita: a placa da rua, um quadradinho por lugar e a sombra, mais nada. O que está lá, o que já foi expedido e o que é lugar livre;
// o quadradinho que acende na hora do bip; o ⋯ com o resto; e tudo cabendo, em todos os tamanhos de tela.
//   node telas/ficha.test.js
'use strict';
const {montar, criarVigia, esperar, txt, qrDe, EXPED, QRG} = require('./comum'), DIA = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), B3 = qrDe('rua', 'B', 3);

/** O que a ficha mostra: a conta, os quadradinhos (lugar → escrito; ✓: expedida; o que é livre não entra), a sombra e o que está aceso. */
const olha = pg => pg.evaluate(() => {
  const P = document.querySelector('.panel'), t = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''), q = [...P.querySelectorAll('.tl[data-p]')], q1 = s => P.querySelector(s);
  return {conta: t(q1('.sub') || q1('.where')), lugares: Object.fromEntries(q.filter(e => e.textContent).map(e => [e.dataset.p, t(e.querySelector('b')) + (e.classList.contains('foi') ? ' ✓' : '')])), livres: q.filter(e => !e.textContent).length, fileiras: P.querySelectorAll('.rg .tl').length, sombra: t(q1('.slbl span')), naSombra: P.querySelectorAll('.sgr .tl').length,
    acesos: P.getAnimations({subtree: true}).filter(a => !a.animationName && a.effect.target.matches('.tl') && a.playState === 'running').map(a => a.effect.target.dataset.p).sort(), escrito: t(P)};
});
const mm = pg => pg.evaluate(() => { const m = document.querySelector('.panel .mm'); return m ? [m.offsetWidth > 0, document.querySelector('.panel .mais').getAttribute('aria-expanded')] : null; });

async function aoVivo() {
  const {sujeira, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40}); for (let n = 1; n <= 6; n++) d.noStage(n, 'VS' + n, B3); for (let n = 7; n <= 9; n++) d.noStage(n, 'VS1', B3);
  const sai = n => d.outro('saida', {gaiola: QRG(n), expedicao: EXPED}), lugar = n => { const c = d.daGaiola(n); return c.area + c.pos; }, l = Array.from({length: 10}, (_, n) => (n ? lugar(n) : ''));
  const pg = await d.abrir('ficha', 'computador', d.PAINEL + '&rapido'); await esperar(pg, () => figurasProntas); await esperar(pg, () => S.cages.length === 9); await pg.evaluate(() => go({v: 'rua', side: 'B', r: 3})); await esperar(pg, () => [...document.querySelectorAll('.panel [data-n]')].every(b => b.textContent === b.dataset.n));

  // ---------- parada ----------
  let v = await olha(pg); const cheios = {[l[1]]: 'VS1', [l[2]]: 'VS2', [l[3]]: 'VS3', [l[4]]: 'VS4', [l[5]]: 'VS5', [l[6]]: 'VS6', [l[7]]: 'VS1', [l[8]]: 'VS1', [l[9]]: 'VS1'}, ordem = o => JSON.stringify(Object.entries(o).sort());
  chk('um quadradinho por lugar: a rota onde tem gaiola, o resto livre', ordem(v.lugares) === ordem(cheios) && v.fileiras === 18, v); chk('ao lado da placa, quantas gaiolas e quantas rotas', v.conta === '9 gaiolas · 6 rotas', v.conta);
  const naSombra = l.filter(x => x[0] === 's').length; chk('a sombra tem os quatro lugares do desenho', v.naSombra === 4 && v.sombra === `${naSombra} de 4`, [v.naSombra, v.sombra, naSombra]);
  chk('a placa, os quadradinhos e a sombra: mais nada escrito', !/stage|fora de uso|diagn|prov|confer/i.test(v.escrito), v.escrito); chk('nada aceso', !v.acesos.length, v.acesos);

  // ---------- os bips dos outros aparelhos ----------
  const t0 = Date.now(); d.noStage(10, 'VS7', B3); l[10] = lugar(10); await esperar(pg, p => document.querySelector(`.panel [data-p="${p}"]`).textContent, l[10], 6000); v = await olha(pg);
  chk('stage em outro aparelho: o quadradinho ganha a rota e só ele acende', v.lugares[l[10]] === 'VS7' && igual(v.acesos, [l[10]]) && v.conta === '10 gaiolas · 7 rotas', [v, Date.now() - t0]);
  await pg.waitForTimeout(500); const andou = await pg.evaluate(() => { renderPanel(); const a = document.querySelector('.panel').getAnimations({subtree: true}).find(a => !a.animationName && a.effect.target.matches('.tl')); return a ? a.currentTime : -1; }); chk('a ficha se redesenha no meio e a luz continua de onde estava', andou > 400, andou);
  const saiu = sai(2); await esperar(pg, p => document.querySelector(`.panel [data-p="${p}"]`).classList.contains('foi'), l[2], 6000); v = await olha(pg);
  chk('saída: o quadradinho fica claro, com a rota e o ✓, e acende', v.lugares[l[2]] === 'VS2 ✓' && v.acesos.includes(l[2]), v); chk('e a conta diz quantas faltam e quantas já foram', v.conta === 'Faltam 9 gaiolas 1 expedida', v.conta);
  const s = [7, 8, 9].find(n => l[n][0] === 's') || 0; if (s) { sai(s); await esperar(pg, p => document.querySelector(`.panel [data-p="${p}"]`).classList.contains('foi'), l[s], 6000); v = await olha(pg); chk('saída da sombra: ela diz o que falta e o que já foi', v.sombra === [naSombra > 1 ? `falta${naSombra > 2 ? 'm' : ''} ${naSombra - 1}` : '', '1 expedida'].filter(Boolean).join(' · ') && v.lugares[l[s]] === 'VS1 ✓', v); d.outro('desfazer', {evento: d.planilha('estado').seq}); await esperar(pg, p => !document.querySelector(`.panel [data-p="${p}"]`).classList.contains('foi'), l[s], 6000); }
  await pg.click(`.panel [data-p="${l[2]}"]`); chk('tocar na que já foi abre a rota dela', await pg.evaluate(() => st.v === 'route' && st.code === 'VS2'), await pg.evaluate(() => st)); await pg.keyboard.press('Escape'); chk('e o Esc volta para a rua', await esperar(pg, () => st.v === 'rua'), null);
  d.outro('desfazer', {evento: saiu.evento}); await esperar(pg, p => !document.querySelector(`.panel [data-p="${p}"]`).classList.contains('foi'), l[2], 6000); v = await olha(pg); chk('desfeito: a gaiola volta ao quadradinho e a conta também', v.lugares[l[2]] === 'VS2' && v.conta === '10 gaiolas · 7 rotas', v);
  await pg.waitForTimeout(2300); chk('a luz apaga sozinha', !(await olha(pg)).acesos.length, null);

  // ---------- o ⋯ ----------
  chk('o ⋯ começa fechado', igual(await mm(pg), [false, 'false']), await mm(pg)); await pg.click('[data-mais]'); chk('o ⋯ abre', igual(await mm(pg), [true, 'true']), await mm(pg));
  const dentro = await txt(pg, '.panel .mm'); chk('com stagear, a rua fora de uso e o diagnóstico', /Stagear nesta rua/.test(dentro) && /Rua fora de uso/.test(dentro) && /Diagnóstico da rua[^]*1 rota repetida: VS1 ×/.test(dentro), dentro);
  d.noStage(11, 'VS8', B3); await esperar(pg, () => S.cages.length === 11); chk('um bip não fecha o ⋯', igual(await mm(pg), [true, 'true']), await mm(pg));
  await pg.keyboard.press('Escape'); chk('Esc fecha o ⋯ e continua na rua', igual(await mm(pg), [false, 'false']) && await pg.evaluate(() => st.v) === 'rua', await mm(pg));
  await pg.click('[data-mais]'); await pg.mouse.click(700, 120); chk('tocar fora fecha', (await mm(pg) || [false])[0] === false, await mm(pg)); await pg.evaluate(() => go({v: 'rua', side: 'B', r: 3}));
  await pg.click('[data-mais]'); await pg.evaluate(() => go({v: 'rua', side: 'B', r: 4})); chk('na outra rua ele está fechado', igual(await mm(pg), [false, 'false']), await mm(pg)); await pg.evaluate(() => go({v: 'home'})); await pg.evaluate(() => go({v: 'rua', side: 'B', r: 3})); chk('e na volta também', igual(await mm(pg), [false, 'false']), await mm(pg));
  await pg.click('[data-mais]'); await pg.click('[data-uso]'); chk('fora de uso aparece ao lado do nome', await txt(pg, '.panel .ttl') === 'Lado Bfora de uso' || /fora de uso/.test(await txt(pg, '.panel .ttl')), await txt(pg, '.panel .ttl')); await pg.evaluate(() => { document.querySelector('.panel .mm').hidden && document.querySelector('[data-mais]').click(); }); await pg.click('[data-uso]'); chk('e some quando a rua volta', !/uso/.test(await txt(pg, '.panel .ttl')), await txt(pg, '.panel .ttl'));
  await pg.evaluate(() => { document.querySelector('.panel .mm').hidden && document.querySelector('[data-mais]').click(); }); await pg.click('[data-stage="r"]'); chk('Stagear nesta rua abre a janela na rua certa, e o ⋯ fecha', await esperar(pg, () => !document.querySelector('#stg').hidden && /Rua 3/.test(document.querySelector('#stg').textContent)) && igual(await mm(pg), [false, 'false']), await txt(pg, '#stg')); await pg.keyboard.press('Escape');

  // ---------- tudo expedido, e a página aberta de novo ----------
  for (let n = 1; n <= 11; n++) sai(n); await esperar(pg, () => S.cages.every(c => c.st !== 'arm'), null, 8000); v = await olha(pg); chk('tudo expedido: a ficha diz, e os quadradinhos ficam claros com ✓', v.conta === 'Tudo expedido · 11 gaiolas' && Object.values(v.lugares).length === 11 && Object.values(v.lugares).every(t => t.endsWith('✓')), v);
  await pg.waitForTimeout(2300); await pg.evaluate(() => { const c = S.cages, dia = S.dia; aplicarEstado({cages: [], seq: -1, dia: ''}); render(); aplicarEstado({cages: c, seq: S.seq + 1, dia}); render(); }); v = await olha(pg); chk('a rua já aberta quando a planilha responde: aparece tudo, e nada acende', v.conta === 'Tudo expedido · 11 gaiolas' && !v.acesos.length, v);
  const pg3 = await d.abrir('calmo', 'computador', d.PAINEL + '&rapido', {reducedMotion: 'reduce'}); await esperar(pg3, () => S.cages.length === 11); await pg3.evaluate(() => go({v: 'rua', side: 'B', r: 3})); d.noStage(12, 'VS9', B3); l[12] = lugar(12); await esperar(pg3, p => document.querySelector(`.panel [data-p="${p}"]`).textContent === 'VS9', l[12], 6000);
  const q = await pg3.evaluate(p => { const e = document.querySelector(`.panel [data-p="${p}"]`), a = e.getAnimations().find(a => !a.animationName); return a ? a.effect.getKeyframes().map(k => [k.transform || '', /255, 210, 0|rgb\(255/.test(k.boxShadow)]) : null; }, l[12]); chk('com menos movimento ligado: acende, sem pular', !!q && q.every(k => !k[0] || k[0] === 'none') && q.some(k => k[1]), q); await pg3.context().close();
  chk('console limpo', !sujeira.length, sujeira.slice(0, 4)); await d.fechar();
}

/** Todas as ruas e o XPT cheios, com saídas e rotas compridas, em cinco tamanhos de tela. */
async function cabeTudo() {
  const {sujeira, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 20}), dia = DIA.cheio(); dia.cages.forEach((c, i) => { if (i % 4 === 1) DIA.sair(dia, c); }); DIA.stagear(dia, 'B', 5, 's', 5, ['VW1', 'VW2']); DIA.stagear(dia, 'B', 5, 's', 6, ['VW10', 'VW11']);
  for (const l of ['B', 'A']) DIA.G.xpt[l].slots.forEach((lugar, p) => { if (lugar && p % 3 === 0) DIA.stagear(dia, l, 0, 'x', p, 'XPT' + (p + 1)); });
  for (const [w, h] of [[1920, 1080], [1366, 768], [1024, 768], [412, 860], [360, 640]]) {
    const pg = await d.abrir(w + 'x' + h, 'computador', 'about:blank', {viewport: {width: w, height: h}, reducedMotion: 'reduce'}); await pg.goto(d.PAINEL + '&rapido'); await esperar(pg, () => document.body.classList.contains('ready'));
    const r = await pg.evaluate(async o => {
      o.ini = Date.now() + 9e6; o.seq += 5000; aplicarEstado(o); render(); const P = document.querySelector('.panel'), ruins = [], cx = e => e.getBoundingClientRect();
      for (const side of ['B', 'A']) for (let r = 0; r <= 7; r++) {
        go(r ? {v: 'rua', side, r} : {v: 'xpt', side}); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); const f = cx(P), pc = P.querySelector('.pc'), nome = side + (r || 'XPT');
        if (pc.scrollWidth > pc.clientWidth) ruins.push(nome + ' passa da largura'); if (f.left < -0.5 || f.right > innerWidth + 0.5 || f.bottom > innerHeight + 0.5) ruins.push(nome + ' sai da tela');
        if (innerWidth >= 900 && Math.abs(f.height - Math.min(pc.offsetHeight, innerHeight - 102)) > 1) ruins.push(nome + ' com sobra embaixo ' + f.height + ' ' + pc.offsetHeight);
        for (const e of P.querySelectorAll('.tl')) { const b = e.querySelector('b'), c = cx(e); if (b && b.scrollWidth > b.clientWidth + 1) ruins.push(nome + ' ' + b.textContent + ' cortado'); for (const f of e.children) { const k = cx(f); if (k.top < c.top - 0.5 || k.bottom > c.bottom + 0.5) ruins.push(nome + ' ' + e.textContent + ' passa do quadradinho'); } }
        const m = P.querySelector('.mais'); if (r && !m) ruins.push(nome + ' sem o ⋯'); if (m) { const a = cx(m); for (const e of P.querySelectorAll('.ttl,.sub,.where span')) { const t = document.createRange(); t.selectNodeContents(e); const c = t.getBoundingClientRect(); if (c.right > a.left + 6 && c.bottom > a.top + 6 && c.top < a.bottom - 6) ruins.push(nome + ' ' + e.textContent + ' embaixo do ⋯'); } abrirMais(true); const q = cx(P.querySelector('.mm')); if (q.left < f.left || q.right > f.right + 0.5) ruins.push(nome + ' o ⋯ aberto sai da ficha'); abrirMais(false); }
      }
      return [...new Set(ruins)];
    }, dia);
    chk(`cabe tudo em ${w}×${h}`, !r.length, r); await pg.context().close();
  }
  chk('console limpo nos cinco tamanhos', !sujeira.length, sujeira.slice(0, 4)); await d.fechar();
}
(async () => { await Promise.all([aoVivo(), cabeTudo()]); console.log(`${ok} ok, ${falhas} falha(s)`); process.exit(falhas ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
