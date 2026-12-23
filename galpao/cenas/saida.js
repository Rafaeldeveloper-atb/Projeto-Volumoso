// Galpão 4D do volumoso · CENA: simular saída. Uma pessoa com a prancheta numa mão e o coletor na outra bipa o QR da gaiola e, depois, o
// QR da expedição, atrás da prancheta. Só então aparece OUTRA pessoa, que leva a gaiola pelo corredor até a expedição e some lá no fim.
'use strict';
V3.modulo('cena-saida', V3 => {
  const T = V3.tempo, GA = V3.gaiolas, VAO = 1.55, prontas = () => T.livres().filter(p => p.area === 'r' && p.k > 8);      // as da ponta da fileira de baixo: já podem sair

  V3.novaCena('saida', {titulo: 'Simular saída', pronta: false, pode: () => prontas().length > 0, async roda(c, dados) {
    const p = dados.gaiola || c.sorteia(prontas()), g = p.g, rua = p.rua, B = rua.lado === 'B', s = B ? -1 : 1, z = g.z + VAO, corr = GA.corredor[rua.lado] + 1.6; c.prende(p); dados.gaiola = p;
    const a = c.entra({x: g.x + s * 4.5, z, ry: -s * Math.PI / 2, pose: 'saida'});
    c.passo(`a pessoa da prancheta chega na gaiola ${V3.codigoDe(p)}`);
    const [painel] = await c.junto([c.tela('painel', {ver: {v: 'rua', side: rua.lado, r: rua.n}}), c.camera([g.x + s * 5.5, 10.5, z + 9], [g.x + s * 0.8, 1.8, z - 0.6], 1.8), a.anda([[g.x + s * 0.4, z]], {vel: 2.2}).then(() => a.vira(g))]);
    await a.pose('miraSaida', 0.35); await c.bip(a, V3.pontoDoQr(g)); c.passo('1º bip · o QR da gaiola'); await c.espera(1);
    await a.pose('viraPrancheta', 0.5); await c.bip(a, a.naMao('prancheta'), {anel: false}); c.passo('2º bip · o QR da expedição, atrás da prancheta'); painel.saida(p); await c.espera(1.2);
    await a.pose('saida', 0.4); await a.anda([[g.x - s * 1.2, z]], {vel: 2}); await a.vira(s * Math.PI / 2);
    c.passo('outra pessoa vem buscar a gaiola'); const b = c.entra({x: corr, z: z - 13, pose: 'parado'}); c.segue(b, {de: [s * 6, 10, 12], macio: 1.6}); await b.anda([[corr, z]], {embalo: true});
    c.passo(`${p.rota} a caminho da vaga ${p.vaga}`); const levou = b.leva(p); await c.quando(() => !p.g); a.vaiEmbora('expedicao', [[corr, z], [corr, V3.PASSAGENS.expedicao.pe]]);
    await levou; c.passo('a gaiola e quem levava sumiram na expedição'); await c.espera(0.8);
  }});
}, 80);
