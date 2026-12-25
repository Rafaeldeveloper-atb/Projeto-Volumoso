// Galpão 3D do volumoso · GAIOLAS: a gaiola do desenho feita como a de verdade: base com borda zebrada, painéis de tubo
// dobrado, arame soldado, rodízios, portão baixo na frente e a folha da rota no porta-folha. Dentro, volumes empilhados
// como a mão põe. De perto entra a peça completa; de longe, a leve (quem escolhe é a distância da câmera). Para a placa de vídeo só vão as
// gaiolas que a câmera está vendo; a sombra e o toque são de todas.
'use strict';
V3.modulo('gaiolas', V3 => {
  const {G, px, pz, M, RUAS, FILL_R, mtx, semente, ZERO, ZERO0, tela, fraco} = V3, cena = V3.cena, {w: CW, d: CD, h: CH, base: CB} = V3.GAIOLA;
  const NMAX = 640, CXMAX = 9, SCMAX = 2, NSACO = 400, NFOLHA = 448, NP = fraco ? 48 : 112, LP = fraco ? 24 : 36, LC = fraco ? 10 : 11;      // NFOLHA: quantas com rota; NP: quantas com os arames de verdade; LP: até que distância; LC: até onde vai a peça completa

  // ===================== a gaiola =====================
  const R = 0.042, R2 = 0.027, X = CW / 2 - R - 0.02, Z = CD / 2 - R - 0.02, XF = X - 0.085, ZF = Z - 0.085, RD = 0.22, TOPO = CH - R, MEIO = CB + (CH - CB) * 0.47, Y0 = CB - 0.03, aco = '#b4bac3', aco2 = '#a3aab4', QR = {x: 0.55, y: 2.5};
  /** fino: a peça completa. meio: os mesmos tubos, arames e plaquinhas, sem o que a LC de distância não se vê. Sem nenhum dos dois, a de longe. */
  function corpo(o, fino, meio) {
    const sg = fino ? 10 : meio ? 6 : fraco ? 4 : 5, t = (pts, r = R, cor = aco, raio = RD) => o.geo(V3.dobrado(pts, r, sg, raio, fino ? 6 : meio ? 4 : fraco ? 1 : 2, fino), cor, ZERO0);
    o.geo(V3.laje(V3.contorno(CW - 0.02, CD - 0.02, 0.15, fino ? 6 : meio ? 2 : 1), 0.13, fino ? 0.03 : 0.012, {baixo: false}), '#1f2732', mtx(0, CB - 0.115, 0));
    if (fino) { for (let i = -4; i <= 4; i++) o.cubo('#2a3441', i * 0.215, CB + 0.02, 0, 0.13, 0.016, CD - 0.24, {b: 0.008}); }         // chapa com frisos
    for (const s of [-1, 1]) t([[s * X, Y0, Z], [s * X, TOPO, Z], [s * X, TOPO, -Z], [s * X, Y0, -Z]]);                                    // painéis dos lados
    t([[-XF, Y0, -Z], [-XF, TOPO, -Z], [XF, TOPO, -Z], [XF, Y0, -Z]]); t([[-X, TOPO, Z], [X, TOPO, Z]]);                                     // fundo e travessa da frente
    t([[-XF, CB + 0.05, Z + 0.012], [-XF, MEIO, Z + 0.012], [XF, MEIO, Z + 0.012], [XF, CB + 0.05, Z + 0.012]], R * 0.86, aco2, 0.13);         // portão baixo
    for (const s of [-1, 1]) t([[s * X, MEIO, -Z], [s * X, MEIO, Z]], R2, aco2); t([[-XF, MEIO, -Z], [XF, MEIO, -Z]], R2, aco2);
    if (!fino) {                                                       // a roda e o garfo num bloco só
      for (const x of [-1, 1]) for (const z of [-1, 1]) { const wx = x * (CW / 2 - 0.24), wz = z * (CD / 2 - 0.22), sobe = CB - 0.235; o.geo(V3.torno([[0, -0.07], [0.135, -0.07], [0.135, 0.07], [0, 0.07]], fraco ? 5 : meio ? 10 : 7), '#17191e', mtx(wx, 0.135, wz, 0, 1, 1, 1, 0, Math.PI / 2)); bloco(o, '#7b828d', wx, 0.135 + sobe * 0.44, wz + 0.012, 0.224, sobe * 1.1 + 0.08, 0.13); }
      (meio ? miudos : chapas)(o); return;
    }
    for (const s of [-1, 1]) { t([[s * X, CB + 0.07, -Z], [s * X, CB + 0.07, Z]], R2, aco2); o.cil(aco2, s * X, CB + 0.16, Z, 0.062, 0.16, {seg: 10}); o.cil(aco2, s * X, CB + 0.16, -Z, 0.062, 0.16, {seg: 10}); }   // travessa de baixo e luvas dos montantes
    for (const s of [-1, 1]) for (const y of [CB + 0.3, MEIO - 0.22]) { o.cil('#7d848f', s * (X - 0.04), y, Z + 0.02, 0.05, 0.13, {seg: 10}); o.cubo('#8a919c', s * (X - 0.045), y, Z + 0.012, 0.11, 0.05, 0.03, {b: 0.01}); }   // dobradiças do portão
    o.cubo('#c8261f', 0.2, MEIO + 0.052, Z + 0.02, 0.24, 0.036, 0.075, {b: 0.014}); o.cil('#6e7580', 0.09, MEIO + 0.05, Z + 0.02, 0.034, 0.075, {seg: 10});                                                                      // trava
    for (const x of [-1, 1]) for (const z of [-1, 1]) V3.rodizio(o, x * (CW / 2 - 0.24), z * (CD / 2 - 0.22), 0.135, CB - 0.1);
    o.cubo('#c8261f', CW / 2 - 0.24, 0.27, CD / 2 - 0.06, 0.11, 0.03, 0.12, {b: 0.01, rx: 0.35}); o.cubo('#c8261f', -(CW / 2 - 0.24), 0.27, CD / 2 - 0.06, 0.11, 0.03, 0.12, {b: 0.01, rx: 0.35});                                    // pedal do freio
    o.laje('#e8ebef', 0, CB + (CH - CB) * 0.34, Z + 0.052, 1.02, 0.018, 0.58, {rx: Math.PI / 2, rc: 0.05, b: 0.007}); for (const s of [-1, 1]) o.cubo('#8a919c', s * 0.36, CB + (CH - CB) * 0.34 + 0.3, Z + 0.05, 0.09, 0.05, 0.05, {b: 0.012});          // porta-folha
    o.laje('#e8ebef', QR.x, QR.y, Z + 0.052, 0.46, 0.018, 0.46, {rx: Math.PI / 2, rc: 0.04, b: 0.007}); for (const s of [-1, 1]) o.cubo('#8a919c', QR.x + s * 0.15, TOPO - 0.05, Z + 0.05, 0.05, 0.2, 0.03, {b: 0.009});          // plaquinha do QR, pendurada na travessa
    arames(o);
  }
  const bloco = (o, cor, x, y, z, w, h, d) => o.geo(V3.geo.cub, cor, mtx(x, y, z, 0, w, h, d));
  /** O que muda o claro e o escuro de uma gaiola mesmo de longe: as duas plaquinhas, a trava e as travessas de baixo. */
  function chapas(o) {
    bloco(o, '#c8261f', 0.2, MEIO + 0.052, Z + 0.02, 0.24, 0.036, 0.075); bloco(o, '#e8ebef', 0, CB + (CH - CB) * 0.34, Z + 0.052, 1.02, 0.58, 0.018); bloco(o, '#e8ebef', QR.x, QR.y, Z + 0.052, 0.46, 0.46, 0.018); for (const s of [-1, 1]) bloco(o, aco2, s * X, CB + 0.07, 0, 0.05, 0.05, Z * 2);
  }
  function miudos(o) {                                                // o que ainda se vê de meia distância: também os frisos, as luvas, as dobradiças e os pedais
    chapas(o); bloco(o, '#6e7580', 0.09, MEIO + 0.05, Z + 0.02, 0.066, 0.075, 0.066);
    for (const s of [-1, 1]) { for (const z of [-Z, Z]) bloco(o, aco2, s * X, CB + 0.16, z, 0.11, 0.16, 0.11); for (const y of [CB + 0.3, MEIO - 0.22]) bloco(o, '#8a919c', s * (X - 0.042), y, Z + 0.016, 0.1, 0.1, 0.05); bloco(o, '#c8261f', s * (CW / 2 - 0.24), 0.27, CD / 2 - 0.06, 0.11, 0.03, 0.12); }
    for (const s of [-1, 1]) { bloco(o, '#8a919c', s * 0.36, CB + (CH - CB) * 0.34 + 0.3, Z + 0.05, 0.09, 0.05, 0.05); bloco(o, '#8a919c', QR.x + s * 0.15, TOPO - 0.05, Z + 0.05, 0.05, 0.2, 0.03); } for (let i = -4; i <= 4; i++) bloco(o, '#2a3441', i * 0.215, CB + 0.02, 0, 0.13, 0.016, CD - 0.24); arames(o);
  }
  const alto = (u, l, y1, r) => { const k = Math.min(u, l - u); return k >= r ? y1 : y1 - (r - Math.sqrt(Math.max(0, r * r - (r - k) * (r - k)))); };      // até onde o arame sobe: acompanha o canto dobrado
  const PANOS = [[[-XF, -Z], [XF, -Z], TOPO, RD], [[-X, Z], [-X, -Z], TOPO, RD], [[X, -Z], [X, Z], TOPO, RD], [[-XF, Z + 0.012], [XF, Z + 0.012], MEIO, 0.13]];
  function arames(o) {                                                // cada fio, soldado: os em pé por fora, os deitados por dentro
    const cor = new THREE.Color('#b9bfc9'), r = 0.0078, e = ZERO0.elements;
    const fio = (a, b) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), n = Math.abs(d.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), m = d.clone().cross(n), i0 = o.pos.length / 3; for (const p of [a, b]) for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2 + 0.6), s = Math.sin(k * Math.PI / 2 + 0.6), x = n.x * c + m.x * s, y = n.y * c + m.y * s, z = n.z * c + m.z * s; o.vert(e, p[0] + x * r, p[1] + y * r, p[2] + z * r, x, y, z, cor); } for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; o.ind.push(i0 + k, i0 + q, i0 + 4 + k, i0 + q, i0 + 4 + q, i0 + 4 + k); } };      // a face é a de fora: ao contrário, o fio se acendia do lado da sombra
    for (const [a, b, y1, rd] of PANOS) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, n = Math.round(l / 0.108), nx = -dz * 0.011, nz = dx * 0.011, h = y1 - CB, q = Math.round(h / 0.21);
      for (let i = 1; i < n; i++) { const u = i / n * l, x = a[0] + dx * u + nx, z = a[1] + dz * u + nz; fio([x, CB - 0.02, z], [x, alto(u, l, y1, rd), z]); }
      for (let j = 1; j < q; j++) { const y = CB + j / q * h, k = Math.max(0, rd - (y1 - y)), c = k > 0 ? rd - Math.sqrt(Math.max(0, rd * rd - k * k)) : 0; fio([a[0] + dx * c - nx, y, a[1] + dz * c - nz], [b[0] - dx * c - nx, y, b[1] - dz * c - nz]); }
    }
  }
  // na visão geral uma gaiola tem uns 30 pontos de largura: tubos de três lados, rodas quadradas e a borda zebrada numa tira só
  function vulto(o) {
    const t = (pts, r = R * 1.08, cor = aco, raio = RD) => o.geo(V3.dobrado(pts, r, 3, raio, 1, false), cor, ZERO0), chapa = (cor, x, y, z, w, h, d) => { const X = w / 2, Y = h / 2, Z = d / 2, c = new THREE.Color(cor), e = ZERO0.elements; for (const [n, l] of [[[0, 1, 0], [[-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z]]], [[0, 0, 1], [[-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]]], [[0, 0, -1], [[X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z]]], [[1, 0, 0], [[X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z]]], [[-1, 0, 0], [[-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z]]]]) { const b = o.pos.length / 3; for (const [a, q, s] of l) o.vert(e, x + a, y + q, z + s, ...n, c); o.ind.push(b, b + 1, b + 2, b, b + 2, b + 3); } };
    chapa('#1f2732', 0, CB - 0.05, 0, CW - 0.05, 0.13, CD - 0.05); for (const s of [-1, 1]) t([[s * X, Y0, Z], [s * X, TOPO, Z], [s * X, TOPO, -Z], [s * X, Y0, -Z]]); t([[-XF, Y0, -Z], [-XF, TOPO, -Z], [XF, TOPO, -Z], [XF, Y0, -Z]]); t([[-X, TOPO, Z], [X, TOPO, Z]]);
    t([[-XF, CB + 0.05, Z + 0.012], [-XF, MEIO, Z + 0.012], [XF, MEIO, Z + 0.012], [XF, CB + 0.05, Z + 0.012]], R * 0.94, aco2, 0.13); for (const s of [-1, 1]) t([[s * X, MEIO, -Z], [s * X, MEIO, Z]], R2 * 1.08, aco2); t([[-XF, MEIO, -Z], [XF, MEIO, -Z]], R2 * 1.08, aco2);
    for (const x of [-1, 1]) for (const z of [-1, 1]) chapa('#14161b', x * (CW / 2 - 0.24), 0.15, z * (CD / 2 - 0.22), 0.1, 0.27, 0.24);
  }
  const longe = V3.geoDe(o => corpo(o, false)), media = V3.geoDe(o => corpo(o, false, true)), perto = V3.geoDe(o => corpo(o, true)), ermo = V3.geoDe(vulto);
  const borda = simples => {                                          // borda zebrada: uma tira só, contínua, que faz a curva nos cantos
    const c = V3.contorno(CW + 0.045, CD + 0.045, 0.17, simples ? 1 : fraco ? 2 : 4), N = c.length, per = [0], pos = [], nor = [], uv = [], ind = []; for (let i = 1; i <= N; i++) per.push(per[i - 1] + Math.hypot(c[i % N][0] - c[i - 1][0], c[i % N][1] - c[i - 1][1]));
    const k = Math.round(per[N] / 0.96) / per[N]; (simples ? [[0, -0.1, 0], [0, 0.095, 0.25]] : [[0.04, -0.12, -0.8], [0, -0.095, 0], [0, 0.08, 0], [0.04, 0.105, 0.8]]).forEach(([d, y, ny], j) => { for (let i = 0; i <= N; i++) { const [x, z, nx, nz] = c[i % N], l = Math.hypot(1, ny); pos.push(x - nx * d, CB - 0.075 + y, z - nz * d); nor.push(nx / l, ny / l, nz / l); uv.push(per[i] * k, [0.02, 0.12, 0.88, 0.98][j]); } if (j) for (let i = 0; i < N; i++) { const a = (j - 1) * (N + 1) + i; ind.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } });
    return V3.malha(pos, nor, ind, uv);
  }, faixa = borda(false), faixaErma = borda(true);
  // De longe o arame é uma textura: no verde, a grossura do de verdade; no azul, uma maior, para a tela da gaiola aparecer na visão geral; no vermelho, o claro e o
  // escuro da maior. Uma vira a outra aos poucos, conforme a distância (matPano): perto da troca de peça, a gaiola tem a mesma luz da de arames de verdade.
  const arame = tela(512, 512, (g, w) => {
    g.fillStyle = '#ff0000'; g.fillRect(0, 0, w, w); const fio = (x, y, l, a, e, cor) => { g.fillStyle = cor; if (l > a) g.fillRect(0, y - e / 2, w, e); else g.fillRect(x - e / 2, 0, e, w); };
    for (const [e, cor] of [[15, '#ff00ff'], [9.5, '#ffffff']]) { for (let i = 0; i < 4; i++) fio(0, (i + 0.5) * w / 4, w, 1, e, cor); for (let i = 0; i < 8; i++) fio((i + 0.5) * w / 8, 0, 1, w, e, cor); }
  }, {repete: true});
  const pano = (() => {
    const pos = [], nor = [], uv = [], ind = [];
    for (const [a, b, y1, rd] of PANOS) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, i0 = pos.length / 3, us = [0, rd * 0.3, rd, l - rd, l - rd * 0.3, l];
      for (const u of us) for (const y of [CB, alto(u, l, y1, rd)]) { pos.push(a[0] + dx * u, y, a[1] + dz * u); nor.push(0, 1, 0); uv.push(u / 0.864, y / 0.84); }
      for (let i = 0; i < us.length - 1; i++) { const q = i0 + i * 2; ind.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
    return V3.malha(pos, nor, ind, uv);
  })();

  const matAco = V3.mat('#ffffff', {vertexColors: true, roughness: 0.38, metalness: 0.42, envMapIntensity: 1.05}), matPano = V3.mat('#e4e6ea', {map: arame, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6, metalness: 0.2, envMapIntensity: 1.4});
  matAco.defines.SOMBRA_CURTA = matPano.defines.SOMBRA_CURTA = '';      // num tubo ou num arame, fininhos, não se vê a maciez da sombra: a conta curta basta
  // vLonge: a distância, já descontada a lente, como em V3.longeDaCamera. O fio deitado pega a luz do alto, e isso vale para os quatro lados
  matPano.onBeforeCompile = s => {
    s.vertexShader = 'varying float vLonge;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLonge = - mvPosition.z * 2.904 / projectionMatrix[ 1 ][ 1 ];');
    s.fragmentShader = 'varying float vLonge;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec4 fio = texture2D( map, vUv ); float vai = smoothstep( ${(LP + 2).toFixed(1)}, ${(LP + 16).toFixed(1)}, vLonge ); diffuseColor.rgb *= mix( 1.0, 0.08, vai ); diffuseColor.a *= mix( fio.g, fio.b, vai );`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', ''));
  };
  const peca = (geo, mat, n, o = {}) => { const im = V3.instanciar(geo, mat, n, o.pele); for (let i = 0; i < n; i++) im.setMatrixAt(i, ZERO); im.castShadow = false; im.name = 'gaiola'; if (o.so) V3.silhueta(im); else cena.add(im); return im; };
  // Os quatro jogos de peças de uma gaiola: 1, bem longe; 2, de longe; 3, de perto; 4, ao lado da câmera. Quem usa qual, e quem fica de fora, se escolhe
  // na hora de desenhar, mais abaixo.
  const imF = peca(faixa, M.faixa, NMAX), imT = peca(pano, matPano, NMAX), imC = peca(V3.geoCaixaLonge, M.caixaLonge, NMAX * CXMAX, {pele: true}); imT.renderOrder = 3;
  const JOGOS = [null, {corpo: peca(ermo, matAco, NMAX), faixa: peca(faixaErma, M.faixa, NMAX), pano: imT, caixa: imC, saco: peca(V3.geoSacoErmo, M.saco, NSACO)},
    {corpo: peca(longe, matAco, NMAX), faixa: imF, pano: imT, caixa: imC, saco: peca(V3.geoSacoLonge, M.saco, NSACO)},
    {corpo: peca(media, matAco, NP), faixa: imF, pano: null, caixa: peca(V3.geoCaixa, M.caixa, NP * CXMAX, {pele: true}), saco: peca(V3.geoSaco, M.saco, NP * SCMAX)}]; JOGOS.push(Object.assign({}, JOGOS[3], {corpo: peca(perto, matAco, NP)}));
  // silhuetas para a sombra: tubos retos e blocos lisos
  const solido = new THREE.MeshBasicMaterial(), sE = peca(V3.geoDe(o => {
    const v = (a, b, e) => { const p = [0, 1, 2].map(k => (a[k] + b[k]) / 2), t = [0, 1, 2].map(k => Math.abs(b[k] - a[k]) + e); o.geo(V3.geo.cub, '#fff', mtx(...p, 0, ...t)); }, e = R * 1.7;
    v([-X, CB - 0.05, -Z], [X, CB - 0.05, Z], 0.08); for (const x of [-X, X]) { for (const z of [-Z, Z]) v([x, CB, z], [x, TOPO - 0.1, z], e); for (const y of [TOPO, MEIO]) v([x, y, -Z], [x, y, Z], e); } for (const z of [-Z, Z]) for (const y of [TOPO, MEIO]) v([-X, y, z], [X, y, z], e);
    for (const x of [-1, 1]) for (const z of [-1, 1]) o.geo(V3.geo.cub, '#fff', mtx(x * (CW / 2 - 0.24), 0.16, z * (CD / 2 - 0.22), 0, 0.12, 0.3, 0.24));
  }), solido, NMAX, {so: true}), sC = peca(V3.geo.cub, solido, NMAX * CXMAX, {so: true}), sS = peca(V3.bloco3(0.9, 0.86, 0.9, 0.3, 2), solido, NSACO, {so: true});
  // A gaiola que anda faz a sombra à parte, até NV de uma vez: a das outras, já pronta, fica como está (ver js/fluidez.js). Quando uma sai
  // do lugar, as vizinhas, que vão abrir passagem, vêm junto: a sombra pronta se refaz uma vez só. Quietas de novo, voltam todas de uma vez.
  const NV = 96, VIZINHA = 6.5, vE = peca(sE.geometry, solido, NV, {so: true}), vC = peca(V3.geo.cub, solido, NV * CXMAX, {so: true}), vS = peca(sS.geometry, solido, NV * SCMAX, {so: true}), vagasV = Array.from({length: NV}, (_, i) => i), andam = new Set();
  for (const im of [vE, vC, vS]) im.layers.set(1); V3.vivo(marca => { for (const g of andam) marca(g.x + g.dx, g.y + 1.5, g.z + g.dz, 2.9); });
  // sombra de contato debaixo da gaiola (some quando ela está no ar)
  const texS = tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 14, 64, 64, 63); q.addColorStop(0, 'rgba(8,10,18,.5)'); q.addColorStop(0.62, 'rgba(8,10,18,.28)'); q.addColorStop(1, 'rgba(8,10,18,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const imB = peca(new THREE.PlaneGeometry(CW * 1.3, CD * 1.36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: texS, transparent: true, depthWrite: false, toneMapped: false}), NMAX); imB.renderOrder = 1; imB.receiveShadow = false;
  const imHit = new THREE.InstancedMesh(V3.geo.cub, new THREE.MeshBasicMaterial({visible: false}), NMAX); for (let i = 0; i < NMAX; i++) imHit.setMatrixAt(i, ZERO); imHit.frustumCulled = false; cena.add(imHit);
  const LHIT = mtx(0, CH / 2, 0, 0, CW + 0.1, CH, CD + 0.3);
  // folha com a rota, no porta-folha do portão: um quadro da textura para cada gaiola com rota
  const FC = 16, FL = Math.ceil(NFOLHA / FC), fw = fraco ? 96 : 192, fh = fw / 2, telaF = document.createElement('canvas'); telaF.width = FC * fw; telaF.height = FL * fh; const gF = V3.pincel(telaF);
  const texF = new THREE.CanvasTexture(telaF); texF.encoding = THREE.sRGBEncoding; texF.anisotropy = 4;
  const geoF = new THREE.PlaneGeometry(0.96, 0.48); { const uv = geoF.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) / FC, 1 - (1 - uv.getY(i)) / FL); }
  const matF = V3.mat('#ffffff', {map: texF, roughness: 0.4, envMapIntensity: 0.8}); const porQuadro = s => { s.vertexShader = 'attribute vec4 pele;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv += pele.xy;'); }; matF.onBeforeCompile = porQuadro;
  const imP = peca(geoF, matF, NMAX, {pele: true}), LF = mtx(0, CB + (CH - CB) * 0.34, Z + 0.076), quadros = [], quadrosSujos = new Set(), umQuadro = document.createElement('canvas'), gU = V3.pincel(umQuadro); for (let i = NFOLHA - 1; i >= 0; i--) quadros.push(i); umQuadro.width = fw; umQuadro.height = fh;
  function folha(g) {
    if (g.f < 0) { if (!quadros.length) return; g.f = quadros.pop(); } const c = g.f % FC, l = Math.floor(g.f / FC), x = c * fw, y = l * fh; imP.geometry.attributes.pele.setXY(g.i, c / FC, -l / FL); imP.geometry.attributes.pele.needsUpdate = true;
    gF.fillStyle = g.fora ? '#ffb066' : '#fdfdfb'; gF.fillRect(x, y, fw, fh); gF.fillStyle = '#1b2468'; gF.fillRect(x, y, fw, fh * 0.12);
    gF.font = `800 ${fh * 0.66}px "Barlow Condensed", sans-serif`; gF.fillStyle = '#14172c'; gF.textAlign = 'center'; gF.textBaseline = 'middle'; gF.fillText(g.rota, x + fw * 0.5, y + fh * 0.5, fw * 0.92);
    const q = semente(g.i * 31 + 7); for (let b = fw * 0.12; b < fw * 0.88;) { const e = (1 + Math.floor(q() * 3)) * fw / 150; gF.fillRect(x + b, y + fh * 0.82, e, fh * 0.13); b += e + (1 + Math.floor(q() * 3)) * fw / 150; } quadrosSujos.add(g.f);
  }
  const semFolha = g => { if (g.f >= 0) { quadros.push(g.f); g.f = -1; } };
  const canto = new THREE.Vector2();
  function mandarFolhas() {                                            // poucas: só os quadros que mudaram; muitas de uma vez (a primeira carga): a textura inteira
    if ((quadrosSujos.size > 24 && !V3.voando()) || !texF.version || !V3.ren.capabilities.isWebGL2) texF.needsUpdate = true;
    else { let falta = quadrosSujos.size; V3.ren.initTexture(texF); for (const f of quadrosSujos) { const x = f % FC * fw, y = Math.floor(f / FC) * fh; gU.drawImage(telaF, x, y, fw, fh, 0, 0, fw, fh); texF.generateMipmaps = --falta === 0; V3.ren.copyTextureToTexture(canto.set(x, telaF.height - y - fh), {image: umQuadro}, texF); } }
    quadrosSujos.clear();
  }

  // o adesivo do QR: quatro desenhos com cara de QR de 29 módulos, que nenhum leitor entende. O código de verdade de cada gaiola está no painel
  const texQ = tela(512, 512, (g, w) => {
    g.fillStyle = '#fbfbf9'; g.fillRect(0, 0, w, w); g.fillStyle = '#14151a'; const r = semente(77), alvo = (x, y, a, b, t) => { const k = Math.max(Math.abs(x - a), Math.abs(y - b)); return k > t + 1 ? null : k === t || k <= t - 2; };      // alvo: os quadrados dos cantos
    for (let q = 0; q < 4; q++) for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) {
      const c = [alvo(x, y, 3, 3, 3), alvo(x, y, 25, 3, 3), alvo(x, y, 3, 25, 3), Math.max(Math.abs(x - 22), Math.abs(y - 22)) < 3 ? alvo(x, y, 22, 22, 2) : null].find(v => v !== null), s = r() < 0.48;
      if (c === undefined ? (x === 6 || y === 6 ? (x + y) % 2 === 0 : s) : c) g.fillRect(q % 2 * 256 + 12 + x * 8, (q >> 1) * 256 + 12 + y * 8, 8, 8);
    }
  });
  const geoQ = new THREE.PlaneGeometry(0.42, 0.42).translate(QR.x, QR.y, Z + 0.076); { const uv = geoQ.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2 + 0.5); }
  const matQ = V3.mat('#ffffff', {map: texQ, roughness: 0.42, envMapIntensity: 0.8}); matQ.onBeforeCompile = porQuadro;
  const imQ = peca(geoQ, matQ, NMAX, {pele: true}); imQ.userData.qr = true; for (let i = 0; i < NMAX; i++) imQ.geometry.attributes.pele.setXY(i, i % 2 / 2, -((i >> 1) % 2) / 2);

  // ===================== o que vai dentro =====================
  // O fundo é dividido em colunas (lado a lado e, às vezes, uma atrás da outra); cada coluna tem um volume embaixo e
  // outros por cima, menores e um pouco virados. Entram também caixas em pé (TV), brancas, vermelhas e sacos.
  const PLANTAS = [[0.1, [[0, 0, 1, 1]]], [0.24, [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]]], [0.24, [[0, 0, 0.34, 1], [0.34, 0, 0.33, 1], [0.67, 0, 0.33, 1]]], [0.16, [[0, 0, 0.56, 1], [0.56, 0.42, 0.44, 0.58], [0.56, 0, 0.44, 0.42]]], [0.12, [[0, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 1]]], [0.14, [[0, 0, 1, 0.45], [0, 0.45, 0.52, 0.55], [0.52, 0.45, 0.48, 0.55]]]];
  function encher(r, nivel, tipo) {
    const cx = [], sc = [], L = CW - 0.3, F = CD - 0.34, H = CH - CB - 0.3, y0 = CB + 0.028; if (tipo === 'vazia' || tipo === 'sacos') return {cx, sc};
    const j = k => (r() - 0.5) * k, corDe = () => { const q = r(); return q < 0.17 ? 'branca' : q < 0.22 ? 'vermelha' : 'parda'; };
    let s = r(), pl = PLANTAS[PLANTAS.length - 1][1]; for (const [p, l] of PLANTAS) { if (s < p) { pl = l; break; } s -= p; } const vira = r() < 0.5;
    for (let [a, b, w, d] of pl) {
      if (vira) a = 1 - a - w; const fundo = b < 0.2 && d < 0.7, W = w * L, D = d * F, xc = -L / 2 + (a + w / 2) * L, zc = -F / 2 + (b + d / 2) * F, teto = Math.max(0.5, H * Math.min(1, nivel * (fundo ? 0.86 + r() * 0.4 : 0.55 + r() * 0.5))); let y = y0, k = 0;
      if (sc.length < SCMAX && r() < 0.17 && w < 0.7) { const h = Math.min(teto, 0.62 + r() * 0.4); sc.push(mtx(xc, y + h / 2, zc + j(0.06), j(0.24), W - 0.03, h, D * (0.88 + r() * 0.1))); y += h * 0.93; k = 1; }
      while (cx.length < CXMAX && teto - (y - y0) > 0.34 && k < 3) {
        const falta = teto - (y - y0), h = k === 0 && falta > 1.15 && r() < 0.7 ? falta * (0.44 + r() * 0.2) : falta > 1.5 ? falta * 0.55 : falta, e = k ? 0.82 + r() * 0.14 : 0.955, f = k ? 0.8 + r() * 0.16 : 0.9 + r() * 0.08, dw = Math.min(W * e, W - 0.035), dd = Math.min(D * f, D - 0.03);
        cx.push({m: mtx(xc + (k ? j(W - dw) : 0), y + h / 2, zc + j(D - dd) * 0.9, k ? j(0.13) : j(0.035), dw, h - 0.006, dd), pele: V3.pele(corDe(), r)}); y += h; k++;
      }
    }
    if (sc.length < SCMAX && r() < 0.2 && cx.length) { const c = cx[Math.floor(r() * cx.length)].m.elements, t = c[13] + Math.hypot(c[4], c[5], c[6]) / 2; if (t < CH - 0.62) sc.push(mtx(c[12], t + 0.19, c[14], j(1), Math.min(0.95, Math.hypot(c[0], c[2])), 0.42, Math.min(0.9, Math.hypot(c[8], c[10])))); }   // saco jogado por cima
    return {cx, sc};
  }

  // ===================== lista de gaiolas e desenho =====================
  const lista = [], livres = [], sacosLivres = [], sacosEmUso = new Set(); for (let i = NMAX - 1; i >= 0; i--) livres.push(i); for (let i = NSACO - 1; i >= 0; i--) sacosLivres.push(i);
  const _a = new THREE.Matrix4(), TODAS = [imP, imQ, imB, imHit, sE]; let sujo = true;      // TODAS: uma peça por gaiola, no lugar fixo dela
  // O que cada gaiola desenha fica guardado inteiro aqui, no lugar fixo dela (o corpo é g.m); os lotes dos JOGOS recebem uma cópia de quem está à vista
  const caixas = new Float32Array(NMAX * CXMAX * 16), sacos = new Float32Array(NMAX * SCMAX * 16), peles = imC.geometry.attributes.pele.array.slice();      // peles: quadro (x, y), forma e tom de cada caixa
  function desenhar(g) {
    const k = g.s, x = g.x + g.dx, z = g.z + g.dz, Mg = k <= 0.001 ? ZERO : mtx(x, g.y, z, g.ry, k, k, k), i = g.i, antes = g.m, mexeu = !antes || !antes.equals(Mg); g.m = Mg;
    if (mexeu) { if (antes && k > 0.001 && lista[i] === g) { g.vt = V3.agora(); if (g.v < 0) soltarSombra(g); } if (g.v < 0) V3.sombra(); }
    const v = g.v, Me = v < 0 ? Mg : ZERO; sujar(TODAS, i, 1); sujar([sC], i * CXMAX, CXMAX);
    sE.setMatrixAt(i, Me); imQ.setMatrixAt(i, Mg); imP.setMatrixAt(i, g.f >= 0 ? _a.multiplyMatrices(Mg, LF) : ZERO);
    for (let q = 0; q < CXMAX; q++) { const m = q < g.cx.length ? _a.multiplyMatrices(Mg, g.cx[q].m) : ZERO; m.toArray(caixas, (i * CXMAX + q) * 16); sC.setMatrixAt(i * CXMAX + q, v < 0 ? m : ZERO); if (v >= 0) vC.setMatrixAt(v * CXMAX + q, m); }
    if (v >= 0) { vE.setMatrixAt(v, Mg); for (let q = 0; q < SCMAX; q++) vS.setMatrixAt(v * SCMAX + q, q < g.is.length ? _a.multiplyMatrices(Mg, g.sc[q]) : ZERO); sujar([vE], v, 1); sujar([vC], v * CXMAX, CXMAX); sujar([vS], v * SCMAX, SCMAX); }
    g.is.forEach((k, q) => { _a.multiplyMatrices(Mg, g.sc[q]).toArray(sacos, (i * SCMAX + q) * 16); sS.setMatrixAt(k, v < 0 ? _a : ZERO); sujar([sS], k, 1); });
    const b = Math.max(0, 1 - g.y / 5) * k; imB.setMatrixAt(i, b <= 0.01 ? ZERO : mtx(x + 0.05, 0.02, z - 0.03, g.ry, b, 1, b));
    imHit.setMatrixAt(i, g.rota ? _a.multiplyMatrices(Mg, LHIT) : ZERO); sujo = true; rever(g); if (g.cx.length !== g.nc || g.is.length !== g.ns) refazer = true; if (g.e >= 0) retocar(g);
  }
  /** Só o pedaço que mudou vai para a placa de vídeo: uma gaiola andando não manda de novo as outras 600. */
  function mandar(a, de, n) { const t = a.itemSize, r = a.updateRange, ini = de * t, fim = ini + n * t; if (r.count < 0) { r.offset = ini; r.count = n * t; } else { const f = Math.max(fim, r.offset + r.count); r.offset = Math.min(r.offset, ini); r.count = f - r.offset; } a.needsUpdate = true; }
  const sujar = (l, de, n) => { for (const im of l) mandar(im.instanceMatrix, de, n); };

  // ---------- só vai para a placa de vídeo o que a câmera vê ----------
  // As gaiolas à vista ficam juntas no começo de cada lote, na ordem da lista. g.n: o jogo de peças (0: fora da vista). g.e, g.fx, g.t, g.c e g.sa: o
  // lugar dela no lote do corpo, da faixa, do pano, das caixas e dos sacos (g.e < 0: em nenhum); g.nc e g.ns: quantas caixas e quantos sacos entraram.
  const LOTES = [...new Set(JOGOS.flatMap(j => Object.values(j || {})).filter(Boolean))], RAIO = Math.hypot(CW, CH, CD) / 2; let refazer = true, revejo = false, olhei = -1;
  const rever = g => { g.rever = revejo = true; }, copiar = (a, k, de, i, t) => { for (let p = k * t, q = i * t, f = q + t; q < f;) a[p++] = de[q++]; };
  function por(g) {
    const J = JOGOS[g.n], m = g.m.elements; copiar(J.corpo.instanceMatrix.array, g.e, m, 0, 16); copiar(J.faixa.instanceMatrix.array, g.fx, m, 0, 16); if (J.pano) copiar(J.pano.instanceMatrix.array, g.t, m, 0, 16);
    for (let q = 0; q < g.nc; q++) { const i = g.i * CXMAX + q; copiar(J.caixa.instanceMatrix.array, g.c + q, caixas, i, 16); copiar(J.caixa.geometry.attributes.pele.array, g.c + q, peles, i, 4); }
    for (let q = 0; q < g.ns; q++) copiar(J.saco.instanceMatrix.array, g.sa + q, sacos, g.i * SCMAX + q, 16);
  }
  /** Mudou alguma coisa numa gaiola que está à vista: só o pedaço dela vai de novo. */
  function retocar(g) {
    por(g); const J = JOGOS[g.n]; mandar(J.corpo.instanceMatrix, g.e, 1); mandar(J.faixa.instanceMatrix, g.fx, 1); if (J.pano) mandar(J.pano.instanceMatrix, g.t, 1);
    if (g.nc) { mandar(J.caixa.instanceMatrix, g.c, g.nc); mandar(J.caixa.geometry.attributes.pele, g.c, g.nc); } if (g.ns) mandar(J.saco.instanceMatrix, g.sa, g.ns);
  }
  /** Junta de novo, em cada lote, as gaiolas à vista. */
  function arrumar() {
    refazer = false; for (const im of LOTES) im.count = 0;
    for (const g of lista) {
      if (!g) continue; g.e = -1; g.nc = g.cx.length; g.ns = g.is.length; if (!g.n) continue; const J = JOGOS[g.n]; g.e = J.corpo.count++; g.fx = J.faixa.count++; if (J.pano) g.t = J.pano.count++;
      g.c = J.caixa.count; J.caixa.count += g.nc; g.sa = J.saco.count; J.saco.count += g.ns; por(g);
    }
    for (const im of LOTES) if (im.count) for (const a of [im.instanceMatrix, im.geometry.attributes.pele]) if (a) { a.updateRange.offset = 0; a.updateRange.count = im.count * a.itemSize; a.needsUpdate = true; }
  }
  /** g.perto: 1, usa a peça com os arames de verdade; 2, a completa (com folga, para não ficar trocando na divisa); 0, uma das de longe. Só quem está à
   *  vista entra na conta, e ela se refaz a cada passo da câmera: uma gaiola já entra na tela com a peça certa, e só troca lá longe, onde não se nota. */
  const fica = g => +(g.perto > 0 && g.n > 0 && !V3.podeTrocar(g.i));     // já está com a peça, e agora não é hora de trocar
  function escolher() {
    const l = [], vale = (g, p) => { if (g.perto !== p && (!g.n || V3.podeTrocar(g.i))) { g.perto = p; rever(g); } };
    for (const g of lista) if (g) { g.longe = aVista(g) ? V3.longeDaCamera(g.x + g.dx, 1.4, g.z + g.dz) : 1e9; if (g.longe < LP * (g.perto ? 1.12 : 1) || fica(g)) l.push(g); else vale(g, 0); }
    if (l.length > NP) l.sort((a, b) => fica(b) - fica(a) || a.longe - b.longe); l.forEach((g, i) => vale(g, i >= NP ? 0 : g.longe < LC * (g.perto > 1 ? 1.12 : 1) ? 2 : 1));
  }
  const aVista = g => g.s > 0.001 && V3.naVista(g.x + g.dx, g.y + CH / 2, g.z + g.dz, RAIO, true);
  function jogoDe(g) { return !aVista(g) ? 0 : g.perto ? 2 + g.perto : V3.longeDaCamera(g.x + g.dx, 1.4, g.z + g.dz) > V3.ermo * (g.n === 1 ? 1.35 : 1.4) ? 1 : 2; }
  // na hora de desenhar, com a câmera já no lugar: o primeiro quadro depois de um corte (a saída do modo standby) já sai inteiro
  V3.aoDesenhar(() => {
    const girou = V3.olhou !== olhei; olhei = V3.olhou; if (girou || revejo) escolher();
    if (girou || revejo) { revejo = false; for (const g of lista) if (g && (girou || g.rever)) { g.rever = false; const n = jogoDe(g); if (n !== g.n) { g.n = n; refazer = true; } } }
    if (refazer) arrumar();
  });
  function soltarSombra(g) {
    if (!vagasV.length) return; g.v = vagasV.pop(); andam.add(g); g.calma = !!g.cenario; V3.sombra();
    for (const v of lista) if (v && v.v < 0 && v !== g && vagasV.length && v.s > 0.001 && Math.abs(v.x - g.x) < VIZINHA && Math.abs(v.z - g.z) < VIZINHA) { v.v = vagasV.pop(); v.vt = g.vt; v.calma = g.calma; andam.add(v); desenhar(v); }
  }
  function parar(g) {                                                  // a sombra dela volta para o meio das que estão paradas
    if (g.v < 0) return; const v = g.v; g.v = -1; andam.delete(g); vagasV.push(v); vE.setMatrixAt(v, ZERO); for (let q = 0; q < CXMAX; q++) vC.setMatrixAt(v * CXMAX + q, ZERO); for (let q = 0; q < SCMAX; q++) vS.setMatrixAt(v * SCMAX + q, ZERO); sujar([vE], v, 1); sujar([vC], v * CXMAX, CXMAX); sujar([vS], v * SCMAX, SCMAX); if (lista[g.i] === g) desenhar(g); V3.sombra();
  }
  function vestir(g) { g.cx.forEach((c, q) => peles.set(c.pele, (g.i * CXMAX + q) * 4)); if (g.e >= 0) retocar(g); }
  function nova(o) {
    if (!livres.length) return null;
    const g = Object.assign({i: livres.pop(), x: 0, y: 0, z: 0, ry: 0, dx: 0, dz: 0, s: 1, nivel: 0.8}, o), sorte = semente((g.semente || g.i * 7919 + 17) % 2147483646 + 1); sorte(); sorte();
    g.f = g.v = g.e = -1; g.n = 2; g.nc = g.ns = g.perto = 0;      // n: até o próximo quadro, vale como à vista
    Object.assign(g, encher(sorte, g.nivel, g.tipo)); g.is = g.sc.map(() => sacosLivres.pop()).filter(k => k !== undefined); g.is.forEach(k => sacosEmUso.add(k)); lista[g.i] = g; vestir(g); if (g.rota) folha(g); if (g.rua) { g.rua.ocup.add(g.area + g.k); g.rua.gaiolas.push(g); } desenhar(g); V3.sombra(); return g;
  }
  function soltar(g) { g.solta = true; if (g.rua && g.rua.gaiolas.includes(g)) { g.rua.ocup.delete(g.area + g.k); g.rua.gaiolas.splice(g.rua.gaiolas.indexOf(g), 1); } }
  function apagar(g) { if (lista[g.i] !== g) return; soltar(g); parar(g); g.s = 0; g.cx = []; desenhar(g); semFolha(g); g.is.forEach(k => { sacosEmUso.delete(k); sacosLivres.push(k); }); g.is = []; if (g.eti) { cena.remove(g.eti); g.eti.material.map.dispose(); g.eti.material.dispose(); g.eti = null; } lista[g.i] = null; livres.push(g.i); g.e = -1; refazer = true; V3.sombra(); }
  /** Põe a rota numa gaiola, {id, rota: 'VX6·7', rotas: ['VX6', 'VX7'], fora}, com a folha no portão. Sem nada, ela volta a ser cenário. */
  function rotular(g, {id, rota = '', rotas = [], fora = false} = {}) { const igual = g.f >= 0 && g.rota === rota && !g.fora === !fora; Object.assign(g, {id, rota, rotas, fora}); if (!rota) semFolha(g); else if (!igual) folha(g); desenhar(g); }
  /** Desloca só o desenho de uma gaiola, para outra passar; desviar(g, 0, 0) devolve. O lugar dela (g.x, g.z) não muda. */
  function desviar(g, dx, dz) { if (g.dx === dx && g.dz === dz) return; g.dx = dx; g.dz = dz; desenhar(g); }

  // ===================== onde cada gaiola mora =====================
  // Os lugares são os do sistema, na mesma ordem: 'r' fileira, 'i' ilhota e 's' sombra de cada rua, e 'x' XPT. O Lado A saiu do desenho sem
  // as sombras das ruas 1 e 2 (a parede da doca encosta ali): completa com as de uma rua cheia do mesmo lado, como em js/painel/base.js.
  const SOMBRAS = {}, XPT = V3.ruaXpt = {}; for (const lado of ['B', 'A']) {
    const cheia = G[lado].reduce((a, u) => (u.sslots.length > a.sslots.length ? u : a)); SOMBRAS[lado] = G[lado].map(u => { const dy = u.block[1] - cheia.block[1]; return u.sslots.length === cheia.sslots.length ? u.sslots : cheia.sslots.map(b => [b[0], b[1] + dy, b[2], b[3] + dy]); });
    XPT[lado] = {lado, n: 0, ocup: new Set(), gaiolas: []};           // o XPT de cada lado, como se fosse uma rua de número 0
  }
  /** Os lugares desenhados de uma área, na ordem do sistema (no XPT, null onde não há lugar). r: um de V3.RUAS; no XPT, V3.ruaXpt.B ou {lado: 'B', n: 0}. */
  const lugares = (r, area) => (!r.n || area === 'x' ? G.xpt[r.lado].slots : area === 'i' ? G[r.lado][r.n - 1].islots : area === 's' ? SOMBRAS[r.lado][r.n - 1] : G[r.lado][r.n - 1].slots);
  /** Onde fica, no chão, o lugar k. Além do desenho (a sombra não tem limite), o último lugar da área. No desenho algumas encostam, e aqui se
   *  afastam um pouco: a ilhota da fileira de cima, a sombra do Lado A da parede e do portão e, no XPT, as duas fileiras de baixo uma da outra. */
  function lugar(r, area, k) {
    const l = lugares(r, area), x = !r.n || area === 'x', c = V3.chaoDaVaga(l[k] || l.reduce((a, v) => v || a)); return {x: c.x - (area === 's' && !x && r.lado === 'A' ? 0.28 : 0), z: c.z + (x ? (k >= 30 ? 0.07 : k >= 20 ? -0.07 : 0) : area === 'i' ? 0.15 : 0), ry: 0};
  }
  function vagaLivre(r) {
    const k = FILL_R.find(k => !r.ocup.has('r' + k)); if (k !== undefined) return ['r', k];
    const s = lugares(r, 's').findIndex((v, k) => !r.ocup.has('s' + k)); return s >= 0 ? ['s', s] : null;
  }

  // ---------- gaiolas que fazem parte do cenário (não têm rota): cada área põe as dela ----------
  V3.gaiolaSolta = (x, z, o = {}) => nova(Object.assign({x, z, nivel: 0.7}, o));
  const rG = semente(321), nv = () => 0.72 + rG() * 0.38;
  for (const y of [1372, 1447]) for (let i = 0; i < 8; i++) nova({x: px(88 + i * 56.8), z: pz(y) - CD / 2, nivel: nv()});            // reatribuição
  V3.reprocesso = [1386, 1443].map(x => nova({x: px(x), z: pz(1452.5) - CD / 2, nivel: 1, cenario: true}));                                     // reprocesso: a primeira anda, levada por alguém (cenas/goleiro.js)
  for (const x of [853, 910, 967, 1023]) nova({x: px(x), z: pz(145) - CD / 2, nivel: 1.1});                                          // ao lado da Área PS
  for (const x of [1396.5, 1588.5]) nova({x: px(x), z: pz(301) - CD / 2, nivel: 0.95});                                              // bancadas
  V3.gaiolaDeSacos = (x, z, r = rG) => {                               // prateleira no meio e sacos amarelos em cima e embaixo
    const o = V3.obra('gaiola-sacos', M.tinta), y1 = CB + 1.02; nova({x, z, tipo: 'sacos'}); o.laje('#9da3ad', x, y1, z, CW - 0.2, 0.05, CD - 0.2, {rc: 0.06});
    for (const [y, n] of [[CB + 0.03, 1], [y1 + 0.03, 2]]) for (let c = 0; c < n; c++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) V3.saco(x - 0.6 + i * 0.6 + (r() - 0.5) * 0.03, y + c * 0.42, z - 0.36 + k * 0.72 + (r() - 0.5) * 0.04, 0.6, n === 1 ? 0.62 : 0.46, 0.74, {ry: (r() - 0.5) * 0.1});
  };
  V3.gaiolaDeSacos(px(787), pz(163) - CD / 2);

  // ---------- movimento: gaiolas que andam por um caminho e gaiolas que caem na vaga ----------
  function caminho(pts) { const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], l = Math.hypot(x1 - x0, z1 - z0); if (l > 0.01) { seg.push({x0, z0, x1, z1, l, a: tot}); tot += l; } } return {seg, tot}; }
  function noCaminho(c, d) { const s = c.seg.find(s => d <= s.a + s.l) || c.seg[c.seg.length - 1], k = Math.min(1, Math.max(0, (d - s.a) / s.l)); return {x: s.x0 + (s.x1 - s.x0) * k, z: s.z0 + (s.z1 - s.z0) * k, dx: s.x1 - s.x0, dz: s.z1 - s.z0}; }
  const ondas = [], geoOnda = new THREE.RingGeometry(1.2, 1.42, 56).rotateX(-Math.PI / 2);
  function onda(x, z) { const m = new THREE.Mesh(geoOnda, new THREE.MeshBasicMaterial({color: '#FFD200', transparent: true, depthWrite: false, toneMapped: false})); m.position.set(x, 0.06, z); cena.add(m); ondas.push({m, t0: V3.agora()}); }
  const quedas = [];
  function cair(g) { g.y = 7; desenhar(g); quedas.push({g, t0: V3.agora()}); }
  let varreu = 0;
  const usar = () => { let n = lista.length; while (n && !lista[n - 1]) n--; for (const im of TODAS) im.count = n; sC.count = n * CXMAX; let s = 0; for (const k of sacosEmUso) if (k >= s) s = k + 1; sS.count = s; };
  V3.animar((dt, t, agora) => {
    for (let i = quedas.length - 1; i >= 0; i--) { const q = quedas[i], k = Math.min(1, (agora - q.t0) / 620), e = 1 - Math.pow(1 - k, 3); q.g.y = 7 * (1 - e); if (lista[q.g.i] === q.g) desenhar(q.g); if (k >= 1) { q.g.y = 0; if (lista[q.g.i] === q.g) { desenhar(q.g); onda(q.g.x, q.g.z); } quedas.splice(i, 1); } }
    for (let i = ondas.length - 1; i >= 0; i--) { const o = ondas[i], k = (agora - o.t0) / 1000; if (k >= 1) { cena.remove(o.m); o.m.material.dispose(); ondas.splice(i, 1); continue; } o.m.scale.setScalar(1 + k * 1.5); o.m.material.opacity = 0.9 * (1 - k); }
    if (andam.size) {
      const quietas = [...andam].filter(g => agora - g.vt > 700 || lista[g.i] !== g); if (quietas.length === andam.size || (quietas.length > 20 && agora - varreu > 4000)) { varreu = agora; quietas.forEach(parar); }
      if (quietas.length < andam.size) { V3.sombraViva(); if (![...andam].every(g => g.calma)) V3.fluidez.encenar(0.6); }      // calma: quem anda é do cenário, e o galpão continua no ritmo de descanso
    }
    if (sujo) { sujo = false; usar(); } if (refazer) arrumar();
    if (quadrosSujos.size) mandarFolhas();
  }, false, true);

  // ---------- onde o toque acerta: a gaiola e a área de cada rua ----------
  const ruaHits = RUAS.map(r => {
    const x0 = px(r.lado === 'B' ? 866 : 1517), x1 = px(r.lado === 'B' ? 1476 : 2124), z0 = pz(r.y - 24), z1 = pz(r.y + 104);
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), new THREE.MeshBasicMaterial({visible: false})); m.position.set((x0 + x1) / 2, 0.1, (z0 + z1) / 2); m.userData.rua = r; r.area = [x0, z0, x1, z1]; cena.add(m); return m;
  });
  if (V3.cfg.painel) {                                                 // aberto pelo painel: o toque já sai como V3.ponte.tocou espera
    const area = (rs, toque) => { const de = i => Math.min(...rs.map(r => r[i])), ate = i => Math.max(...rs.map(r => r[i])), x0 = V3.X(de(0)), z0 = V3.Z(de(1)), x1 = V3.X(ate(2)), z1 = V3.Z(ate(3)), m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), ruaHits[0].material); m.position.set((x0 + x1) / 2, 0.1, (z0 + z1) / 2); m.userData.toque = toque; cena.add(m); return m; };
    for (const m of ruaHits) m.userData.toque = {tipo: 'rua', lado: m.userData.rua.lado, rua: m.userData.rua.n};
    const areas = [area([G.big], {tipo: 'area', nome: 'big'}), area([G.tint], {tipo: 'area', nome: 'tint'})]; for (const lado of ['B', 'A']) { areas.push(area([G.xpt[lado].head, ...G.xpt[lado].slots.filter(Boolean)], {tipo: 'xpt', lado})); SOMBRAS[lado].forEach((l, i) => areas.push(area(l, {tipo: 'rua', lado, rua: i + 1}))); }
    V3.picaveis.push({objetos: [imHit, ...ruaHits, ...areas], resolver: h => { if (h.object !== imHit) return h.object.userData.toque; const g = lista[h.instanceId]; return g && {tipo: 'gaiola', id: g.id}; }});
  } else V3.picaveis.push({objetos: [imHit, ...ruaHits], resolver: h => h.object === imHit ? lista[h.instanceId] || undefined : h.object.userData.rua});

  /** Onde fica, na gaiola, o adesivo do QR dela: é para lá que o coletor aponta. */
  V3.pontoDoQr = g => ({x: g.x + QR.x, y: QR.y, z: g.z + 0.88});

  V3.gaiolas = {CH, lista, nova, apagar, soltar, desenhar, desviar, rotular, vestir, folha, lugares, lugar, vagaLivre, caminho, noCaminho, onda, cair,
    corredor: {B: px(813.5), A: px(2175.5)}, saida: {x: V3.CASA.X0 - 5, z: pz(1496)}};
}, 40);
