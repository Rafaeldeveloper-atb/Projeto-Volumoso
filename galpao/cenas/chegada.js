// Galpão 4D do volumoso · CENA: a chegada na vaga, só como demonstração. As vagas não existem no 4D: a câmera fica na passagem da
// expedição, por onde a gaiola sumiu, e a réplica do painel abre a tela Vagas e mostra a gaiola entrando na vaga dela.
'use strict';
V3.modulo('cena-chegada', V3 => {
  const T = V3.tempo, foram = () => T.plano.filter(p => !p.g && p.fim <= T.t && !T.saindo(p));      // as que já passaram pela expedição
  V3.novaCena('chegada', {titulo: 'A chegada na vaga', pronta: false, pode: () => foram().length > 0, async roda(c, {gaiola: p = c.sorteia(foram())}) {
    const q = V3.PASSAGENS.expedicao; c.passo(`${p.rota} sumiu na expedição e está chegando na vaga ${p.vaga}`);
    const [painel] = await c.junto([c.tela('painel', {caminho: [p], ver: {v: 'vagas', vaga: p.vaga}}), c.camera([q.x + 17, 10, q.z + 13], [q.x + 3, 2, q.z - 2], 2)]); await c.espera(1.2);
    painel.chegada(p); c.passo(`${p.rota} chegou na vaga ${p.vaga}`); await c.espera(2.8);
  }});
}, 80);
