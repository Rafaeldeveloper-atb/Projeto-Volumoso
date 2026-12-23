// Galpão 4D do volumoso · CENAS DA PARTE DE CIMA: na Área PS, no recebimento e com quem abastece o Flow, o gesto do trabalho de cada um.
// Cada cena é uma volta curta, que se repete sozinha.
'use strict';
V3.modulo('cenas-topo', V3 => {
  const {px, pz} = V3, sozinha = (nome, titulo, pausa, quem, roda) => V3.novaCena(nome, {titulo, pronta: false, sempre: true, pausa, roda: async c => c.junto((await c.junto(quem.map(q => c.chama(q)))).map((a, i) => roda(c, a, i)))});
  sozinha('area-ps', 'Área PS', [1, 3], ['area-ps'], async (c, a) => { c.passo('confere o que veio na caixa'); await a.olha([a.x - 2, a.z + 1]); await c.espera(1.2); await a.pose('explica', 0.5); await c.espera(1); await c.junto([a.olha(null), a.pose(a.p.casa.pose, 0.5)]); });
  sozinha('abastece', 'Quem abastece a esteira', [0.8, 2], ['flow-1', 'flow-2'], async (c, a, i) => { await c.espera(i * 1.3); c.passo('pega o próximo volume'); await a.vira(Math.PI); await c.espera(0.6); await a.vira(0); await c.espera(0.8); });
  sozinha('recebimento', 'Recebimento', [2, 4], ['recebimento'], async (c, a) => { c.passo('confere o palete que chegou'); await a.olha([px(2240), pz(200)]); await c.espera(1.4); await a.olha([px(2100), pz(300)]); await c.espera(1.2); await a.olha(null); });
}, 80);
