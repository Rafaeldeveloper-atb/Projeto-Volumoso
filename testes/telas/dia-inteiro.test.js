// Um dia inteiro de operação pelos dois mapas, com os mesmos passos e nos mesmos lugares: do mapa vazio ao novo dia, com o coletor de verdade, o painel e
// os outros aparelhos. A cada passo, confere: o que o painel conta é o que a planilha guarda; cada gaiola da planilha está desenhada no lugar dela, e
// nenhuma a mais; a câmera foi para o que abriu, e ele cabe na parte livre da tela; nenhum botão tapado ou fora da tela, nenhum texto cortado. No fim, os
// dois dias são comparados, passo por passo: a planta e o 4D têm de mostrar a mesma coisa.
//   node telas/dia-inteiro.test.js [computador celular dois defeitos]
//   computador   o dia em 1920 x 1080, nos dois mapas ao mesmo tempo, cada um com a planilha dele
//   celular      o mesmo dia em 390 x 844, tocando com o dedo
//   dois         dois computadores e um coletor na mesma planilha, um com a planta e o outro com o 4D: o que se faz num aparece no outro
//   defeitos     o que ficava escondido atrás de uma placa, de um rótulo ou de um botão: cada linha é um defeito achado neste dia, e consertado
// Nenhuma espera é pelo relógio: cada uma é por algo que aconteceu na tela, e o tempo do galpão anda com V3.adiantar.
'use strict';
const {montar, criarVigia, esperar, conectado, qrDe, QRG, nomeG, EXPED, bipe, stage, naTela, filaVazia, tocar} = require('./comum');
const SO = process.argv.slice(2), faz = p => !SO.length || SO.includes(p);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), rua = (lado, n) => qrDe('rua', lado, n), serie = (letra, de, ate) => Array.from({length: ate - de + 1}, (_, i) => letra + (de + i));
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/, SEM_REDE = /GPU stall|GL Driver Message|net::ERR_/;
const TELAS = {computador: {viewport: {width: 1920, height: 1080}, deviceScaleFactor: 0.5}, celular: {viewport: {width: 390, height: 844}, deviceScaleFactor: 1}}, NOME = {'2d': 'planta', '4d': '4D'};      // 0.5: a tela inteira do computador, pintada com um quarto dos pontos. A página não muda em nada, e o dia anda mais depressa

