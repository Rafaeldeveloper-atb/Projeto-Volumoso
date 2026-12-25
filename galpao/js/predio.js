// Galpão 3D do volumoso · PRÉDIO: paredes de telha metálica com a capa escura do desenho, portões vermelhos, portão da
// entrada, doca 5, proteções zebradas e guarda-corpos. É uma maquete cortada: as paredes param em ALT, e não há telhado.
// A parede que ficaria na frente da câmera sai do caminho.
'use strict';
V3.modulo('predio', V3 => {
  const {M, px, pz, mtx} = V3, cena = V3.cena;
  const {X0, X1, Z0, Z1} = V3.CASA, LARG = X1 - X0;
  const ALT = 6.9, ESP = 0.7;                                        // corte da maquete e espessura
  const grupo = nome => { const g = new THREE.Group(); g.name = nome; cena.add(g); return g; };
  const G = {fundo: grupo('parede-fundo'), esq: grupo('parede-esq'), dir: grupo('parede-dir')};   // cada parede some inteira quando atrapalha

  // ---------- telha metálica: relevo de verdade nas nervuras (perfil trapezoidal) ----------
  const COR = '#b4b9c3';
  function telha(b, x0, x1, y0, y1, cor, passo = 1.04) {              // pano de parede ao longo de x, de frente para +z, em z = 0
    const n = Math.max(1, Math.round((x1 - x0) / passo)), p = (x1 - x0) / n, pts = [], F = [[0, 0], [0.1, 0], [0.115, 0.014], [0.145, 0.014], [0.16, 0], [0.285, 0], [0.3, 0.008], [0.335, 0.085], [0.35, 0.096], [0.63, 0.096], [0.645, 0.085], [0.68, 0.008], [0.695, 0], [0.82, 0], [0.835, 0.014], [0.865, 0.014], [0.88, 0]];
    for (let i = 0; i < n; i++) for (const [a, z] of F) pts.push([x0 + (i + a) * p, z]); pts.push([x1, 0]);
    b.cubo(cor, (x0 + x1) / 2, (y0 + y1) / 2, -ESP / 2 - 0.01, x1 - x0, y1 - y0, ESP, {b: 0.01}); b.geo(V3.varrer(pts, [[[0, y0, 0], [1, 0, 0], [0, 0, 1]], [[0, y1, 0], [1, 0, 0], [0, 0, 1]]]), cor, V3.ZERO0);
    for (let y = y0 + 1.6; y < y1 - 0.6; y += 2.4) for (let i = 0; i < n; i++) b.cil('#8d939d', x0 + (i + 0.49) * p, y, 0.1, 0.022, 0.02, {eixo: 'z', seg: 6, b: 0.006});       // parafusos
  }
  const rodape = (b, x0, x1) => { b.cubo('#5f6671', (x0 + x1) / 2, 0.44, 0.1, x1 - x0, 0.9, 0.34, {b: 0.05}); b.cubo('#e9c21f', (x0 + x1) / 2, 0.86, 0.225, x1 - x0, 0.11, 0.13, {b: 0.035}); };
  const capa = (b, x0, x1, y) => { b.cubo('#d3d7da', (x0 + x1) / 2, y + 0.07, -ESP / 2, x1 - x0, 0.16, ESP + 0.3, {b: 0.06}); b.cubo('#474c57', (x0 + x1) / 2, y + 0.08, -ESP - 0.2, x1 - x0, 0.24, 0.42, {b: 0.08}); };
  // portão de enrolar: lâminas curvas de aço, uma encaixada na outra
  const laminas = (b, u0, u1, y0, y1, cor, z = 0.02, passo = 0.42) => { const n = Math.max(1, Math.round((y1 - y0) / passo)), p = (y1 - y0) / n, pts = []; for (let i = 0; i < n; i++) for (const [a, q] of [[0, 0], [0.05, 0.008], [0.1, 0.05], [0.24, 0.088], [0.46, 0.1], [0.68, 0.088], [0.86, 0.05], [0.93, 0.01]]) pts.push([y0 + (i + a) * p, z + q]); pts.push([y1, z]); b.geo(V3.varrer(pts.reverse(), [[[u0, 0, 0], [0, 1, 0], [0, 0, 1]], [[u1, 0, 0], [0, 1, 0], [0, 0, 1]]]), cor, V3.ZERO0); };

  // ---------- parede do fundo (com o portão da entrada e a doca 5) ----------
  const pf = V3.obra('p-fundo', M.tinta, {pai: G.fundo});
  const GX0 = px(92), GX1 = px(380), DX0 = px(2038), DX1 = px(2216);   // vãos: a entrada de veículos e a doca 5
  pf.em(0, 0, Z0, 0, () => {
    for (const [a, b] of [[X0, GX0], [GX1, DX0], [DX1, X1]]) { telha(pf, a, b, 0, ALT, COR); rodape(pf, a, b); capa(pf, a, b, ALT); }
    // batentes dos vãos
    for (const xx of [GX0, GX1]) { pf.cubo('#3c414d', xx, ALT / 2, -0.2, 0.5, ALT, 1.1, {b: 0.07}); pf.cubo('#2c313c', xx + (xx === GX0 ? 0.27 : -0.27), ALT / 2, 0.02, 0.1, ALT, 0.3, {b: 0.03}); pf.laje('#2c313c', xx, 0.05, -0.1, 0.9, 0.1, 1.5, {rc: 0.08, b: 0.02}); }
    for (const xx of [DX0, DX1]) { pf.cubo('#2c313c', xx, ALT / 2, -0.1, 0.46, ALT, 1.3, {b: 0.08}); }
  });
  // caixa do portão de enrolar (o tubo cinza por cima da entrada) e o pátio de fora
  const enrola = (b, x0, x1, y, z, r) => {
    b.cil('#59606b', (x0 + x1) / 2, y, z, r, x1 - x0, {eixo: 'x', seg: 40}); const n = Math.floor((x1 - x0) / 2.6); for (let i = 1; i < n; i++) b.cil('#6a717d', x0 + i * (x1 - x0) / n, y, z, r * 1.014, 0.07, {eixo: 'x', seg: 40, b: 0.02});
    for (const [xx, s] of [[x0, -1], [x1, 1]]) { b.cil('#3f454f', xx + s * 0.1, y, z, r * 1.12, 0.22, {eixo: 'x', seg: 32, b: 0.05}); b.cil('#6a717d', xx + s * 0.23, y, z, r * 0.3, 0.08, {eixo: 'x', seg: 18}); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.cil('#8d939d', xx + s * 0.22, y + Math.sin(a) * r * 0.84, z + Math.cos(a) * r * 0.84, 0.045, 0.05, {eixo: 'x', seg: 6, b: 0.01}); } }
  };
  const mf = V3.obra('p-fundo-m', M.metal, {pai: G.fundo});
  enrola(mf, GX0, GX1, ALT + 0.45, Z0 + 0.75, 0.72);
  const patio = V3.obra('patio', M.fosco, {pai: G.fundo});
  patio.cubo('#434853', (GX0 + GX1) / 2, -0.12, Z0 - 7.4, GX1 - GX0 + 5, 0.2, 14); for (let i = 0; i < 4; i++) patio.cubo('#d9d8d3', (GX0 + GX1) / 2, 0.0, Z0 - 2.4 - i * 3.3, 0.3, 0.03, 1.8);

  // ---------- doca 5: vão escuro com vedação, nivelador riscado e a caixa da porta ----------
  const doca = V3.obra('doca', M.tinta, {pai: G.fundo}), dm = V3.obra('doca-m', M.metal, {pai: G.fundo}), cx = (DX0 + DX1) / 2, lw = DX1 - DX0;
  doca.cubo('#141821', cx, 3.1, Z0 - 2.6, lw, 6.2, 0.2); doca.cubo('#1b202b', cx, 0.05, Z0 - 1.4, lw, 0.1, 2.6); doca.cubo('#1a1f29', cx, 6.2, Z0 - 1.4, lw, 0.2, 2.6);
  for (const sg of [-1, 1]) {                                          // almofadas da vedação, com a faixa amarela, e o batente de borracha
    doca.cubo('#161a23', cx + sg * lw / 2, 3.1, Z0 - 1.4, 0.2, 6.2, 2.6); const xx = cx + sg * (lw / 2 - 0.36); for (let k = 0; k < 3; k++) doca.cubo('#12151c', xx, 1.02 + k * 2.03, Z0 + 0.04, 0.64, 2.02, 0.54, {b: 0.13}); doca.cubo('#f0c419', xx, 3.1, Z0 + 0.315, 0.13, 5.9, 0.03, {b: 0.012});
    for (const k of [0, 1]) doca.cubo('#17191f', cx + sg * (lw / 2 - 1.0), 0.32 + k * 0.32, Z0 + 0.08, 0.5, 0.28, 0.36, {b: 0.08});
  }
  doca.cubo('#12151c', cx, 5.95, Z0 + 0.04, lw - 0.1, 0.72, 0.54, {b: 0.14}); doca.cubo('#e8e7e3', cx, 0.03, Z0 + 0.35, lw - 0.6, 0.05, 0.3, {b: 0.02});
  enrola(dm, DX0 - 0.3, DX1 + 0.3, 6.75, Z0 + 0.5, 0.5);
  const NX0 = px(2044), NX1 = px(2212), NZ0 = pz(108), NZ1 = pz(177), NX = (NX0 + NX1) / 2, NZ = (NZ0 + NZ1) / 2, NW = NX1 - NX0, NP0 = NZ1 - NZ0;       // nivelador (a chapa riscada no chão)
  doca.laje('#2b2f38', NX, 0.03, NZ, NW + 0.24, 0.06, NP0 + 0.24, {rc: 0.05, b: 0.02}); dm.laje('#7b828d', NX, 0.1, NZ, NW, 0.13, NP0, {rc: 0.06, b: 0.03}); dm.cil('#5c636e', NX, 0.13, NZ0 + 0.3, 0.075, NW - 0.4, {eixo: 'x', seg: 12}); for (let i = 0; i < 7; i++) dm.cil('#8d949f', NX0 + 0.8 + i * (NW - 1.6) / 6, 0.13, NZ0 + 0.3, 0.1, 0.44, {eixo: 'x', seg: 12});
  for (let i = 0; i < 22; i++) dm.cubo('#5d646f', NX0 + 0.45 + i * (NW - 0.9) / 21, 0.175, NZ + 0.18, 0.075, 0.035, NP0 - 0.95, {ry: 0.13, b: 0.015}); for (const s of [-1, 1]) for (const z of [-1, 1]) dm.cil('#4c525d', NX + s * (NW / 2 - 0.22), 0.165, NZ + z * (NP0 / 2 - 0.22), 0.07, 0.03, {seg: 12, b: 0.01});
  // zebrados com volume: cada peça de faixa tem a textura repetida pelo comprimento
  V3.zebra = (x, y, z, w, h, d, pai) => {                              // a faixa passa por cima e desce do outro lado, sem emenda
    const deitado = w >= d, L = deitado ? w : d, e = deitado ? d : w, g = V3.bloco3(w, h, d, Math.min(0.09, Math.min(w, h, d) * 0.36), 1), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), k = Math.min(h, e) * 4 * 1.15;
    for (let i = 0; i < p.count; i++) { const a = deitado ? p.getX(i) : p.getZ(i), b = deitado ? p.getZ(i) : -p.getX(i), Y = p.getY(i) + h / 2, na = Math.abs(deitado ? n.getX(i) : n.getZ(i)), nb = deitado ? n.getZ(i) : -n.getX(i); let u = a, v = Y; if (na > 0.6) u = a + Math.sign(a) * (e / 2 - b); else if (n.getY(i) > 0.6) v = h + (e / 2 - b); else if (nb < -0.6) v = h * 2 + e - Y; uv[i * 2] = u / k; uv[i * 2 + 1] = v / k * 4; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const o = new THREE.Mesh(g, M.faixa); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.L = L; (pai || cena).add(o); return o;
  };
  V3.zebra((NX0 + NX1) / 2, 0.1, NZ1 + 0.12, NX1 - NX0, 0.18, 0.24);

  // ---------- balizas zebradas (postes amarelos e pretos com a cabeça redonda) ----------
  const texB = V3.tela(64, 256, (g, w, h) => { g.fillStyle = '#f0c21c'; g.fillRect(0, 0, w, h); g.fillStyle = '#15171c'; for (let i = -1; i < 7; i++) { g.beginPath(); g.moveTo(0, i * 42); g.lineTo(w, i * 42 + 21); g.lineTo(w, i * 42 + 42); g.lineTo(0, i * 42 + 21); g.closePath(); g.fill(); } }, {repete: true});
  const geoBaliza = V3.torno([[0.33, 0.06], [0.33, 2.3]], 26); { const p = geoBaliza.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (i % 27) / 26 * 2; uv[i * 2 + 1] = p.getY(i) / 2.3; } geoBaliza.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const balizas = V3.lote('baliza', geoBaliza, V3.mat('#ffffff', {map: texB, roughness: 0.42, envMapIntensity: 0.9})), cab = V3.obra('balizas', M.lustro), cupula = V3.torno([[0.33, 2.3], [0.345, 2.31], [0.345, 2.36], [0.325, 2.45], [0.265, 2.55], [0.17, 2.62], [0.07, 2.65], [0, 2.655]], 26), sapata = V3.torno([[0.52, 0], [0.52, 0.07], [0.5, 0.085], [0.36, 0.1], [0.34, 0.2]], 26);
  V3.baliza = (x, z) => { balizas.add(mtx(x, 0, z)); cab.geo(cupula, '#f2c51d', mtx(x, 0, z)); cab.geo(sapata, '#343943', mtx(x, 0, z)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; cab.cil('#a5acb7', x + Math.cos(a) * 0.435, 0.105, z + Math.sin(a) * 0.435, 0.036, 0.05, {seg: 6, b: 0.01}); } };
  for (const [a, b] of [[83, 116], [389.5, 116], [2024, 117], [2230.5, 117], [44, 259], [44, 503], [2278, 298], [2278, 510], [44, 1326], [2278, 1254]]) V3.baliza(px(a), pz(b));
  // proteção baixa zebrada ao pé dos portões vermelhos (a de cima, à direita, rente à parede: as sombras das ruas 1 e 2 ficam na frente dela)
  for (const [a, y0, y1] of [[41, 268, 492], [2286, 308, 498], [40, 1335, 1467], [2282, 1262, 1467]]) V3.zebra(px(a), 0.42, (pz(y0) + pz(y1)) / 2, 0.46, 0.84, pz(y1) - pz(y0));

  // ---------- paredes dos lados: trechos claros e portões vermelhos de enrolar ----------
  function lateral(pai, xx, giro, trechos) {                           // trechos: [y0, y1, 'parede' | 'portao' | 'vao'] no desenho; num vão que acaba em aberto, por último, o único lado com batente
    const b = V3.obra('p-' + pai.name, M.tinta, {pai}), z = v => giro > 0 ? -pz(v) : pz(v);
    for (const [y0, y1, tipo, so] of trechos) {
      const u0 = Math.min(z(y0), z(y1)), u1 = Math.max(z(y0), z(y1));
      b.em(xx, 0, 0, giro, () => {
        if (tipo === 'parede') { telha(b, u0, u1, 0, ALT, COR); rodape(b, u0, u1); capa(b, u0, u1, ALT); }
        if (tipo === 'portao') {
          const um = (u0 + u1) / 2, U = u1 - u0; b.cubo('#7f0610', um, ALT / 2, -ESP / 2, U, ALT, ESP * 0.8, {b: 0.02}); laminas(b, u0 + 0.2, u1 - 0.2, 0.34, ALT - 0.02, '#b20814');
          for (const u of [u0, u1]) { b.cubo('#3c414d', u, ALT / 2 + 0.1, 0.05, 0.46, ALT + 0.2, 0.66, {b: 0.08}); b.cubo('#2a2f39', u + (u === u0 ? 0.24 : -0.24), ALT / 2, 0.16, 0.09, ALT, 0.22, {b: 0.03}); b.laje('#2a2f39', u, 0.05, 0.05, 0.8, 0.1, 0.95, {rc: 0.08, b: 0.02}); }
          b.cubo('#1b1e25', um, 0.17, 0.1, U - 0.34, 0.32, 0.24, {b: 0.06}); b.dobrado('#d9dce2', [[um - 0.5, 1.5, 0.12], [um - 0.5, 1.5, 0.3], [um + 0.5, 1.5, 0.3], [um + 0.5, 1.5, 0.12]], 0.05, {raio: 0.1, seg: 10}); b.cubo('#8d939d', um, 1.02, 0.15, 0.5, 0.26, 0.07, {b: 0.03}); b.cil('#23262d', um + 0.12, 1.02, 0.2, 0.045, 0.06, {eixo: 'z', seg: 12});
          b.cubo('#c4c8cf', um, ALT + 0.12, -ESP / 2, U, 0.26, ESP + 0.3, {b: 0.07}); b.cubo('#474c57', um, ALT + 0.1, -ESP - 0.2, U, 0.24, 0.42, {b: 0.08});
        }
        if (tipo === 'vao') for (const u of so === undefined ? [u0, u1] : [z(so)]) { b.cubo('#3c414d', u, ALT / 2, 0, 0.5, ALT, 1.1, {b: 0.08}); b.laje('#2a2f39', u, 0.05, 0, 0.86, 0.1, 1.4, {rc: 0.08, b: 0.02}); }
      });
    }
  }
  // Cada portão vermelho tem uma passagem aberta ao lado. As duas da frente vão até a beirada, sem parede no fim: a área segura de pedestres sai reta
  // por elas. A do recebimento começa já na parede do fundo.
  const PA = V3.PASSAGENS;
  lateral(G.esq, X0, Math.PI / 2, [[100, PA.veiculos.y0, 'parede'], [PA.veiculos.y0, PA.veiculos.y1, 'vao'], [PA.veiculos.y1, 268, 'parede'], [268, 492, 'portao'], [492, 1335, 'parede'], [1335, PA.expedicao.y0, 'portao'], [PA.expedicao.y0, 1580, 'vao', PA.expedicao.y0]]);
  lateral(G.dir, X1, -Math.PI / 2, [[100, PA.recebimento.y1, 'vao', PA.recebimento.y1], [PA.recebimento.y1, 308, 'parede'], [308, 498, 'portao'], [498, 1262, 'parede'], [1262, PA.corredor.y0, 'portao'], [PA.corredor.y0, 1580, 'vao', PA.corredor.y0]]);
  // meio-fio da frente (o galpão fica aberto para quem olha)
  { const b = V3.obra('predio', M.fosco); b.cubo('#4e535d', (X0 + X1) / 2, 0.1, Z1 + 0.35, LARG + 2.6, 0.46, 0.7); b.cubo('#d3d7da', (X0 + X1) / 2, 0.35, Z1 + 0.35, LARG + 2.6, 0.06, 0.7); }
  // o piso do lado de fora de cada passagem, da largura do vão
  for (const p of Object.values(PA)) {
    const z0 = p === PA.recebimento ? Z0 - 0.7 : p.z - p.larg / 2 - 0.9, z1 = p === PA.expedicao || p === PA.corredor ? Z1 + 0.7 : p.z + p.larg / 2 + 0.9;
    V3.obra('patio-' + (p.lado < 0 ? 'esq' : 'dir'), M.fosco, {pai: p.lado < 0 ? G.esq : G.dir}).cubo('#434853', p.x + p.lado * 6, -0.12, (z0 + z1) / 2, 11, 0.2, z1 - z0);
  }

  // ---------- barreira amarela da entrada, defensa cinza e guarda-corpo amarelo ----------
  const t = V3.obra('protecoes', M.tinta), mt = V3.obra('protecoes-m', M.metal);
  const BZ0 = pz(96), BZ1 = pz(268), BX = px(568.5); t.cubo('#f0c12a', BX, 0.72, (BZ0 + BZ1) / 2, 0.5, 1.46, BZ1 - BZ0, {b: 0.13}); t.cubo('#d9a90f', BX, 0.13, (BZ0 + BZ1) / 2, 0.74, 0.26, BZ1 - BZ0, {b: 0.09}); for (let z = BZ0 + 2.1; z < BZ1 - 1; z += 2.1) t.cubo('#c79a0c', BX, 0.74, z, 0.515, 1.36, 0.035, {b: 0.012});       // junta dos módulos
  V3.zebra(BX, 0.72, (pz(268) + pz(284)) / 2, 0.56, 1.44, pz(284) - pz(268));
  const zg = pz(291), xa = px(45), xb = px(560), PERF = (() => {     // defensa de aço em W, com a ponta curva
    const f = [], n = 22; for (let i = 0; i <= n; i++) { const v = i / n, s = Math.pow(Math.abs(Math.sin(v * Math.PI * 2)), 0.72); f.push([0.03 + 0.17 * s, -0.4 + 0.8 * v]); } return f.concat(f.slice().reverse().map(([a, b]) => [a - 0.028, b]), [f[0]]);
  })();
  const qd = [[[xa, 1.34, zg + 0.1], [0, 0, 1], [0, 1, 0]], [[xb - 0.4, 1.34, zg + 0.1], [0, 0, 1], [0, 1, 0]]]; for (let i = 1; i <= 12; i++) { const a = i / 12 * 1.62, R = 1.3; qd.push([[xb - 0.4 + Math.sin(a) * R, 1.34, zg + 0.1 + R - Math.cos(a) * R], [-Math.sin(a), 0, Math.cos(a)], [0, 1, 0]]); }
  mt.geo(V3.varrer(PERF, qd), '#8d949e', V3.ZERO0);
  for (const v of [128, 215.5, 303, 390.5, 478, 548]) { const x = px(v); for (const s of [-1, 1]) mt.cubo('#565c66', x, 0.86, zg - 0.14 + s * 0.15, 0.42, 1.72, 0.05, {b: 0.018}); mt.cubo('#565c66', x, 0.86, zg - 0.14, 0.05, 1.72, 0.3, {b: 0.018}); t.laje('#3e434d', x, 0.045, zg - 0.14, 0.86, 0.09, 0.78, {rc: 0.08, b: 0.025}); for (const a of [-1, 1]) for (const b of [-1, 1]) mt.cil('#aab0ba', x + a * 0.32, 0.11, zg - 0.14 + b * 0.29, 0.04, 0.07, {seg: 6, b: 0.012}); mt.cil('#c3c8d0', x, 1.34, zg + 0.16, 0.06, 0.06, {eixo: 'z', seg: 6, b: 0.015}); }
  V3.corrimao = (o, pts, postes, alt = 2.45) => {                      // tubo amarelo com três travessas
    for (let i = 1; i < pts.length; i++) for (const y of [alt, alt * 0.66, alt * 0.33]) o.tubo('#e8b90d', [pts[i - 1][0], y, pts[i - 1][1]], [pts[i][0], y, pts[i][1]], y === alt ? 0.115 : 0.085, 12);
    for (const [x, z] of postes) { o.cil('#dcae08', x, alt / 2, z, 0.115, alt, {seg: 16}); o.esf('#e8b90d', x, alt, z, 0.135); for (const k of [0.66, 0.33]) o.cil('#e8b90d', x, alt * k, z, 0.135, 0.2, {seg: 16, b: 0.03}); o.geo(V3.torno([[0.285, 0], [0.285, 0.06], [0.27, 0.075], [0.14, 0.09], [0.12, 0.16]], 18), '#c39a06', V3.mtx(x, 0, z)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; o.cil('#8d939d', x + Math.cos(a) * 0.21, 0.09, z + Math.sin(a) * 0.21, 0.026, 0.04, {seg: 6, b: 0.008}); } }
  };
  V3.corrimao(t, [[px(42), pz(1457)], [px(757), pz(1457)]], [42, 105, 177.4, 249.8, 322.2, 394.6, 467, 539.4, 611.8, 684.2, 756.6].map(v => [px(v), pz(1457)]));

  // ---------- letreiros da parede do fundo: FLOW, DOCA 5 e os quatro avisos do descarte ----------
  const chapa = V3.obra('avisos', M.tinta, {pai: G.fundo});
  const aviso = (x0, x1, y0, y1, fundo, desenho, o = {}) => {
    const w = px(x1) - px(x0), xc = (px(x0) + px(x1)) / 2, yc = (y0 + y1) / 2;
    chapa.cubo(o.costas || '#0d1030', xc, yc, Z0 + 0.2, w + 0.06, y1 - y0 + 0.06, 0.15, {b: 0.05}); for (const s of [-1, 1]) for (const q of [y0 + 0.16, y1 - 0.16]) chapa.cil('#c3c8d0', xc + s * (w / 2 - 0.16), q, Z0 + 0.285, 0.035, 0.03, {eixo: 'z', seg: 8, b: 0.01});
    V3.letreiro(w, y1 - y0, (g, W2, H, u) => { g.fillStyle = fundo; g.fillRect(0, 0, W2, H); desenho(g, W2, H, u); }, {x: xc, y: yc, z: Z0 + 0.285});
  };
  const descarte = [[1069, 1153, '#c8141c', ['DESCARTE', 'DE STRETCH']], [1159.5, 1243.5, '#1558c0', ['TAMPAS DE', 'MANGA PALETE']], [1250.5, 1334.5, '#0c8a45', ['MANGA PALETE', 'VAZIO', '(TAMPAS DENTRO)']], [1341.5, 1425.5, '#e8800b', ['PALETES DE', 'MADEIRA VAZIOS']]];
  for (const [a, b, cor, txt] of descarte) aviso(a, b, 4.1, 6.4, cor, (g, w, h, u) => { g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 0.07 * u; V3.caixaR(g, 0.14 * u, 0.14 * u, w - 0.28 * u, h - 0.28 * u, 0.2 * u); g.stroke(); txt.forEach((l, i) => V3.escrever(g, l, w / 2, h / 2 + (i - (txt.length - 1) / 2) * h * (txt.length > 2 ? 0.25 : 0.32), h * (txt.length > 2 ? 0.2 : 0.25), '#fff', {cabe: w * 0.84})); }, {costas: '#33373f'});
  const faixaNome = (a, b, y0, y1, nome) => aviso(a, b, y0, y1, '#0e1762', (g, w, h, u) => { g.fillStyle = '#f4d91f'; g.fillRect(0, h - 0.13 * u, w, 0.13 * u); V3.escrever(g, nome, w / 2, h * 0.46, h * 0.62, '#f3f1ec', {esp: 0.04}); });
  faixaNome(1429, 1563, 4.6, 6.4, 'FLOW'); faixaNome(2054, 2200, 7.45, 8.85, 'DOCA 5');

  // ---------- a parede que ficaria na frente da câmera some, junto com a sombra dela ----------
  V3.animar(() => {
    const c = V3.cam.position, e = c.x > X0 - 0.5 || c.y > 62, r = c.x < X1 + 0.5 || c.y > 62, f = c.z > Z0 - 0.5 || c.y > 62;
    if (e !== G.esq.visible || r !== G.dir.visible || f !== G.fundo.visible) { G.esq.visible = e; G.dir.visible = r; G.fundo.visible = f; V3.sombra(); }
  });
}, 20);
