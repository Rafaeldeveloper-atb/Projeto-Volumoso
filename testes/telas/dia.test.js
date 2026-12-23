// O dia da planilha dentro do Galpão 4D: cada gaiola no lugar dela e nenhuma em cima da outra, o lugar de quem saiu vazio até o novo dia, e cada
// bip de coletor avisado ao diretor uma vez só. O diretor aqui é de mentira: só anota o que recebe.
//   node telas/dia.test.js
'use strict';
const {abrirGalpao} = require('./galpao');
const {comeco, expedicao, cheio, stagear, sair, chegar, desfazer} = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), noStage = d => d.cages.filter(c => c.st === 'arm');

(async () => {
  const g = await abrirGalpao(), pg = await g.pagina({passo: true, tam: {width: 320, height: 200}, busca: {painel: 1, rapido: 1, semao: 1}});
  chk('tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  await pg.evaluate(() => {
    window.chamadas = []; window.assume = false;                       // assume: o que o diretor responde numa saída
    const nota = (f, r) => (o, x) => { chamadas.push([f, o && o.rota ? o.rota + ' ' + o.id : o === undefined ? '' : o, x && x.dev ? x.dev : '']); return r && r(o); };
    Object.assign(V3.diretor, {bipouStage: nota('stage'), desfez: nota('desfez'), limpar: nota('limpar'), bipouSaida: nota('saida', g => { window.saiu = g; if (assume === 'erro') throw new Error('de propósito'); return assume; })});
    V3.vistas.parar = nota('parar');
    window.mandar = d => { chamadas.length = 0; V3.ponte.estado(d); return chamadas.slice(); };
    window.conta = () => { const n = {r: 0, i: 0, s: 0, x: 0, comRota: 0, soltas: 0}; for (const g of V3.gaiolas.lista) if (g) { if (g.rua && g.rua.gaiolas.includes(g)) n[g.area]++; else n.soltas++; if (g.rota) n.comRota++; } return n; };
  });
  const mandar = d => pg.evaluate(d => mandar(d), d), conta = () => pg.evaluate(() => conta()), retrato = () => pg.evaluate(() => V3.ponte.retrato()), dia = (f = 'fase') => pg.evaluate(f => V3.dia[f](), f);
  const assume = v => pg.evaluate(v => { assume = v; }, v), cenario = {r: 252, i: 0, s: 42, x: 54, comRota: 0};
  const deCenario = async nome => { const n = await conta(); chk(nome, Object.keys(cenario).every(k => n[k] === cenario[k]), n); };

  // ---------- o começo do dia: gaiolas com produtos em todos os lugares, sem rota ----------
  await deCenario('antes de a planilha responder: fileiras, sombras e XPT cheios, a ilhota livre');
  chk('o primeiro estado não chama ninguém', igual(await mandar(comeco()), []), null); await deCenario('dia sem bip: continua o cenário');
  chk('toda gaiola tem o adesivo do QR, no ponto que o coletor mira', await pg.evaluate(async () => {
    await V3.adiantar(0.1); const qr = V3.cena.children.find(o => o.userData.qr), raio = new THREE.Raycaster();
    return V3.gaiolas.lista.every(g => { if (!g) return true; const p = V3.pontoDoQr(g); raio.set(new THREE.Vector3(p.x, p.y, p.z + 0.1), new THREE.Vector3(0, 0, -1)); raio.far = 0.2; const [t] = raio.intersectObject(qr); return !!t && t.instanceId === g.i && Math.abs(t.uv.x % 0.5 - 0.25) < 0.02; });
  }), null);
  chk('sem bip, a fase é o início e não falta nada', await dia() === 'inicio' && igual([await dia('ruas'), await dia('faltam'), await dia('ultimo')], [[], [], null]), await dia());

  // ---------- tudo cheio, com sombra além do desenho ----------
  let d = cheio(); d.ini++; const chamou = await mandar(d), tela = await retrato(), cheia = await conta();
  chk('outro dia: para as animações e a câmera, e o dia entra sem animação', igual(chamou.map(c => c[0]), ['limpar', 'parar']), chamou);
  const lado = c => [c.id, c.r, c.side, c.rua, c.area, c.pos], ordem = (a, b) => a.id - b.id;
  chk('o retrato é o dia, gaiola por gaiola', igual(tela.sort(ordem).map(lado), noStage(d).sort(ordem).map(lado)), tela.length);
  chk('só as duas sombras além do desenho ficam sem figura', igual(tela.filter(c => !c.desenhada).map(c => [c.side, c.rua, c.area, c.pos]), [['B', 3, 's', 4], ['A', 1, 's', 5]]), tela.filter(c => !c.desenhada));
  chk('cheio: um lugar de cada, e o XPT continua cenário', igual([cheia.r, cheia.i, cheia.s, cheia.x, cheia.comRota], [252, 70, 42, 54, 364]), cheia);
  const batem = await pg.evaluate(() => {                              // o tamanho da gaiola, com meio centímetro de folga
    const l = V3.gaiolas.lista.filter(Boolean), {w, d} = V3.GAIOLA, r = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (Math.abs(l[i].x - l[j].x) < w - 0.0125 && Math.abs(l[i].z - l[j].z) < d - 0.0125) r.push([l[i], l[j]].map(g => `${g.rua ? g.rua.lado + g.rua.n + g.area + g.k : 'solta'} ${g.x.toFixed(2)},${g.z.toFixed(2)}`));
    return r;
  });
  chk('nenhuma gaiola em cima da outra', batem.length === 0, batem);
  chk('o mesmo estado de novo não chama ninguém', igual(await mandar(d), []), null);

  // ---------- a saída ----------
  const [a, b, c, e, f] = noStage(d), vazio = c => pg.evaluate(([s, r, a, p]) => { const u = V3.RUAS.find(u => u.lado === s && u.n === r); return !u.gaiolas.some(g => g.area === a && g.k === p) && !u.ocup.has(a + p); }, [c.side, c.rua, c.area, c.pos]);
  sair(d, a); chk('saída: o diretor é chamado uma vez, com a gaiola e o aparelho', igual(await mandar(d), [['saida', `${a.r[0]} ${a.id}`, 'coletor-1']]), null);
  chk('saída sem animação: a gaiola some e o lugar fica vazio', await vazio(a) && !(await pg.evaluate(id => V3.gaiolas.lista.some(g => g && g.id === id), a.id)), await conta());
  chk('o mesmo bip não chama de novo', igual(await mandar(d), []), null);
  await assume(true); const antes = tela.find(x => x.id === b.id); sair(d, b); await mandar(d);
  const saiu = await pg.evaluate(() => ({x: saiu.x, z: saiu.z, viva: V3.gaiolas.lista[saiu.i] === saiu}));
  chk('saída assumida: ela parte do ponto exato onde estava, já fora das contas', saiu.viva && saiu.x === antes.x && saiu.z === antes.z && await vazio(b) && !(await retrato()).some(x => x.id === b.id), saiu);
  await pg.evaluate(() => V3.adiantar(150, 1)); const ainda = await pg.evaluate(() => V3.gaiolas.lista[saiu.i] === saiu); await pg.evaluate(() => V3.adiantar(94, 1)); chk('se o diretor não terminar em 4 minutos, a gaiola some sozinha', ainda && await pg.evaluate(() => V3.gaiolas.lista[saiu.i] !== saiu), null);
  await assume('erro'); sair(d, c); await mandar(d); chk('se o diretor falhar, o mapa continua certo', await vazio(c) && (await retrato()).length === noStage(d).length, null);
  chk('e a falha fica anotada', igual(await pg.evaluate(() => V3.erros.splice(0)), ['diretor.bipouSaida: de propósito']), null); await assume(false);
  chegar(d, a, 12); chk('a chegada de quem já tinha saído não chama ninguém', igual(await mandar(d), []), null);
  chegar(d, e, 12); chk('a chegada direto do stage vale como saída', igual(await mandar(d), [['saida', `${e.r[0]} ${e.id}`, 'coletor-1']]), null);
  desfazer(d, b); chk('saída desfeita: o diretor fica sabendo e a gaiola volta', igual(await mandar(d), [['desfez', b.id, '']]) && !(await vazio(b)) && (await retrato()).some(x => x.id === b.id), null);

  // ---------- o stage ----------
  const n = stagear(d, a.side, a.rua, a.area, a.pos, 'VF8'); chk('stage: o diretor é chamado uma vez', igual(await mandar(d), [['stage', `VF8 ${n.id}`, 'coletor-1']]), null);
  chk('a gaiola nova está no lugar que tinha ficado vazio', (await retrato()).some(x => x.id === n.id && x.desenhada && x.pos === a.pos), null);
  desfazer(d, n); chk('stage desfeito: o lugar volta a ficar vazio, porque a gaiola dele já saiu hoje', igual(await mandar(d), [['desfez', n.id, '']]) && await vazio(a), null);
  const m = stagear(d, 'B', 2, 'r', 4, ['VX6', 'VX7']); m.fora = true; desfazer(d, noStage(d).find(x => x.side === 'B' && x.rua === 2 && x.area === 'r' && x.pos === 4 && x !== m)); await mandar(d);
  chk('gaiola mista, fora do lugar: as duas rotas numa folha só', igual(await pg.evaluate(id => V3.gaiolas.lista.filter(g => g && g.id === id).map(g => [g.rota, g.rotas, g.fora]), m.id), [['VX6·7', ['VX6', 'VX7'], true]]), null);

  // ---------- quando ninguém é chamado ----------
  sair(d, f, {origem: 'painel', dev: 'PAINEL'}); chk('bip feito no painel: a gaiola só some', igual(await mandar(d), []) && await vazio(f), null);
  let [p, q, r, s] = noStage(d); sair(d, p); d.agora += 60000; chk('bip antigo: o estado certo entra direto', igual(await mandar(d), []) && await vazio(p), null);
  await pg.evaluate(() => { chamadas.length = 0; V3.ponte.cobrir(true); }); chk('janela cheia por cima: para tudo', igual(await pg.evaluate(() => chamadas), [['limpar', '', '']]), null);
  d.agora += 60000; sair(d, q); chk('e o bip entra sem animação', igual(await mandar(d), []) && await vazio(q), null);
  await pg.evaluate(() => V3.ponte.cobrir(false)); d.agora += 60000; chk('fechou a janela: o que passou não volta', igual(await mandar(d), []), null);
  sair(d, r); chk('o próximo bip já é animado', (await mandar(d)).length === 1, null);
  // o painel avisa de novo que não há janela por cima (acontece a cada recado na tela), com um bip a caminho: ele não se perde
  const hora = d.agora, t = noStage(d)[1]; await pg.waitForTimeout(60); await pg.evaluate(() => V3.ponte.cobrir(false)); sair(d, t); d.ev[d.ev.length - 1].t = hora + 5; chk('aviso repetido de janela não apaga um bip que está chegando', (await mandar(d)).length === 1, null);
  sair(d, s); d.ev[d.ev.length - 1].desfeito = true; Object.assign(s, {st: 'arm', ts: 0}); chk('bip que já chega desfeito não conta', igual(await mandar(d), []) && !(await vazio(s)), null);

  // ---------- o que se pergunta sobre o dia ----------
  chk('com gaiola fora e gaiola no stage, é a expedição', await dia() === 'expedicao', await dia());
  let x = comeco(); x.ini += 2; const vf4 = [8, 7, 6, 5].map(k => stagear(x, 'B', 1, 'r', k, 'VF4')); stagear(x, 'A', 3, 's', 0, 'VK2'); await mandar(x);
  chk('só com stage: a fase, as ruas e o último bip', await dia() === 'stage' && igual(await dia('ruas'), [{lado: 'B', rua: 1, letras: ['VF'], fora: [], gaiolas: 4}, {lado: 'A', rua: 3, letras: ['VK'], fora: [], gaiolas: 1}]) && (await dia('ultimo')).tipo === 'stage' && (await dia('ultimo')).rua === 3, [await dia('ruas'), await dia('ultimo')]);
  chk('rota que ainda não começou a sair não falta', igual(await dia('faltam'), []), null);
  sair(x, vf4[0]); await mandar(x); let falta = await dia('faltam');
  chk('uma VF4 saiu: faltam 3, cada uma com o lugar dela', falta.length === 1 && falta[0].rota === 'VF4' && falta[0].n === 3 && falta[0].pontos.length === 3 && falta[0].pontos.every(p => p.length === 2 && p.every(Number.isFinite)), falta);
  for (const g of noStage(x)) sair(x, g); await mandar(x); chk('saíram todas: não falta nada e o dia acabou', igual(await dia('faltam'), []) && await dia() === 'fim', [await dia('faltam'), await dia()]);

  // ---------- o novo dia, e um formato errado ----------
  x = comeco(); x.ini += 3; await mandar(x); await deCenario('novo dia: tudo volta ao começo');
  const solto = (await conta()).soltas; for (let i = 4; i < 9; i++) { for (const y of [cheio(), expedicao(), comeco()]) { y.ini += i; await mandar(y); } } await deCenario('cinco dias inteiros depois, nada sobrou'); chk('nem gaiola solta', (await conta()).soltas === solto, await conta());
  const torto = [null, 7, {}, {cages: 'x'}, {ini: x.ini, agora: x.agora, cages: [null, {}, {id: 1, r: ['VF1'], side: 'C', rua: 1, area: 'r', pos: 0, st: 'arm'}, {id: 2, r: [], side: 'B', rua: 1, area: 'r', pos: 0, st: 'arm'}, {id: 3, r: ['VF1'], side: 'B', rua: 9, area: 'r', pos: 0, st: 'arm'}, {id: 4, r: ['VF1'], side: 'B', rua: 1, area: 'r', pos: '<b>', st: 'arm'}], ev: [null, {seq: 'x'}, {seq: 9e9}]}];
  for (const t of torto) await mandar(t); await deCenario('formato errado: nada muda e nada quebra');
  chk('nenhum erro anotado', igual(await pg.evaluate(() => V3.erros), []), await pg.evaluate(() => V3.erros));

  chk('nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira);
  await g.fechar();
  console.log(falhas ? `dia no 4D: FALHAS: ${falhas}` : 'dia no 4D: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('dia no 4D: parou:', e); process.exit(1); });