/** Vai para dentro do painel: o que se mede é igual nos dois mapas. */
function naPagina(em4D) {
  const W = window.W = em4D ? document.querySelector('iframe').contentWindow : null, V = window.V = W && W.V3; if (V) { const pinta = V.ren.render.bind(V.ren); window.pintar = async f => { V.ren.render = pinta; try { await f(); } finally { V.ren.render = () => {}; } }; V.ren.render = () => {}; W.Math.random = () => 0.99; window.cenario = V.gaiolas.lista.filter(g => g && g.rua && !g.rota).length; }      // o 3D por software é lento: só pinta quando se pede. O sorteio das ruas fechadas (1 em 12) fica de fora
  const quadro = () => new Promise(requestAnimationFrame), visto = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > 0.05; }, escrito = s => { const e = document.querySelector(s); return e && !e.hidden && e.offsetWidth ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
  /** Até tudo parar: a câmera, o que está entrando e os números que rolam. No 4D quem anda é o relógio do galpão; na planta, as animações vão direto para o fim. */
  window.assentar = async (mais = 0) => {
    for (let i = 0; i < 4; i++) await quadro();                        // o painel só pede a câmera dois quadros depois do toque
    if (V) { for (let i = 0; i < 40; i++) { await V.adiantar(0.4, 0.1); if (!V.voando()) break; } await V.adiantar(1.5 + mais, 0.1); }
    for (let i = 0; i < 600; i++) { const l = document.getAnimations().filter(a => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity); if (!l.length && [...document.querySelectorAll('.panel.on [data-n], .zp [data-n]')].every(b => b.textContent === b.dataset.n)) break; for (const a of l) a.finish(); await quadro(); }      // os números das placas e da ficha rolam até a conta certa
    for (let i = 0; !V && i < 300 && naPlanta().join() !== esperadas().join(); i++) await quadro();      // na planta, a figura da gaiola entra um pouco depois da conta (com o arco, mais ainda)
  };
  const chave = c => [c.side, c.rua, c.area, c.pos].join('-'), noStage = () => S.cages.filter(c => c.st === 'arm'), temFigura = c => !c.rua || c.area !== 's' || !!G[c.side][c.rua - 1].sslots[c.pos], esperadas = () => noStage().filter(temFigura).map(chave).sort(), naPlanta = () => [...SPR].filter(([, e]) => !e.hidden && !e.classList.contains('lift')).map(([k]) => k).sort();
  /** O lugar aberto, em pixels da tela: a caixa que tem de caber na parte livre. */
  function caixaAberta() {
    if (!V) { const c = st.v === 'xpt' ? G.xpt[st.side].area : (camRect() || [innerWidth / innerHeight < 1.15 ? G.ruas : [0, 0, 1, 1]])[0]; return [c[0] * fitW * s + tx, c[1] * fitH * s + ty, c[2] * fitW * s + tx, c[3] * fitH * s + ty]; }
    const v = V.vistas.atual(), l = [], q = new W.THREE.Vector3(), b = [1e9, 1e9, -1e9, -1e9], de = (lado, n) => { const r = V.RUAS.find(r => r.lado === lado && r.n === n); return ['r', 'i', 's'].flatMap(a => V.gaiolas.lugares(r, a).map((_, k) => V.gaiolas.lugar(r, a, k))); }, xpt = lado => V.gaiolas.lugares({lado, n: 0}, 'x').map((v, k) => v && V.gaiolas.lugar({lado, n: 0}, 'x', k)).filter(Boolean);
    if (v.tipo === 'rua') l.push(...de(v.lado, v.rua)); else if (v.tipo === 'xpt') l.push(...xpt(v.lado)); else if (v.tipo === 'pontos') l.push(...v.pontos.map(([x, z]) => ({x, z}))); else for (const lado of v.lado ? [v.lado] : ['B', 'A']) for (let n = 1; n <= 7; n++) l.push(...de(lado, n));
    for (const p of l) for (const i of [-1.06, 1.06]) for (const k of [-0.86, 0.86]) for (const y of [0, 2.9]) { q.set(p.x + i, y, p.z + k).project(V.cam); const X = (q.x + 1) / 2 * innerWidth, Y = (1 - q.y) / 2 * innerHeight; b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); } return b;
  }
  const VISTA = {home: 'geral', side: 'lado', rua: 'rua', xpt: 'xpt', route: 'pontos', som: 'pontos'};
  function camera() {                                                  // '' : no lugar certo
    const I = insets(), b = caixaAberta(), cabe = b[0] >= I.l - 3 && b[1] >= I.t - 3 && b[2] <= innerWidth - I.r + 3 && b[3] <= innerHeight - I.b + 3; if (!V) return cabe ? '' : 'não cabe: ' + b.map(Math.round);
    const v = V.vistas.atual(), quer = st.v === 'falta' ? (st.side ? 'lado' : 'ruas') : VISTA[st.v]; if (V.voando()) return 'ainda voando'; if (V.noPasseio()) return 'no passeio'; if (v.tipo !== 'planta' && (v.tipo !== quer || (st.v === 'rua' && v.rua !== st.r) || (st.side && v.lado && v.lado !== st.side))) return `está em ${v.tipo} ${v.lado || ''}${v.rua || ''}`;
    const L = V.vistas.lugar(v), c = V.vistas.guardar(), longe = Math.max(...c.p.map((n, i) => Math.abs(n - L.p[i])), ...c.a.map((n, i) => Math.abs(n - L.a[i]))); return longe > 0.02 ? 'longe do lugar: ' + longe.toFixed(2) : cabe ? '' : 'não cabe: ' + b.map(Math.round);
  }
  /** Botão tapado ou fora da tela, e texto cortado. O aviso amarelo passa por cima por uns segundos, e o que rola dentro de uma lista não conta. Os botões #tec só aparecem para quem anda pelo teclado. */
  function estragos() {
    const l = [], abertas = [...document.querySelectorAll('.dlg,.sheet')].filter(e => !e.hidden), janela = abertas.find(e => e.classList.contains('dlg')) || abertas[0], raiz = janela || document, nome = e => `${e.id || String(e.className).split(' ')[0] || e.tagName} "${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30)}"`;
    const some = e => { for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (/auto|scroll/.test(c.overflowY)) { const q = p.getBoundingClientRect(), r = e.getBoundingClientRect(); return r.bottom > q.bottom || r.top < q.top; } } return false; };
    for (const b of raiz.querySelectorAll('button, input')) {
      if (!visto(b) || b.closest('#ov, #rot, #toast, #tec:not(:focus-within)') || (!janela && b.closest('.dlg, .sheet')) || some(b) || (b.closest('.search') && innerWidth < 900 && document.body.classList.contains('pon'))) continue; const r = b.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) { l.push('fora da tela: ' + nome(b)); continue; }
      const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (!e || !(b.contains(e) || e.closest('#toast') || (b.closest('label') && b.closest('label').contains(e)))) l.push(`tapado: ${nome(b)} por ${e ? nome(e) : 'nada'}`);
    }
    for (const e of raiz.querySelectorAll('.plate, .tl b, .crumb, .where span, .sub, .ttl, .cta, .btn2, #faltaT, .tw, .tags span, .tf, .xw, .xrr, .vrc, .vrot, .ob, .tabs button')) if (visto(e) && (janela || !e.closest('.dlg, .sheet')) && e.scrollWidth > e.clientWidth + 1.5 && getComputedStyle(e).overflow !== 'visible') l.push('cortado: ' + nome(e));
    if (document.documentElement.scrollWidth > innerWidth + 1) l.push('a página rola para o lado'); return l;
  }
  /** Tudo o que se vê agora. O que está em iguais tem de ser igual nos dois mapas. */
  window.retrato = () => {
    const arm = noStage(), conta = f => S.cages.filter(f).length, fora = foraDoLugar(), quer = esperadas();
    const iguais = {onde: [st.v, st.side, st.r || st.code].filter(Boolean).join(' '), endereco: location.hash, caminho: [...document.querySelectorAll('#crumbs .crumb')].map(e => e.textContent).join(' > '), voltar: !$('#bBack').hidden, contas: [arm.length, arm.filter(c => c.side === 'B').length, arm.filter(c => c.side === 'A').length, conta(c => c.st === 'cam'), conta(c => c.st === 'ok')], selo: escrito('#expN'), faixa: escrito('#falta'), ficha: escrito('.panel.on'), janelas: [...document.querySelectorAll('.dlg,.sheet')].filter(e => !e.hidden).map(e => e.id).join()};
    let tem, erradas = 0; if (V) { const l = V.ponte.retrato(), por = new Map(arm.map(c => [c.id, c])); tem = l.filter(c => c.desenhada).map(chave).sort(); erradas = l.filter(c => { const o = por.get(c.id); return !o || o.r.join() !== c.r.join() || chave(o) !== chave(c) || !!c.fora !== fora.has(c.id); }).length; } else tem = naPlanta();
    const placas = [...(V ? W.document.querySelectorAll('.rotulos.inicio .zp') : document.querySelectorAll('.zp'))].filter(e => e.offsetWidth).map(e => `${e.querySelector('.plate').textContent} ${e.querySelector('b').textContent}`), caixas = V ? V.rotulos.caixas() : [], doDom = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth);
    iguais.placas = placas.join(' | ');                               // o nome e a conta de cada placa do início
    if (verRotas && st.v === 'home') iguais.rotas = (V ? caixas.filter(c => c.tipo === 'lista').map(c => c.id + c.txt.slice(1)) : doDom('#rot .gl').map(e => [e.dataset.lado + e.dataset.r, ...[...e.querySelectorAll('span')].map(q => q.textContent).filter(t => t !== '–')].join(' '))).sort().join(' | ');      // "Ver rotas no mapa", no início: as letras de cada rua
    else if (innerWidth > 900 && (st.v === 'falta' || (verRotas && /^(side|rua|xpt)$/.test(st.v)))) iguais.rotas = (V ? caixas.filter(c => c.tipo === 'gaiola').map(c => c.txt) : doDom('#rot .gr').map(e => e.textContent)).sort().join(' ');      // a rota de cada gaiola; no celular, as que não cabem se juntam, e cada mapa junta do jeito dele
    if (/^(home|side|rua)$/.test(st.v)) iguais.laranja = V ? V.rotulos.luzes().filter(l => /^laranja/.test(l[1])).length : document.querySelectorAll('#ov .anel').length;
    if (st.v === 'home') iguais.semUso = V ? V.cena.getObjectByName('veu').material.uniforms.quantas.value : document.querySelectorAll('#uso i:not(.sai):not([hidden])').length;
    if (st.v === 'side' || st.v === 'falta') iguais.alem = (V ? caixas.filter(c => c.tipo === 'mais').map(c => c.txt) : doDom('.ovf').map(e => e.textContent)).sort().join();      // o "+N" da sombra que passou do desenho
    return {iguais, certo: {mapa: JSON.stringify(tem) === JSON.stringify(quer) ? '' : `falta ${quer.filter(k => !tem.includes(k)).slice(0, 5)} · sobra ${tem.filter(k => !quer.includes(k)).slice(0, 5)}`, rota: erradas, camera: iguais.janelas ? '' : camera(), estragos: estragos(), erros: V ? V.erros.slice(0, 3) : []}};
  };
  /** Onde tocar, no mapa: {lado}, {lado, rua}, {id}, {xpt} ou {area}. */
  window.pontoDe = o => {
    if (V) {
      const v = new W.THREE.Vector3(), c = o.id && V.ponte.retrato().find(c => c.id === o.id), x = o.xpt && V.gaiolas.lugares({lado: o.xpt, n: 0}, 'x').map((v, k) => v && V.gaiolas.lugar({lado: o.xpt, n: 0}, 'x', k)).filter(Boolean).slice(-3)[0], r = o.lado && V.RUAS.find(r => r.lado === o.lado && r.n === (o.rua || 3)).area, a = o.area && G[o.area]; V.cam.updateMatrixWorld();
      if (c) v.set(c.x, 2.2, c.z); else if (x) v.set(x.x, 1.5, x.z); else if (a) v.set(V.X((a[0] + a[2]) / 2), 0.6, V.Z((a[1] + a[3]) / 2)); else v.set((r[0] + r[2]) / 2 + 2, 0.15, (r[1] + r[3]) / 2); v.project(V.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
    }
    const e = document.querySelector(o.id ? `#ov .hs.cage[data-id="${o.id}"]` : o.area ? `#ov [data-cons="${o.area}"]` : o.xpt ? `#ov .zone[data-zone="x${o.xpt}"]` : o.rua ? `#ov .hs.rua[data-side="${o.lado}"][data-r="${o.rua}"]` : `#ov .zone[data-zone="${o.lado}"]`), r = e.getBoundingClientRect(); return [r.left + r.width * (o.id || o.rua ? 0.5 : 0.3), r.top + r.height * (o.id || o.rua || o.xpt ? 0.5 : 0.2)];
  };
  /** A saída dada pelo painel se anima no 4D, e a câmera fica com ela: espera a gaiola ir embora da rua. */
  window.atePartir = async () => { for (let i = 0; V && i < 80 && MAPA4D.comSaida(); i++) await V.adiantar(0.5, 0.1); };
  /** Pinta o galpão de verdade, pequeno, e diz o quanto ele tem de claro e de contraste (0 a 255): um quadro preto dá zero nos dois. */
  window.claridade = async () => {
    const cv = V.ren.domElement, c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}); c.width = 96; c.height = 54; const antes = V.ren.getPixelRatio(); V.ren.setPixelRatio(0.25); V.quadros++; await pintar(() => V.adiantar(0.034, 0.034)); g.drawImage(cv, 0, 0, 96, 54); V.ren.setPixelRatio(antes);
    const d = g.getImageData(0, 0, 96, 54).data, l = []; for (let i = 0; i < d.length; i += 4) l.push((d[i] + d[i + 1] + d[i + 2]) / 3); const m = l.reduce((a, b) => a + b, 0) / l.length; return {claro: Math.round(m), contraste: Math.round(Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length)), escuros: +(l.filter(v => v < 6).length / l.length).toFixed(2)};
  };
}

