// Galpão 4D do volumoso · CENA: a bancada do Flow. Cada pessoa tira a etiqueta da impressora, cola no volume e o empurra para a esteira;
// quem abastece põe o volume seguinte. Um gesto por volta: a cena se repete sozinha.
'use strict';
V3.modulo('cena-bancada', V3 => {
  const E = V3.esteiraCentral;
  V3.novaCena('bancada', {titulo: 'A bancada do Flow', pronta: false, sempre: true, pausa: [0.6, 1.8], async roda(c) {
    const l = await c.junto(['bancada-1', 'bancada-2'].map(n => c.chama(n)));
    await c.junto(l.map(async (a, i) => {
      await c.espera(i * 0.9); c.passo('tira a etiqueta da impressora'); await c.espera(1.1);
      c.passo('cola a etiqueta no volume'); await c.junto([a.vira([E.x, a.z + 1.6]), a.pose('cola', 0.45)]); await c.espera(0.9);
      c.passo('o volume vai para a esteira'); await a.pose('empurrar', 0.4); await c.espera(0.5); await a.volta();
    }));
  }});
}, 80);
