// O diretor do Galpão 4D: quando um bip vira animação, quem aparece, quem leva a gaiola e o que acontece quando muita coisa chega junta. Roda no
// galpão em modo painel, com o relógio na mão; o teste manda o dia e diz qual rua está aberta.
//   node telas/diretor.test.js
'use strict';
const {abrirGalpao} = require('./galpao');
const {comeco, stagear, sair, desfazer, G} = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 500)); } };

async function preparar(g, calmo) {
  const pg = await g.pagina({passo: true, calmo, tam: {width: 320, height: 200}, busca: {painel: 1, rapido: 1, semao: 1}}); chk('tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  await pg.evaluate(() => {
    const rua = (lado, n) => (n ? V3.RUAS.find(r => r.lado === lado && r.n === n) : V3.ruaXpt[lado]); const chama = V3.figurante, dele = new Set(); V3.figurante = o => { const p = chama(o); if (p) dele[o.vulto === 0 ? 'add' : 'delete'](p); return p; };      // dele: quem o diretor chamou, sem quem passa ao fundo
    window.sorte = v => { Math.random = () => v; }; sorte(0.99);
    window.abre = (lado, n, mais) => { const v = lado ? (n ? {tipo: 'rua', lado, rua: n} : {tipo: 'xpt', lado}) : {tipo: 'geral'}; V3.ponte.mostrar(Object.assign({lado: lado || '', rua: lado ? n : null}, mais)); V3.ponte.ver(v, {ja: true}); };
    window.olha = (lado, n) => { const f = V3.frenteDaRua(rua(lado, n)), l = V3.saida.indo(); return {frente: V3.pessoas.filter(p => !p.some && p.vulto > 0.5 && Math.hypot(p.x - f.x, p.z - f.z) < 0.7).length, naRua: V3.diretor.naRua(), andando: V3.diretor.andando(), indo: l.length, junto: l.filter(o => V3.pessoas.some(p => !p.some && p.vulto > 0.5 && Math.hypot(p.x - o.x, p.z - o.z) < 3)).length,
      soltas: V3.gaiolas.lista.filter(g => g && g.solta).length, tortas: V3.gaiolas.lista.filter(g => g && (g.dx || g.dz)).length, gente: [...dele].filter(p => !p.some).length, rotulos: V3.rotulos.caixas().map(c => c.estilo + ' ' + c.txt), erros: V3.erros.slice()}; };
    window.lugar = id => { const g = V3.gaiolas.lista.find(g => g && g.id === id); return g ? {x: g.x, z: g.z, solta: !!g.solta, rota: g.rota} : null; };
  }); return pg;
}

