// Galpão 4D do volumoso · CENAS DAS ÁREAS: ninguém fica imóvel. Na Área BIG e em Tintas e Pneus, um gesto simples em volta; nos líderes, a
// ronda com a prancheta. Cada cena é uma volta curta, que se repete sozinha. As da parte de cima do galpão ficam em topo.js.
'use strict';
V3.modulo('cenas-areas', V3 => {
  const sozinha = (nome, titulo, pausa, quem, roda) => V3.novaCena(nome, {titulo, pronta: false, sempre: true, pausa, roda: async c => c.junto((await c.junto(quem.map(q => c.chama(q)))).map((a, i) => roda(c, a, i)))});
  const confere = async (c, a, dx, dz) => {                            // dá uns passos, bipa e volta
    const {x, z, ry} = a.p.casa; c.passo('confere a próxima'); await a.pose('coletor', 0.3); await a.anda([[x + dx, z + dz]], {vel: 2}); await a.vira(ry); await a.pose('bipar', 0.35); await c.espera(c.acaso(0.8, 1.6)); await a.volta([], {vel: 2});
  };
  sozinha('area-big', 'Área BIG', [2, 5], ['area-big'], (c, a) => confere(c, a, 3.2, 0));
  sozinha('tintas', 'Tintas e Pneus', [2, 5], ['tintas'], (c, a) => confere(c, a, 2.6, 0.4));
  sozinha('lideres', 'Líderes', [3, 8], ['lider-b', 'lider-topo'], async (c, a, i) => { const {x, z} = a.p.casa; c.passo('anda e anota'); await a.anda([[x + (i ? 4 : 0), z + (i ? 0 : -5)]], {vel: 2.2}); await c.espera(c.acaso(1.5, 3)); await a.volta([], {vel: 2.2}); });
}, 80);
