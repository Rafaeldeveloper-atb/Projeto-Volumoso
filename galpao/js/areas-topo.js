// Galpão 3D do volumoso · ÁREAS DO TOPO: entrada de veículos (caminhão), Área PS, descarte (stretch, tampas, manga
// palete, paletes vazios), flow, bancadas, doca 5 e recebimento. Cada objeto no lugar do desenho.
'use strict';
V3.modulo('areas-topo', V3 => {
  const {px, pz, M, semente, mtx, torno, ZERO0} = V3, o = V3.obra('topo', M.tinta), mt = V3.obra('topo-m', M.metal), lu = V3.obra('topo-l', M.lustro), GD = V3.GAIOLA.d, PI = Math.PI;

  // ===================== móveis e objetos que várias áreas usam =====================
  // mesa de tampo claro com quadro azul: x0..x1, frente em zf, fundo d, altura h
  V3.mesa = (x0, x1, zf, d, h, c = {}) => {
    const xc = (x0 + x1) / 2, w = x1 - x0, zc = zf - d / 2, q = c.quadro || '#101a63', p = c.pe || '#161f5c';
    o.laje(q, xc, h - 0.075, zc, w, 0.13, d, {rc: 0.1, b: 0.035}); o.laje(c.tampo || '#f3f4f6', xc, h - 0.02, zc, w - 0.13, 0.055, d - 0.13, {rc: 0.06, b: 0.02});
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = xc + a * (w / 2 - 0.12), z = zc + b * (d / 2 - 0.12); o.cubo(p, x, h / 2, z, 0.1, h - 0.16, 0.1, {b: 0.024}); mt.cil('#9aa1ab', x, 0.07, z, 0.026, 0.1, {seg: 8}); o.cil('#14161b', x, 0.025, z, 0.085, 0.045, {seg: 14, b: 0.014}); }
    for (const a of [-1, 1]) o.cubo(p, xc + a * (w / 2 - 0.12), h * 0.2, zc, 0.07, 0.07, d - 0.3, {b: 0.018}); o.cubo(p, xc, h * 0.2, zc - d / 2 + 0.14, w - 0.3, 0.07, 0.07, {b: 0.018});
    if (c.painel !== false) o.laje('#c3c7ce', xc, h * 0.6, zc - d / 2 + 0.14, w - 0.34, 0.04, h * 0.5, {rx: PI / 2, rc: 0.05, b: 0.012});
    if (c.prateleira) { o.laje('#aeb4bd', xc, h * 0.34, zc, w - 0.26, 0.05, d - 0.26, {rc: 0.05, b: 0.015}); o.cubo('#8d939d', xc, h * 0.34 - 0.05, zc + d / 2 - 0.16, w - 0.3, 0.06, 0.05, {b: 0.015}); }
    return {xc, zc, h: h + 0.01};
  };
  const rolinho = (x, y, z, r = 0.13, h = 0.2) => { o.geo(torno([[r * 0.42, 0], [r * 0.96, 0], [r, 0.012], [r, h - 0.012], [r * 0.96, h], [r * 0.42, h]], 20), '#f7f5f0', mtx(x, y, z)); o.geo(torno([[r * 0.34, h], [r * 0.34, 0.005]], 14), '#6d4a26', mtx(x, y, z)); o.geo(torno([[r * 0.42, 0], [r * 0.43, h + 0.004], [r * 0.34, h + 0.004]], 14), '#c09a68', mtx(x, y, z)); };
  V3.fitaCrepe = (x, y, z) => { o.geo(torno([[0.1, 0], [0.19, 0], [0.197, 0.008], [0.197, 0.09], [0.19, 0.098], [0.1, 0.098]], 26), '#cf9d62', mtx(x, y, z)); o.geo(torno([[0.1, 0.1], [0.085, 0.1], [0.085, 0.004]], 22), '#8a5f34', mtx(x, y, z)); };
  // coletor: corpo com cintura, vidro da tela, teclado, gatilho amarelo e a janela do leitor na ponta
  V3.pecasColetor = b => {
    b.laje('#1a1d24', 0, 0.045, 0, 0.21, 0.085, 0.46, {rc: 0.055, b: 0.028}); b.laje('#0a0c10', 0, 0.09, -0.07, 0.176, 0.012, 0.25, {rc: 0.02, b: 0.005}); b.laje('#8fd2f7', 0, 0.097, -0.07, 0.15, 0.004, 0.205, {rc: 0.008, b: 0.0015}); b.laje('#f7fbff', 0, 0.0995, -0.145, 0.146, 0.002, 0.03, {rc: 0.004, b: 0.0008}); b.laje('#ffd21f', 0, 0.0995, -0.06, 0.12, 0.002, 0.055, {rc: 0.006, b: 0.0008});
    b.laje('#f2c61c', 0, 0.092, 0.095, 0.09, 0.02, 0.055, {rc: 0.026, b: 0.008}); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) b.laje('#59606c', -0.055 + i * 0.055, 0.089, 0.148 + k * 0.034, 0.038, 0.012, 0.022, {rc: 0.009, b: 0.004}); for (const s of [-1, 1]) b.cubo('#f2c61c', s * 0.107, 0.05, -0.03, 0.014, 0.035, 0.09, {b: 0.006}); b.cubo('#5a1111', 0, 0.05, -0.232, 0.11, 0.035, 0.012, {b: 0.005});
  };
  V3.coletor = (x, y, z, ry = 0) => lu.em(x, y, z, ry, () => V3.pecasColetor(lu));
  V3.bloco = (x, y, z, w = 0.4, d = 0.3, cor = '#f1c623', ry = 0) => { for (let i = 0; i < 3; i++) o.laje(cor, x + i * 0.006, y + 0.012 + i * 0.022, z - i * 0.005, w, 0.02, d, {ry: ry + (i - 1) * 0.03, rc: 0.018, b: 0.004, nc: 2}); };
  // tela acesa com um retrato do painel (linhas e blocos)
  V3.telaViva = (x, y, z, w, h, ry, rx = 0) => V3.letreiro(w, h, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#0f1d52'); q.addColorStop(1, '#0a1233'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#2f7cf0'; g.fillRect(W * 0.06, H * 0.08, W * 0.88, H * 0.12);
    const r = semente(Math.round((x + 70) * 97 + (z + 50) * 31) + 3); r(); for (let i = 0; i < 6; i++) { g.fillStyle = i % 3 === 1 ? '#ffd21f' : '#e8eefc'; g.fillRect(W * 0.08, H * (0.28 + i * 0.105), W * (0.22 + r() * 0.36), H * 0.045); } g.fillStyle = '#27d07a'; g.fillRect(W * 0.72, H * 0.3, W * 0.2, H * 0.2); g.fillStyle = '#ffd21f'; g.fillRect(W * 0.72, H * 0.58, W * 0.2, H * 0.26);
  }, {x, y, z, ry, rx, nitido: 1.6});
  // caixa aberta: paredes de papelão com espessura, abas dobradas para fora (a de trás ainda levantada) e a fita rasgada
  V3.caixaAberta = (x, y, z, w, h, p, ry = 0) => o.em(x, y, z, ry, () => {
    const c = '#cf9d68', d = '#a97a48', e = 0.035; for (const s of [-1, 1]) { o.cubo(c, 0, h / 2, s * (p - e) / 2, w, h, e, {b: 0.01}); o.cubo('#c08d58', s * (w - e) / 2, h / 2, 0, e, h, p, {b: 0.01}); o.cubo(d, 0, h / 2, s * ((p - e) / 2 - 0.021), w - 0.08, h - 0.04, 0.006, {b: 0.002}); o.cubo(d, s * ((w - e) / 2 - 0.021), h / 2, 0, 0.006, h - 0.04, p - 0.08, {b: 0.002});
      o.cubo('#dcb182', 0, h - s * 0.1, s * (p / 2 + 0.195), w - 0.03, e * 0.8, 0.46, {rx: 0.46, b: 0.012}); o.cubo('#d3a673', s * (w / 2 + 0.2), h - 0.075, 0, 0.46, e * 0.8, p - 0.03, {rz: -s * 0.34, b: 0.012}); } o.cubo('#84592c', 0, 0.03, 0, w - 0.06, 0.03, p - 0.06, {b: 0.008}); o.cubo('#efe6d6', w * 0.3, h * 0.5, p / 2 + 0.004, 0.26, 0.2, 0.006, {b: 0.002});
  });
  V3.lixeira = (x, z) => { o.geo(torno([[0.36, 0], [0.4, 0.03], [0.475, 1.4], [0.475, 1.46], [0.515, 1.47], [0.525, 1.5], [0.515, 1.535], [0.47, 1.54], [0.45, 1.5]], 30), '#2b3039', mtx(x, 0, z)); o.geo(torno([[0.47, 1.545], [0.44, 1.52], [0.41, 1.1], [0.3, 0.72], [0, 0.68]], 24), '#101318', mtx(x, 0, z)); for (const y of [0.5, 0.95]) o.geo(torno([[0.4 + y * 0.054, y - 0.03], [0.417 + y * 0.054, y], [0.4 + y * 0.054, y + 0.03]], 30), '#363c47', mtx(x, 0, z)); };

  // impressora de etiquetas: corpo cinza-claro, frente grafite de quinas redondas, tela colorida em pé, três botões, a boca da
  // etiqueta com a barra de corte prateada e, no lado direito, a janela por onde se veem os rolos. A frente olha para +z.
  V3.impressora = (x, y, z, ry = 0, k = 1) => {
    const W = 0.86, H = 0.98, D = 1.46, F = D / 2, P = 0.13, c = Math.cos(ry), s = Math.sin(ry), monta = (b, f) => b.em(x, y, z, ry, f, k);
    const figura = (w, h, lx, ly, lz, desenho, vira = 0, rx = 0) => V3.letreiro(w * k, h * k, desenho, {x: x + (lx * c + lz * s) * k, y: y + ly * k, z: z + (lz * c - lx * s) * k, ry: ry + vira, rx, nitido: 6});
    monta(o, () => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) o.cil('#15161a', a * 0.33, 0.02, b * 0.58, 0.05, 0.04, {seg: 12, b: 0.01});
      o.cubo('#c9cbce', 0, 0.255, -0.05, W - 0.014, 0.44, D - 0.28, {b: 0.045}); o.cubo('#cdcfd2', 0, 0.725, -0.05, W - 0.014, 0.52, D - 0.28, {b: 0.055}); o.cubo('#8a8d92', 0, 0.472, -0.05, W - 0.04, 0.03, D - 0.32, {b: 0.01});       // base e tampa, com o vão entre elas
      o.cubo('#2f3135', 0, H / 2 + 0.03, -F + 0.09, W - 0.02, H - 0.06, 0.18, {b: 0.05}); o.cubo('#5b5d62', 0, H / 2 + 0.035, F - 0.13, W, H, 0.26, {b: 0.06, n: 3});                                                                     // traseira e moldura da frente
      o.cubo('#676a70', P, 0.755, F + 0.004, 0.57, 0.44, 0.05, {b: 0.022}); o.cubo('#47494e', P, 0.532, F + 0.008, 0.57, 0.045, 0.07, {b: 0.018}); o.cubo('#08090b', P, 0.455, F - 0.002, 0.555, 0.105, 0.03, {b: 0.008});                  // porta, queixo e a boca escura
      o.cubo('#5a5d62', P, 0.21, F + 0.004, 0.57, 0.36, 0.05, {b: 0.022}); o.cubo('#36383c', P, 0.405, F + 0.026, 0.55, 0.024, 0.06, {b: 0.01}); o.laje('#b9bcc0', 0.06, H + 0.004, -0.05, 0.01, 0.012, D - 0.4, {rc: 0.004, b: 0.002});
      for (const b of [-0.367, -0.29, -0.213]) o.cubo('#17181b', b, 0.43, F + 0.004, 0.058, 0.05, 0.024, {b: 0.01});
      o.laje('#fbfbf8', P, 0.416, F + 0.13, 0.42, 0.006, 0.27, {rx: 0.32, rc: 0.014, b: 0.002, nc: 2}); o.dobrado('#14161a', [[0.24, 0.16, -F + 0.02], [0.24, 0.15, -F - 0.2], [0.24, -0.9, -F - 0.24]], 0.02, {raio: 0.12, seg: 8});       // etiqueta saindo e o cabo
    });
    monta(mt, () => { mt.cubo('#e4e7eb', P, 0.488, F + 0.045, 0.54, 0.034, 0.06, {b: 0.012}); mt.cubo('#9298a1', P, 0.44, F + 0.018, 0.54, 0.02, 0.03, {b: 0.008}); });
    monta(lu, () => { lu.laje('#0a0b0e', -0.29, 0.744, F - 0.006, 0.232, 0.018, 0.46, {rx: PI / 2, rc: 0.026, b: 0.006}); lu.laje('#54575c', W / 2 - 0.018, 0.747, -0.06, 0.43, 0.024, 0.88, {rz: -PI / 2, rc: 0.08, b: 0.009}); });
    figura(0.196, 0.4, -0.29, 0.735, F + 0.0145, (g, w, h) => {                 // a tela: hora, abas, o desenho da impressora e os três atalhos
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0f55b4'); q.addColorStop(1, '#3a97ee'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#0a2a5e'; g.fillRect(0, 0, w, h * 0.09); g.fillStyle = '#cfe2ff'; g.fillRect(w * 0.42, h * 0.032, w * 0.16, h * 0.026);
      g.fillStyle = '#86c440'; g.fillRect(0, h * 0.09, w / 2, h * 0.09); g.fillStyle = '#5d4ba4'; g.fillRect(w / 2, h * 0.09, w / 2, h * 0.09); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(w * 0.1, h * 0.125, w * 0.3, h * 0.022); g.fillRect(w * 0.6, h * 0.125, w * 0.3, h * 0.022);
      V3.escrever(g, 'PRONTA', w / 2, h * 0.25, h * 0.068, '#fff', {cabe: w * 0.8}); g.fillStyle = '#e9eef6'; V3.caixaR(g, w * 0.2, h * 0.36, w * 0.6, h * 0.28, w * 0.05); g.fill(); g.fillStyle = '#3b4a68'; V3.caixaR(g, w * 0.2, h * 0.36, w * 0.24, h * 0.28, w * 0.05); g.fill(); g.fillStyle = '#58b0ff'; g.fillRect(w * 0.25, h * 0.4, w * 0.13, h * 0.1); g.fillStyle = '#1c2740'; g.fillRect(w * 0.48, h * 0.53, w * 0.28, h * 0.03);
      g.fillStyle = '#0c3c80'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = '#eaf3ff'; for (const a of [0.2, 0.5, 0.8]) { V3.caixaR(g, w * a - w * 0.08, h * 0.835, w * 0.16, w * 0.15, w * 0.03); g.fill(); g.fillRect(w * a - w * 0.1, h * 0.945, w * 0.2, h * 0.018); }
    });
    figura(0.232, 0.03, -0.29, 0.383, F + 0.0045, (g, w, h) => { g.fillStyle = '#e8eaee'; const u = h; g.fillRect(w * 0.167 - u * 0.3, 0, u * 0.2, u); g.fillRect(w * 0.167 + u * 0.1, 0, u * 0.2, u); g.fillRect(w / 2 - u * 0.5, u * 0.35, u, u * 0.3); g.beginPath(); g.moveTo(w / 2 + u * 0.3, 0); g.lineTo(w / 2 + u * 0.9, u / 2); g.lineTo(w / 2 + u * 0.3, u); g.fill(); g.strokeStyle = '#e8eaee'; g.lineWidth = u * 0.2; g.beginPath(); g.moveTo(w * 0.833 - u * 0.4, u * 0.1); g.lineTo(w * 0.833 + u * 0.4, u * 0.9); g.moveTo(w * 0.833 + u * 0.4, u * 0.1); g.lineTo(w * 0.833 - u * 0.4, u * 0.9); g.stroke(); });
    figura(0.18, 0.014, -0.3, 0.985, F + 0.0045, (g, w, h) => { for (let i = 0; i < 5; i++) { g.fillStyle = i ? '#9fa3a9' : '#46e07c'; g.beginPath(); g.arc(w * (0.1 + i * 0.2), h / 2, h * 0.46, 0, 7); g.fill(); } });
    figura(0.8, 0.35, W / 2 + 0.0075, 0.735, -0.06, (g, w, h) => {               // a janela fumê: o carretel, o rolo cobre e o reflexo do teto
      V3.caixaR(g, 0, 0, w, h, h * 0.15); g.clip(); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#3a3d42'); q.addColorStop(1, '#17181b'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#26282c'; g.fillRect(0, h * 0.8, w, h * 0.2);
      g.fillStyle = '#a9511f'; g.fillRect(w * 0.64, h * 0.04, w * 0.13, h * 0.92); g.fillStyle = '#d97b3c'; g.fillRect(w * 0.67, h * 0.04, w * 0.035, h * 0.92); g.fillStyle = '#33363b'; g.fillRect(w * 0.77, 0, w * 0.06, h);
      for (const [r, cor] of [[0.42, '#0b0c0e'], [0.36, '#1d1f23'], [0.18, '#6a4a34'], [0.13, '#c9b9a6'], [0.07, '#1a1b1e']]) { g.fillStyle = cor; g.beginPath(); g.arc(w * 0.34, h * 0.54, h * r, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(w * 0.08, 0); g.lineTo(w * 0.3, 0); g.lineTo(w * 0.12, h); g.lineTo(-w * 0.1, h); g.fill(); g.beginPath(); g.moveTo(w * 0.36, 0); g.lineTo(w * 0.41, 0); g.lineTo(w * 0.23, h); g.lineTo(w * 0.18, h); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, 0, w, h * 0.05);
    }, PI / 2);
    figura(0.38, 0.235, P, 0.4205, F + 0.132, (g, w, h) => { g.fillStyle = '#20232b'; g.fillRect(w * 0.06, h * 0.1, w * 0.42, h * 0.1); g.fillRect(w * 0.06, h * 0.27, w * 0.3, h * 0.06); for (let i = 0, a = 0.07; a < 0.93; i++) { const e = 0.008 + V3.sorte(i + 3) * 0.022; g.fillRect(w * a, h * 0.42, w * e, h * 0.46); a += e + 0.008 + V3.sorte(i + 40) * 0.018; } g.fillStyle = '#c4161f'; g.fillRect(w * 0.68, h * 0.08, w * 0.26, h * 0.24); }, 0, -PI / 2 + 0.32);
  };

  // ===================== Área PS =====================
  { const m = V3.mesa(px(620), px(777), pz(232), 1.95, 1.95), y = m.h, zc = m.zc;
    V3.coletor(px(645), y, zc - 0.1, 0.5); V3.bloco(px(673), y, zc - 0.45, 0.62, 0.42); V3.bloco(px(755), y, zc + 0.1, 0.5, 0.34); V3.fitaCrepe(px(739), y, zc + 0.24); V3.caixaAberta(px(710), y, zc - 0.05, 1.06, 0.52, 0.86, 0.12); V3.lixeira(px(797), pz(222));
    // banqueta azul: assento estofado, pistão e pés de tubo com o aro
    const bx = px(611), bz = pz(141); lu.geo(torno([[0, 1.5], [0.36, 1.5], [0.4, 1.53], [0.425, 1.6], [0.415, 1.68], [0.35, 1.725], [0, 1.735]], 30), '#2133a8', mtx(bx, 0, bz)); o.geo(torno([[0, 1.44], [0.33, 1.44], [0.36, 1.48], [0.36, 1.51]], 24), '#14161b', mtx(bx, 0, bz)); mt.geo(new THREE.TorusGeometry(0.36, 0.022, 8, 28), '#8b929d', mtx(bx, 0.62, bz, 0, 1, 1, 1, PI / 2));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78, c = Math.cos(a), s = Math.sin(a); mt.dobrado('#7a818c', [[bx + c * 0.12, 1.43, bz + s * 0.12], [bx + c * 0.27, 1.43, bz + s * 0.27], [bx + c * 0.45, 0.05, bz + s * 0.45]], 0.028, {raio: 0.12, seg: 8}); o.cil('#14161b', bx + c * 0.45, 0.03, bz + s * 0.45, 0.045, 0.06, {seg: 10}); }
    // mesinha da impressora de etiquetas, com o rolo e o anteparo cinza
    const c = V3.mesa(px(635), px(683), pz(155), 1.25, 1.85, {painel: false}), X = px(656), Z = c.zc + 0.2; o.laje('#a9aeb7', px(664), c.h + 0.6, c.zc - 0.5, 1.35, 0.05, 1.2, {rx: PI / 2, rc: 0.07, b: 0.018}); for (const s of [-1, 1]) o.cubo('#7f8691', px(664) + s * 0.5, c.h + 0.1, c.zc - 0.42, 0.06, 0.2, 0.16, {b: 0.015});
    o.cubo('#1f232b', X, c.h + 0.21, Z, 0.64, 0.4, 0.62, {b: 0.075}); o.cubo('#2b303a', X, c.h + 0.41, Z - 0.05, 0.56, 0.05, 0.44, {b: 0.022}); o.cubo('#0c0e12', X, c.h + 0.17, Z + 0.305, 0.46, 0.035, 0.03, {b: 0.008}); o.laje('#fdfdfa', X, c.h + 0.13, Z + 0.4, 0.36, 0.006, 0.24, {rx: 0.32, rc: 0.012, b: 0.002}); lu.cubo('#61a9ff', X - 0.17, c.h + 0.3, Z + 0.312, 0.16, 0.08, 0.01, {b: 0.004}); lu.cil('#35d07f', X + 0.2, c.h + 0.3, Z + 0.312, 0.018, 0.012, {eixo: 'z', seg: 10}); rolinho(px(643), c.h, c.zc - 0.2, 0.12, 0.28);
    // dentro da caixa aberta: o forro, um envelope, uma caixa branca e o volume que a pessoa tira, confere e devolve (V3.naPS, para cenas/topo.js)
    const volume = b => { b.cubo('#cb9861', 0, 0, 0, 0.44, 0.26, 0.32, {b: 0.02}); b.cubo('#e6d0a8', 0, 0, 0, 0.446, 0.264, 0.07, {b: 0.004}); }, etiqueta = b => {
      b.laje('#fdfdfa', 0, 0, 0, 0.27, 0.006, 0.19, {rc: 0.012, b: 0.002}); b.cubo('#c4161f', -0.09, 0.0042, -0.065, 0.06, 0.002, 0.03, {b: 0.0005}); b.cubo('#14161b', 0.03, 0.0042, -0.065, 0.15, 0.002, 0.018, {b: 0.0005}); [-0.1, -0.078, -0.05, -0.034, -0.008, 0.012, 0.04, 0.062, 0.078, 0.102].forEach((k, i) => b.cubo('#14161b', k, 0.0042, 0.025, i % 3 ? 0.009 : 0.016, 0.002, 0.1, {b: 0.0005})); };
    const na = (a, h, b, ry) => ({x: px(710) + a * Math.cos(0.12) + b * Math.sin(0.12), y: y + h, z: zc - 0.05 + b * Math.cos(0.12) - a * Math.sin(0.12), ry: 0.12 + ry}), dentro = na(-0.12, 0.27, -0.16, -0.06), poe = (l, f) => o.em(l.x, l.y, l.z, l.ry, f);
    poe(na(0, 0.09, 0, 0), () => o.cubo('#b98d5c', 0, 0, 0, 0.94, 0.09, 0.74, {b: 0.03})); poe(dentro, () => { volume(o); o.em(0, 0.134, 0, 0, () => etiqueta(o)); }); poe(na(0.33, 0.2, -0.05, 0.3), () => o.laje('#f0b91c', 0, 0, 0, 0.26, 0.12, 0.4, {rc: 0.05, b: 0.04})); poe(na(-0.05, 0.22, 0.24, 0.05), () => o.cubo('#eef0f3', 0, 0, 0, 0.5, 0.18, 0.16, {b: 0.02}));
    V3.naPS = {volume, etiqueta, dentro, mesa: y, boca: {x: X, y: c.h + 0.13, z: Z + 0.46, ry: 0}};
    // gaiola de apoio com a prateleira de equipamentos: pastas, impressora, papel e o monitor
    const gx = px(722), gz = pz(163) - GD / 2, h = 1.98; V3.gaiolaSolta(gx, gz, {nivel: 0.42}); o.laje('#e6e8ec', gx, h, gz - 0.06, 1.86, 0.05, 1.36, {rc: 0.05}); for (const [i, k] of [['#c4161f', -0.32], ['#0f7d43', -0.12], ['#1b2fa0', 0.08]]) { o.cubo(i, gx + k, h + 0.35, gz - 0.35, 0.17, 0.62, 0.5, {b: 0.02}); o.cubo('#f3f3f0', gx + k, h + 0.42, gz - 0.097, 0.1, 0.22, 0.008, {b: 0.003}); }
    o.cubo('#1b1e25', gx - 0.05, h + 0.18, gz + 0.22, 0.86, 0.3, 0.52, {b: 0.06}); o.cubo('#0c0e12', gx - 0.05, h + 0.2, gz + 0.485, 0.62, 0.05, 0.02, {b: 0.006}); o.laje('#fbfbf8', gx - 0.05, h + 0.14, gz + 0.55, 0.44, 0.008, 0.22, {rc: 0.01, b: 0.002}); for (let i = 0; i < 4; i++) { o.laje('#f6f7f9', gx + 0.62 + i * 0.006, h + 0.045 + i * 0.03, gz + 0.12, 0.44, 0.028, 0.58, {ry: 0.24 + i * 0.03, rc: 0.012, b: 0.006}); o.laje('#f6f7f9', gx - 0.68, h + 0.045 + i * 0.03, gz - 0.1, 0.4, 0.028, 0.52, {ry: i * 0.02, rc: 0.012, b: 0.006}); }
    o.laje('#7d848f', gx + 0.56, h + 0.5, gz - 0.28, 0.62, 0.05, 0.5, {rx: PI / 2 - 0.2, ry: -0.3, rc: 0.04, b: 0.015}); }

  // ===================== descarte =====================
  { const r = semente(6), bola = V3.lote('stretch', V3.pintar(V3.modelo(V3.fraco ? 'stretchLeve' : 'stretch'), ['#ffffff'], 0.62), V3.mat('#f4f7fa', {vertexColors: true, roughness: 0.24, envMapIntensity: 1.15})), gx = px(1109.5), gz = pz(138) - GD / 2;
    V3.gaiolaSolta(gx, gz, {tipo: 'vazia'}); for (let i = 0; i < 22; i++) bola.add(mtx(gx + (r() - 0.5) * 1.22, 0.78 + Math.floor(i / 6) * 0.5 + r() * 0.16, gz + (r() - 0.5) * 0.84, r() * 6, 0.92 + r() * 0.34, 0.74 + r() * 0.34, 0.84 + r() * 0.3, r() * 2, r() * 2));
    // tampas pretas de manga palete, encaixadas umas nas outras, em cima da base de plástico
    const tampa = V3.lote('tampa-manga', V3.geoDe(b => { b.laje('#1d2027', 0, 0, 0, 2.4, 0.15, 1.9, {rc: 0.14, b: 0.04}); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.laje('#282c35', -0.84 + i * 0.56, 0.08, -0.56 + k * 0.56, 0.46, 0.03, 0.46, {rc: 0.08, b: 0.012, baixo: false, nc: 3}); }), V3.mat('#ffffff', {vertexColors: true, roughness: 0.46, envMapIntensity: 0.95}), {longe: V3.geoDe(b => b.laje('#1f222a', 0, 0.01, 0, 2.4, 0.17, 1.9, {rc: 0.14, b: 0.04, nc: 2}))}), tx = px(1200), tz = pz(141) - 0.95;
    o.laje('#14161c', tx, 0.24, tz, 2.4, 0.12, 1.9, {rc: 0.12}); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) o.cubo('#0f1116', tx + a * 0.95, 0.1, tz + b * 0.72, 0.32, 0.2, 0.32, {b: 0.05}); for (let i = 0; i < 13; i++) tampa.add(mtx(tx + (r() - 0.5) * 0.05, 0.4 + i * 0.213, tz + (r() - 0.5) * 0.04, (r() - 0.5) * 0.02));
    // caixa grande das tampas: corpo com nervuras, puxadores, tampa abaulada e rodízios
    const bx = px(1289.5), bz = pz(141) - 0.95; o.cubo('#8f949d', bx, 1.06, bz, 2.18, 1.4, 1.72, {b: 0.12}); o.laje('#7b808a', bx, 1.72, bz, 2.3, 0.12, 1.84, {rc: 0.15, b: 0.04}); o.laje('#15171d', bx, 1.87, bz, 2.42, 0.2, 1.96, {rc: 0.18, b: 0.07}); o.laje('#20242c', bx, 1.985, bz, 2.1, 0.05, 1.64, {rc: 0.14, b: 0.02, baixo: false}); for (const a of [-0.88, 0.88]) for (const b of [-0.66, 0.66]) V3.rodizio(o, bx + a, bz + b, 0.15, 0.38, '#5c636f');
    for (const dx of [-0.98, -0.72, 0.72, 0.98]) o.cubo('#858a94', bx + dx, 1.02, bz + 0.865, 0.08, 1.2, 0.05, {b: 0.022}); for (const s of [-1, 1]) for (const z of [-0.5, 0, 0.5]) o.cubo('#858a94', bx + s * 1.095, 1.02, bz + z, 0.05, 1.2, 0.08, {b: 0.022}); mt.dobrado('#9aa1ab', [[bx - 0.28, 1.8, bz + 0.98], [bx - 0.28, 1.8, bz + 1.06], [bx + 0.28, 1.8, bz + 1.06], [bx + 0.28, 1.8, bz + 0.98]], 0.022, {raio: 0.05, seg: 8});
    V3.letreiro(1.1, 0.44, (g, W, H) => { g.fillStyle = '#f5f6f8'; g.fillRect(0, 0, W, H); V3.escrever(g, 'TAMPAS', W / 2, H / 2, H * 0.5, '#1b2468'); }, {x: bx, y: 1.12, z: bz + 0.875});
    const wx = px(1381), wz = pz(149) - 1.0; for (let i = 0; i < 9; i++) V3.palete(wx + (r() - 0.5) * 0.09, wz + (r() - 0.5) * 0.07, (r() - 0.5) * 0.03, i * 0.375, 0.94); }

  // ===================== flow: paletes com filme encostados na parede e os que abastecem a bancada (o do lado da doca anda: ver cenas/topo.js) =====================
  { const r = semente(27); for (const x of [1595, 1660, 1724, 1788, 1853, 1917, 1980]) V3.pilhaFilme(px(x), pz(152) - 1.0, r); V3.naDoca = V3.volumes(r); for (const x of [1467, 1530]) V3.pilhaFilme(px(x), pz(172) - 1.95, r, 0.75); V3.pilhaFilme(px(1369), pz(272) - 1.0, r, 0.86); V3.pilhaFilme(px(1635), pz(270) - 1.0, r, 0.86); }

  // ===================== bancadas dos dois lados da mesa de roletes =====================
  for (const [a, b, k] of [[1423, 1455, 1], [1538, 1570, -1]]) {
    const m = V3.mesa(px(a), px(b), pz(286), 4.2, 1.98, {prateleira: true}), y = m.h; V3.impressora(m.xc, y, m.zc - 1.12, -k * 0.33, 1.06);       // a frente vira um pouco para quem trabalha na bancada
    V3.coletor(m.xc - k * 0.05, y, m.zc + 0.9, 0.4 * k); rolinho(m.xc - k * 0.3, y, m.zc + 1.55, 0.13, 0.3); V3.bloco(m.xc + k * 0.25, y, m.zc + 1.5, 0.32, 0.24, '#f7f7f4'); rolinho(m.xc, 0.72, m.zc + 1.5, 0.15, 0.24); }

  // ===================== transpaleteira azul: garfos para +x, cabo para -x =====================
  // São duas peças: o corpo e o cabo, que sobe, desce e vira em volta do eixo dele (V3.transpaleteira.eixo). A do recebimento anda: ver cenas/topo.js.
  const EIXO = [-0.16, 0.86], AZUL = '#1257b8', corpo = (b, garfo) => {
    const E = '#0c3f8c'; if (garfo) for (const s of [-1, 1]) { b.laje(AZUL, 1.5, 0.21, s * 0.42, 2.8, 0.1, 0.36, {rc: 0.15, b: 0.035}); b.geo(torno([[0, -0.12], [0.085, -0.12], [0.098, -0.105], [0.098, 0.105], [0.085, 0.12], [0, 0.12]], 14), '#e8e2d4', mtx(2.55, 0.1, s * 0.42, 0, 1, 1, 1, PI / 2)); }
    b.cubo(AZUL, 0.02, 0.34, 0, 0.42, 0.4, 1.24, {b: 0.09}); b.cubo(E, -0.06, 0.68, 0, 0.34, 0.42, 0.62, {b: 0.1}); b.cil('#c3c9d2', -0.05, 1.02, 0, 0.075, 0.42, {seg: 16}); b.cil('#20242c', -0.05, 0.92, 0, 0.115, 0.1, {seg: 16}); for (const s of [-1, 1]) b.geo(torno([[0, -0.07], [0.16, -0.07], [0.19, -0.04], [0.19, 0.04], [0.16, 0.07], [0, 0.07]], 18), '#14161b', mtx(-0.22, 0.19, s * 0.19, 0, 1, 1, 1, PI / 2));
  }, cabo = b => {                                                     // o eixo dele fica em 0, 0, 0
    b.tubo(AZUL, [0, 0, 0], [-0.74, 1.5, 0], 0.052, 12); b.dobrado('#15171d', [[-0.7, 1.44, 0], [-0.77, 1.54, 0.34], [-0.9, 1.82, 0.34], [-0.9, 1.82, -0.34], [-0.77, 1.54, -0.34], [-0.7, 1.44, 0]], 0.042, {raio: 0.12, seg: 10}); b.cubo('#c8261f', -0.84, 1.66, 0, 0.05, 0.16, 0.09, {b: 0.018, rz: 0.4}); b.dobrado('#101217', [[-0.78, 1.5, 0.06], [-0.44, 0.94, 0.1], [-0.04, 0.24, 0.12]], 0.016, {raio: 0.2, seg: 6});
  };
  V3.transpaleteira = (b, x, z, ry, garfo = true) => b.em(x, 0, z, ry, () => { corpo(b, garfo); b.em(EIXO[0], EIXO[1], 0, 0, () => cabo(b)); }); Object.assign(V3.transpaleteira, {eixo: EIXO, corpo, cabo});

  // ===================== caminhão da entrada (um objeto só, que pode andar na linha do tempo) =====================
  V3.caminhao = (() => {
    const g = new THREE.Group(), LW = 5.1, H0 = 1.0, CL = 4.4, BL = 15, BH = 7.3, zb = -CL - 0.55 - BL / 2, yb = H0 + 0.6 + BH / 2, W = LW + 0.5;
    const pint = V3.pintar(V3.modelo('caminhao'), ['#eef0f3', '#0a121c', '#1c1f26', '#d4d8de', '#e8eef6', '#ff9414', '#8d939d', '#3a3f49']), malha = (geo, m) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; g.add(x); };
    malha(V3.so(pint, [0, 2, 3, 4, 5, 6, 7]), M.lustro); malha(V3.so(pint, [1]), V3.mat('#ffffff', {vertexColors: true, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.7}));
    g.add(V3.avulsa(M.lustro, b => {                                             // baú: chapa lisa com perfis de alumínio, rebites e portas atrás; chassi, para-lamas, tanque
      b.cubo('#f3f4f6', 0, yb, zb, W, BH, BL, {b: 0.1, n: 2}); for (const s of [-1, 1]) { for (const y of [yb - BH / 2 + 0.1, yb + BH / 2 - 0.08]) b.cubo('#c5cad2', s * (W / 2 - 0.02), y, zb, 0.13, 0.24, BL + 0.06, {b: 0.04}); for (const z of [zb - BL / 2 + 0.06, zb + BL / 2 - 0.06]) b.cubo('#c5cad2', s * (W / 2 - 0.05), yb, z, 0.18, BH, 0.18, {b: 0.06}); for (let i = 1; i < 12; i++) b.cubo('#e6e9ed', s * (W / 2 + 0.004), yb, zb - BL / 2 + i * BL / 12, 0.035, BH - 0.5, 0.09, {b: 0.015}); }
      for (const y of [yb - BH / 2 + 0.1, yb + BH / 2 - 0.08]) b.cubo('#c5cad2', 0, y, zb + BL / 2 + 0.01, W - 0.2, 0.22, 0.1, {b: 0.035}); for (let i = 1; i < 7; i++) b.cubo('#e9ecf0', 0, yb + BH / 2 + 0.005, zb - BL / 2 + i * BL / 7, W - 0.5, 0.03, 0.1, {b: 0.013});
      b.cubo('#c21b20', 0, 1.26, 0.27, 0.9, 0.29, 0.03, {b: 0.012}); b.cubo('#f7f8fa', 0, 1.25, 0.285, 0.84, 0.22, 0.02, {b: 0.008});                              // placa
      for (const s of [-1, 1]) { b.cubo('#22262e', s * 0.95, H0 + 0.05, -CL - BL / 2 + 0.6, 0.24, 0.5, BL + 1.6, {b: 0.05}); b.cil('#aeb4bd', s * (LW / 2 - 0.62), 1.0, -CL - 2.6, 0.5, 2.3, {eixo: 'z', seg: 22, b: 0.09}); for (const z of [-CL - 1.9, -CL - 3.3]) b.cil('#3a3f49', s * (LW / 2 - 0.62), 1.0, z, 0.512, 0.1, {eixo: 'z', seg: 22, b: 0.02}); b.cubo('#1a1d23', s * (LW / 2 - 0.6), 2.12, -CL - BL + 3.4 + 0.02, 0.95, 0.07, 2.5, {b: 0.03}); for (const z of [-CL - BL + 2.1, -CL - BL + 4.7]) b.cubo('#1a1d23', s * (LW / 2 - 0.6), 1.62, z, 0.95, 1.0, 0.06, {b: 0.025}); }
    }));
    g.add(V3.avulsa(V3.mat('#ffffff', {vertexColors: true, roughness: 0.55, envMapIntensity: 1}), b => {
      const pneu = torno([[0.52, -0.25], [0.56, -0.28], [0.8, -0.28], [0.93, -0.25], [0.985, -0.19], [0.985, -0.1], [0.965, -0.09], [0.965, -0.05], [0.985, -0.04], [0.985, 0.04], [0.965, 0.05], [0.965, 0.09], [0.985, 0.1], [0.985, 0.19], [0.93, 0.25], [0.8, 0.28], [0.56, 0.28], [0.52, 0.25]], 40), aro = torno([[0, 0.05], [0.17, 0.05], [0.18, 0.16], [0.24, 0.16], [0.25, 0.02], [0.4, 0.0], [0.47, 0.14], [0.52, 0.22], [0.54, 0.26], [0.525, 0.275], [0.5, 0.25]], 32);
      for (const z of [-2.0, -CL - BL + 3.4]) for (const s of [-1, 1]) { const x = s * (LW / 2 - 0.36); b.geo(pneu, '#1a1c21', mtx(x, 0.985, z, 0, 1, 1, 1, 0, PI / 2)); b.geo(aro, '#bfc5ce', mtx(x, 0.985, z, 0, 1, s > 0 ? 1 : 1, 1, 0, s > 0 ? -PI / 2 : PI / 2)); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.cil('#8b919b', x + s * 0.16, 0.985 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32, 0.032, 0.07, {eixo: 'x', seg: 6}); } if (z < -5) b.geo(pneu, '#1a1c21', mtx(x - s * 0.62, 0.985, z, 0, 1, 1, 1, 0, PI / 2)); }
    }));
    V3.cena.add(g); const x = px(241), z = pz(157); g.position.set(x, 0, z);
    return {g, x, z, fora: V3.CASA.Z0 - 30, em(k) { const nz = z + (this.fora - z) * (1 - k); if (Math.abs(g.position.z - nz) > 0.002) { g.position.z = nz; V3.sombra(); } g.visible = k > 0.001; }};
  })();
}, 55);