/** Abre o painel num dos mapas e devolve o que se faz nele. */
async function abrirPainel(d, aceitar, nome, mapa, aparelho, nitida) {      // nitida: pinta a página ponto por ponto, para conferir cores na foto da tela
  const pg = await d.abrir(nome, aparelho, 'about:blank', Object.assign({}, TELAS[aparelho], nitida && {deviceScaleFactor: 1})), em4D = mapa === '4d', dedo = aparelho === 'celular'; aceitar.set(pg, DO_SOFTWARE); pg.setDefaultTimeout(30000); await pg.goto(`${d.PAINEL}&painel&mapa=${mapa}&rapido&semao`);
  chk(`${nome}: o mapa abriu`, await esperar(pg, em4D ? () => MAPA4D.vivo() : () => figurasProntas && document.body.classList.contains('ready'), null, 90000), await pg.evaluate(() => MAPA4D.motivo)); await pg.evaluate(naPagina, em4D);
  return {
    pg, em4D, nome, dedo, ver: (f, x) => pg.evaluate(f, x), clica: s => (dedo ? pg.tap(s) : pg.click(s)),
    /** Toca num lugar do mapa, com o mouse ou com o dedo. */
    async toca(o) { const p = await pg.evaluate(o => pontoDe(o), o); if (dedo) await pg.touchscreen.tap(...p); else await pg.mouse.click(...p); },
    /** O painel já sabe de tudo o que está na planilha, e não está gravando nada. */
    emDia: () => esperar(pg, seq => S.seq >= seq && !gravando, d.planilha('estado').seq, 30000),
    async retrato(mais = 0) { await pg.evaluate(m => assentar(m), mais); return pg.evaluate(() => retrato()); },
  };
}
/** O que tem de estar certo em qualquer passo, em qualquer mapa. */
function conferir(nome, r, d) {
  const l = d.planilha('estado').cages.filter(c => c.area !== 'n'), n = f => l.filter(f).length, planilha = [n(c => c.st === 'arm'), n(c => c.st === 'arm' && c.side === 'B'), n(c => c.st === 'arm' && c.side === 'A'), n(c => c.st === 'cam'), n(c => c.st === 'ok')];
  chk(`${nome}: o painel conta o que a planilha guarda`, igual(r.iguais.contas, planilha), {painel: r.iguais.contas, planilha}); chk(`${nome}: cada gaiola desenhada no lugar dela, e nenhuma a mais`, !r.certo.mapa && !r.certo.rota, r.certo);
  chk(`${nome}: a câmera está no lugar aberto, inteiro na parte livre da tela`, !r.certo.camera, [r.iguais.onde, r.certo.camera]); chk(`${nome}: nenhum botão tapado ou fora da tela, nenhum texto cortado`, !r.certo.estragos.length, r.certo.estragos); chk(`${nome}: nenhum erro no galpão`, !r.certo.erros.length, r.certo.erros);
}

