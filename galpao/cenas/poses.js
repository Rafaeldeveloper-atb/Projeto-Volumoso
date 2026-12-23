// Galpão 4D do volumoso · POSES DAS CENAS: os gestos que as cenas usam, além dos que já existem em js/pessoas.js (parado, mesa, caixa,
// tela, puxar, empurrar, coletor, bipar, prancheta). Uma pose diz onde fica a palma de cada mão; o ombro e o cotovelo acompanham.
//   mao(x, y, z, dedos, palma, r, fecha, treme): ponto da palma com a pessoa em (0, 0, 0) olhando para +z, em unidades de 40 cm;
//   dedos e palma são direções; r é a grossura do que ela segura; fecha vai de 0 (mão aberta) a 1 (punho); treme é um balanço leve.
// D é a mão do lado +x e E a do lado -x. O coletor e a caneta vão na E; a prancheta vai na D.
'use strict';
V3.modulo('poses', V3 => {
  const P = V3.POSES, mao = (x, y, z, f, n, r = 0.03, fecha = 0.4, treme = 0.01) => ({p: [x, y, z], f, n, r, fecha, treme}), pose = (nome, base, mudas, o) => { P[nome] = V3.pose(base, Object.assign({pega: mudas}, o)); };

  // stage e saída: a prancheta do lado do corpo, no peito e virada, com o QR das costas para cima. A mira do coletor se calcula na hora (V3.mirar)
  const MIRA = mao(-0.2, 2.98, 0.8, [0.72, -0.34, 0.6], [0.05, 0.88, 0.46], 0.045, 0.85, 0), DO_LADO = mao(0.74, 2.24, 0.5, [-0.35, 0.1, 0.93], [-0.55, 0.78, -0.3], 0.03, 0.4), G = Math.PI;
  const prancha = (x, y, z, ry, rx, rz) => V3.maoNoObjeto('prancheta', V3.mtx(x, y, z, ry, 1, 1, 1, rx, rz)), AMBAS = {segura: ['prancheta', 'coletor']};
  pose('mira', 'bipar', {E: MIRA});
  pose('saida', 'coletor', {D: DO_LADO}, AMBAS);
  pose('miraSaida', 'bipar', {E: MIRA, D: DO_LADO}, AMBAS);
  pose('ergueSaida', 'coletor', {D: prancha(0.2, 2.98, 0.86, G - 0.2, 0.75, 0.5)}, Object.assign({k: 20, t: 4}, AMBAS));
  pose('viraPrancheta', 'coletor', {D: prancha(0.12, 2.92, 0.98, G - 0.1, 0.72, G)}, Object.assign({cE: [6, 6], cD: [-5, 6], t: 5, k: 24}, AMBAS));

  // levar a gaiola: a mão no tubo de cima, com a gaiola de lado (guiaE: do lado -x; guiaD: do lado +x)
  pose('guiaE', 'parado', {E: mao(-0.66, 2.86, 0.3, [-0.35, -0.3, 0.88], [-0.25, -0.95, -0.1], 0.042, 0.9, 0)}, {luva: true, t: 4});
  pose('guiaD', 'parado', {D: mao(0.66, 2.86, 0.3, [0.35, -0.3, 0.88], [0.25, -0.95, -0.1], 0.042, 0.9, 0)}, {luva: true, t: 4});

  // as duas mãos no tubo de cima de uma gaiola, no espaço dela. lado: por onde a pessoa está (x+, x-, z+, z-); abre: distância entre as mãos
  const {w, d, h} = V3.GAIOLA, TUBO = {'x+': [w / 2 - 0.062, 0, -G / 2], 'x-': [0.062 - w / 2, 0, G / 2], 'z+': [0, d / 2 - 0.062, G], 'z-': [0, 0.062 - d / 2, 0]};
  V3.PEGAS = {gaiola(lado, abre = 0.86, desvio = 0) {
    const [x, z, a] = TUBO[lado], c = Math.cos(a), s = Math.sin(a), vira = v => [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s], uma = l => { const q = vira([l * abre / 2 + desvio, 0, 0]); return {p: [x + q[0], h - 0.042, z + q[2]], f: vira([-l * 0.08, 0.36, 0.93]), n: vira([0, -0.93, 0.36]), r: 0.042, fecha: 0.95}; };
    return {D: uma(1), E: uma(-1)};
  }};

  // ---------- bipar: onde a pessoa fica, para onde aponta e o gesto inteiro ----------
  /** De onde se bipa o QR de uma gaiola: da frente dela; se ali tem a carretilha ou uma ilhota, do meio da rua, por cima. */
  V3.postoDoBip = g => {
    const q = V3.pontoDoQr(g), frente = g.z + d / 2, r = g.rua, emCima = !!r && g.area === 'r' && g.k < 9, mesa = emCima && g.k > 4, i = emCima && !mesa && V3.gaiolas.lista.find(o => o && o.rua === r && o.area === 'i' && o.k === g.k);
    const z = mesa ? r.trilho.z + V3.CARRETILHA.larg / 2 + 0.62 : i ? i.z + d / 2 + 0.53 : frente + (emCima ? 0.95 : g.area === 'i' ? 0.53 : 0.65); return {x: q.x - 0.28, z, ry: G, porCima: mesa || !!i};
  };
  const O = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), ALTO = new THREE.Vector3(0, 1, 0);
  /** A pose de quem aponta o coletor para um ponto do galpão ({x, y, z}). base: a pose de onde partir; longe: até onde o braço vai. */
  V3.mirar = (p, alvo, {base = 'bipar', longe = 0.92, perto = 0.4} = {}) => {
    const c = Math.cos(p.ry), s = Math.sin(p.ry), dx = alvo.x - p.x, dz = alvo.z - p.z; A.set(dx * c - dz * s, alvo.y - p.piso, dx * s + dz * c); O.set(-0.3, 3.32, 0.1); D.subVectors(A, O); const dist = D.length(), vai = Math.max(0.42, Math.min(longe, dist - perto));
    O.addScaledVector(D, vai / dist); O.y = Math.max(O.y, Math.min(2.72, A.y + 0.3)); D.subVectors(A, O).normalize(); const m = new THREE.Matrix4().makeBasis(X.crossVectors(ALTO, D).normalize().negate(), Y.crossVectors(X, D).normalize(), D.clone().negate()); m.setPosition(O);
    const desce = Math.max(-0.2, Math.min(0.5, -D.y)); return V3.pose(base, {pega: {E: V3.maoNoObjeto('coletor', m)}, t: 4 + desce * 9, k: 8 + desce * 34, cE: [8, 8], cD: [-7, 6]});
  };

  // conversa, bancada e recebimento
  pose('explica', 'parado', {D: mao(0.42, 2.86, 0.86, [0.1, 0.25, 0.96], [-0.25, 0.95, -0.15], 0, 0.15, 0.05), E: mao(-0.34, 2.72, 0.8, [0.1, 0.2, 0.97], [0.3, 0.92, -0.2], 0, 0.2, 0.05)}, {k: 4});
  pose('aponta', 'parado', {D: mao(0.6, 3.1, 1.02, [0.2, 0.05, 0.98], [-0.5, -0.85, 0], 0, 0.6, 0.02)}, {k: 2});
  pose('ouve', 'parado', {E: mao(-0.1, 2.5, 0.5, [0.9, 0.1, 0.3], [0, 0.2, -0.98], 0, 0.3, 0.01), D: mao(0.12, 2.42, 0.56, [-0.9, 0.1, 0.3], [0, 0.2, -0.98], 0, 0.3, 0.01)}, {k: 6});
  pose('cola', 'mesa', {D: mao(0.16, 2.72, 0.98, [-0.3, -0.25, 0.92], [0, -0.97, -0.25], 0.02, 0.1, 0.02), E: mao(-0.36, 2.5, 0.94, [0.25, 0.1, 0.96], [0.95, 0, -0.25], 0.02, 0.2, 0.01)});
  pose('pare', 'parado', {D: mao(0.5, 3.92, 0.62, [0, 0.98, 0.18], [0, -0.18, 0.98], 0, 0.05, 0.01)});

  // ===================== gestos: várias poses em sequência, com preparação, ação e acomodação (a.gesto('bipar', {alvo})) =====================
  // Em todos, o olhar vai antes da mão. `a` é o ator da cena; `aoBip` acontece no instante do bip.
  const gatilho = async (a, pose, alvo, aoBip, o) => { V3.posar(a.p, V3.pose(pose, {pega: {E: Object.assign({}, pose.pega.E, {p: pose.pega.E.p.map((v, i) => v + (i === 1 ? -0.018 : i === 2 ? -0.03 : 0)), fecha: 1})}}), 0.07, {antes: 0, depois: 0}); await a.c.espera(0.05); if (aoBip) aoBip(); const b = a.c.bip(a, alvo, o); V3.posar(a.p, pose, 0.2, {antes: 0, depois: 0.3}); await b; };
  V3.GESTOS = {
    /** Bipa um ponto: olha, leva o coletor até a mira, aperta, confere na tela dele e abaixa. volta: a pose em que termina. */
    async bipar(a, {alvo, volta = 'coletor', aoBip, base} = {}) {
      a.mira(alvo, 0.24); await a.c.espera(0.16); const m = V3.mirar(a.p, alvo, {base: base || (volta === 'saida' ? 'miraSaida' : 'bipar')}); await a.pose(m, 0.5, {antes: 0.5, depois: 0.55}); await a.c.espera(0.12);
      await gatilho(a, m, alvo, aoBip); await a.c.espera(0.14); a.mira(null, 0.35); await a.pose(volta, 0.52, {antes: 0.2, depois: 0.4});
    },
    /** Vira a prancheta e bipa o QR da expedição, que fica atrás dela. */
    async biparPrancheta(a, {aoBip} = {}) {
      const p = a.p, alvo = {get x() { return V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06).x; }, get y() { return V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06).y; }, get z() { return V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06).z; }};
      a.mira(alvo, 0.3); await a.c.espera(0.12); await a.pose('ergueSaida', 0.46, {antes: 0.35, depois: 0.2}); await a.pose('viraPrancheta', 0.5, {antes: 0.15, depois: 0.45}); await a.c.espera(0.1);
      const m = V3.mirar(p, {x: alvo.x, y: alvo.y, z: alvo.z}, {base: 'viraPrancheta', longe: 0.7, perto: 0.62}); await a.pose(m, 0.46, {antes: 0.4, depois: 0.5}); await a.c.espera(0.1); await gatilho(a, m, {x: alvo.x, y: alvo.y, z: alvo.z}, aoBip, {anel: false}); await a.c.espera(0.22);
      await a.pose('ergueSaida', 0.42, {antes: 0.15, depois: 0.2}); a.mira(null, 0.35); await a.pose('saida', 0.46, {antes: 0.1, depois: 0.4});
    },
  };
}, 73);
