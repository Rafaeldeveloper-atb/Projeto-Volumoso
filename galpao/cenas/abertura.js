// Galpão 4D do volumoso · CENA: a abertura. Uma câmera de drone sai de baixo, do fundo do galpão, passa entre as gaiolas, sobe por cima da
// planta e abre a visão geral. O mapa continua se atualizando durante o voo.
'use strict';
V3.modulo('cena-abertura', V3 => {
  const {px, pz, CASA} = V3;
  V3.novaCena('abertura', {titulo: 'Abertura', pronta: false, async roda(c) {
    const x = px(813); c.passo('a câmera sai de baixo, do fundo do galpão'); await c.camera([x, 5, CASA.Z0 + 4], [x, 3, 0], 0.01); await c.espera(0.6);
    c.passo('passa entre as gaiolas'); await c.camera([x, 6, pz(900)], [x + 6, 3, pz(1400)], 3);
    c.passo('sobe por cima da planta e abre a visão geral'); await V3.vistas.ir({tipo: 'geral'});
  }});
}, 80);