// ================= o dia =================
/** Os passos de um dia, iguais nos dois mapas. Devolve o que se viu em cada um: [[passo, retrato]…]. */
async function umDia(mapa, aparelho) {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D}), quem = `${aparelho} · ${NOME[mapa]}`, visto = []; try {
    const p = await abrirPainel(d, aceitar, quem, mapa, aparelho), {pg, ver, clica, toca, em4D} = p, co = await d.abrir('coletor', 'coletor', d.COLETOR); chk(`${quem}: o coletor conectou`, await conectado(co, 20000));
    /** Um passo: faz, espera a planilha e a tela, e confere. certo: o que mais se quer ver neste passo. */
    const passo = async (nome, f, certo, mais) => {
      await f(); await p.emDia(); const r = await p.retrato(mais); visto.push([nome, r.iguais]); conferir(`${quem} · ${nome}`, r, d); if (certo) { const c = await certo(r.iguais); chk(`${quem} · ${nome}`, c === true, c === true ? 0 : [c, r.iguais.onde, r.iguais.janelas]); } return r.iguais;
    };
    const abre = v => () => ver(v => { go(v); }, v), id = (rota, area) => d.planilha('estado').cages.filter(c => c.st === 'arm' && c.r[0] === rota && (!area || c.area === area))[0].id, poe = (de, rotas, zona) => rotas.forEach((x, i) => d.noStage(de + i, x, zona)), sai = (...n) => { for (const k of n) d.outro('saida', {gaiola: QRG(k), expedicao: EXPED}); };
    const onde = v => r => r.onde === v || `esperava ${v}`, aviso = t => esperar(pg, t => $('#toast').classList.contains('on') && $('#tmsg').textContent.includes(t), t, 15000);

    // ---------- a manhã: o mapa vazio e o stage ----------
    await passo('o dia vazio', async () => {}, r => r.placas === 'Lado B 0 | Lado A 0 | XPT B 0 | XPT A 0' && !r.ficha && !r.selo || r.placas);
    await passo('stage no coletor: a segunda da mesma rota vai para a sombra', async () => { await stage(co, 1, 'VS1', rua('B', 3)); await naTela(co, 'ok', 'VS1', 15000); await stage(co, 2, 'VS1', rua('B', 3)); await filaVazia(co); }, () => igual(d.planilha('estado').cages.map(c => c.area), ['r', 's']) || d.planilha('estado').cages);
    await passo('os outros coletores enchem uma rua: fileira, ilhota e sombra', async () => { poe(10, serie('VW', 1, 27), rua('B', 5)); poe(40, serie('VC', 1, 14), rua('A', 1)); poe(60, ['VK1', 'VK2', 'VK3', 'VK1'], rua('A', 3)); poe(70, ['VS2', 'VS3', 'VS4'], rua('B', 3)); }, r => igual(d.planilha('estado').cages.filter(c => c.rua === 5).reduce((n, c) => Object.assign(n, {[c.area]: (n[c.area] || 0) + 1}), {}), {r: 18, i: 5, s: 4}) && r.placas.startsWith('Lado B 32 | Lado A 18') || r.placas, 6);
    await passo('Ver rotas no mapa', () => clica('#bRotas'), r => r.rotas.includes('B5 VW') && r.rotas.includes('A1 VC') || r.rotas); await passo('Esconder rotas: o mapa volta limpo', () => clica('#bRotas'), () => esperar(pg, em4D ? () => !V.rotulos.caixas().length : () => !document.querySelector('#rot .gr, #rot .gl'), null, 10000));
    if (em4D) { const q = await ver(() => claridade()); chk(`${quem} · a visão geral não está preta`, q.claro > 40 && q.contraste > 20, q); }

    // ---------- andar pelo mapa ----------
    await passo('tocar no Lado B', () => toca({lado: 'B'}), onde('side B')); await passo('a rua na lista', () => clica('.rr[data-r="3"]'), r => r.onde === 'rua B 3' && /5 gaiolas · 4 rotas/.test(r.ficha) || r.ficha);
    await passo('tocar numa gaiola do mapa', async () => { await toca({id: id('VS1', 'r')}); }, onde('route VS1')); await passo('Ver sombra', () => clica('[data-act="som"]'), onde('som VS1'));
    await passo('Voltar, da sombra para a rota', () => clica('#bBack'), onde('route VS1')); await passo('Voltar, da rota para a rua', () => clica('#bBack'), onde('rua B 3')); await passo('Esc, da rua para o lado', () => pg.keyboard.press('Escape'), onde('side B')); await passo('Esc, do lado para o início', () => pg.keyboard.press('Escape'), onde('home'));
    await passo('tocar no XPT', () => toca({xpt: 'B'}), r => r.onde === 'xpt B' && /0 gaiolas · 28 vagas livres/.test(r.ficha) || r.ficha); await passo('Voltar, do XPT para o início', () => clica('#bBack'), onde('home'));
    if (em4D || !p.dedo) { await passo('tocar na Área BIG', () => toca({area: 'big'}), r => r.janelas === 'cons'); await passo('fechar o aviso da BIG', () => clica('#cons [data-close]'), r => !r.janelas); await passo('tocar em Tintas e pneus', () => toca({area: 'tint'}), r => r.janelas === 'cons'); await passo('Esc fecha o aviso, e o mapa fica no lugar', () => pg.keyboard.press('Escape'), r => !r.janelas && r.onde === 'home' || r.onde); }      // na planta do celular, a esquerda do galpão fica fora da tela

    // ---------- o painel também stageia: a rua cheia, o alerta e a gaiola fora do lugar ----------
    const stagear = async rota => { await clica('[data-mais]'); await clica('[data-stage="r"]'); await pg.waitForFunction(() => document.activeElement.id === 's2q'); await pg.fill('#s2q', rota); await pg.press('#s2q', 'Enter'); };
    await passo('a rua 3, para stagear', abre({v: 'rua', side: 'B', r: 3}), onde('rua B 3')); await passo('Stagear nesta rua, pelo ⋯', async () => { await stagear('VS8'); await esperar(pg, () => S.cages.some(c => c.r[0] === 'VS8' && c.id > 0) && !gravando, null, 20000); }, r => /6 gaiolas · 5 rotas/.test(r.ficha) || r.ficha);
    await passo('letra de outra rua: o alerta pergunta antes', async () => { await stagear('VC20'); await esperar(pg, () => !$('#alerta').hidden, null, 20000); }, r => r.janelas === 'alerta' && r.contas[0] === 51 || r.contas);
    await passo('Stagear mesmo assim: fica em laranja', async () => { await esperar(pg, () => Date.now() - alertaDesde > 450); await clica('#alB [data-sim]'); await esperar(pg, () => S.cages.some(c => c.r[0] === 'VC20' && c.id > 0) && !gravando, null, 20000); }, r => r.laranja === 1 || r.laranja, 6);
    await passo('a laranja no lado', () => clica('#bBack'), r => r.laranja === 1 || r.laranja); await passo('a laranja no início', () => pg.keyboard.press('Escape'), r => r.laranja === 1 || r.laranja);
    await passo('a sombra que passou do desenho: o "+N"', async () => { poe(80, Array(7).fill('VK2'), rua('A', 3)); await p.emDia(); await abre({v: 'side', side: 'A'})(); }, r => /^\+\d$/.test(r.alem) || r.alem, 6);

    // ---------- achar uma gaiola ----------
    await passo('a busca, com a lista aberta', async () => { await abre({v: 'home'})(); await clica('#q'); await pg.keyboard.type('VK'); }, async () => (await ver(() => [...document.querySelectorAll('#sug button b')].map(b => b.textContent).join())) === 'VK1,VK2,VK3'); await passo('Enter abre a primeira', () => pg.press('#q', 'Enter'), onde('route VK1'));
    await passo('uma rota que não existe não leva a lugar nenhum', async () => { await ver(() => { go({v: 'home'}); q.focus(); }); await pg.keyboard.type('ZZ9'); await pg.keyboard.press('Enter'); await pg.keyboard.press('Escape'); }, onde('home')); await ver(() => { q.value = ''; q.blur(); });
    await passo('Ver tudo', () => clica('#bTudo'), r => r.janelas === 'tudo' && r.endereco === '#ver-tudo' || r.endereco); await passo('uma rota do Ver tudo', () => clica('#tudo .tile[data-code="VS1"]'), r => r.onde === 'route VS1' && !r.janelas || r.janelas);

    // ---------- a saída ----------
    await passo('a rua 3 aberta, antes da saída', abre({v: 'rua', side: 'B', r: 3}), onde('rua B 3'));
    await passo('saída no coletor, com a rua aberta', async () => {
      await co.click('[data-mode=saida]'); await bipe(co, QRG(1)); await naTela(co, 'scan', '', 15000); await bipe(co, EXPED); await filaVazia(co); await p.emDia(); if (!em4D) { sai(40); return; }
      const anda = await esperar(pg, () => V.diretor.andando() === 1 && V.diretor.naRua().join() === 'B3', null, 20000); await ver(() => V.adiantar(5, 0.1)); const leva = await ver(() => V.rotulos.caixas().filter(c => c.tipo === 'andando').map(c => c.txt).join());
      chk(`${quem} · na rua aberta, alguém bipa e a gaiola sai andando, só com a rota escrita`, anda && leva === 'VS1', [anda, leva]); sai(40); await p.emDia(); chk(`${quem} · a saída de outra rua não anima`, await ver(() => V.diretor.naRua().join() === 'B3' && V.diretor.andando() === 1), await ver(() => [V.diretor.naRua(), V.diretor.andando()]));
      await ver(async () => { for (let i = 0; i < 90 && V.diretor.andando(); i++) await V.adiantar(1, 0.25); }); chk(`${quem} · ela chega à expedição e some`, await ver(() => !V.diretor.andando()));
    }, r => /1 expedida/.test(r.ficha) || r.ficha);
    await passo('Saiu para a vaga, pelo painel', async () => { await p.emDia(); await clica('.panel .tl[data-code="VS2"]'); await ver(() => assentar()); await clica('[data-act="baixa"]'); await aviso('VS2 a caminho'); if (em4D) chk(`${quem} · a saída dada no painel se anima`, await ver(() => MAPA4D.comSaida() && V.diretor.andando() === 1)); await ver(() => atePartir()); }, r => r.onde === 'rua B 3' && r.selo === '3' || [r.onde, r.selo]); await passo('Desfazer a saída', async () => { await clica('#tact'); await aviso('Desfeito'); }, r => r.selo === '2' || r.selo);
    sai(10, 11, 12, 41, 42, 60, 70); const cheg = [[10, 3], [41, 20], [42, 20]];

    // ---------- a expedição e as vagas ----------
    await passo('Expedição', async () => { await p.emDia(); await clica('#bExp'); }, r => r.janelas === 'exped' && r.selo === '9' || r.selo); await passo('Ver no mapa: só o que falta expedir', () => clica('#exped [data-mapa]'), r => r.onde === 'falta' && r.faixa.startsWith(`Faltam ${r.contas[0]} gaiolas para expedir Lado B ${r.contas[1]} Lado A ${r.contas[2]}`) || r.faixa);
    await passo('Ver no mapa: o Lado A', () => clica('#falta [data-lado="A"]'), onde('falta A')); await passo('uma saída tira a gaiola dali na hora', async () => { sai(43); }, r => r.faixa.startsWith(`Faltam ${r.contas[0]} `) || r.faixa); await passo('Voltar, para os dois lados', () => clica('#bBack'), onde('falta')); await passo('Voltar, para a Expedição', () => clica('#bBack'), r => r.janelas === 'exped' && r.onde === 'home' || r.janelas);
    await passo('Chegou: o corredor e a vaga', async () => { await clica(`#expB [data-chegou="${d.daGaiola(40).id}"]`); await clica('#chegB [data-corredor="1"]'); await clica('#chegB [data-vaga="20"]'); }, r => r.janelas.includes('cheg')); await passo('Confirmar a chegada', async () => { await clica('#chegB [data-confirmar]'); await aviso('chegou na vaga 20'); }, () => d.daGaiola(40).vg === 20 && d.daGaiola(40).st === 'ok' || d.daGaiola(40));
    await passo('Desfazer a chegada', async () => { await ver(() => { $('#tact').click(); }); await aviso('Desfeito'); }, () => d.daGaiola(40).st === 'cam' || d.daGaiola(40)); await passo('fechar a Expedição', () => clica('#exped .xb'), r => !r.janelas);
    await passo('chegada no coletor, com a vaga', async () => { await co.click('[data-mode=chegada]'); await esperar(co, g => EST.cages.some(c => c.g === g && c.st === 'cam'), nomeG(1), 20000); await bipe(co, QRG(1)); await naTela(co, 'corredor', '', 15000); await tocar(co, '[data-corredor="2"]'); await tocar(co, '#body [data-vaga="47"]'); await naTela(co, 'ok', 'VS1', 15000); await filaVazia(co); }, () => d.daGaiola(1).vg === 47 || d.daGaiola(1));
    for (const [n, v] of cheg) d.outro('chegada', {gaiola: QRG(n), vaga: v}); await passo('Vagas: cada uma com a rota que chegou', async () => { await p.emDia(); await clica('#bVag'); }, async r => { const l = await ver(() => [...document.querySelectorAll('#vagB .vc:not(.livre)')].map(e => e.querySelector('b').textContent + ' ' + [...e.querySelectorAll('.vrc')].map(q => q.textContent).join('+'))); return r.janelas === 'vagas' && igual(l, ['3 VW1', '20 VC2+VC3', '47 VS1']) || l; }); await passo('Esc fecha as Vagas', () => pg.keyboard.press('Escape'), r => !r.janelas);

    // ---------- rua fora de uso ----------
    const uso = async () => { await clica('[data-mais]'); await clica('[data-uso]'); }; await passo('a rua 1 do Lado A', abre({v: 'rua', side: 'A', r: 1}), onde('rua A 1')); await passo('rua fora de uso', uso, r => /fora de uso/.test(r.ficha)); await passo('ela fica sombreada no início, com as mesmas contas', abre({v: 'home'}), r => r.semUso === 2 || r.semUso);
    await passo('de volta ao uso', async () => { await abre({v: 'rua', side: 'A', r: 1})(); await ver(() => assentar()); await uso(); await pg.keyboard.press('Escape'); await abre({v: 'home'})(); }, r => r.semUso === 0 || r.semUso, 1);

    // ---------- só no 4D: a planta de cima, o passeio e o modo standby ----------
    if (em4D) {
      const lugar = () => ver(() => { const g = V.vistas.guardar(); return [...g.p, ...g.a]; }), longe = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))), barras = () => ver(() => ['.bar', '.zoom', '#search'].map(s => (getComputedStyle($(s)).visibility === 'hidden' ? 0 : 1)).join('')), vista = async v => { await clica('#zVer'); await clica(`#vst [data-vista="${v}"]`); await ver(() => assentar()); };
      await ver(() => { go({v: 'side', side: 'B'}); }); await ver(() => assentar()); await vista('planta'); chk(`${quem} · Planta de cima: o galpão inteiro, com o lado ainda aberto`, await ver(() => V.vistas.atual().tipo === 'planta' && st.v === 'side')); await clica('#zFit'); await ver(() => assentar()); const daqui = await lugar();
      await clica('#zVer'); await clica('#vst [data-vista="passeio"]'); chk(`${quem} · Passeio: as barras somem, e fica o Sair`, await esperar(pg, () => !sair4d.hidden && getComputedStyle($('.bar')).visibility === 'hidden', null, 20000)); await ver(() => V.adiantar(6, 0.1)); const la = await ver(() => claridade()); chk(`${quem} · o passeio entra no galpão, e a tela não fica preta`, longe(await lugar(), daqui) > 5 && la.claro > 30 && la.contraste > 15 && la.escuros < 0.6, la);
      await ver(() => mostrarSair()); await clica('#sair4d button'); await esperar(pg, () => sair4d.hidden && getComputedStyle($('.bar')).visibility === 'visible', null, 20000); await ver(() => assentar()); chk(`${quem} · Sair: tudo de volta, no ponto exato`, longe(await lugar(), daqui) < 0.02 && await barras() === '111' && await ver(() => st.v) === 'side', [await barras(), longe(await lugar(), daqui)]);
      await ver(() => { document.activeElement.blur(); V.fluidez.semToque(600001); }); await ver(() => V.adiantar(3, 0.1)); const dorme = await ver(() => V.descansando()); poe(95, ['VF1'], rua('B', 1)); await p.emDia(); await ver(() => V.adiantar(3, 0.1)); const noite = await ver(() => claridade()); chk(`${quem} · dez minutos sem tocar: o modo standby; um bip entra e não acorda a tela, que não fica preta`, dorme && await ver(() => V.descansando() && V.ponte.retrato().some(c => c.r[0] === 'VF1')) && noite.claro > 30 && noite.contraste > 15, [dorme, noite]);
      if (p.dedo) await pg.touchscreen.tap(200, 300); else { await pg.mouse.move(700, 500); await pg.mouse.move(740, 530); } await esperar(pg, () => !V.descansando(), null, 20000); await ver(() => assentar()); chk(`${quem} · mexeu: volta ao ponto exato, com as barras, sem abrir nada`, longe(await lugar(), daqui) < 0.02 && await barras() === '111' && await ver(() => st.v) === 'side', [await barras(), longe(await lugar(), daqui), await ver(() => st.v)]); if (!p.dedo) await pg.mouse.move(960, 1078);
    } else poe(95, ['VF1'], rua('B', 1));
    await passo('depois das vistas, o mesmo dia', abre({v: 'home'}), onde('home'), 6);

    // ---------- a rede cai e volta ----------
    aceitar.set(pg, SEM_REDE); await pg.context().setOffline(true); chk(`${quem} · sem rede: o selo avisa`, await esperar(pg, () => $('#liveT').textContent === 'Reconectando…', null, 30000), await ver(() => $('#liveT').textContent)); poe(96, ['VF2', 'VF3'], rua('B', 1)); const antes = await p.retrato(); chk(`${quem} · sem rede: o mapa continua ali, com o que já sabia`, !antes.certo.mapa && !antes.certo.rota && !antes.certo.estragos.length && antes.iguais.contas[0] === d.planilha('estado').cages.filter(c => c.st === 'arm').length - 2, antes.certo);
    await passo('a rede voltou: o que entrou nesse tempo aparece', async () => { await pg.context().setOffline(false); await ver(() => agendar(0)); await esperar(pg, () => $('#liveT').textContent.startsWith('Ao vivo'), null, 30000); }, onde('home'), 6); aceitar.set(pg, DO_SOFTWARE);

    // ---------- o novo dia ----------
    await passo('Conectar', () => clica('#bLive'), r => r.janelas === 'con'); await passo('Começar novo dia pergunta antes', () => clica('#con [data-dia="pedir"]'), r => r.janelas === 'con' && r.contas[0] > 0 || r.contas);
    await passo('Sim: o mapa volta ao começo', async () => { await clica('#con [data-dia="sim"]'); await esperar(pg, () => !S.cages.length && $('#con').hidden, null, 30000); }, r => r.onde === 'home' && r.placas === 'Lado B 0 | Lado A 0 | XPT B 0 | XPT A 0' && !r.janelas && !r.selo || r.placas, 2); chk(`${quem} · o coletor também recomeça`, await esperar(co, () => M.view === 'scan' && !HIST.length && !FILA.length, null, 20000));
    if (em4D) chk(`${quem} · o galpão volta com as gaiolas do cenário, sem rota nenhuma`, igual(await ver(() => [V.gaiolas.lista.filter(g => g && g.rua && !g.rota).length === cenario, V.gaiolas.lista.filter(g => g && g.rota).length, V.diretor.naRua().length]), [true, 0, 0]), await ver(() => [cenario, V.gaiolas.lista.filter(g => g && g.rua && !g.rota).length, V.gaiolas.lista.filter(g => g && g.rota).length, V.diretor.naRua()]));
  } catch (e) { falhas++; console.log('FALHA', quem, 'parou depois de', visto.length ? visto[visto.length - 1][0] : 'abrir', '·', e.stack.split('\n').slice(0, 4).join(' | ')); }
  chk(`${quem}: console limpo`, !sujeira.length, sujeira.slice(0, 5)); await d.fechar(); return visto;
}
/** Os dois dias lado a lado. */
async function doisMapas(aparelho) {
  const [planta, galpao] = await Promise.all([umDia('2d', aparelho), umDia('4d', aparelho)]), la = new Map(galpao); let iguais = 0;
  for (const [nome, a] of planta) { const b = la.get(nome); if (!b) continue; const mudou = Object.keys(a).filter(k => !igual(a[k], b[k])); if (!mudou.length) iguais++; chk(`${aparelho} · ${nome}: a planta e o 4D mostram o mesmo`, !mudou.length, mudou.map(k => ({[k]: [a[k], b[k]]}))); }
  chk(`${aparelho}: o dia inteiro foi comparado`, iguais >= 50, [iguais, planta.length, galpao.length]); return iguais;
}

