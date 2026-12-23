// Galpão 4D do volumoso · CENA: caminho seguro. Três pessoas andam pela faixa verde de pedestres. Quem vai para a esquerda some na
// passagem da expedição; quem vai para a direita some na passagem do começo do corredor. Pouco depois, alguém volta por uma delas.
'use strict';
V3.modulo('cena-pedestres', V3 => {
  const {px, pz} = V3, VAI = pz(1546), VEM = pz(1557), NA_FAIXA = {expedicao: [px(200), VEM], corredor: [px(2125), VAI]}, CHEGA = {expedicao: [px(200), VAI], corredor: [px(2125), VEM]};
  V3.novaCena('pedestres', {titulo: 'Caminho seguro', pronta: true, sempre: true, async roda(c) {
    const anda = async (x, para) => {                                  // cada um no seu ritmo; a primeira volta já começa no meio da faixa
      let a = c.entra({x: px(x), z: NA_FAIXA[para][1], ry: para === 'expedicao' ? -Math.PI / 2 : Math.PI / 2, anda: 1});
      for (;;) {
        await a.saiPor(para, [NA_FAIXA[para]], {vel: c.acaso(2.6, 3.1), raio: 2.4}); await c.espera(c.acaso(2, 9));
        const de = c.sorteia(['expedicao', 'corredor']); para = de === 'expedicao' ? 'corredor' : 'expedicao'; a = c.entra({x: 0, z: -99, some: true}); await a.entraPor(de, [CHEGA[de]], {raio: 2.4, embalo: true});
      }
    };
    await c.junto([anda(560, 'expedicao'), anda(1240, 'expedicao'), anda(1760, 'corredor')]);
  }});
}, 80);
