// O Galpão 4D: a página abre no computador e no celular sem erro nem aviso, cada botão leva à vista dele, as cenas estão registradas e,
// aberta pelo painel (?painel), ela vem sem botões e sem turno de exemplo. Uma página por vez: o 3D aqui é feito por software.
//   node telas/galpao.test.js
'use strict';
const {abrirGalpao} = require('./galpao');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 600)); } };
const CENAS = ['pedestres', 'stage', 'saida', 'parada', 'chegada', 'conversa', 'reprocesso', 'bancada', 'area-big', 'tintas', 'area-ps', 'abastece', 'lideres', 'recebimento', 'veiculos', 'passeio', 'abertura'];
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

  chk('nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira);
  await g.fechar();
  console.log(falhas ? `galpão: FALHAS: ${falhas}` : 'galpão: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('galpão: parou:', e); process.exit(1); });
