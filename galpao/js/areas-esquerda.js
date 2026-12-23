// Galpão 3D do volumoso · ÁREAS DA ESQUERDA: Área BIG (cinco filas de dezesseis volumes) e Tintas e Pneus (quatro filas
// de oito), copiadas do desenho uma a uma: paletes arqueados, plataformas pretas com tambor, engradado, saco ou caixa,
// gaiolas, rolos de plástico, paletes com filme, latas de tinta e pilhas de pneus.
'use strict';
V3.modulo('areas-esquerda', V3 => {
  const {px, pz, M, semente} = V3, o = V3.obra('esquerda', M.tinta), r = semente(63), GD = V3.GAIOLA.d;

  // ---------- volumes sobre a plataforma preta ----------
  const parCx = (x, y, z, w, h, d, tipo) => V3.caixa(x, y, z, w, h, d, {tipo, r, ry: (r() - 0.5) * 0.06});
  const segundo = (x, y, z, t = 'parda') => t === 'saco' ? V3.saco(x + 0.66, y, z + 0.1, 0.86, 0.82, 0.9, {ry: 0.1}) : parCx(x + 0.66, y, z + 0.12, 0.82, 0.86 + r() * 0.2, 0.98, t);
  const VOL = {
    G: (x, z, n) => V3.pilhaGrande(x, z, n || 3, o, r),                                    // caixas grandes arqueadas no palete
    T: (x, z, t) => { const y = V3.plataforma(x, z); V3.tambor(x - 0.58, y, z - 0.02, 1.13); segundo(x, y, z, t); },        // tambor azul + volume
    E: (x, z, t) => { const y = V3.plataforma(x, z); V3.caixa(x - 0.48, y, z, 1.34, 1.42, 1.5, {tipo: 'engradado', r}); segundo(x, y, z, t); },   // engradado + volume
    C: (x, z, t) => { const y = V3.plataforma(x, z); parCx(x - 0.56, y, z - 0.05, 1.06, 1.3 + r() * 0.5, 1.4, t === 'vermelha' ? 'vermelha' : 'parda'); segundo(x, y, z, t === 'vermelha' ? 'parda' : t); },   // caixa alta + volume
    S: (x, z, t) => { const y = V3.plataforma(x, z); V3.saco(x - 0.58, y, z, 1.14, 0.95, 1.2); segundo(x, y, z, t); },       // saco amarelo + volume
    B: (x, z, t) => { const y = V3.plataforma(x, z); parCx(x - 0.5, y, z, 1.22, 1.45, 1.42, 'branca'); segundo(x, y, z, t); },   // caixa branca + volume
    J: (x, z) => V3.gaiolaSolta(x, z, {nivel: 0.72 + r() * 0.3}),                          // gaiola
    Y: (x, z) => V3.gaiolaDeSacos(x, z, r),                                     // gaiola de sacos
    R: (x, z) => { const y = V3.palete(x, z); V3.rolo(x, y, z, 2.9, 0.5); V3.rolo(x + 0.1, y + 0.02, z - 0.92, 2.7, 0.42); },    // rolo de plástico
    M: (x, z) => { const y = V3.palete(x, z); V3.caixa(x, y, z, 2.34, 1.75, 1.86, {tipo: 'engradado', r}); V3.caixa(x, y + 1.75, z, 2.42, 0.1, 1.94, {tipo: 'lisa', r}); },   // caixote grande de madeira
    F: (x, z) => V3.pilhaFilme(x, z, r, 0.95),                                              // palete com filme
    D: (x, z) => { const y = V3.palete(x, z); for (const a of [-0.56, 0.56]) for (const b of [-0.5, 0.48]) { V3.tambor(x + a, y, z + b, 1.12); if (b < 0) V3.tambor(x + a, y + 1.62, z + b, 1.12); } },   // paletes de tambores
  };
  const COLS = [92, 152, 213, 275, 335, 397, 457, 521].map(px);
  // [fila de trás, fila da frente], da esquerda para a direita (como no desenho)
  const BIG = [
    ['R C:parda E:parda G:3 T:parda G:3 J J', 'G:3 C:parda J T:parda G:3 T:parda T:branca G:3', 366, 402],
    ['G:3 S:parda J J G:3 R G:3 C:saco', 'J G:4 G:4 E:parda E:branca S:branca T:parda T:parda', 492, 530],
    ['J R G:4 T:vermelha J M J J', 'C:branca M E:parda J F F T:parda T:parda', 619, 660],
    ['C:branca C:vermelha R E:parda D F T:saco B:parda', 'C:parda R G:2 C:parda J E:parda J F', 745, 790],
    ['J G:3 J J C:parda Y T:parda F', 'T:saco J B:parda E:parda F J E:parda E:parda', 872, 918],
  ];
  for (const [tras, frente, y0, y1] of BIG) [[tras, y0, 1.6], [frente, y1, 0]].forEach(([fila, y, dx]) => fila.split(' ').forEach((v, i) => {
    const [t, a] = v.split(':'), z = pz(y) - (t === 'J' || t === 'Y' ? GD / 2 : 0.98), n = +a; VOL[t](COLS[i] + (dx ? 0.22 : 0), z, isNaN(n) ? a : n);
  }));
  // as duas mesas de conferência, com o fone e os rolos de etiqueta
  const fone = (x, y, z, ry) => o.em(x, y, z, ry, () => {               // fone de conferência: arco, conchas com espuma e o microfone
    o.dobrado('#1b1e25', [[-0.3, 0.12, 0.02], [-0.31, 0.34, -0.12], [-0.17, 0.5, -0.24], [0.17, 0.5, -0.24], [0.31, 0.34, -0.12], [0.3, 0.12, 0.02]], 0.036, {raio: 0.16, seg: 10, passos: 5}); o.dobrado('#33383f', [[-0.17, 0.475, -0.225], [0.17, 0.475, -0.225]], 0.05, {seg: 10});
    for (const s of [-1, 1]) { o.cil('#1b1e25', s * 0.32, 0.12, 0.04, 0.125, 0.08, {eixo: 'x', seg: 20, b: 0.03}); o.cil('#3a3f49', s * 0.26, 0.12, 0.04, 0.115, 0.08, {eixo: 'x', seg: 20, b: 0.035}); } o.dobrado('#1b1e25', [[-0.34, 0.1, 0.06], [-0.36, 0.05, 0.26], [-0.16, 0.05, 0.42]], 0.014, {raio: 0.12, seg: 6}); o.esf('#101217', -0.15, 0.055, 0.425, 0.035);
  });
  const rolo = (x, y, z, r0, h) => { o.geo(V3.torno([[r0 * 0.42, 0], [r0 * 0.96, 0], [r0, 0.012], [r0, h - 0.012], [r0 * 0.96, h], [r0 * 0.42, h]], 20), '#f7f5f0', V3.mtx(x, y, z)); o.geo(V3.torno([[r0 * 0.42, 0], [r0 * 0.43, h + 0.004], [r0 * 0.34, h + 0.004], [r0 * 0.34, 0.005]], 14), '#a47f50', V3.mtx(x, y, z)); };
  for (const y of [703, 958]) {
    const m = V3.mesa(px(50), px(126), pz(y), 1.95, 1.86), h = m.h; rolo(m.xc - 1.05, h, m.zc + 0.1, 0.13, 0.24); rolo(m.xc - 0.72, h, m.zc - 0.62, 0.13, 0.24); fone(m.xc + 0.5, h, m.zc - 0.1, 0.3); V3.coletor(m.xc - 0.2, h, m.zc + 0.4, -0.5); V3.bloco(m.xc + 1.05, h, m.zc + 0.35, 0.36, 0.46, '#fbfaf5', 0.12);
  }

  // ---------- tintas e pneus ----------
  const pilhas = (x, y, z, lista) => { for (const [dx, dz, n] of lista) for (let i = 0; i < n; i++) V3.pneu(x + dx + (r() - 0.5) * 0.05, y + i * 0.385, z + dz + (r() - 0.5) * 0.05, 0.94); };
  const tinta = () => V3.CORES_TINTA[Math.floor(r() * V3.CORES_TINTA.length)];
  const latas = (x, y, z, cols) => { for (const dx of cols) for (const dz of [-0.36, 0.36]) for (const k of [0, 1]) V3.lata(x + dx, y + k * 0.735, z + dz, tinta()); };
  const COR = {a: '#e2b110', v: '#0f7d43', r: '#5e35a5', z: '#1156bd', l: '#e67b12'};
  const TINTAS = [['P P Pa L P X Pr X', 1007], ['Pv P L L Pr X L L', 1093], ['Pz P Pr P P Pv Pv X', 1178], ['Pv X P X P L P Pl', 1263]];
  for (const [fila, y] of TINTAS) fila.split(' ').forEach((v, i) => {
    const x = px(91 + i * 61.1), z = pz(y) - 0.98, h = V3.plataforma(x, z);
    if (v[0] === 'P') { const a = 3 + Math.floor(r() * 2), b = a - (r() < 0.5 ? 1 : 0); pilhas(x, h, z, [[-0.6, -0.12, a], [0.6, 0.12, b]]); if (v[1]) V3.lata(x + 0.02, h + Math.min(a, b) * 0.385 - 0.02, z, COR[v[1]]); }
    if (v[0] === 'L') latas(x, h, z, [-0.78, 0, 0.78]);
    if (v[0] === 'X') { latas(x, h, z, [-0.82, -0.12]); pilhas(x, h, z, [[0.7, -0.05, 4]]); }
  });
  // a transpaleteira azul encostada na última plataforma
  V3.transpaleteira(o, px(513), pz(1286), -Math.PI / 2 + Math.PI, true);
}, 57);
