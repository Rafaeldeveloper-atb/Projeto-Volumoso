// Galpão 4D do volumoso · POSES DAS CENAS: os gestos que as cenas usam, além dos que já existem em js/pessoas.js (parado, mesa, caixa,
// tela, puxar, empurrar, coletor, bipar, prancheta). Uma pose diz onde fica a palma de cada mão; o ombro e o cotovelo acompanham.
//   mao(x, y, z, dedos, palma, r, fecha, treme): ponto da palma com a pessoa em (0, 0, 0) olhando para +z, em unidades de 40 cm;
//   dedos e palma são direções; r é a grossura do que ela segura; fecha vai de 0 (mão aberta) a 1 (punho); treme é um balanço leve.
// D é a mão do lado +x e E a do lado -x. O coletor e a caneta vão na E; a prancheta vai na D.
'use strict';
V3.modulo('poses', V3 => {
  const P = V3.POSES, mao = (x, y, z, f, n, r = 0.03, fecha = 0.4, treme = 0.01) => ({p: [x, y, z], f, n, r, fecha, treme}), pose = (nome, base, mudas, o) => { P[nome] = V3.pose(base, Object.assign({pega: mudas}, o)); };

  // stage e saída: o coletor na altura do adesivo da gaiola; a prancheta do lado do corpo e, depois, virada com o QR das costas para cima
  const MIRA = mao(-0.2, 2.98, 0.8, [0.72, -0.34, 0.6], [0.05, 0.88, 0.46], 0.045, 0.85, 0), DO_LADO = mao(0.74, 2.24, 0.5, [-0.35, 0.1, 0.93], [-0.55, 0.78, -0.3], 0.03, 0.4);
  pose('mira', 'bipar', {E: MIRA});
  pose('saida', 'coletor', {D: DO_LADO}, {segura: ['prancheta', 'coletor']});
  pose('miraSaida', 'bipar', {E: MIRA, D: DO_LADO}, {segura: ['prancheta', 'coletor']});
  pose('viraPrancheta', 'bipar', {D: mao(0.3, 2.62, 0.72, [-0.4, -0.12, 0.9], [0.1, -0.88, -0.45], 0.03, 0.4), E: mao(-0.32, 3.12, 0.72, [0.72, -0.5, 0.48], [0.25, 0.82, 0.5], 0.045, 0.85, 0)}, {segura: ['prancheta', 'coletor'], cE: [6, 6], cD: [-5, 6], t: 5, k: 24});

  // levar a gaiola: a mão no tubo de cima, com a gaiola de lado (guiaE: do lado -x; guiaD: do lado +x)
  pose('guiaE', 'parado', {E: mao(-0.66, 2.86, 0.3, [-0.35, -0.3, 0.88], [-0.25, -0.95, -0.1], 0.042, 0.9, 0)}, {luva: true, t: 4});
  pose('guiaD', 'parado', {D: mao(0.66, 2.86, 0.3, [0.35, -0.3, 0.88], [0.25, -0.95, -0.1], 0.042, 0.9, 0)}, {luva: true, t: 4});

  // conversa, bancada e recebimento
  pose('explica', 'parado', {D: mao(0.42, 2.86, 0.86, [0.1, 0.25, 0.96], [-0.25, 0.95, -0.15], 0, 0.15, 0.05), E: mao(-0.34, 2.72, 0.8, [0.1, 0.2, 0.97], [0.3, 0.92, -0.2], 0, 0.2, 0.05)}, {k: 4});
  pose('aponta', 'parado', {D: mao(0.6, 3.1, 1.02, [0.2, 0.05, 0.98], [-0.5, -0.85, 0], 0, 0.6, 0.02)}, {k: 2});
  pose('ouve', 'parado', {E: mao(-0.1, 2.5, 0.5, [0.9, 0.1, 0.3], [0, 0.2, -0.98], 0, 0.3, 0.01), D: mao(0.12, 2.42, 0.56, [-0.9, 0.1, 0.3], [0, 0.2, -0.98], 0, 0.3, 0.01)}, {k: 6});
  pose('cola', 'mesa', {D: mao(0.16, 2.72, 0.98, [-0.3, -0.25, 0.92], [0, -0.97, -0.25], 0.02, 0.1, 0.02), E: mao(-0.36, 2.5, 0.94, [0.25, 0.1, 0.96], [0.95, 0, -0.25], 0.02, 0.2, 0.01)});
  pose('pare', 'parado', {D: mao(0.5, 3.92, 0.62, [0, 0.98, 0.18], [0, -0.18, 0.98], 0, 0.05, 0.01)});
}, 73);