// ================= dois computadores e um coletor, na mesma planilha =================
async function dois() {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D}), P = await abrirPainel(d, aceitar, 'dois · planta', '2d', 'computador'), Q = await abrirPainel(d, aceitar, 'dois · 4D', '4d', 'computador'), co = await d.abrir('coletor', 'coletor', d.COLETOR); await conectado(co, 20000);
  /** Faz num lugar e olha nos dois: os mesmos números, as mesmas gaiolas, a mesma ficha. */
  const junto = async (nome, f, mais) => { await f(); const l = []; for (const p of [P, Q]) { await p.emDia(); l.push(await p.retrato(mais)); } l.forEach((r, i) => conferir(`dois · ${nome} · ${['planta', '4D'][i]}`, r, d)); const mudou = Object.keys(l[0].iguais).filter(k => !igual(l[0].iguais[k], l[1].iguais[k])); chk(`dois · ${nome}: os dois computadores mostram o mesmo`, !mudou.length, mudou.map(k => ({[k]: [l[0].iguais[k], l[1].iguais[k]]}))); return l[1].iguais; };
  const nosDois = v => Promise.all([P, Q].map(p => p.ver(v => { go(v); }, v))), aviso = (p, t) => esperar(p.pg, t => $('#toast').classList.contains('on') && $('#tmsg').textContent.includes(t), t, 20000), stagear = async (p, rota) => { await p.clica('[data-mais]'); await p.clica('[data-stage="r"]'); await p.pg.waitForFunction(() => document.activeElement.id === 's2q'); await p.pg.fill('#s2q', rota); await p.pg.press('#s2q', 'Enter'); };
  await junto('o coletor stageia', async () => { await stage(co, 1, 'VS1', rua('B', 3)); await naTela(co, 'ok', 'VS1', 15000); await stage(co, 2, 'VS2', rua('B', 3)); await filaVazia(co); }, 6); for (const p of [P, Q]) chk(`${p.nome}: o selo diz quantos computadores estão abertos`, await esperar(p.pg, () => { agendar(0); return $('#liveT').textContent === 'Ao vivo · 2 computadores conectados'; }, null, 20000), await p.ver(() => $('#liveT').textContent));
  await junto('a rua aberta nos dois', () => nosDois({v: 'rua', side: 'B', r: 3})); await junto('stage no computador da planta', async () => { await stagear(P, 'VS3'); await aviso(P, 'VS3 → Rua 3'); }, 6); await junto('stage no computador do 4D', async () => { await stagear(Q, 'VS4'); await aviso(Q, 'VS4 → Rua 3'); }, 6);
  await junto('saída no computador do 4D', async () => { await Q.clica('.panel .tl[data-code="VS2"]'); await Q.ver(() => assentar()); await Q.clica('[data-act="baixa"]'); await aviso(Q, 'VS2 a caminho'); await aviso(P, 'VS2 a caminho'); await Q.ver(() => atePartir()); }); await junto('a mesma saída, desfeita no computador da planta: a gaiola volta nos dois', async () => { await P.ver(() => { desfazerAoVivo(S.ev.filter(e => e.tipo === 'saida').pop().seq); }); await aviso(P, 'Desfeito'); });
  await junto('saída e chegada no coletor', async () => { await co.click('[data-mode=saida]'); await bipe(co, QRG(2)); await naTela(co, 'scan', '', 15000); await bipe(co, EXPED); await filaVazia(co); await co.click('[data-mode=chegada]'); await esperar(co, g => EST.cages.some(c => c.g === g && c.st === 'cam'), nomeG(2), 20000); await bipe(co, QRG(2)); await naTela(co, 'corredor', '', 15000); await tocar(co, '[data-corredor="0"]'); await tocar(co, '#body [data-vaga="7"]'); await naTela(co, 'ok', 'VS2', 15000); await filaVazia(co); }); await junto('as Vagas, nos dois', async () => { for (const p of [P, Q]) await p.clica('#bVag'); });
  chk('dois · a vaga 7 com a VS2, nos dois', (await Promise.all([P, Q].map(p => p.ver(() => document.querySelector('#vagB .vc:not(.livre)').innerText.replace(/\s+/g, ' '))))).every(t => t.startsWith('7 VS2')), null); for (const p of [P, Q]) await p.clica('#vagas .xb');
  const r = await junto('novo dia, começado no computador do 4D com a rua ainda aberta', async () => { await Q.clica('#bLive'); await Q.clica('#con [data-dia="pedir"]'); await Q.clica('#con [data-dia="sim"]'); for (const p of [P, Q]) await esperar(p.pg, () => !S.cages.length && st.v === 'home', null, 30000); }, 2); chk('dois · os dois no começo', r.onde === 'home' && r.contas.every(n => n === 0) && !r.janelas, r); chk('dois · e o coletor também', await esperar(co, () => M.view === 'scan' && !HIST.length, null, 20000));
  chk('dois: console limpo', !sujeira.length, sujeira.slice(0, 5)); await d.fechar();
}

