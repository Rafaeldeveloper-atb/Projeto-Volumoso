// O que o mapa mostra para explicar o que acabou de acontecer, igual na planta e no 4D: o feixe de luz que atravessa o que acabou de abrir, o arco da
// gaiola que foi da rua para a sombra, o caminho da rua até a sombra no "Ver sombra", o número de cada gaiola da rota aberta e o "+N" da sombra cheia.
//   node telas/luzes.test.js [galpao planta 4d]
'use strict';
const {montar, criarVigia, esperar, qrDe, EXPED, QRG} = require('./comum'), {abrirGalpao} = require('./galpao'), DIA = require('./dia-exemplo');
const SO = process.argv.slice(2), faz = p => !SO.length || SO.includes(p);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), rua = (lado, n) => qrDe('rua', lado, n);
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], DO_SOFTWARE = /GPU stall|GL Driver Message/;

// ================= no galpão, com o relógio na mão =================
/** O que se usa dentro da página do galpão: nada é pintado, só as folhas por cima da imagem (a dos rótulos e a de cada risco). */
function ferramentas() {
  const V3 = window.V3; V3.ren.render = () => {}; const uV = V3.cena.getObjectByName('veu').material.uniforms, copia = document.createElement('canvas').getContext('2d', {willReadFrequently: true}), {h: GH, d: GD} = V3.GAIOLA; window.GAIOLAS = {B: 9, A: 9, xB: 0, xA: 0};
  /** Anda seg segundos e conta o que passou: quantos feixes e quantos arcos nasceram, quando, por quanto tempo, e se algum andou com a câmera voando. */
  window.anda = async seg => {
    const r = {feixes: 0, areas: 0, durou: 0, meio: 0, voando: false, arcos: 0, arcoDurou: 0}; let f = V3.rotulos.feixe() > 0, a = V3.rotulos.arcos();
    for (let t = 0.05; t < seg + 0.01; t += 0.05) {
      await V3.adiantar(0.05, 0.05); const nf = V3.rotulos.feixe() > 0, na = V3.rotulos.arcos(); if (nf && !f) r.feixes++; if (na > a) r.arcos += na - a;
      if (nf) { r.durou += 0.05; r.areas = uV.luzes.value; const q = uV.feixes.value[0]; r.meio = (q.x + q.z) / 2; } if (na) r.arcoDurou += 0.05; if ((nf || na) && V3.voando()) r.voando = true; f = nf; a = na;
    }
    r.durou = +r.durou.toFixed(2); r.arcoDurou = +r.arcoDurou.toFixed(2); return r;
  };
  window.pede = (mostrar, ver) => { V3.ponte.mostrar(Object.assign({contas: GAIOLAS}, mostrar)); if (ver) V3.ponte.ver(ver); };
  window.abre = async (mostrar, ver, seg = 5) => { pede(mostrar, ver); return anda(seg); };
  window.manda = async (dia, seg = 3) => { V3.ponte.estado(dia); return anda(seg); };
  /** Tudo o que está por cima da imagem, ponto por ponto (4 números cada), num pedaço medido na tela. */
  const pontos = (x = 0, y = 0, w = innerWidth, h = innerHeight) => {
    const e = devicePixelRatio; copia.canvas.width = Math.round(innerWidth * e); copia.canvas.height = Math.round(innerHeight * e);
    for (const f of document.querySelectorAll('.rotulos canvas')) { const r = f.getBoundingClientRect(); if (!r.width) continue; copia.globalAlpha = f.style.opacity === '' ? 1 : +f.style.opacity; copia.drawImage(f, r.left * e, r.top * e, r.width * e, r.height * e); }
    return copia.getImageData(Math.round(x * e), Math.round(y * e), Math.max(1, Math.round(w * e)), Math.max(1, Math.round(h * e))).data;
  };
  /** Quantos pontos têm alguma cor. */
  window.pintada = () => { const d = pontos(); let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
  /** As pontas do caminho na tela, e quantos números têm tinta amarela por cima. */
  window.pontas = () => { const t = V3.rotulos.trilha(), l = V3.rotulos.caixas(); if (!t) return null; const v = new THREE.Vector3(), p = [t.a, t.b].map(([x, z]) => { v.set(x, GH, z - GD / 2 + 0.25).project(V3.cam); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; }); return {p, dentro: p.every(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight), cobre: l.filter(r => { const d = pontos(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h); for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 170 && d[i + 2] < 90 && d[i + 3] > 200) return true; return false; }).length}; };
  window.textos = () => V3.rotulos.caixas().map(c => c.txt).sort();
}
const DA_RUA = {side: 'B', rua: 3, area: 'r', pos: 8};
/** Um dia com a VS1 na Rua 3 do Lado B, uma gaiola na fileira e as outras na sombra, e mais umas rotas em volta. */
function dia(naSombra) {
  const d = DIA.comeco(); DIA.stagear(d, 'B', 3, 'r', 8, 'VS1'); DIA.stagear(d, 'B', 3, 'r', 7, 'VS2'); DIA.stagear(d, 'B', 5, 'r', 8, 'VW1'); DIA.stagear(d, 'A', 1, 'r', 8, 'VC1');
  for (let k = 0; k < naSombra; k++) { DIA.stagear(d, 'B', 3, 's', k, 'VS1'); d.ev[d.ev.length - 1].prev = DA_RUA; } return d;
}
const daVS1 = d => d.cages.filter(c => c.r[0] === 'VS1' && c.st === 'arm').map(c => c.id), aRota = d => ({lado: 'B', rua: 3, rota: 'VS1', ids: daVS1(d)}), verRota = d => ({tipo: 'gaiolas', ids: daVS1(d).slice(0, 1)}), verSombra = d => ({tipo: 'gaiolas', ids: [...daVS1(d).slice(1), daVS1(d)[0]]});

