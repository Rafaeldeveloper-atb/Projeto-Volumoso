// Galpão 4D do volumoso · CENA: simular stage. Uma pessoa com o coletor, numa rua sorteada, bipa as gaiolas uma por uma, da esteira
// para o corredor. Do lado, a réplica do painel mostra a mesma rua: a cada bip, o quadradinho daquela gaiola acende.
'use strict';
V3.modulo('cena-stage', V3 => {
  const T = V3.tempo, GA = V3.gaiolas, VAO = 1.55;                     // VAO: do meio da gaiola ao meio do vão por onde se anda
  // gaiolas vizinhas da fileira de baixo, da esteira (17) para o corredor (9): a frente delas dá para o vão entre uma rua e outra
  const fila = rua => { const l = []; for (let k = 17; k > 8; k--) { const p = T.plano.find(p => p.rua === rua && p.area === 'r' && p.k === k && p.g && !p.g.y); if (p) l.push(p); else if (l.length) break; } return l; };
  const ruas = () => V3.RUAS.filter(r => fila(r).length > 2);

  V3.novaCena('stage', {titulo: 'Simular stage', pronta: false, pode: () => ruas().length > 0, async roda(c, {rua = c.sorteia(ruas()), quantas = 4}) {
    const l = fila(rua).slice(0, quantas), B = rua.lado === 'B', s = B ? -1 : 1, z = l[0].g.z + VAO, corr = GA.corredor[rua.lado] + 1.6, saida = B ? 'expedicao' : 'corredor'; l.forEach(p => c.prende(p));
    const meio = (l[0].g.x + l[l.length - 1].g.x) / 2, a = c.entra({x: l[0].g.x - s * 0.5, z, ry: s * Math.PI / 2, pose: 'coletor'});
    c.passo(`uma pessoa com o coletor na rua ${rua.n} do Lado ${rua.lado}`);
    const [painel] = await c.junto([c.tela('painel', {sem: l, ver: {v: 'rua', side: rua.lado, r: rua.n}}), c.camera([meio + s * 5, 12, z + 10.5], [meio, 1.4, z - 0.6], 1.8)]);
    c.segue(a, {de: [s * 4.5, 10.4, 10.2]});
    for (const [i, p] of l.entries()) {
      const g = p.g; if (i) await a.anda([[g.x - s * 0.5, z]], {vel: 2.2}); await c.junto([a.vira(g), a.pose('mira', 0.35)]);
      await c.bip(a, V3.pontoDoQr(g)); painel.stage(p); c.passo(`bip ${i + 1} de ${l.length} · ${V3.codigoDe(p)} · ${p.rota} entra na rua ${rua.n}`); await c.espera(1);
      await c.junto([a.pose('coletor', 0.3), a.vira(s * Math.PI / 2)]);
    }
    c.passo('stage da rua completo'); await c.espera(1.4); a.vaiEmbora(saida, [[corr, z], [corr, V3.PASSAGENS[saida].pe]]);
  }});
}, 80);