(async () => {
  const g = await abrirGalpao(), pg = await preparar(g), anda = (s, passo = 0.05) => pg.evaluate(([s, p]) => V3.adiantar(s, p), [s, passo]), abre = (...a) => pg.evaluate(a => abre(...a), a), olha = (l, n) => pg.evaluate(([l, n]) => olha(l, n), [l, n]), sorte = v => pg.evaluate(v => sorte(v), v), lugar = c => pg.evaluate(id => lugar(id), c.id);
  const d = comeco(), entra = (l, r, a, k, rota) => stagear(d, l, r, a, k, rota, {dev: 'c' + l + r}), mandar = () => pg.evaluate(d => V3.ponte.estado(d), d);
  const B3 = Array.from({length: 18}, (_, k) => entra('B', 3, 'r', k, 'VS' + (k % 9 + 1))), B5 = [0, 1].map(k => entra('B', 5, 'r', k, 'VW1')), A2 = [0, 1].map(k => entra('A', 2, 'r', k, 'VJ1')), X = [0, 1].map(k => entra('B', 0, 'x', k, 'XPT' + (k + 1)));
  await mandar(); await abre(); await anda(0.5); let v = await olha('B', 3); chk('o dia que já estava lá não anima ninguém', !v.naRua.length && !v.andando, v);

  // ---------- nenhuma rua aberta ----------
  const novo = entra('B', 5, 'r', 2, 'VW3'); await mandar(); await anda(1.2); v = await olha('B', 5); chk('rua fechada, stage: ninguém aparece, e a gaiola que entrou mostra a rota', v.frente === 0 && v.rotulos.includes('novo VW3'), v);
  sair(d, novo); await mandar(); await anda(0.1); v = await olha('B', 5); chk('rua fechada, saída: a gaiola some do lugar na hora, sem ninguém', !v.naRua.length && !v.andando && !v.soltas && !(await lugar(novo)), v);
  await sorte(0.001); entra('A', 2, 'r', 2, 'VJ3'); await mandar(); await anda(0.8); v = await olha('A', 2); chk('no sorteio, um bip de rua fechada aparece animado', v.frente === 1, v);
  entra('B', 5, 'r', 3, 'VW4'); await mandar(); await anda(1); v = await olha('B', 5); chk('e nunca dois em menos de 3 minutos', v.frente === 0 && v.naRua.join() === 'A2', v);
  await anda(13); v = await olha('A', 2); chk('com a rua fechada, a pessoa vai embora logo', !v.naRua.length && v.gente === 0, v);
  await anda(170, 1); entra('B', 5, 'r', 4, 'VW5'); await mandar(); await anda(0.8); v = await olha('B', 5); chk('depois de 3 minutos o sorteio vale de novo', v.frente === 1, v); await sorte(0.99); await anda(14);

  // ---------- a rua aberta: stage ----------
  await abre('B', 5); entra('B', 5, 'r', 5, 'VW6'); await mandar(); await anda(0.6); v = await olha('B', 5); chk('rua aberta, stage: em meio segundo há uma pessoa em frente a ela', v.frente === 1, v);
  for (const k of [6, 7, 8, 9, 10]) entra('B', 5, 'r', k, 'VW7'); await mandar(); await anda(1); v = await olha('B', 5); chk('cinco bips juntos: continua uma pessoa só', v.frente === 1 && v.naRua.join() === 'B5' && v.gente === 1, v);
  await anda(60, 0.25); v = await olha('B', 5); chk('ela não some enquanto a rua está aberta', v.frente === 1, v);
  await abre('B', 3); await anda(13, 0.1); v = await olha('B', 5); chk('o gestor abriu outra rua: a de antes esvazia', !v.naRua.length, v);

  entra('B', 3, 's', G.B[2].sslots.length, 'VS1'); await mandar(); await anda(0.6); v = await olha('B', 3); chk('stage na sombra, além do desenho: quem bipou aparece do mesmo jeito', v.frente === 1 && !v.erros.length, v); await anda(4);

  // ---------- a rua aberta: saída ----------
  const p0 = await lugar(B3[2]); sair(d, B3[2]); await mandar(); await anda(0.6); v = await olha('B', 3); let onde = await lugar(B3[2]); chk('saída: uma pessoa em frente à rua, e a gaiola ainda no lugar exato dela', v.frente === 1 && v.andando === 1 && onde && onde.x === p0.x && onde.z === p0.z && onde.solta, {v, onde, p0});
  await anda(3); v = await olha('B', 3); chk('outra pessoa vem até a gaiola, e quem bipou fica', v.frente === 1 && v.indo === 1 && v.junto === 1 && v.gente === 2, v); await anda(3); v = await olha('B', 3); chk('em cima dela, só a rota', v.rotulos.filter(t => t.startsWith('cam ')).join() === 'cam VS3', v.rotulos);
  for (let t = 0; t < 60 && (v = await olha('B', 3)).andando; t += 2) await anda(2); chk('a gaiola e quem leva somem na expedição; quem bipou continua', !v.andando && !v.soltas && !v.tortas && v.frente === 1 && v.gente === 1 && !(await lugar(B3[2])), v);

  // ---------- desfazer ----------
  sair(d, B3[4]); await mandar(); await anda(0.3); desfazer(d, B3[4]); await mandar(); await anda(0.2); v = await olha('B', 3); onde = await lugar(B3[4]); chk('desfeito antes de alguém pegar: a gaiola continua no lugar, com a rota', !v.andando && !v.soltas && onde && !onde.solta && onde.rota === 'VS5', {v, onde});
  sair(d, B3[4]); await mandar(); await anda(6); chk('saindo de novo', (await olha('B', 3)).indo === 1); desfazer(d, B3[4]); await mandar(); await anda(0.2); v = await olha('B', 3); onde = await lugar(B3[4]); chk('desfeito no meio do caminho: ela some dali e volta ao lugar', !v.andando && !v.soltas && onde && !onde.solta && v.frente === 1, {v, onde}); await anda(2); chk('e as vizinhas que se afastaram voltam', !(await olha('B', 3)).tortas);

  sair(d, B3[4]); await mandar(); await anda(6); const ia = (await olha('B', 3)).indo; desfazer(d, B3[4]); d.agora += 60000; await mandar(); await anda(0.2); v = await olha('B', 3); onde = await lugar(B3[4]); chk('o aviso de desfeito chegou com um minuto de atraso: a gaiola não fica em dois lugares', ia === 1 && !v.andando && !v.soltas && onde && !onde.solta, {ia, v, onde}); await anda(2);

  // ---------- muita coisa ao mesmo tempo ----------
  const max = await pg.evaluate(() => V3.saida.maximo); for (const c of B3.slice(5, 17)) sair(d, c); await mandar(); v = await olha('B', 3); chk('doze saídas juntas: só anda o combinado, e as outras somem do lugar na hora', v.andando === max && v.soltas === max, {v, max});
  await anda(4); v = await olha('B', 3); chk('e continua uma pessoa só em frente à rua', v.frente === 1 && v.naRua.length === 1, v);
  await abre('A', 2); sair(d, A2[0]); await mandar(); await anda(1); v = await olha('A', 2); chk('com o galpão no limite, a saída da rua aberta ainda mostra quem bipou, e a gaiola some do lugar', v.frente === 1 && v.andando === max && !(await lugar(A2[0])), v); await abre('B', 3);
  let seg = 4; for (; seg < 236 && (v = await olha('B', 3)).andando; seg += 6) await anda(6, 0.06); chk('todas chegam ao fim antes do limite de 4 minutos', !v.andando && !v.soltas && !v.tortas && v.gente === 1, {v, seg});

  // ---------- a rota aberta, o XPT, a janela por cima e o passeio ----------
  await abre('B', 3, {rota: 'VS1', ids: [B3[0].id]}); sair(d, B3[1]); await mandar(); await anda(0.3); v = await olha('B', 3); chk('com uma rota aberta, a saída de outra rota não anima', !v.andando, v); sair(d, B3[0]); await mandar(); await anda(4); v = await olha('B', 3); chk('a da rota aberta anima', v.indo === 1 && v.frente === 1, v);
  await pg.evaluate(() => V3.ponte.cobrir(true)); await anda(0.2); v = await olha('B', 3); chk('uma janela por cima: nenhuma gaiola fica no meio do caminho', !v.andando && !v.soltas, v); await pg.evaluate(() => V3.ponte.cobrir(false)); await anda(0.2); v = await olha('B', 3); chk('fechou a janela: a pessoa está no lugar dela', v.frente === 1 && v.gente === 1, v);
  await pg.evaluate(() => { V3.vistas.ir({tipo: 'passeio'}); }); await anda(20, 0.1); await pg.evaluate(() => { V3.vistas.sair(); }); await anda(1.5); v = await olha('B', 3); chk('depois do passeio, quem bipou continua em frente à rua, que não foi fechada', v.frente === 1 && await pg.evaluate(() => V3.vistas.atual().tipo) === 'rua', v);
  await abre('B', 0); await anda(13, 0.1); sair(d, X[0]); await mandar(); await anda(1); v = await olha('B', 0); chk('no XPT aberto, quem bipou aparece', v.frente === 1 && v.andando === 1, v); await anda(4); v = await olha('B', 0); chk('e a gaiola some do lugar no bip da prancheta', !v.andando && !v.soltas && v.gente === 1, v); await anda(0.5);
  await abre('B', 3); await anda(13, 0.1); await pg.evaluate(() => V3.irPara('passeio')); await anda(2); entra('B', 3, 'i', 0, 'VS1'); await mandar(); await anda(1); v = await olha('B', 3); chk('no passeio nenhuma rua está aberta: o bip entra sem animação, e nada fica escrito na tela', v.frente === 0 && !v.rotulos.length && !(await lugar(d.cages[d.cages.length - 1])).solta, v);
  await abre('B', 3); await anda(3); chk('pediram outra vista: o passeio para, e a câmera fica nela', await pg.evaluate(() => !V3.noPasseio() && V3.vistas.atual().tipo === 'rua' && !V3.voando()));

  await pg.evaluate(() => { V3.fluidez.semToque(600001); }); await anda(1); entra('B', 3, 'i', 2, 'VS3'); await mandar(); await anda(1); v = await olha('B', 3); chk('no modo standby também: sem ninguém a mais e sem nada escrito', await pg.evaluate(() => V3.descansando()) && v.gente === 0 && !v.rotulos.length, v);
  await pg.evaluate(() => { V3.ponte.ver({tipo: 'lado', lado: 'A'}); V3.fluidez.semToque(600001); }); await anda(1); const segue = await pg.evaluate(() => V3.descansando()); await pg.evaluate(() => { V3.fluidez.semToque(0); }); await anda(1); chk('o painel mudou de lugar durante o standby: ele segue, e ao acordar a câmera vai para o lugar novo', segue && await pg.evaluate(() => !V3.descansando() && V3.vistas.atual().tipo === 'lado' && !V3.noPasseio())); await abre('B', 3);

  // ---------- muito tempo parado, e o novo dia ----------
  entra('B', 3, 'i', 1, 'VS2'); await mandar(); await anda(1); await anda(600, 1); v = await olha('B', 3); chk('dez minutos com a rua aberta: a pessoa continua', v.frente === 1, v); await anda(320, 1); v = await olha('B', 3); chk('quinze minutos sem nenhum bip: ela foi embora', v.frente === 0 && v.gente === 0, v);
  sair(d, B3[17]); await mandar(); await anda(5); chk('mais uma saindo', (await olha('B', 3)).indo === 1); d.ini++; d.cages = []; d.ev = []; await mandar(); await anda(1); v = await olha('B', 3); chk('novo dia: tudo para e todos vão embora', !v.andando && !v.soltas && !v.naRua.length && v.gente === 0, v); chk('nenhum erro anotado', !v.erros.length, v.erros); await pg.close();

  // ---------- quem pede pouco movimento no aparelho ----------
  const pc = await preparar(g, true), dc = comeco(), c1 = stagear(dc, 'B', 3, 'r', 0, 'VS1'); await pc.evaluate(d => { V3.ponte.estado(d); abre('B', 3); return V3.adiantar(0.5); }, dc); stagear(dc, 'B', 3, 'r', 1, 'VS2'); v = await pc.evaluate(async d => { V3.ponte.estado(d); await V3.adiantar(1); return olha('B', 3); }, dc); chk('pouco movimento: a pessoa aparece, parada', v.frente === 1 && !v.andando, v);
  sair(dc, c1); v = await pc.evaluate(async d => { V3.ponte.estado(d); await V3.adiantar(0.1); return olha('B', 3); }, dc); chk('pouco movimento: a gaiola que sai some do lugar', !v.andando && !v.soltas && v.frente === 1 && !v.erros.length, v);

  chk('nenhum aviso no console', !g.sujeira.length, g.sujeira.slice(0, 4)); await g.fechar();
  console.log(`diretor: ${falhas ? `FALHAS: ${falhas}` : 'tudo certo'} · verificações ok: ${ok}`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('FALHA o teste parou', e.stack); process.exit(1); });