async function noGalpao() {
  const G = await abrirGalpao(); try {
    const nova = async o => { const pg = await G.pagina(Object.assign({passo: true, tam: {width: 1280, height: 720}, busca: {painel: 1, rapido: 1, semao: 1}}, o)); await pg.evaluate(ferramentas); return pg; };
    const B = {lado: 'B'}, verB = {tipo: 'lado', lado: 'B'}, B3 = {lado: 'B', rua: 3}, verB3 = {tipo: 'rua', lado: 'B', rua: 3}, INICIO = {tipo: 'geral'};
    await Promise.all([
      // ---------- o feixe ----------
      (async () => {
        const pg = await nova(), abre = (m, v, s) => pg.evaluate(([m, v, s]) => window.abre(m, v, s), [m, v, s]), passa = (oque, r, areas) => chk(`feixe · ${oque}: atravessa uma vez, com a câmera já parada`, r.feixes === 1 && r.areas === areas && !r.voando && r.durou > 0.9 && r.durou < 1.35, r), nada = (oque, r) => chk(`feixe · ${oque}: não passa`, r.feixes === 0 && r.durou === 0, r);
        await pg.evaluate(d => manda(d, 1), dia(1));
        passa('um lado', await abre(B, verB), 1); passa('uma rua, com a sombra dela', await abre(B3, verB3), 2); nada('da rua de volta para o lado', await abre(B, verB));
        await abre(B3, verB3); await pg.evaluate(() => { GAIOLAS.B = 10; }); nada('um bip que só muda a conta', await abre(B3, null, 2)); const d = dia(1); nada('a rota de uma rua que já estava aberta', await abre(aRota(d), verRota(d))); nada('da rota de volta para a rua', await abre(B3, verB3));
        passa('o XPT', await abre({lado: 'B', rua: 0}, {tipo: 'xpt', lado: 'B'}), 1); nada('o início', await abre({}, INICIO)); nada('uma rota pela busca', await abre(aRota(d), verRota(d))); nada('Ver no mapa', await abre({falta: true}, {tipo: 'ruas'})); nada('Ver no mapa, um lado', await abre({falta: true, lado: 'A'}, {tipo: 'lado', lado: 'A'}));
        await abre({}, INICIO); await pg.evaluate(([m, v]) => { pede(m, v); return anda(0.3); }, [B, verB]); const troca = await abre({lado: 'A'}, {tipo: 'lado', lado: 'A'}); passa('trocar de lado antes de a câmera chegar', troca, 1); chk('feixe · ele fica no lado que ficou aberto', troca.meio > 0, troca);
        await abre({}, INICIO); await abre(B, verB, 0.1); let m = {feixes: 0}; for (let i = 0; i < 60 && !m.feixes; i++) m = await pg.evaluate(() => anda(0.1)); const corta = await abre({}, INICIO, 2); chk('feixe · sair no meio apaga na hora', m.feixes === 1 && corta.durou === 0, [m, corta]);
        chk('feixe · nenhum erro', igual(await pg.evaluate(() => V3.erros), []), await pg.evaluate(() => V3.erros)); await pg.close();
      })(),
      // ---------- o arco ----------
      (async () => {
        const pg = await nova(), d = dia(1), manda = s => { d.agora += 2000; return pg.evaluate(([d, s]) => window.manda(d, s), [d, s]); }, bip = (k, prev, mais) => { DIA.stagear(d, 'B', 3, 's', k, 'VS1'); Object.assign(d.ev[d.ev.length - 1], {prev}, mais); };
        const abriu = await manda(3); chk('arco · o que já tinha acontecido quando a página abriu não anima', abriu.arcos === 0, abriu); const branca = await pg.evaluate(() => { for (const g of V3.gaiolas.lista) if (g) g.novo = 0; return anda(0.5).then(pintada); }); chk('arco · no início, a folha está limpa', branca === 0, branca);
        bip(1, DA_RUA); let r = await manda(3.2); chk('arco · a gaiola que não coube na rua: um risco, que some em até 2,5 segundos', r.arcos === 1 && r.arcoDurou > 2 && r.arcoDurou < 2.6, r);
        const resto = await pg.evaluate(() => { for (const g of V3.gaiolas.lista) if (g) g.novo = 0; return anda(0.5).then(pintada); }); chk('arco · acabou, não fica nenhum ponto na tela', resto === 0, resto);
        const fora = await pg.evaluate(() => [...document.querySelectorAll('.rotulos canvas')].filter(e => e.offsetWidth).length); chk('arco · sem nada escrito, nenhuma folha fica por cima da imagem', fora === 0, fora);
        for (const [oque, prev, mais] of [['a gaiola que coube na rua', null], ['um lugar que não existe', {side: 'B', rua: 99, area: 'r', pos: 1}], ['um lugar pela metade', {side: 'B'}], ['um bip já desfeito', DA_RUA, {desfeito: true}]]) { bip(0, prev, mais); r = await manda(1.5); chk(`arco · ${oque}: nenhum`, r.arcos === 0, r); d.cages.pop(); await manda(0.2); }
        await pg.evaluate(([m, v]) => abre(m, v), [B3, verB3]); bip(2, DA_RUA); r = await manda(3.2); chk('arco · com a rua dela aberta, também', r.arcos === 1, r);
        // sem atraso e sem peso: ele começa junto com a gaiola que entrou, e a folha dos rótulos não se refaz por causa dele
        bip(4, DA_RUA); d.agora += 2000; const leve = await pg.evaluate(async d => {
          const conta = () => { const l = [...document.querySelectorAll('.rotulos canvas')].filter(e => e.offsetWidth); return l.map(e => Math.round(e.offsetWidth * e.offsetHeight / innerWidth / innerHeight * 100)); }; V3.ponte.estado(d); let ms = 0; while (!V3.rotulos.arcos() && ms < 1000) { await V3.adiantar(1 / 60, 1 / 60); ms += 1000 / 60; }
          await V3.adiantar(0.6, 1 / 60); const c = document.querySelector('.rotulos canvas').getContext('2d'), limpar = c.clearRect; let n = 0; c.clearRect = (...a) => { n++; limpar.apply(c, a); }; const antes = pintada(); await V3.adiantar(0.3, 1 / 60); const depois = pintada(), folhas = conta(); await V3.adiantar(1.2, 1 / 60); c.clearRect = limpar; return {ms: Math.round(ms), rotulosRefeitos: n, folhas, antes, depois};
        }, d); chk('arco · começa em até um décimo de segundo depois que a gaiola entra', leve.ms > 0 && leve.ms <= 100, leve); chk('arco · enquanto ele corre, a folha dos rótulos não se refaz', leve.rotulosRefeitos === 0 && leve.depois > leve.antes, leve); chk('arco · cada folha tem só o tamanho do que está nela', leve.folhas.length === 2 && leve.folhas.every(q => q < 55), leve.folhas);
        // o lugar muda junto com o bip (stage feito no painel): ele espera a câmera chegar
        await manda(3); await pg.evaluate(() => abre({}, {tipo: 'geral'})); bip(5, DA_RUA); d.agora += 2000; const junto = await pg.evaluate(async ([d, m, v]) => { V3.ponte.estado(d); V3.ponte.mostrar(Object.assign({contas: GAIOLAS}, m)); await V3.adiantar(0.1, 0.05); V3.ponte.ver(v); return anda(6); }, [d, B3, verB3]); chk('arco · com a câmera indo para lá, só depois que ela chega', junto.arcos === 1 && !junto.voando, junto);
        await pg.evaluate(() => { pede({}, {tipo: 'geral'}); return anda(4); }); await pg.evaluate(() => { V3.irPara('passeio'); return anda(2); }); bip(3, DA_RUA); r = await manda(3); chk('arco · no passeio, nenhum', r.arcos === 0, r); r = await pg.evaluate(() => { V3.vistas.sair(); return anda(4); }); chk('arco · nem quando ele acaba', r.arcos === 0, r);
        chk('arco · nenhum erro', igual(await pg.evaluate(() => V3.erros), []), await pg.evaluate(() => V3.erros)); await pg.close();
      })(),
      // ---------- o caminho até a sombra, os números e o "+N" ----------
      ...[['computador', {}, n => `${n} de 4`], ['celular', {tam: {width: 390, height: 844}, celular: true}, n => `${n}/4`]].map(async ([tela, o, escrito]) => {
        const pg = await nova(o), d = dia(1), abre = (m, v, s) => pg.evaluate(([m, v, s]) => window.abre(m, v, s), [m, v, s]), manda = s => { d.agora += 2000; return pg.evaluate(([d, s]) => window.manda(d, s), [d, s]); }, trilha = () => pg.evaluate(() => V3.rotulos.trilha()), textos = () => pg.evaluate(() => window.textos());
        const semNovas = () => pg.evaluate(() => { for (const g of V3.gaiolas.lista) if (g) g.novo = 0; }); await manda(1); await semNovas(); await abre(B3, verB3); chk(`${tela} · a rua aberta não tem número nem caminho`, igual(await textos(), []) && await trilha() === null, [await textos(), await trilha()]);
        await abre(aRota(d), verRota(d)); chk(`${tela} · a rota aberta: o número dela, sem caminho`, await trilha() === null && (await textos()).some(t => /^1( de |\/)2$/.test(t)), await textos());
        const vai = await abre(aRota(d), verSombra(d)), t = await trilha(); chk(`${tela} · Ver sombra: o caminho aparece, e não conta como arco`, !!t && vai.arcos === 0, [t, vai]);
        for (const k of [1, 2]) DIA.stagear(d, 'B', 3, 's', k, 'VS1'); await manda(0.1); await semNovas(); await abre(aRota(d), verSombra(d)); const t2 = await trilha(), p = await pg.evaluate(() => pontas()); chk(`${tela} · mais gaiolas na sombra: o caminho acompanha`, !!t2 && igual(t2.a, t.a) && !igual(t2.b, t.b), [t, t2]);
        chk(`${tela} · as duas pontas na tela, sem cobrir nenhum número`, !!p && p.dentro && p.cobre === 0, p); chk(`${tela} · os quatro números, escritos do jeito que cabe`, igual(await textos(), [1, 2, 3, 4].map(escrito)), await textos());
        const folha = await pg.evaluate(async () => { const g = document.querySelector('.rotulos canvas').getContext('2d'), limpar = g.clearRect; let n = 0; g.clearRect = (...a) => { n++; limpar.apply(g, a); }; await anda(6); g.clearRect = limpar; return n; }); chk(`${tela} · o caminho fica ali, sem redesenhar a folha à toa`, !!(await trilha()) && folha <= 1, folha);
        await abre(aRota(d), verRota(d), 3); chk(`${tela} · de volta à rota, o caminho sai`, await trilha() === null, await trilha()); await abre(aRota(d), verSombra(d)); const volta = await trilha(); await pg.evaluate(() => { V3.irPara('passeio'); return anda(1.5); }); const noPasseio = await pg.evaluate(() => pintada()); await pg.evaluate(() => { V3.vistas.sair(); return anda(5); }); chk(`${tela} · no passeio ele some, e volta depois`, !!volta && noPasseio === 0 && igual(await trilha(), volta), [volta, noPasseio, await trilha()]);
        DIA.sair(d, d.cages[0]); await manda(0.1); await abre(aRota(d), verSombra(d), 3); chk(`${tela} · a gaiola da rua saiu: não há mais de onde vir, e o caminho some`, await trilha() === null, await trilha());
        // o "+N": a sombra com mais gaiolas do que o desenho
        const sobras = [{lado: 'B', rua: 3, n: 2}, {lado: 'A', rua: 1, n: 1}], mais = async (m, v) => { await abre(Object.assign({sobras}, m), v, 4); return (await textos()).filter(t => t[0] === '+'); };
        chk(`${tela} · "+N": em cada lugar aberto, o dele; no início, nenhum`, igual([await mais(B, verB), await mais(B3, verB3), await mais({lado: 'B', rua: 5}, {tipo: 'rua', lado: 'B', rua: 5}), await mais({lado: 'A'}, {tipo: 'lado', lado: 'A'}), await mais({}, INICIO)], [['+2'], ['+2'], [], ['+1'], []]), null);
        chk(`${tela} · nenhum erro`, igual(await pg.evaluate(() => V3.erros), []), await pg.evaluate(() => V3.erros)); await pg.close();
      }),
      // ---------- quem pede menos movimento ----------
      (async () => {
        const pg = await nova({calmo: true}), d = dia(1); await pg.evaluate(d => manda(d, 1), d); let r = await pg.evaluate(([m, v]) => abre(m, v, 3), [B, verB]); chk('menos movimento · nenhum feixe', r.feixes === 0, r);
        DIA.stagear(d, 'B', 3, 's', 1, 'VS1'); d.ev[d.ev.length - 1].prev = DA_RUA; r = await pg.evaluate(d => manda(d, 2), d); chk('menos movimento · nenhum arco', r.arcos === 0, r); await pg.evaluate(([m, v]) => abre(m, v, 1), [aRota(d), verSombra(d)]); chk('menos movimento · o caminho aparece pronto', !!(await pg.evaluate(() => V3.rotulos.trilha())), null); await pg.close();
      })(),
    ]);
    chk('galpão: console limpo', G.sujeira.length === 0, G.sujeira);
  } finally { await G.fechar(); }
}

