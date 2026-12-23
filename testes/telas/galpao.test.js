// O Galpão 4D: a página abre no computador e no celular sem erro nem aviso, cada botão leva à vista dele, as cenas estão registradas e,
// aberta pelo painel (?painel), ela vem sem botões e sem turno de exemplo. As pessoas pisam firme e seguram as coisas sem atravessar; as
// cenas do stage e da saída vão até o fim e, paradas em qualquer passo, devolvem tudo; e nenhuma gaiola que sai encosta em nada, com o mapa
// cheio. Uma página por vez: o 3D aqui é feito por software.
//   node telas/galpao.test.js
'use strict';
const fs = require('fs'), path = require('path'), {abrirGalpao, medidor, RAIZ} = require('./galpao');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 600)); } };
const CENAS = ['pedestres', 'stage', 'saida', 'parada', 'conversa', 'reprocesso', 'bancada', 'area-big', 'tintas', 'area-ps', 'abastece', 'lideres', 'recebimento', 'veiculos', 'passeio', 'abertura'];
const LEVE = {rapido: 1, semao: 1};

(async () => {
  const g = await abrirGalpao();

  // ---------- a página do galpão, no computador ----------
  let pg = await g.pagina({passo: true, tam: {width: 640, height: 360}, busca: LEVE});
  chk('computador: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  chk('as cenas estão registradas', await pg.evaluate(l => l.every(n => V3.cenas.lista.has(n)), CENAS), await pg.evaluate(() => [...V3.cenas.lista.keys()]));
  chk('o turno de exemplo tem gaiolas nas ruas', await pg.evaluate(() => V3.tempo.conta().stage > 150), await pg.evaluate(() => V3.tempo.conta()));
  for (const v of ['geral', 'planta', 'B', 'A', 'esteira', 'flow', 'big']) {
    const q = await pg.evaluate(async v => { document.querySelector(`[data-v="${v}"]`).click(); await V3.adiantar(2.2, 0.1); return {marcado: document.querySelector(`[data-v="${v}"]`).getAttribute('aria-pressed'), alvo: V3.ctl.target.toArray().map(n => +n.toFixed(1))}; }, v);
    chk(`botão ${v}: a câmera foi`, q.marcado === 'true' && q.alvo.every(Number.isFinite), q);
  }
  const vistas = await pg.evaluate(async () => {
    const r = {}; for (const [nome, v] of [['rua', {tipo: 'rua', lado: 'B', rua: 3}], ['xpt', {tipo: 'xpt', lado: 'A'}], ['pontos', {tipo: 'pontos', pontos: [[0, 0], [10, 5]]}]]) { let chegou = null; V3.vistas.ir(v).then(ok => { chegou = ok; }); await V3.adiantar(2, 0.1); r[nome] = [chegou, V3.ctl.target.toArray().map(n => +n.toFixed(1))]; }
    const a = V3.vistas.ir({tipo: 'lado', lado: 'A'}); V3.vistas.parar(); r.interrompida = await a; return r;
  });
  chk('V3.vistas.ir leva à rua, ao XPT e a um grupo de pontos', ['rua', 'xpt', 'pontos'].every(k => vistas[k][0] === true) && Math.abs(vistas.pontos[1][0] - 5) < 0.2, vistas);
  chk('V3.vistas.parar interrompe o voo', vistas.interrompida === false, vistas);
  await pg.context().close();

  // ---------- no celular ----------
  pg = await g.pagina({passo: true, celular: true, busca: LEVE});
  chk('celular: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  chk('celular: botões e linha do tempo na tela', await pg.isVisible('#tPlay') && await pg.isVisible('[data-v="geral"]'), null);
  await pg.context().close();

  // ---------- aberta pelo painel ----------
  pg = await g.pagina({passo: true, tam: {width: 640, height: 360}, busca: Object.assign({painel: 1}, LEVE)});
  await pg.evaluate(async () => { window.recados = []; for (const f of ['tocou', 'tecla', 'saiu']) V3.ponte[f] = o => recados.push([f, o && (o.tipo || o)]); await V3.adiantar(1, 0.1); });
  await pg.mouse.click(5, 5); await pg.keyboard.press('Escape'); await pg.mouse.wheel(0, 120); await pg.waitForFunction(() => recados.some(r => r[0] === 'saiu'));
  const p = await pg.evaluate(() => {
    return {recados, erros: V3.erros, plano: V3.tempo.plano.length, comRota: V3.gaiolas.lista.filter(g => g && g.rota).length, livre: V3.areaLivre(), dia: [V3.dia.fase(), V3.dia.ruas().length], indo: V3.diretor.indo(), visivel: [...document.querySelectorAll('.topo, .baixo, .info, .joy')].some(e => e.offsetParent !== null)};
  });
  chk('painel: tudo montou', p.erros.length === 0, p);
  chk('painel: sem turno de exemplo e sem os botões do galpão', p.plano === 0 && p.comRota === 0 && !p.visivel, p);
  chk('painel: a área livre começa como a tela inteira', p.livre.x1 === 640 && p.livre.y1 === 360, p);
  chk('painel: toque no vazio, Esc e roda do mouse chegam à ponte', JSON.stringify(p.recados.slice(0, 3)) === '[["tocou","nada"],["tecla","Escape"],["saiu",null]]', p.recados);
  await pg.context().close();

  // ---------- o corpo e as mãos ----------
  pg = await g.pagina({passo: true, tam: {width: 96, height: 54}, busca: Object.assign({vista: 'geral', semui: 1}, LEVE)}); await pg.evaluate(medidor);
  const pes = await pg.evaluate(() => MEDIR.pes()); chk('o pé não escorrega nem afunda: andando, virando e trocando de pose', Object.values(pes).every(p => p.escorrega < 0.01 && p.afunda < 0.01), pes);
  const maos = await pg.evaluate(() => MEDIR.maos()); chk('a mão encosta no coletor e na prancheta sem atravessar', Object.values(maos).every(m => m.entra <= 4 && m.passa === 0 && m.encosta < 0.02), maos);
  const mira = await pg.evaluate(() => MEDIR.mira()); chk('em frente a cada rua e ao XPT, o coletor aponta para a placa', mira.pessoas === 16 && mira.erro < 1.5 && mira.longe < 3.2, mira);
  const par = await pg.evaluate(() => MEDIR.par()); chk('duas pessoas lado a lado não se mexem iguais', par.mao > 0.005 && par.cabeca > 0.01, par);
  const linhas = Array.from({length: 33}, () => 0n); for (const [, x, y, w] of fs.readFileSync(path.join(RAIZ, 'qr', 'expedicao.svg'), 'utf8').match(/<path d="([^"]+)"/)[1].matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w; i++) linhas[y - 4] |= 1n << BigInt(32 - (x - 4 + i));
  chk('o QR atrás da prancheta é o de qr/expedicao.svg', fs.readFileSync(path.join(RAIZ, 'galpao', 'js', 'pessoas.js'), 'utf8').includes(linhas.map(l => l.toString(16).padStart(9, '0')).join(' ')), linhas.slice(0, 2).map(String));

  // ---------- a saída de cada tipo de lugar, com o mapa cheio ----------
  for (const [nome, ilhotas, quais] of [['sem ilhotas', false, ['B2r3', 'B4r7', 'B6r8', 'B7r17', 'B1r8', 'B5s0', 'A1r8', 'A3s1', 'A5r12', 'A7r0', 'A2r17', 'B3r10', 'A7r8']], ['com ilhotas', true, ['B2i2', 'B4r1', 'B5r13', 'A3i0', 'A6r2', 'A1r17', 'B7r6']]]) {
    const cheio = await pg.evaluate(ilhotas => MEDIR.encher({ilhotas}), ilhotas), s = await pg.evaluate(l => MEDIR.saidas(l), quais);
    chk(`saída ${nome}: nenhuma gaiola encosta em outra, na carretilha, na esteira nem em gente`, cheio > 290 && Object.values(s.menor).every(m => m[0] >= 0), s.menor); chk(`saída ${nome}: todas chegam, sem salto, e as vizinhas voltam ao lugar`, s.chegou === quais.length && !s.recusou.length && !s.presas.length && !s.fora.length && s.indo === 0 && s.salto < 0.2, s);
  }
  const parou = await pg.evaluate(async () => {                        // desfazer no meio do caminho, com as vizinhas abertas
    MEDIR.encher({ilhotas: true}); const g = V3.gaiolas.lista.find(g => g && g.rua && g.rua.lado === 'B' && g.rua.n === 4 && g.area === 'i' && g.k === 1), p = V3.figurante({pose: 'parado', vulto: 0}); let fim = null;
    V3.saida.levar(g, p, {aoFim: ok => { fim = ok; }}); await V3.adiantar(6); const abertas = V3.gaiolas.lista.filter(q => q && (q.dx || q.dz)).length; V3.saida.parar(g); await V3.adiantar(1); return {fim, abertas, sobrou: V3.gaiolas.lista.filter(q => q && (q.dx || q.dz)).length, g: V3.gaiolas.lista[g.i] === g, some: p.some, indo: V3.diretor.andando()};
  });
  chk('saída desfeita no meio: a gaiola e a pessoa somem e as vizinhas voltam', parou.fim === false && parou.abertas > 4 && parou.sobrou === 0 && !parou.g && parou.some && parou.indo === 0, parou);
  await pg.context().close();

  // ---------- as cenas do stage e da saída ----------
  for (const [nome, de, passos, tempo] of [['stage', 'B3', 6, 40], ['saida', 'B7r0', 6, 90]]) {
    pg = await g.pagina({passo: true, tam: {width: 160, height: 90}, busca: Object.assign({vista: 'geral', semui: 1, de}, LEVE)});
    const r = await pg.evaluate(async ([nome, tempo]) => {
      V3.cena.visible = false; V3.tempo.tocando = false; V3.cenas.lista.get('pedestres').roda = c => c.espera(1e9); V3.cenas.parar(); await V3.adiantar(1);      // quem só passa por ali fica fora da conta
      const estado = () => ({gente: V3.pessoas.filter(p => !p.some).length, semRota: V3.gaiolas.lista.filter(g => g && g.rua && !g.rota).length, presas: V3.tempo.plano.filter(p => p.presa).length, telas: document.querySelectorAll('.replica').length, legenda: document.getElementById('legenda').hidden, tortas: V3.gaiolas.lista.filter(g => g && (g.dx || g.dz)).length, naCena: V3.cena.children.length});
      const roda = async (ate = 1e9) => { const n0 = V3.cenas.diario.length; let foi = null; V3.cenas.tocar(nome, null, {ensaio: true, camera: false}).then(ok => { foi = ok; }); for (let t = 0; t < tempo * 4 && foi === null; t++) { await V3.adiantar(0.25, 0.05); if (foi === null && V3.cenas.diario.length - n0 >= ate) { V3.cenas.parar(nome); break; } if (!(t % 20)) await new Promise(ok => setTimeout(ok, 5)); } const n = V3.cenas.diario.length - n0; for (let t = 0; t < tempo && (V3.diretor.andando() || t < 1); t++) await V3.adiantar(1, 0.05); return {foi, n}; };
      await roda(); const antes = estado(), mem = () => [V3.ren.info.memory.geometries, V3.ren.info.memory.textures], m0 = mem(), cheia = await roda(), depois = estado(), m1 = mem(), cortes = []; for (let n = 1; n < cheia.n; n++) { await roda(n); const e = estado(); if (JSON.stringify(e) !== JSON.stringify(antes)) cortes.push([n, e]); }
      return {antes, depois, cheia, cortes, m0, m1};
    }, [nome, tempo]);
    chk(`cena ${nome}: vai até o fim, com todos os passos`, r.cheia.foi === true && r.cheia.n >= passos, r); chk(`cena ${nome}: no fim, tudo volta ao que era`, JSON.stringify(r.antes) === JSON.stringify(r.depois) && r.antes.semRota === 0 && r.antes.telas === 0, r);
    chk(`cena ${nome}: parada em qualquer passo, devolve tudo`, r.cortes.length === 0, r.cortes); chk(`cena ${nome}: a memória volta ao que era`, r.m1[0] <= r.m0[0] && r.m1[1] <= r.m0[1], [r.m0, r.m1]); await pg.context().close();
  }

  chk('nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira);
  await g.fechar();
  console.log(falhas ? `galpão: FALHAS: ${falhas}` : 'galpão: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('galpão: parou:', e); process.exit(1); });
