// Galpão 4D do volumoso · CENA: caminho seguro. Três pessoas andam pela faixa verde de pedestres, de ponta a ponta. Ela sai reta pelos dois lados
// do galpão: quem chega ao fim segue por ela e some lá fora, sem pisar no corredor das gaiolas. Pouco depois, alguém entra por uma das pontas.
// Cada sentido tem a sua mão, e ninguém passa por dentro de ninguém: quem anda mais depressa segura o passo atrás de quem vai na frente.
'use strict';
V3.modulo('cena-pedestres', V3 => {
  const {px} = V3, P = V3.PASSAGENS, MAO = {expedicao: 45.1, corredor: 43.74};      // o lado para onde vai → a linha (z) por onde anda
  V3.novaCena('pedestres', {titulo: 'Caminho seguro', pronta: true, sempre: true, async roda(c) {
    const naMao = (a, z) => V3.pessoas.filter(q => q !== a && !q.some && Math.abs(q.z - z) < 0.5);
    const fila = (a, s) => () => { let v = 9; for (const q of naMao(a.p, a.z)) { const f = (q.x - a.x) * s; if (f > 0 && f < 3) v = Math.min(v, Math.max(0, f - 1.7) * 3); } return v; };
    const anda = async (x, para) => {                                  // cada um no seu ritmo; a primeira volta já começa no meio da faixa
      for (;;) {
        const s = P[para].lado, z = MAO[para]; await c.quando(() => !naMao(null, z).some(q => Math.abs(q.x - x) < 4)); const a = c.entra({x, z, ry: s * Math.PI / 2, anda: 1}); a.p.embalo = 3;
        await a.anda([[P[para].fora, z]], {vel: c.acaso(3.2, 3.7), embalo: true, teto: fila(a, s)}); a.sai(); await c.espera(c.acaso(2, 9));
        para = c.sorteia(['expedicao', 'corredor']); x = P[para === 'expedicao' ? 'corredor' : 'expedicao'].fora;
      }
    };
    await c.junto([anda(px(560), 'expedicao'), anda(px(1240), 'expedicao'), anda(px(1760), 'corredor')]);
  }});
}, 80);
