// Galpão 4D do volumoso · CENA: a abertura. Um voo só, sem corte: a câmera de drone sai de baixo, do fundo do galpão, onde o Flow etiqueta; recua por
// cima da esteira, entre as gaiolas dos dois lados; sobe por cima da planta e abre a visão geral. São cinco segundos, e no último já entram as barras
// do painel, de cima para baixo, e as placas do mapa. O mapa continua se atualizando durante o voo, a qualquer hora do dia. Um toque, um clique ou
// uma tecla leva direto para o fim.
'use strict';
V3.modulo('cena-abertura', V3 => {
  // cada parada: segundo, para onde olha (x, y, z), a que distância, a inclinação, o giro (graus) e a lente. Nunca menos de 22 graus de inclinação: abaixo disso ela rasa por cima das gaiolas, e a noite em volta do galpão entra na tela
  const VOO = [[0, 14.9, 1.9, -34.8, 9.6, 23, -17, 46], [1.6, 14.4, 1.2, -14, 15, 25, -7, 46], [2.7, 11, 0.4, 0, 44, 34, 4, 42], [4.8, {tipo: 'geral'}]];
  const PARADA = 0.2, BARRAS = 1.1, FIM = VOO[VOO.length - 1][0], PULAM = ['pointerdown', 'wheel', 'keydown'];      // PARADA: segundos quieta antes de sair; BARRAS: quanto antes do fim entram as barras do painel e as placas do mapa
  V3.vooDaAbertura = VOO;                                               // o ensaio dele, atrás da tela de carregamento, está em js/app.js
  V3.novaCena('abertura', {titulo: 'Abertura', pronta: true, limite: 30, async roda(c) {
    const pular = e => { e.stopImmediatePropagation(); if (e.cancelable && e.type === 'wheel') e.preventDefault(); V3.vistas.parar(); };
    V3.ponte.filme('abertura'); c.depois(() => { V3.ponte.filme(false); for (const e of PULAM) removeEventListener(e, pular, true); });
    if (!c.ensaio) for (const e of PULAM) addEventListener(e, pular, {capture: true, passive: false});
    c.passo('no fundo do galpão, o Flow trabalhando'); if (!V3.filmarPor(VOO, PARADA)) return; const saiu = V3.agora() + PARADA * 1000, ate = seg => c.quando(() => V3.agora() - saiu >= seg * 1000); await ate(0);      // pelo relógio do voo, e não pelo dos quadros: em computador lento os dois se afastam
    c.passo('recua por cima da esteira, entre as gaiolas'); await ate(VOO[1][0]);
    c.passo('sobe por cima da planta'); await ate(FIM - BARRAS);
    c.passo('abre a visão geral'); V3.ponte.filme(false); V3.rotulos.chegar(); await ate(FIM);
  }});
}, 80);
