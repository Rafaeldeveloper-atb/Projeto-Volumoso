// Galpão 4D do volumoso · CENAS DAS ÁREAS: ninguém fica imóvel. Na Área BIG e em Tintas e Pneus, um gesto simples em volta; na Área PS, no
// recebimento, nos que abastecem o Flow e nos líderes, o gesto do trabalho de cada um. Cada cena é uma volta curta, que se repete sozinha.
'use strict';
V3.modulo('cenas-areas', V3 => {
  const {px, pz} = V3, sozinha = (nome, titulo, pausa, quem, roda) => V3.novaCena(nome, {titulo, pronta: false, sempre: true, pausa, roda: async c => c.junto((await c.junto(quem.map(q => c.chama(q)))).map((a, i) => roda(c, a, i)))});
  const confere = async (c, a, dx, dz) => {                            // dá uns passos, bipa e volta
    const {x, z, ry} = a.p.casa; c.passo('confere a próxima'); await a.pose('coletor', 0.3); await a.anda([[x + dx, z + dz]], {vel: 2}); await a.vira(ry); await a.pose('bipar', 0.35); await c.espera(c.acaso(0.8, 1.6)); await a.volta([], {vel: 2});
  };
  sozinha('area-big', 'Área BIG', [2, 5], ['area-big'], (c, a) => confere(c, a, 3.2, 0));
  sozinha('tintas', 'Tintas e Pneus', [2, 5], ['tintas'], (c, a) => confere(c, a, 2.6, 0.4));
  sozinha('area-ps', 'Área PS', [1, 3], ['area-ps'], async (c, a) => { c.passo('confere o que veio na caixa'); await a.olha([a.x - 2, a.z + 1]); await c.espera(1.2); await a.pose('explica', 0.5); await c.espera(1); await c.junto([a.olha(null), a.pose(a.p.casa.pose, 0.5)]); });
  sozinha('abastece', 'Quem abastece a esteira', [0.8, 2], ['flow-1', 'flow-2'], async (c, a, i) => { await c.espera(i * 1.3); c.passo('pega o próximo volume'); await a.vira(Math.PI); await c.espera(0.6); await a.vira(0); await c.espera(0.8); });
  sozinha('lideres', 'Líderes', [3, 8], ['lider-b', 'lider-topo'], async (c, a, i) => { const {x, z} = a.p.casa; c.passo('anda e anota'); await a.anda([[x + (i ? 4 : 0), z + (i ? 0 : -5)]], {vel: 2.2}); await c.espera(c.acaso(1.5, 3)); await a.volta([], {vel: 2.2}); });
  sozinha('recebimento', 'Recebimento', [2, 4], ['recebimento'], async (c, a) => { c.passo('confere o palete que chegou'); await a.olha([px(2240), pz(200)]); await c.espera(1.4); await a.olha([px(2100), pz(300)]); await c.espera(1.2); await a.olha(null); });
}, 80);
