// Galpão 4D do volumoso · CENAS DAS ÁREAS: ninguém fica imóvel. Na Área BIG e em Tintas e Pneus, uma volta simples pela fila de volumes, com o
// coletor; nos líderes, a ronda com a prancheta. Cada cena é curta e se repete sozinha. As da parte de cima do galpão ficam em topo.js.
'use strict';
V3.modulo('cenas-areas', V3 => {
  const area = (nome, titulo, pausa, quem, roda) => V3.novaCena(nome, {titulo, pronta: true, sempre: true, pausa, roda: async c => c.junto((await c.junto(quem.map(q => c.chama(q)))).map((a, i) => roda(c, a, i)))});
  /** Percorre um corredor entre duas filas de volumes: n paradas, sempre para o mesmo lado, e volta para casa. z: a linha por onde anda; filas: o z das duas filas. */
  const confere = async (c, a, {xs, z, filas, y}, n) => {
    const l = xs.slice(); while (l.length > n) l.splice(Math.floor(c.acaso(0, l.length)), 1); const casa = a.p.casa.x; l.sort((p, q) => Math.abs(p - casa) - Math.abs(q - casa)); await a.pose('coletor', 0.35);
    for (const x of l) {
      const alvo = {x, y, z: c.sorteia(filas)}; c.passo('confere mais um volume'); await a.anda([[x + c.acaso(-0.4, 0.4), z]], {vel: 2.1}); await a.vira(alvo); a.mira(alvo, 0.3); await a.pose(V3.mirar(a.p, alvo), 0.42, {antes: 0.25, depois: 0.35}); await c.espera(c.acaso(0.4, 0.8));
      a.mira(null, 0.3); await a.pose('coletor', 0.42); await c.espera(c.acaso(0.5, 1.3));
    }
    c.passo('volta para o lugar'); await a.volta([[casa + Math.sign(l[0] - casa) * 0.8, z]], {vel: 2.1});
  };
  area('area-big', 'Área BIG', [3, 7], ['area-big'], (c, a) => confere(c, a, {xs: [-41, -38.4, -35.6, -32.8, -30.2], z: -6.15, filas: [-7.9, -3.9], y: 1.5}, 3));
  area('tintas', 'Tintas e Pneus', [3, 7], ['tintas'], (c, a) => confere(c, a, {xs: [-43.4, -40.7, -35.5, -32.9, -30.2], z: 19.2, filas: [17, 21.4], y: 1.3}, 3));
  // cada ronda: [x, z, para onde olha]
  const RONDAS = [[[-25.3, 1.45], [-28.6, 1.4, {x: -28.6, y: 1.8, z: -1}], [-33.4, 1.4, {x: -33.8, y: 1.6, z: 3.6}]], [[-1.8, -34.5, {x: -2.4, y: 1.9, z: -38.4}], [-6.4, -34.3, {x: -6.8, y: 1.7, z: -38.4}]]];
  area('lideres', 'Líderes', [5, 11], ['lider-b', 'lider-topo'], async (c, a, i) => {
    const r = RONDAS[i]; for (const [x, z, alvo] of r) {
      await a.anda([[x, z]], {vel: 2.2}); if (!alvo) continue; c.passo('olha os volumes e anota na prancheta'); await a.vira(alvo); a.mira(alvo, 0.4); await c.espera(c.acaso(1.2, 2)); a.mira({x: alvo.x + 2, y: alvo.y, z: alvo.z}, 0.6); await c.espera(c.acaso(0.8, 1.4)); a.mira(null, 0.4); await c.espera(c.acaso(1.6, 2.8));
    }
    await a.volta(r.filter(p => !p[2]).map(p => [p[0], p[1]]), {vel: 2.2});
  });
}, 80);