// ================= o que ficou escondido =================
/** O que atrapalha quem olha, medido na tela: quanto de cada caixa (0 a 100) está atrás das outras. */
async function defeitos() {
  for (const aparelho of ['computador', 'celular']) {
    const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D}), p = await abrirPainel(d, aceitar, `defeitos · ${aparelho}`, '4d', aparelho, true), {ver, pg} = p, poe = (de, rotas, zona) => rotas.forEach((x, i) => d.noStage(de + i, x, zona)), id = r => d.planilha('estado').cages.find(c => c.r[0] === r && c.st === 'arm').id;
    await ver(() => {
      const caixa = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }; window.atras = (b, l) => { let s = 0; for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) { const x = b[0] + (i + 0.5) / 12 * (b[2] - b[0]), y = b[1] + (k + 0.5) / 12 * (b[3] - b[1]); if (l.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3])) s++; } return Math.round(s / 1.44); };
      window.placas = () => [...W.document.querySelectorAll('.rotulos.inicio .zp .plate, .rotulos.inicio .zp small')].filter(e => e.offsetWidth && getComputedStyle(e).opacity !== '0').map(caixa); window.botoes = () => [...document.querySelectorAll('.zoom > button')].filter(e => e.offsetWidth).map(caixa); window.escrita = c => [c.x - c.w / 2, c.y - c.h / 2, c.x + c.w / 2, c.y + c.h / 2];
      window.noChao = (x0, z0, x1, z1, alto = 0) => { const v = new W.THREE.Vector3(), b = [1e9, 1e9, -1e9, -1e9]; V.cam.updateMatrixWorld(); for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, alto]) { v.set(x, y, z).project(V.cam); const X = (v.x + 1) / 2 * innerWidth, Y = (1 - v.y) / 2 * innerHeight; b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); } return b; };
      window.daGaiola = id => { const c = V.ponte.retrato().find(c => c.id === id); return noChao(c.x - 1.06, c.z - 0.86, c.x + 1.06, c.z + 0.86, 2.9); };
    });
    /** Quanto de uma caixa da tela (0 a 100) tem esta cor, na foto do que a pessoa vê: não importa quem pintou, nem o que está por cima de quem. */
    const cor = async (b, [r, g, a], perto = 40) => {
      const clip = {x: Math.max(0, b[0]), y: Math.max(0, b[1]), width: Math.max(4, b[2] - b[0]), height: Math.max(4, b[3] - b[1])}, foto = (await pg.screenshot({clip, animations: 'disabled'})).toString('base64');
      return ver(async ([foto, r, g, a, perto]) => { const i = new Image(); i.src = 'data:image/png;base64,' + foto; await i.decode(); const c = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); c.canvas.width = i.width; c.canvas.height = i.height; c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - r) < perto && Math.abs(d[k + 1] - g) < perto && Math.abs(d[k + 2] - a) < perto) n++; return Math.round(n / (d.length / 4) * 100); }, [foto, r, g, a, perto]);
    }, AMARELO = [255, 230, 0], LARANJA = [255, 122, 0];
    const nome = `${aparelho} · 4D`; poe(1, ['VU1', 'VU2', 'VU3', 'VU4'], rua('B', 4)); poe(20, ['VC1'], rua('A', 1)); await p.emDia(); await p.retrato(6); d.noStage(5, 'VU5', rua('B', 4)); await p.emDia(); await p.retrato();
    const nova = await ver(() => { const c = V.rotulos.caixas().find(c => c.estilo === 'novo'); return c ? escrita(c) : null; }); let n = nova ? await cor(nova, AMARELO) : 'sem rótulo'; chk(`${nome} · no início, dá para ler a rota da gaiola que acabou de entrar`, n >= 35, n);      // n: quanto do rótulo está mesmo amarelo na tela. Atrás da placa do lado, quase nada
    d.noStage(6, 'VC30', rua('B', 4)); await p.emDia(); await p.retrato(6.5); { const b = await ver(id => daGaiola(id), id('VC30')), placa = await ver(b => atras(b, placas()), b); n = {placa, laranja: await cor(b.map((v, i) => v + (i < 2 ? -6 : 6)), LARANJA)}; } chk(`${nome} · no início, dá para ver a gaiola fora do lugar`, n.placa < 60 || n.laranja >= 5, n);      // ou a placa não a cobre, ou há laranja em volta dela por cima da placa (o galpão não está pintado aqui)
    poe(10, ['VD1', 'VD2', 'VD3', 'VD4'], rua('B', 6)); await p.emDia(); await p.retrato(6.5); await ver(() => { trocarRotas(); }); await p.retrato(); poe(14, ['VD5'], rua('B', 6)); await p.emDia(); await p.retrato(); n = await ver(() => { const l = V.rotulos.caixas(), a = l.filter(c => c.tipo === 'lista'), b = l.filter(c => c.tipo !== 'lista'); return Math.max(0, ...a.map(c => atras(escrita(c), b.map(escrita)))); }); chk(`${nome} · com as rotas à vista, a gaiola nova não cobre a linha da rua`, n < 8, n); await ver(() => { trocarRotas(); });
    for (const lado of ['B', 'A']) { await ver(lado => { go({v: 'xpt', side: lado}); }, lado); await p.retrato(); n = await ver(lado => { const h = G.xpt[lado].head, x = V.X((h[0] + h[2]) / 2), z = V.Z((h[1] + h[3]) / 2), v = new W.THREE.Vector3(), r = panel.getBoundingClientRect(), l = [...botoes(), [r.left, r.top, r.right, r.bottom]]; let s = 0; for (let i = 0; i < 30; i++) for (let k = 0; k < 10; k++) { v.set(x - 1.6 + i / 29 * 3.2, 0, z - 0.55 + k / 9 * 1.1).project(V.cam); const X = (v.x + 1) / 2 * innerWidth, Y = (1 - v.y) / 2 * innerHeight; if (X < 0 || Y < 0 || X > innerWidth || Y > innerHeight || l.some(q => X > q[0] && X < q[2] && Y > q[1] && Y < q[3])) s++; } return Math.round(s / 3); }, lado); chk(`${nome} · no XPT do Lado ${lado}, dá para ler a placa dele`, n < 5, n); }      // n: quanto da palavra, no chão, está atrás de um botão ou fora da tela
    poe(30, Array(5).fill('VW1'), rua('B', 5)); await p.emDia(); await ver(() => { go({v: 'rua', side: 'B', r: 5}); }); await p.retrato(6); n = await ver(() => S.cages.filter(c => c.r[0] === 'VW1' && c.area === 's').map(c => atras(daGaiola(c.id), botoes()))); chk(`${nome} · na rua aberta, a sombra dela não fica atrás dos botões de zoom`, n.length === 4 && n.every(v => v < 35), n);
    if (aparelho === 'computador') {
      const g = await ver(id => { const c = V.ponte.retrato().find(c => c.id === id), v = new W.THREE.Vector3(c.x, 2.2, c.z).project(V.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, id('VW1')); await p.pg.mouse.move(g[0] - 80, g[1] + 120); await p.pg.mouse.move(...g, {steps: 4}); await p.retrato(); n = await ver(id => V.rotulos.luzes().some(l => l[0] === id), id('VW1')); chk(`${nome} · com a rua aberta, o mouse em cima de uma gaiola acende essa gaiola, como na planta`, n, await ver(() => V.rotulos.luzes()));
      await ver(() => { go({v: 'home'}); document.activeElement.blur(); }); await p.retrato(); const passou = []; for (let i = 0; i < 40 && !/Lado B/.test(passou.join()); i++) { await p.pg.keyboard.press('Tab'); passou.push(await ver(() => { let e = document.activeElement; if (e.tagName === 'IFRAME') e = W.document.activeElement; return e.tagName === 'BODY' ? '' : e.getAttribute('aria-label') || e.innerText.trim().slice(0, 30); })); }
      await p.pg.keyboard.press('Enter'); chk(`${nome} · só com o teclado, dá para abrir um lado, como na planta`, await esperar(p.pg, () => st.v === 'side' && st.side === 'B', null, 4000), passou);
      const espremido = []; for (const width of [1366, 1280, 1200, 1120, 1101, 1024]) { await p.pg.setViewportSize({width, height: 720}); await ver(() => { selId = 0; go({v: 'som', code: 'VW1'}); PCS = 2; setLive(true); }); n = await ver(() => { const c = $('#crumbs'), l = [...c.querySelectorAll('.crumb')].filter(e => e.offsetWidth); return Math.max(...l.map(e => e.scrollWidth - e.clientWidth), Math.round(l[l.length - 1].getBoundingClientRect().right - c.getBoundingClientRect().right)); }); if (n > 3) espremido.push([width, n]); } chk(`${nome} · o caminho no alto (lado, rua, rota, sombra) cabe inteiro, sem espremer o texto`, !espremido.length, espremido);
    }
    chk(`${nome}: console limpo`, !sujeira.length, sujeira.slice(0, 5)); await d.fechar();
  }
}

(async () => {
  const PARTES = {computador: () => doisMapas('computador'), celular: () => doisMapas('celular'), dois, defeitos}, tempos = [];
  for (const [nome, f] of Object.entries(PARTES)) if (faz(nome)) { const t = Date.now(), n = await f(); tempos.push(`${nome} ${Math.round((Date.now() - t) / 1000)} s${n ? ` (${n} passos iguais nos dois mapas)` : ''}`); }
  console.log('  ' + tempos.join(' · ')); console.log(falhas ? `dia inteiro: FALHAS: ${falhas}` : 'dia inteiro: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('dia inteiro: parou:', e); process.exit(1); });