// ================= no painel: as mesmas luzes, nos mesmos toques, com a planta e com o 4D =================
async function noPainel(mapa) {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 40, args: EM_3D}), em4D = mapa === '4d', nome = em4D ? '4D' : 'planta';
  d.noStage(1, 'VS1', rua('B', 3)); d.noStage(2, 'VS2', rua('B', 3)); d.noStage(3, 'VC4', rua('A', 5));
  const pg = await d.abrir(nome, 'computador', 'about:blank', {viewport: {width: 1240, height: 700}}); aceitar.set(pg, DO_SOFTWARE); await pg.goto(`${d.PAINEL}&mapa=${mapa}&rapido&semao`);
  chk(`${nome}: o mapa abriu`, await esperar(pg, em4D ? () => MAPA4D.vivo() : () => figurasProntas && document.body.classList.contains('ready'), null, 60000), null);
  await pg.evaluate(em4D => {                                          // conta cada luz no instante em que ela nasce
    window.CONTA = {feixe: 0, arco: 0}; if (em4D) { const V = window.V = document.querySelector('iframe').contentWindow.V3; V.ren.render = () => {}; let f = false, a = 0; V.aoDesenhar(() => { const nf = V.rotulos.feixe() > 0, na = V.rotulos.arcos(); if (nf && !f) CONTA.feixe++; if (na > a) CONTA.arco += na - a; f = nf; a = na; }); return; }
    new MutationObserver(l => { if (l.some(m => [...m.addedNodes].some(e => e.className === 'feixe'))) CONTA.feixe++; }).observe($('#fx'), {childList: true}); new MutationObserver(l => { if (l.some(m => m.addedNodes.length)) CONTA.arco++; }).observe($('#fly'), {childList: true});
  }, em4D);
  /** Faz e conta: as luzes que têm de nascer, e nenhuma a mais. */
  const passo = async (oque, f, quer) => { const a = await pg.evaluate(() => Object.assign({}, CONTA)), Q = {feixe: a.feixe + (quer.feixe || 0), arco: a.arco + (quer.arco || 0)}; await f(); await esperar(pg, q => CONTA.feixe >= q.feixe && CONTA.arco >= q.arco, Q, 15000); await pg.waitForTimeout(em4D ? 2600 : 1600); const b = await pg.evaluate(() => Object.assign({}, CONTA)); chk(`${nome} · ${oque}: ${quer.feixe || 0} feixe e ${quer.arco || 0} arco`, igual(b, Q), {antes: a, depois: b}); };
  const caminho = () => pg.evaluate(em4D => (em4D ? !!V.rotulos.trilha() : !!document.querySelector('#path path')), em4D), numeros = () => pg.evaluate(em4D => (em4D ? V.rotulos.caixas().map(c => c.txt) : [...document.querySelectorAll('.pin b, .ovf')].map(e => e.textContent)).sort(), em4D), ate = async (f, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(100); } return false; };
  const FEIXE = {feixe: 1}, NADA = {};
  await passo('abrir o Lado B', () => pg.evaluate(() => { go({v: 'side', side: 'B'}); }), FEIXE); await passo('a rua na lista', () => pg.click('.rr[data-r="3"]'), FEIXE); await passo('uma rota dela', () => pg.click('.panel .tl[data-code="VS1"]'), NADA);
  await passo('Voltar, para a rua', () => pg.click('#bBack'), NADA); await passo('Voltar, para o lado', () => pg.click('#bBack'), NADA); await passo('o XPT na lista', () => pg.click('.rr[data-x]'), FEIXE); await passo('o início', () => pg.click('#bHome'), NADA);
  await passo('um bip de outro aparelho, na sombra', () => { d.noStage(4, 'VS1', rua('B', 3)); }, {arco: 1}); await passo('um bip que cabe na rua', () => { d.noStage(5, 'VS3', rua('B', 3)); }, NADA);
  await passo('stage feito no próprio painel, na sombra', () => pg.evaluate(() => { stageAoVivo(['VS1'], {side: 'B', rua: 3}, true); }), {feixe: 1, arco: 1});
  await pg.evaluate(em4D => { if (em4D) for (const g of V.gaiolas.lista) if (g) g.novo = 0; selId = 0; go({v: 'route', code: 'VS1'}); }, em4D); chk(`${nome} · a rota aberta: a gaiola da rua com o número dela, sem caminho`, await ate(async () => (await numeros()).includes('1 de 3')) && !await caminho(), await numeros());
  await pg.click('[data-act="som"]'); chk(`${nome} · Ver sombra: o caminho e os números`, await ate(caminho) && await ate(async () => igual((await numeros()).join(' ').match(/\d(?= |$)/g).filter((n, i, l) => l.indexOf(n) === i).sort(), ['1', '2', '3'].slice(em4D ? 0 : 1))), await numeros()); await pg.click('#bBack'); chk(`${nome} · Voltar: o caminho sai`, await ate(async () => !await caminho()), null);
  d.outro('saida', {gaiola: QRG(1), expedicao: EXPED}); chk(`${nome} · saiu a gaiola da rua: os números são refeitos`, await ate(async () => (await numeros()).join(' ').includes('de 2')), await numeros());
  for (let n = 6; n <= 11; n++) d.noStage(n, 'VS1', rua('B', 3)); const sobra = () => pg.evaluate(() => alemDoDesenho('B', 3)); await pg.evaluate(() => { go({v: 'side', side: 'B'}); }); chk(`${nome} · a sombra cheia: "+N", com a conta certa`, await ate(async () => await sobra() > 0 && (await numeros()).includes('+' + await sobra())), [await sobra(), await numeros()]);
  // a planilha demora 3 segundos para responder: o stage feito no painel não espera por ela
  if (em4D) {
    await pg.evaluate(() => { go({v: 'rua', side: 'B', r: 3}); }); await pg.waitForTimeout(3000); d.s.estado.atraso = 3000;
    const r = await pg.evaluate(async () => {
      const t0 = performance.now(), a = CONTA.arco, ha = () => Math.round(performance.now() - t0), acesa = () => V.gaiolas.lista.filter(g => g && g.novo && V.agora() - g.novo < 6000).length, antes = acesa(); let arco = 0, luz = 0, respondeu = 0; const p = stageAoVivo(['VS3'], {side: 'B', rua: 3}, true).then(() => { respondeu = ha(); });
      while (!respondeu) { await new Promise(ok => setTimeout(ok, 10)); if (!arco && CONTA.arco > a) arco = ha(); if (!luz && acesa() > antes) luz = ha(); } await p; await new Promise(ok => setTimeout(ok, 1500)); return {arco, respondeu, arcos: CONTA.arco - a, toast: $('#toast').classList.contains('on')};
    }); d.s.estado.atraso = 40; chk('4D · stage feito no painel: o arco sai na hora, sem esperar a planilha, e não se repete quando ela responde', r.arco > 0 && r.arco < 1500 && r.respondeu > 2800 && r.arcos === 1 && r.toast, r);
  }
  // enquanto o galpão descansa entre um quadro e outro, o arco continua andando: ele não espera por ninguém
  if (em4D) { d.noStage(12, 'VS3', rua('B', 3)); await esperar(pg, () => V.rotulos.arcos() > 0, null, 15000); const anda = await pg.evaluate(async () => { const F = V.fluidez, vez = F.vez, l = [...document.querySelector('iframe').contentDocument.querySelectorAll('.rotulos canvas')].slice(1).map(e => e.getContext('2d')), q = V.quadros; let n = 0; for (const c of l) { const limpar = c.clearRect; c.clearRect = (...a) => { n++; limpar.apply(c, a); }; } F.vez = () => false; for (let i = 0; i < 100 && n < 4; i++) await new Promise(ok => setTimeout(ok, 20)); F.vez = vez; for (const c of l) delete c.clearRect; return {passos: n, quadros: V.quadros - q}; }); chk('4D · o arco anda mesmo nos quadros em que o galpão não desenha', anda.passos >= 4 && anda.quadros <= 1, anda); }
  chk(`${nome}: console limpo`, sujeira.length === 0 && (!em4D || await pg.evaluate(() => V.erros.length) === 0), sujeira); await d.fechar();
}

(async () => {
  await Promise.all([faz('galpao') && noGalpao(), faz('planta') && noPainel('2d')]); if (faz('4d')) await noPainel('4d');
  console.log(falhas ? `luzes do mapa: ${falhas} FALHAS · verificações ok: ${ok}` : `luzes do mapa: tudo certo · verificações ok: ${ok}`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
