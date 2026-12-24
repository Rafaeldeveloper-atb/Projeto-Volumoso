// Galpão 4D do volumoso · POSES DAS CENAS: os gestos que as cenas usam, além dos que já existem em js/pessoas.js (parado, mesa, caixa,
// tela, puxar, empurrar, coletor, bipar, prancheta). Uma pose diz onde fica a palma de cada mão; o ombro e o cotovelo acompanham.
//   mao(x, y, z, dedos, palma, r, fecha, treme): ponto da palma com a pessoa em (0, 0, 0) olhando para +z, em unidades de 40 cm;
//   dedos e palma são direções; r é a grossura do que ela segura; fecha vai de 0 (mão aberta) a 1 (punho); treme é um balanço leve.
// D é a mão do lado +x e E a do lado -x. O coletor e a caneta vão na E; a prancheta vai na D.
'use strict';
V3.modulo('poses', V3 => {
  const P = V3.POSES, mao = (x, y, z, f, n, r = 0.03, fecha = 0.4, treme = 0.01) => ({p: [x, y, z], f, n, r, fecha, treme}), pose = (nome, base, mudas, o) => { P[nome] = V3.pose(base, Object.assign({pega: mudas}, o)); };

  // quem bipa nas ruas: o coletor numa mão e a prancheta na outra. Os dois entram pelo lugar onde ficam (posição, giro e inclinação), e a mão acompanha
  const G = Math.PI, coletor = (x, y, z, ry, rx) => V3.maoNoObjeto('coletor', V3.mtx(x, y, z, ry, 1, 1, 1, rx)), AMBAS = {segura: ['prancheta', 'coletor']}, NO_PEITO = V3.maoNoObjeto('prancheta', V3.mtx(0.34, 3.08, 0.47, G + 0.3, 1, 1, 1, 1.3));
  pose('mira', 'bipar', {E: coletor(-0.15, 2.9, 0.85, G, -0.5)});
  const viva = h => Object.assign({}, h, {treme: 0.016}); pose('saida', 'coletor', {E: viva(coletor(-0.3, 3.1, 0.52, G - 0.25, 0.8)), D: viva(NO_PEITO)}, AMBAS);      // as mãos balançam de leve, cada pessoa no seu ritmo
  pose('miraSaida', 'mira', {D: NO_PEITO}, AMBAS);
  // virar a prancheta é girar o antebraço: a palma sai do peito, passa de lado e termina por cima, com o QR para quem segura
  const vira = (x, y, z, f, n) => Object.assign(mao(x, y, z, f, n, 0.052, -0.25, 0), {abre: 0.9});
  pose('ergueSaida', 'coletor', {E: coletor(-0.42, 3.06, 0.5, G - 0.3, 0.7), D: vira(0.38, 2.96, 0.66, [-0.12, 0.52, 0.85], [-0.9, -0.25, 0.03])}, Object.assign({k: 20, t: 4}, AMBAS));
  pose('viraPrancheta', 'coletor', {E: coletor(-0.46, 3.08, 0.5, G - 0.3, 0.6), D: vira(0.26, 2.92, 0.84, [-0.35, 0.45, 0.82], [0.05, -0.8, 0.6])}, Object.assign({t: 5, k: 24}, AMBAS));

  const O = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), ALTO = new THREE.Vector3(0, 1, 0);
  /** A pose de quem aponta o coletor para um ponto do galpão ({x, y, z}): ele fica a uns 25 cm do ponto, ou até onde o braço vai, no rumo do ombro. base: a pose de onde partir. */
  V3.mirar = (p, alvo, base = 'mira') => {
    const c = Math.cos(p.ry), s = Math.sin(p.ry), dx = alvo.x - p.x, dz = alvo.z - p.z; A.set(dx * c - dz * s, alvo.y - p.piso, dx * s + dz * c); O.set(-0.42, 3.42, 0.06); D.set(O.x - A.x, 0, O.z - A.z).normalize().multiplyScalar(0.92); D.y = 0.39;
    X.copy(A).addScaledVector(D, 0.66); D.subVectors(X, O); O.addScaledVector(D, Math.min(1, 1.12 / D.length())); O.y = Math.max(2.5, O.y); D.subVectors(A, O).normalize(); X.crossVectors(ALTO, D).normalize().negate(); Y.crossVectors(X, D).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, D.clone().negate()).setPosition(O.addScaledVector(Y, -0.05));      // quem mira é a janela do leitor, na ponta de cima do coletor
    const estica = Math.max(0, Math.hypot(O.x + 0.42, O.y - 3.42, O.z - 0.06) - 0.85); return V3.pose(base, {pega: {E: Object.assign(V3.maoNoObjeto('coletor', m), {abre: 1.1})}, t: 5 + estica * 22, k: 20, cE: [10, 9], cD: [-8, 6]});
  };

  // quem leva uma gaiola: o corpo inclinado e as mãos na altura do tubo de cima, com os cotovelos para baixo, junto do corpo, já antes de segurar
  const noTubo = l => Object.assign(mao(l * 0.34, 2.84, 0.86, [-l * 0.08, 0.14, 0.99], [0, -0.99, 0.14], 0.042, 0.5, 0), {abre: 0.28}); pose('leva', 'parado', {D: noTubo(1), E: noTubo(-1)}, {luva: true, cE: [0, 0], cD: [0, 0], t: 9, k: -5, pesa: 0});

  // conversa, bancada e recebimento
  pose('explica', 'parado', {D: mao(0.42, 2.86, 0.86, [0.1, 0.25, 0.96], [-0.25, 0.95, -0.15], 0, 0.15, 0.05), E: mao(-0.34, 2.72, 0.8, [0.1, 0.2, 0.97], [0.3, 0.92, -0.2], 0, 0.2, 0.05)}, {k: 4});
  pose('aponta', 'parado', {D: mao(0.6, 3.1, 1.02, [0.2, 0.05, 0.98], [-0.5, -0.85, 0], 0, 0.6, 0.02)}, {k: 2});
  pose('ouve', 'parado', {E: mao(-0.1, 2.5, 0.5, [0.9, 0.1, 0.3], [0, 0.2, -0.98], 0, 0.3, 0.01), D: mao(0.12, 2.42, 0.56, [-0.9, 0.1, 0.3], [0, 0.2, -0.98], 0, 0.3, 0.01)}, {k: 6});
  pose('cola', 'mesa', {D: mao(0.16, 2.72, 0.98, [-0.3, -0.25, 0.92], [0, -0.97, -0.25], 0.02, 0.1, 0.02), E: mao(-0.36, 2.5, 0.94, [0.25, 0.1, 0.96], [0.95, 0, -0.25], 0.02, 0.2, 0.01)});
  pose('pare', 'parado', {D: mao(0.5, 3.92, 0.62, [0, 0.98, 0.18], [0, -0.18, 0.98], 0, 0.05, 0.01)});
  // quem fala abre a mão na frente do corpo, com a palma para cima, e a outra acompanha ou fica solta
  const fala = (k, D, E) => V3.pose('parado', {k, pega: {D, E}}), aberta = (x, y, z, f, n) => mao(x, y, z, f, n, 0, 0.12, 0.018);
  V3.FALA = [fala(2, null, aberta(-0.34, 2.8, 0.84, [0.16, 0.2, 0.97], [0.3, 0.9, -0.25])), fala(4, null, aberta(-0.56, 2.94, 0.88, [-0.2, 0.3, 0.93], [0.2, 0.92, -0.3])),
    fala(3, aberta(0.5, 2.78, 0.76, [0.16, 0.24, 0.96], [-0.25, 0.92, -0.25]), aberta(-0.5, 2.78, 0.76, [-0.16, 0.24, 0.96], [0.25, 0.92, -0.25])), fala(5, aberta(0.26, 2.62, 0.74, [-0.2, 0.12, 0.97], [-0.55, 0.8, -0.2]), aberta(-0.26, 2.68, 0.78, [0.2, 0.12, 0.97], [0.55, 0.8, -0.2]))];
  // descanso de quem parou o serviço: mãos na cintura, uma só, braços cruzados, espreguiçando e enxugando a testa
  const longe = (h, abre) => Object.assign(h, {abre}), naCintura = l => longe(mao(l * 0.45, 2.6, 0.06, [-l * 0.35, -0.45, 0.82], [-l * 0.95, 0, -0.3], 0, 0.35, 0.012), 2.4), noAlto = l => longe(mao(l * 0.2, 4.55, -0.02, [-l * 0.35, 0.93, -0.1], [-l * 0.3, 0, 0.95], 0, 0.1, 0.012), 1.2);
  pose('cintura', 'parado', {D: naCintura(1), E: naCintura(-1)}, {k: 3}); pose('umaNaCintura', 'parado', {D: naCintura(1)}, {k: 2, cE: [2, 3], cD: [-8, 10]});
  pose('cruza', 'parado', {D: longe(mao(-0.3, 2.98, 0.5, [-0.92, 0.32, -0.1], [-0.1, -0.2, -0.97], 0, 0.25, 0.012), 0.9), E: longe(mao(0.26, 2.76, 0.56, [0.92, 0.3, -0.2], [0.1, -0.2, -0.97], 0, 0.25, 0.012), 0.9)}, {k: 4, cE: [2, 3], cD: [-6, 8]});
  pose('alonga', 'parado', {D: noAlto(1), E: noAlto(-1)}, {k: -14, t: -7}); pose('enxuga', 'parado', {D: longe(mao(0.06, 4.1, 0.46, [-0.9, 0.4, 0.15], [0, 0.1, 1], 0, 0.3, 0.02), 1.6)}, {k: 6});
  /** O rosto de alguém, para olhar com a.mira(). baixa: quem olha abaixa a cabeça este tanto. */
  V3.rosto = p => { const o = {baixa: 0, get x() { return p.x; }, get y() { return p.piso + 3.95 * p.alt - o.baixa; }, get z() { return p.z; }}; return o; };

  // ===================== gestos: várias poses em sequência, com preparação, ação e acomodação (a.gesto('bipar', {alvo})) =====================
  // Em todos, o olhar vai antes da mão. `a` é o ator da cena; `aoBip` acontece no instante do bip.
  const apertar = async (a, pose, alvo, aoBip, o) => {                 // o dedo aperta, o coletor treme de leve e a luz sai
    const h = pose.pega.E; V3.posar(a.p, V3.pose(pose, {pega: {E: Object.assign({}, h, {p: [h.p[0], h.p[1] - 0.018, h.p[2] - 0.03], fecha: 0.8})}}), 0.05, {antes: 0, depois: 0}); await a.c.espera(0.035);
    if (aoBip) aoBip(); const luz = a.c.bip(a, alvo, o); V3.posar(a.p, pose, 0.16, {antes: 0, depois: 0.3}); await luz;
  };
  const naPrancheta = (p, eixo) => { const q = V3.noObjeto(p, 'prancheta', 0, -0.02, -0.06); return q ? q[eixo] : 0; };
  V3.GESTOS = {
    /** Que sim, com a cabeça. olho: o V3.rosto() para onde a pessoa está olhando agora. */
    concorda(a, {olho, vezes = 1}) { let t = 0; return a.c.tarefa(dt => { t += dt / 0.44; olho.baixa = t < vezes ? 0.36 * Math.sin(Math.PI * (t % 1)) ** 2 : 0; return t >= vezes; }); },
    /** Bipa um ponto: olha, leva o coletor até a mira, aperta, confere na tela dele e abaixa. anel: a gaiola que esse bip acendeu. */
    async bipar(a, {alvo, anel, aoBip} = {}) {
      const com = !!a.naMao('prancheta'); a.mira(alvo, 0.18); await a.c.espera(0.07); const m = V3.mirar(a.p, alvo, com ? 'miraSaida' : 'mira'); await a.pose(m, 0.34, {antes: 0.45, depois: 0.5}); await a.c.espera(0.03);
      await apertar(a, m, alvo, aoBip, {anel}); a.mira(null, 0.26); await a.pose(com ? 'saida' : 'coletor', 0.36, {antes: 0.15, depois: 0.4});
    },
    /** Vira a prancheta e bipa o QR da expedição, que fica atrás dela. */
    async 'bipar-prancheta'(a, {aoBip} = {}) {
      const p = a.p, vivo = {get x() { return naPrancheta(p, 'x'); }, get y() { return naPrancheta(p, 'y'); }, get z() { return naPrancheta(p, 'z'); }};
      a.mira(vivo, 0.2); await a.c.espera(0.05); await a.pose('ergueSaida', 0.3, {antes: 0.3, depois: 0.15}); await a.pose('viraPrancheta', 0.34, {antes: 0.1, depois: 0.4}); await a.c.espera(0.04);
      const alvo = {x: vivo.x, y: vivo.y, z: vivo.z}, m = V3.mirar(p, alvo, 'viraPrancheta'); await a.pose(m, 0.32, {antes: 0.35, depois: 0.45}); await a.c.espera(0.03); await apertar(a, m, alvo, aoBip, {anel: false}); await a.c.espera(0.06);
      await a.pose('ergueSaida', 0.28, {antes: 0.1, depois: 0.15}); a.mira(null, 0.26); await a.pose('saida', 0.32, {antes: 0.05, depois: 0.4});
    },
    /** Quem espera o próximo bip: confere a prancheta, olha para a rua ou muda de lado, cada um no seu tempo. rua: para onde olhar ({x, y, z});
     *  ate(): chegou serviço, larga a espera. */
    async espera(a, {rua, ate} = {}) {
      const c = a.c, p = a.p, q = c.acaso(0, 1); if (q < 0.4) { a.mira({get x() { return naPrancheta(p, 'x'); }, get y() { return naPrancheta(p, 'y') + 0.2; }, get z() { return naPrancheta(p, 'z'); }}, 0.35); await c.espera(c.acaso(0.7, 1.2), ate); }
      else if (q < 0.8 && rua) { a.mira(rua, 0.4); await c.espera(c.acaso(0.6, 1.2), ate); } else await a.vira((a.frente ? a.frente.ry : p.ry) + (c.acaso(0, 1) < 0.5 ? -0.22 : 0.22), 1.4);
      a.mira(null, 0.4); await c.espera(c.acaso(0.4, 1), ate);
    },
  };
}, 73);
