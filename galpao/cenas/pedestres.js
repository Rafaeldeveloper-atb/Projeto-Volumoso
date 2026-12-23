// Galpão 4D do volumoso · CENA: caminho seguro. Três pessoas andam pela faixa verde de pedestres. Quem vai para a esquerda some na
// passagem da expedição; quem vai para a direita some na passagem do começo do corredor. Pouco depois, alguém volta por uma delas.
// Cada sentido tem a sua mão, e ninguém passa por dentro de ninguém: quem espera a passagem espera na própria mão, em fila.
'use strict';
V3.modulo('cena-pedestres', V3 => {
  const {px} = V3, VAI = 43.74, VEM = 45.1, PONTA = {expedicao: px(216), corredor: px(2109)}, MAO = {expedicao: VEM, corredor: VAI};
  V3.novaCena('pedestres', {titulo: 'Caminho seguro', pronta: true, sempre: true, async roda(c) {
    // ninguém encosta em quem vai na frente, na mesma mão e no mesmo sentido; e a gaiola que vem vindo passa primeiro
    const fila = (a, para) => { const s = para === 'expedicao' ? -1 : 1; return () => { let v = 9; for (const q of V3.pessoas) if (q !== a.p && !q.some && Math.abs(q.z - a.z) < 0.9) { const f = (q.x - a.x) * s; if (f > 0 && f < 3) v = Math.min(v, Math.max(0, f - 1.7) * 3); } for (const g of V3.saida ? V3.saida.indo() : []) { const f = (g.x - a.x) * s; if (f > -1 && f < 5.5 && Math.abs(g.z - a.z) < 2.9) v = 0; } return v; }; };
    const anda = async (x, para) => {                                  // cada um no seu ritmo; a primeira volta já começa no meio da faixa
      let a = c.entra({x: px(x), z: MAO[para], ry: para === 'expedicao' ? -Math.PI / 2 : Math.PI / 2, anda: 1});
      for (;;) {
        const q = V3.PASSAGENS[para]; await a.anda([[PONTA[para], MAO[para], () => c.passagemLivre(q, a.p)], [q.x - q.lado * 3, q.pe], [q.fora, q.pe]], {vel: c.acaso(3.2, 3.7), raio: 2.4, teto: fila(a, para)}); a.sai(); await c.espera(c.acaso(2, 9));
        const de = c.sorteia(['expedicao', 'corredor']); para = de === 'expedicao' ? 'corredor' : 'expedicao'; a = c.entra({x: 0, z: -99, some: true}); await a.entraPor(de, [[PONTA[de], MAO[para]]], {raio: 2.4, embalo: true, vel: 3.4, teto: fila(a, para)});
      }
    };
    await c.junto([anda(560, 'expedicao'), anda(1240, 'expedicao'), anda(1760, 'corredor')]);
  }});
}, 80);
