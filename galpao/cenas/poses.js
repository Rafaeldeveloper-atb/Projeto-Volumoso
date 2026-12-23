// Galpão 4D do volumoso · POSES DAS CENAS: os gestos que as cenas usam, além dos que já existem em js/pessoas.js (parado, mesa, caixa,
// tela, puxar, empurrar, coletor, bipar, prancheta). Uma pose diz onde fica a palma de cada mão; o ombro e o cotovelo acompanham.
//   mao(x, y, z, dedos, palma, r, fecha, treme): ponto da palma com a pessoa em (0, 0, 0) olhando para +z, em unidades de 40 cm;
//   dedos e palma são direções; r é a grossura do que ela segura; fecha vai de 0 (mão aberta) a 1 (punho); treme é um balanço leve.
// D é a mão do lado +x e E a do lado -x. O coletor e a caneta vão na E; a prancheta vai na D.
'use strict';
V3.modulo('poses', V3 => {
  const P = V3.POSES, mao = (x, y, z, f, n, r = 0.03, fecha = 0.4, treme = 0.01) => ({p: [x, y, z], f, n, r, fecha, treme}), pose = (nome, base, mudas, o) => { P[nome] = V3.pose(base, Object.assign({pega: mudas}, o)); };

  // stage e saída. O coletor e a prancheta entram pelo lugar onde ficam (de fora para dentro: posição, giro e inclinação), e a mão acompanha
  const G = Math.PI, coletor = (...l) => V3.maoNoObjeto('coletor', V3.mtx(l[0], l[1], l[2], l[3], 1, 1, 1, l[4], l[5] || 0)), prancha = (...l) => V3.maoNoObjeto('prancheta', V3.mtx(l[0], l[1], l[2], l[3], 1, 1, 1, l[4], l[5] || 0)), AMBAS = {segura: ['prancheta', 'coletor']}, NO_PEITO = prancha(0.34, 3.08, 0.47, G + 0.3, 1.3);
  pose('mira', 'bipar', {E: coletor(-0.15, 2.9, 0.85, G, -0.5)});
  pose('saida', 'coletor', {E: coletor(-0.3, 3.1, 0.52, G - 0.25, 0.8), D: NO_PEITO}, AMBAS);
  pose('miraSaida', 'mira', {D: NO_PEITO}, AMBAS);
  // virar a prancheta é girar o antebraço: a palma sai do peito, passa de lado e termina por cima, com o QR para quem segura
  const vira = (x, y, z, f, n) => Object.assign(mao(x, y, z, f, n, 0.052, -0.25, 0), {abre: 0.9});
  pose('ergueSaida', 'coletor', {E: coletor(-0.42, 3.06, 0.5, G - 0.3, 0.7), D: vira(0.38, 2.96, 0.66, [-0.12, 0.52, 0.85], [-0.9, -0.25, 0.03])}, Object.assign({k: 20, t: 4}, AMBAS));
  pose('viraPrancheta', 'coletor', {E: coletor(-0.46, 3.08, 0.5, G - 0.3, 0.6), D: vira(0.26, 2.92, 0.84, [-0.35, 0.45, 0.82], [0.05, -0.8, 0.6])}, Object.assign({t: 5, k: 24}, AMBAS));

  // Entre duas fileiras a gaiola bate no cotovelo: quem está ali leva as mãos e os cotovelos por cima do tubo dela. acima: a mesma pose, mais alta
  const acima = (nome, dy, abre) => { const q = P[nome].pega, sobe = h => Object.assign({}, h, {p: [h.p[0], h.p[1] + dy, h.p[2]], abre}); P[nome + 'Alta'] = V3.pose(nome, {pega: {D: sobe(q.D), E: sobe(q.E)}, base: 0.21, cE: [1, 2], cD: [-1, 3]}); };
  pose('miraPerto', 'mira', {D: Object.assign(mao(0.24, 3.1, 0.4, [-0.72, 0.12, 0.66], [-0.25, -0.62, -0.72], 0.03, 0.5, 0.015), {abre: 1.6})});
  pose('coletorPerto', 'coletor', {E: Object.assign(coletor(-0.1, 3.16, 0.55, G, 0.78), {abre: 2}), D: Object.assign(mao(0.14, 3.23, 0.57, [-0.62, -0.1, 0.75], [-0.35, -0.9, -0.15], 0.03, 0.5, 0.02), {abre: 2})}, {base: 0.21, cE: [1, 2], cD: [-1, 3]});
  acima('saida', 0.26, 2); pose('miraSaidaAlta', 'miraSaida', {D: P.saidaAlta.pega.D}); acima('ergueSaida', 0.47, 2.4); acima('viraPrancheta', 0.46, 2.4);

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
  const O = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), ALTO = new THREE.Vector3(0, 1, 0);
  /** Quanto há de espaço livre na frente de uma gaiola, até a próxima (no máximo 3). */
  V3.espacoNaFrente = g => { let livre = 3; for (const o of V3.gaiolas.lista) if (o && o !== g && o.y < 0.5 && Math.abs(o.x - g.x) < w && o.z > g.z) livre = Math.min(livre, o.z - g.z - d); return Math.max(0, livre); };
  /**
   * De onde se bipa o QR de uma gaiola: {x, z, ry, rumo}. Com espaço, de frente. Num vão entre gaiolas (vao), um pouco para o lado, com o braço
   * esticado até o QR; no mais estreito, com os pés juntos (apertado). Se na frente dela tem a carretilha ou uma ilhota, do outro lado, por cima
   * (porCima). rumo: para onde fica o corredor.
   */
  V3.postoDoBip = g => {
    const q = V3.pontoDoQr(g), r = g.rua, livre = V3.espacoNaFrente(g), frente = g.z + d / 2, rumo = r && r.lado === 'A' ? G / 2 : -G / 2;
    if (g.area === 'r' && g.k > 4 && g.k < 9 && r.trilho) return {x: q.x - 0.36, z: r.trilho.z + V3.CARRETILHA.larg / 2 + 0.57, ry: G, rumo, porCima: true, apertado: true};
    if (livre < 0.5) return {x: q.x - 0.36, z: frente + livre + d + 0.53, ry: G, rumo, porCima: true, vao: true, apertado: true};
    if (livre < 1.8) return {x: q.x - 1.05, z: frente + livre / 2 - (livre < 1.2 ? 0.02 : 0.08), ry: G - (livre < 1.2 ? 0.16 : 0.46), rumo, vao: true, apertado: livre < 1.2};
    return {x: q.x - 0.36, z: frente + Math.min(1.36, livre - 0.62), ry: G, rumo};
  };
  /**
   * A pose de quem aponta o coletor para um ponto do galpão ({x, y, z}). O coletor fica a uns 25 cm do ponto, um pouco acima dele, no rumo do ombro.
   * base: a pose de onde partir; porCima e apertado: ver V3.postoDoBip; abre: o cotovelo; alto: a altura mínima do coletor.
   */
  V3.mirar = (p, alvo, {base = 'mira', porCima, apertado, abre = 1.2, alto = 0} = {}) => {
    const longe = porCima ? 1.3 : 1.12, perto = 0.66; alto = alto || (porCima ? 3.14 : 2.4);
    const c = Math.cos(p.ry), s = Math.sin(p.ry), dx = alvo.x - p.x, dz = alvo.z - p.z; A.set(dx * c - dz * s, alvo.y - p.piso, dx * s + dz * c); O.set(-0.42, 3.42, 0.06); D.set(O.x - A.x, 0, O.z - A.z).normalize().multiplyScalar(0.92); D.y = 0.39;
    X.copy(A).addScaledVector(D, perto); D.subVectors(X, O); O.addScaledVector(D, Math.min(1, longe / D.length())); O.y = Math.max(alto, O.y); D.subVectors(A, O).normalize(); X.crossVectors(ALTO, D).normalize().negate(); Y.crossVectors(X, D).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, D.clone().negate()).setPosition(O.addScaledVector(Y, -0.05));      // quem mira é a janela do leitor, na ponta de cima do coletor
    const estica = Math.max(0, Math.hypot(O.x + 0.42, O.y - 3.42, O.z - 0.06) - 0.85); return V3.pose(base, {pega: {E: Object.assign(V3.maoNoObjeto('coletor', m), {abre})}, t: 5 + estica * 22, k: 20, cE: apertado ? [2, 3] : [10, 9], cD: apertado ? [-1, 3] : [-8, 6], base: P[base].base});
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
    /** Bipa um ponto: olha, leva o coletor até a mira, aperta, confere na tela dele e abaixa. posto: o de V3.postoDoBip; prancheta: true para quem também está com ela. */
    async bipar(a, {alvo, posto = {}, prancheta, aoBip} = {}) {
      const perto = !!posto.apertado || !!posto.vao, volta = prancheta ? (posto.vao ? 'saidaAlta' : 'saida') : posto.vao ? 'coletorPerto' : 'coletor'; a.mira(alvo, 0.24); await a.c.espera(0.16); const m = V3.mirar(a.p, alvo, {base: prancheta ? 'miraSaida' + (posto.vao ? 'Alta' : '') : posto.vao ? 'miraPerto' : 'mira', porCima: posto.porCima, apertado: posto.apertado, abre: posto.vao ? 2 : 1.2}); await a.pose(m, 0.5, {antes: perto ? 0.2 : 0.5, depois: perto ? 0.2 : 0.55}); await a.c.espera(0.12);
      await gatilho(a, m, alvo, aoBip); await a.c.espera(0.14); a.mira(null, 0.35); await a.pose(volta, 0.52, {antes: 0.2, depois: perto ? 0.2 : 0.4});
    },
    /** Vira a prancheta e bipa o QR da expedição, que fica atrás dela. Num vão entre gaiolas, a pessoa antes se vira para o corredor. */
    async 'bipar-prancheta'(a, {posto = {}, aoBip} = {}) {
      const p = a.p, alvo = {}, vivo = {get x() { return V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06).x; }, get y() { return V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06).y; }, get z() { return V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06).z; }};
      const alta = posto.vao ? 'Alta' : ''; if (alta) await a.vira(posto.rumo, 2.6); a.mira(vivo, 0.3); await a.c.espera(0.12); await a.pose('ergueSaida' + alta, 0.46, {antes: 0.35, depois: 0.2}); await a.pose('viraPrancheta' + alta, 0.5, {antes: 0.15, depois: 0.45}); await a.c.espera(0.1);
      Object.assign(alvo, {x: vivo.x, y: vivo.y, z: vivo.z}); const m = V3.mirar(p, alvo, {base: 'viraPrancheta' + alta, abre: alta ? 2.4 : 1, alto: alta ? 3.2 : 0, apertado: !!alta || posto.apertado}); await a.pose(m, 0.46, {antes: 0.4, depois: 0.5}); await a.c.espera(0.1); await gatilho(a, m, alvo, aoBip, {anel: false}); await a.c.espera(0.22);
      await a.pose('ergueSaida' + alta, 0.42, {antes: 0.15, depois: 0.2}); a.mira(null, 0.35); await a.pose('saida' + alta, 0.46, {antes: 0.1, depois: 0.4});
    },
  };
}, 73);
