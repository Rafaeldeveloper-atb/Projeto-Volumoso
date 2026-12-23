// Galpão 4D do volumoso · CENA: o passeio, um vídeo do processo. Os botões de cima e a linha do tempo somem, o galpão fica, e as cenas
// vão em sequência: stage, recebimento parando, saída com a prancheta, outra pessoa levando a gaiola e a chegada na vaga.
// Um toque, a roda do mouse ou Esc param o vídeo (quem cuida disso é js/app.js); no fim, tudo volta para a tela.
'use strict';
V3.modulo('cena-passeio', V3 => {
  const T = V3.tempo, CHEIO = 390;                                     // 00:30: as ruas cheias e as primeiras saídas
  V3.novaCena('passeio', {titulo: 'Passeio', pronta: false, async roda(c) {
    document.body.classList.add('filme'); c.depois(() => document.body.classList.remove('filme'));
    if (!V3.cenas.lista.get('stage').pode() || !V3.cenas.lista.get('saida').pode()) { const antes = T.t; T.ir(CHEIO, false); c.depois(() => T.ir(antes, false)); }
    const dados = {};                                                  // a cena da saída conta aqui qual gaiola saiu, e a da chegada usa a mesma
    c.passo('primeiro, o stage'); await c.toca('stage');
    c.passo('depois, o recebimento para'); await c.toca('parada');
    c.passo('então, a saída'); await c.toca('saida', dados);
    c.passo('por fim, a chegada na vaga'); await c.toca('chegada', dados);
  }});
}, 81);
