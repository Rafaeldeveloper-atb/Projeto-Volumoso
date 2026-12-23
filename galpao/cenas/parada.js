// Galpão 4D do volumoso · CENA: o recebimento para. A esteira vai parando, quem trabalha na bancada larga o que estava fazendo e a
// bancada fica quieta: é o sinal de que o stage terminou e a saída pode começar. A esteira volta quando a cena de fora acabar.
'use strict';
V3.modulo('cena-parada', V3 => {
  const {px, pz} = V3, E = V3.esteiraCentral;
  V3.novaCena('parada', {titulo: 'O recebimento para', pronta: false, async roda(c) {
    c.depoisDeTudo(() => { E.ritmo = 1; });
    const [b1, b2, f1, f2] = await c.junto(['bancada-1', 'bancada-2', 'flow-1', 'flow-2'].map(n => c.chama(n))); let t = 0;
    c.passo('os últimos volumes descem'); await c.camera([E.x - 8, 10.5, pz(520)], [E.x, 1.6, pz(225)], 2);
    c.passo('alguém da bancada pede para parar'); await b1.pose('pare', 0.5); await c.espera(0.5);
    c.passo('a esteira para'); await c.tarefa(dt => { t = Math.min(1, t + dt / 2.2); E.ritmo = 1 - t * t * (3 - 2 * t); return t >= 1; });
    c.passo('a bancada para'); await c.junto([b1, b2, f1, f2].map(a => a.pose('parado', 0.6))); await c.junto([b1.vira(b2), b2.vira(b1)]);
    c.passo('recebimento parado'); await c.espera(2.2);
  }});
}, 80);
