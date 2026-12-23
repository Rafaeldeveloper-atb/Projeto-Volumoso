// Galpão 4D do volumoso · CENAS DO GOLEIRO: o PS sai do posto e conversa com o goleiro; enquanto isso, alguém pega a gaiola do
// reprocesso e a empurra pelo corredor da expedição, sobe o corredor do Lado B e a devolve na bancada do Flow, seguindo as setas do chão.
'use strict';
V3.modulo('cenas-goleiro', V3 => {
  const {px, pz} = V3, T = V3.tempo, SOBE = V3.gaiolas.corredor.B + 1.05, CORREDOR = pz(1498), FLOW = pz(235);      // SOBE: o lado do corredor que as gaiolas de saída não usam
  V3.novaCena('conversa', {titulo: 'O PS conversa com o goleiro', pronta: false, sempre: true, pausa: [5, 11], async roda(c) {
    const [ps, gol] = await c.junto([c.chama('ps'), c.chama('goleiro')]), perto = [px(1556), pz(1402)];
    c.passo('o PS vai até o goleiro'); await ps.pose('parado', 0.4); await ps.anda([[px(1590), pz(1418)], perto], {vel: 2.4}); await c.junto([ps.vira(gol), gol.pose('parado', 0.4).then(() => gol.vira(ps))]);
    for (let i = 0; i < 4; i++) { const [fala, ouve] = i % 2 ? [gol, ps] : [ps, gol]; c.passo(i % 2 ? 'o goleiro responde' : 'o PS fala'); await c.junto([fala.pose(i > 1 ? 'aponta' : 'explica', 0.45), ouve.pose('ouve', 0.45)]); await c.espera(c.acaso(1.6, 2.6)); }
    c.passo('cada um volta para o posto'); await c.junto([gol.volta(), ps.volta([[px(1590), pz(1418)]], {vel: 2.4})]);
  }});

  const ladoALivre = () => T.indo.every(a => a.g.a.rua.lado === 'B' || a.g.x < px(1100));      // ninguém vindo do Lado A pelo mesmo corredor
  V3.novaCena('reprocesso', {titulo: 'O reprocesso volta para o Flow', pronta: false, sempre: true, pausa: [12, 26], async roda(c) {
    const g = V3.reprocesso[0], casa = {x: g.x, z: g.z}; g.desenha = () => V3.gaiolas.desenhar(g); c.depois(() => { Object.assign(g, casa, {ry: 0, s: 1}); g.desenha(); });
    const a = c.entra({x: 0, z: -99, some: true}); c.passo('alguém vem buscar o reprocesso'); await a.entraPor('corredor', [[px(1500), CORREDOR], [px(1330), CORREDOR], [px(1330), g.z - 1.95], [g.x, g.z - 1.95]], {raio: 1}); await a.vira(0);
    await c.quando(ladoALivre); c.passo('empurra a gaiola pelo corredor da expedição'); await a.empurra(g, [[g.x, CORREDOR], [SOBE, CORREDOR], [SOBE, FLOW], [px(1255), FLOW]]);
    c.passo('o reprocesso está de volta na bancada do Flow'); await a.pose('parado', 0.4); await c.espera(2.5);
    c.passo('quem trouxe volta para o corredor'); await a.anda([[px(1190), FLOW + 1.2], [SOBE, FLOW + 1.2]], {embalo: true}); await a.saiPor('expedicao', [[SOBE, V3.PASSAGENS.expedicao.pe]]);
  }});
}, 80);
