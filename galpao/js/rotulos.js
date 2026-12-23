// Galpão 4D do volumoso · RÓTULOS: o que se lê por cima do galpão no modo painel (galpao/?painel): a rota de cada gaiola, a letra de cada rua,
// as placas dos lados e do XPT e o "faltam N". O estilo fica em css/rotulos.css.
'use strict';
V3.modulo('rotulos', V3 => { if (V3.cfg.painel) V3.rotulos = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'rotulos'})); }, 90);
