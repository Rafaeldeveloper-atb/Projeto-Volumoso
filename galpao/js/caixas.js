// Galpão 3D do volumoso · PEÇAS que se repetem: caixas de papelão (com fita, etiqueta, impressos, quina amassada),
// caixas brancas, engradados, sacos amarelos, paletes, plataformas pretas com rodízios, tambores, latas, pneus e rolos.
// Tudo entra em lotes: V3.caixa(x, y, z, w, h, d, {ry, tipo}), V3.saco(...), V3.palete(x, z), V3.plataforma(x, z)...
'use strict';
V3.modulo('caixas', V3 => {
  const {M, mtx, semente, torno, junta} = V3, leve = V3.fraco;

  // ===================== peles das caixas: um quadro 4 x 4, cada pele com topo, frente, lado e costas =====================
  // Duas texturas iguais no desenho: a da cor e a do relevo (vermelho = altura, verde = quanto brilha).
  const PELES = {parda: [0, 1, 2, 3, 4, 5, 6], branca: [7, 8, 9], vermelha: [10], engradado: [11, 12], tampa: [13], lisa: [14], filme: [15]};
  const L = leve || V3.cfg.rapido ? 2048 : 4096, S = L / 4, F = S / 2, cv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = L; return c; }), [g, d] = cv.map(V3.pincel);
  const r = semente(77), cz = (alt, rug) => `rgb(${alt},${rug},0)`;
  const rosto = (i, k, f) => { for (const c of [g, d]) { c.save(); c.translate((i % 4) * S + (k % 2) * F, Math.floor(i / 4) * S + (k > 1 ? F : 0)); c.beginPath(); c.rect(0, 0, F, F); c.clip(); } f(F); for (const c of [g, d]) c.restore(); };
  // pinta o mesmo retângulo nas duas texturas (medidas de 0 a 1 do lado da caixa)
  const ret = (x, y, w, h, cor, alt, rug) => { const n = F; if (cor) { g.fillStyle = cor; g.fillRect(x * n, y * n, w * n, h * n); } if (alt !== undefined) { d.fillStyle = cz(alt, rug); d.fillRect(x * n, y * n, w * n, h * n); } };
  const girado = (x, y, a, f) => { for (const c of [g, d]) { c.save(); c.translate(x * F, y * F); c.rotate(a); } f(); for (const c of [g, d]) c.restore(); };
  const papelao = (cor, k) => {                                       // fibra, manchas, ondas do miolo, desgaste nas bordas
    const n = F, c = new THREE.Color(cor), v = q => `rgb(${[c.r, c.g, c.b].map(x => Math.round(255 * Math.min(1, new THREE.Color().setRGB(x, x, x).convertLinearToSRGB().r * q))).join(',')})`;
    g.fillStyle = v(1); g.fillRect(0, 0, n, n); d.fillStyle = cz(128, 226); d.fillRect(0, 0, n, n);
    for (let i = 0; i < 7; i++) { const x = r() * n, y = r() * n, R = n * (0.2 + r() * 0.4), q = g.createRadialGradient(x, y, 0, x, y, R), a = 0.03 + r() * 0.05; q.addColorStop(0, r() < 0.5 ? `rgba(70,38,10,${a})` : `rgba(255,226,186,${a})`); q.addColorStop(1, 'rgba(120,80,40,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }
    const u = n / 512; for (let i = 0; i < 1100; i++) { g.fillStyle = r() < 0.55 ? `rgba(74,42,14,${0.02 + r() * 0.07})` : `rgba(255,232,198,${0.02 + r() * 0.08})`; g.fillRect(r() * n, r() * n, (3 + r() * 22) * u, Math.max(0.7, (0.6 + r() * 0.9) * u)); }
    if (k !== 0) for (let x = 0; x < n; x += 5 * u) { d.fillStyle = 'rgba(150,226,0,.22)'; d.fillRect(x, 0, 2.4 * u, n); g.fillStyle = 'rgba(80,46,16,.028)'; g.fillRect(x, 0, 2.2 * u, n); } else for (let y = 0; y < n; y += 5 * u) { d.fillStyle = 'rgba(150,226,0,.22)'; d.fillRect(0, y, n, 2.4 * u); }
    if (k) { const a = g.createLinearGradient(0, 0, 0, n); a.addColorStop(0, 'rgba(255,240,214,.10)'); a.addColorStop(0.5, 'rgba(255,240,214,0)'); a.addColorStop(1, 'rgba(44,22,4,.2)'); g.fillStyle = a; g.fillRect(0, 0, n, n); }
  };
  const gasto = (a = 1) => { const n = F, u = n / 512; for (let i = 0; i < 90; i++) { const q = Math.floor(r() * 4), p = r() * n, l = (6 + r() * 60) * u, e = (1.5 + r() * 5) * u; g.fillStyle = r() < 0.62 ? `rgba(236,206,166,${(0.12 + r() * 0.24) * a})` : `rgba(66,36,10,${(0.08 + r() * 0.16) * a})`; if (q === 0) g.fillRect(p, 0, l, e); else if (q === 1) g.fillRect(p, n - e, l, e); else if (q === 2) g.fillRect(0, p, e, l); else g.fillRect(n - e, p, e, l); } };
  const vinco = (x0, y0, x1, y1, a = 0.5) => { const n = F, u = n / 512; for (const [c, cor, l] of [[g, `rgba(56,30,8,${a})`, 2.6], [g, `rgba(255,232,200,${a * 0.5})`, 1.2], [d, 'rgba(20,235,0,.9)', 4.2]]) { c.strokeStyle = cor; c.lineWidth = l * u; const o = cor.startsWith('rgba(255') ? 2.2 * u : 0; c.beginPath(); c.moveTo(x0 * n + o, y0 * n + o); c.lineTo(x1 * n + o, y1 * n + o); c.stroke(); } };
  const fita = (x, y, w, h, clara) => {                               // fita adesiva: um pouco transparente, brilhante, com rugas
    const n = F, u = n / 512; ret(x, y, w, h, clara ? 'rgba(240,226,200,.9)' : 'rgba(206,168,116,.86)', 150, 92); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x * n, y * n, w * n, 1.6 * u); g.fillRect(x * n, y * n, 1.6 * u, h * n); g.fillStyle = 'rgba(60,34,10,.22)'; g.fillRect((x + w) * n - 1.6 * u, y * n, 1.6 * u, h * n); g.fillRect(x * n, (y + h) * n - 2 * u, w * n, 2 * u);
    for (let i = 0; i < 9; i++) { const px = (x + r() * w) * n, py = (y + r() * h) * n, l = (8 + r() * 34) * u; g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.2})`; d.fillStyle = 'rgba(190,60,0,.5)'; if (h > w) { g.fillRect(px, py, 1.4 * u, l); d.fillRect(px, py, 1.6 * u, l); } else { g.fillRect(px, py, l, 1.4 * u); d.fillRect(px, py, l, 1.6 * u); } }
  };
  const texto = (t, x, y, tam, cor, o = {}) => { g.save(); g.translate(x * F, y * F); if (o.gira) g.rotate(o.gira); g.font = `${o.peso || 800} ${tam * F}px ${o.fonte || '"Barlow Condensed", sans-serif'}`; g.textAlign = o.alinha || 'center'; g.textBaseline = 'middle'; g.fillStyle = cor; g.fillText(t, 0, 0, o.cabe ? o.cabe * F : undefined); g.restore(); };
  const etiqueta = (x, y, w, h, a = 0) => girado(x, y, a, () => {      // etiqueta de envio: branca, com código de barras, QR e linhas
    const n = F, W = w * n, H = h * n, u = n / 512; g.fillStyle = 'rgba(40,20,4,.28)'; g.fillRect(-1 * u, 2 * u, W + 3 * u, H + 1.5 * u); g.fillStyle = '#fafaf7'; g.fillRect(0, 0, W, H); d.fillStyle = cz(158, 128); d.fillRect(0, 0, W, H);
    g.fillStyle = '#15171d'; g.fillRect(W * 0.05, H * 0.06, W * 0.5, H * 0.13); g.fillStyle = 'rgba(21,23,29,.72)'; for (let i = 0; i < 4; i++) g.fillRect(W * 0.05, H * (0.26 + i * 0.075), W * (0.3 + r() * 0.26), Math.max(1, H * 0.028));
    g.fillStyle = '#15171d'; const q = H * 0.42 / 9; for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) if ((i < 3 && k < 3) || (i > 5 && k < 3) || (i < 3 && k > 5) ? !((i % 6 === 1) && (k % 6 === 1)) : r() < 0.5) g.fillRect(W * 0.66 + i * q, H * 0.07 + k * q, q * 1.04, q * 1.04);
    for (let p = W * 0.06; p < W * 0.93;) { const e = (1 + Math.floor(r() * 3)) * W / 130; g.fillRect(p, H * 0.6, e, H * 0.26); p += e + (1 + Math.floor(r() * 3)) * W / 130; } g.fillRect(W * 0.28, H * 0.9, W * 0.44, Math.max(1, H * 0.03));
  });
  // símbolos impressos na caixa: setas para cima, taça, guarda-chuva
  const simbolo = (q, x, y, t, cor) => { const n = F; g.save(); g.translate(x * n, y * n); g.scale(t * n / 100, t * n / 100); g.strokeStyle = g.fillStyle = cor; g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; V3.caixaR(g, 3, 3, 94, 94, 9); g.stroke(); g.beginPath();
    if (q === 'cima') { for (const a of [30, 70]) { g.moveTo(a, 18); g.lineTo(a + 15, 40); g.lineTo(a + 6, 40); g.lineTo(a + 6, 74); g.lineTo(a - 6, 74); g.lineTo(a - 6, 40); g.lineTo(a - 15, 40); g.closePath(); } g.rect(16, 80, 68, 6); g.fill(); }
    if (q === 'taca') { g.moveTo(30, 16); g.lineTo(70, 16); g.quadraticCurveTo(70, 50, 54, 55); g.lineTo(54, 76); g.lineTo(68, 84); g.lineTo(32, 84); g.lineTo(46, 76); g.lineTo(46, 55); g.quadraticCurveTo(30, 50, 30, 16); g.fill(); }
    if (q === 'chuva') { g.arc(50, 48, 32, Math.PI, 0); g.closePath(); g.fill(); g.beginPath(); g.lineWidth = 5; g.moveTo(50, 46); g.lineTo(50, 78); g.arc(58, 78, 8, Math.PI, 0, true); g.stroke(); }
    g.restore(); };

  // ---------- as sete pardas ----------
  const TONS = ['#cd9e6e', '#c49260', '#d7b083', '#ba8654', '#d0a678', '#dfbf98', '#b48150'], TINTA = ['rgba(82,46,16,.82)', 'rgba(70,38,12,.86)', 'rgba(94,54,20,.76)', 'rgba(56,28,8,.85)', 'rgba(74,42,14,.8)', 'rgba(104,64,28,.74)', 'rgba(58,28,8,.86)'];
  TONS.forEach((cor, i) => {
    const t = TINTA[i], clara = i === 3 || i === 6 || i === 1, la = 0.135 + (i % 3) * 0.012;
    rosto(i, 0, () => {                                               // topo: as duas abas se encontram no meio, embaixo da fita
      papelao(cor, 0); gasto(); vinco(0.5, 0, 0.5, 1, 0.75); fita(0.5 - la / 2, 0, la, 1, clara); vinco(0.5, 0, 0.5, 1, 0.2);
      if (i === 1 || i === 4) etiqueta(0.6, 0.52, 0.3, 0.25, 0.03); if (i === 5) etiqueta(0.08, 0.2, 0.28, 0.24, -0.05); if (i === 2) texto('VOL 2/3', 0.24, 0.72, 0.13, 'rgba(24,20,22,.8)', {gira: -0.1, peso: 700}); if (i === 6) { simbolo('cima', 0.68, 0.14, 0.17, t); }
    });
    rosto(i, 1, () => {                                               // frente: a ponta da fita, os impressos e a etiqueta
      papelao(cor, 1); gasto(); vinco(0, 0.012, 1, 0.012, 0.35); fita(0.5 - la / 2, 0, la, 0.15 + (i * 37 % 10) * 0.012, clara);
      if (i === 0) { simbolo('cima', 0.07, 0.62, 0.15, t); simbolo('taca', 0.24, 0.62, 0.15, t); simbolo('chuva', 0.07, 0.79, 0.15, t); simbolo('taca', 0.24, 0.79, 0.15, t); etiqueta(0.56, 0.44, 0.36, 0.28, 0.02); }
      if (i === 1) { texto('FRÁGIL', 0.33, 0.5, 0.17, t); ret(0.1, 0.61, 0.46, 0.022, t); texto('MANUSEAR COM CUIDADO', 0.33, 0.67, 0.052, t); simbolo('taca', 0.7, 0.4, 0.2, t); etiqueta(0.6, 0.68, 0.32, 0.24, -0.02); }
      if (i === 2) { simbolo('cima', 0.68, 0.36, 0.24, t); texto('ESTE LADO', 0.31, 0.44, 0.1, t); texto('PARA CIMA', 0.31, 0.55, 0.1, t); etiqueta(0.1, 0.66, 0.36, 0.27, 0.025); }
      if (i === 3) { ret(0, 0.62, 1, 0.13, t); texto('CUIDADO · PESADO', 0.5, 0.688, 0.085, cor); etiqueta(0.08, 0.27, 0.3, 0.24, 0.02); simbolo('cima', 0.76, 0.3, 0.16, t); }
      if (i === 4) { g.strokeStyle = t; g.lineWidth = F * 0.011; g.strokeRect(F * 0.1, F * 0.34, F * 0.36, F * 0.34); texto('MODELO', 0.28, 0.42, 0.06, t); ret(0.15, 0.49, 0.26, 0.018, t); ret(0.15, 0.54, 0.2, 0.018, t); ret(0.15, 0.59, 0.23, 0.018, t); etiqueta(0.56, 0.62, 0.36, 0.28, -0.03); }
      if (i === 5) { simbolo('taca', 0.1, 0.68, 0.18, t); simbolo('cima', 0.32, 0.68, 0.18, t); texto('1 UN', 0.78, 0.4, 0.13, t); etiqueta(0.58, 0.56, 0.34, 0.27, 0.035); }
      if (i === 6) { g.strokeStyle = t; g.lineWidth = F * 0.012; g.strokeRect(F * 0.12, F * 0.3, F * 0.27, F * 0.46); g.strokeRect(F * 0.12, F * 0.3, F * 0.135, F * 0.46); ret(0.225, 0.5, 0.014, 0.06, t); ret(0.272, 0.5, 0.014, 0.06, t); texto('2 VOLUMES', 0.68, 0.38, 0.09, t); etiqueta(0.54, 0.54, 0.37, 0.29, 0.015); }
    });
    rosto(i, 2, () => { papelao(cor, 1); g.fillStyle = 'rgba(40,18,0,.07)'; g.fillRect(0, 0, F, F); gasto(); vinco(0, 0.012, 1, 0.012, 0.35); if (i % 2) { simbolo('cima', 0.62, 0.66, 0.2, t); simbolo('chuva', 0.4, 0.66, 0.2, t); } else texto(['FRÁGIL', '', 'VOLUMOSO', '', 'FRÁGIL', '', 'ESTE LADO ↑'][i], 0.5, 0.74, 0.12, t); if (i === 4) etiqueta(0.3, 0.2, 0.36, 0.28, 0.02); });
    rosto(i, 3, () => { papelao(cor, 1); gasto(); vinco(0, 0.012, 1, 0.012, 0.35); fita(0.5 - la / 2, 0, la, 0.17, clara); if (i % 2 === 0) simbolo('cima', 0.7, 0.7, 0.18, t); });
  });

  // ---------- as três brancas (com as faixas azuis do desenho) ----------
  const branco = k => { const n = F, u = n / 512; ret(0, 0, 1, 1, '#eff1f4', 128, 168); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,98,116,${r() * 0.035})`; g.fillRect(r() * n, r() * n, (4 + r() * 26) * u, u); } if (k) { const a = g.createLinearGradient(0, 0, 0, n); a.addColorStop(0, 'rgba(255,255,255,.5)'); a.addColorStop(0.5, 'rgba(255,255,255,0)'); a.addColorStop(1, 'rgba(38,46,70,.17)'); g.fillStyle = a; g.fillRect(0, 0, n, n); } for (let i = 0; i < 40; i++) { const q = i % 4, p = r() * n, l = (8 + r() * 40) * u, e = (1 + r() * 3.4) * u; g.fillStyle = `rgba(${r() < 0.6 ? '196,170,140' : '150,156,168'},${0.15 + r() * 0.3})`; if (q === 0) g.fillRect(p, 0, l, e); else if (q === 1) g.fillRect(p, n - e, l, e); else if (q === 2) g.fillRect(0, p, e, l); else g.fillRect(n - e, p, e, l); } };
  const AZ = '#1b2468';
  [7, 8, 9].forEach((i, j) => {
    rosto(i, 0, () => { branco(0); vinco(0.5, 0, 0.5, 1, 0.3); fita(0.44, 0, 0.12, 1, true); ret(0.64, 0.1, 0.27, 0.055, AZ); ret(0.64, 0.2, 0.19, 0.045, AZ); if (j) etiqueta(0.09, 0.5, 0.3, 0.25, 0.03); });
    rosto(i, 1, () => { branco(1); fita(0.44, 0, 0.12, 0.17, true); ret(0.07, 0.28, 0.4, 0.075, AZ); ret(0.07, 0.4, 0.27, 0.05, AZ); ret(0.07, 0.49, 0.32, 0.018, 'rgba(27,36,104,.5)'); ret(0.07, 0.535, 0.24, 0.018, 'rgba(27,36,104,.5)');
      if (j === 1) { ['#1a8f3c', '#59b130', '#c6d02c', '#f3b71b', '#e5721f', '#d02a22'].forEach((c, k) => { ret(0.66, 0.3 + k * 0.052, 0.09 + k * 0.026, 0.04, c); }); ret(0.62, 0.24, 0.3, 0.035, '#15171d'); g.strokeStyle = '#15171d'; g.lineWidth = F * 0.006; g.strokeRect(F * 0.62, F * 0.24, F * 0.3, F * 0.4); } else etiqueta(0.58, 0.62, 0.34, 0.27, j ? 0.02 : -0.02);
      simbolo('cima', 0.08, 0.72, 0.17, AZ); simbolo('taca', 0.29, 0.72, 0.17, AZ); });
    rosto(i, 2, () => { branco(1); if (j === 1) { ret(0, 0, 0.17, 1, '#c5232b'); ret(0.24, 0.22, 0.4, 0.06, AZ); } else { ret(0.1, 0.14, 0.09, 0.52, AZ); ret(0.25, 0.14, 0.03, 0.52, 'rgba(27,36,104,.45)'); } simbolo('chuva', 0.66, 0.68, 0.18, AZ); });
    rosto(i, 3, () => { branco(1); fita(0.44, 0, 0.12, 0.16, true); ret(0.1, 0.3, 0.3, 0.06, AZ); });
  });
  // ---------- parda com a lateral vermelha ----------
  [0, 1, 2, 3].forEach(k => rosto(10, k, () => { papelao('#bd8a56', k); gasto(); if (k === 2) ret(0, 0, 1, 0.86, 'rgba(190,28,36,.92)', 134, 150); else if (k === 1) ret(0.86, 0, 0.14, 1, 'rgba(190,28,36,.92)', 134, 150); else if (!k) ret(0.88, 0, 0.12, 1, 'rgba(190,28,36,.92)', 134, 150); if (k !== 2) fita(0.42, 0, 0.14, k ? 0.2 : 1, true); if (k === 1) { etiqueta(0.36, 0.6, 0.36, 0.28, 0.02); texto('FRÁGIL', 0.26, 0.42, 0.13, TINTA[1]); } if (k === 2) texto('FRÁGIL', 0.5, 0.45, 0.2, '#f6e9dc'); }));
  // ---------- engradados de madeira: tábuas com vão, travessas, cabeças de prego ----------
  [11, 12].forEach(i => [0, 1, 2, 3].forEach(k => rosto(i, k, () => {
    const n = F, u = n / 512, cor = i === 11 ? [178, 124, 62] : [148, 98, 44], T = 6; ret(0, 0, 1, 1, '#231405', 10, 240);
    for (let t = 0; t < T; t++) { const v = (r() - 0.5) * 34, y = t / T + 0.006, h = 1 / T - 0.014; ret(0, y, 1, h, `rgb(${cor.map(c => Math.round(c + v)).join(',')})`, 120 + Math.round(r() * 16), 214);
      for (let q = 0; q < 26; q++) { const a = r() * h, l = 30 + r() * 210; g.fillStyle = `rgba(${r() < 0.7 ? '66,34,8' : '255,220,170'},${0.05 + r() * 0.13})`; g.fillRect(r() * n - 40 * u, (y + a) * n, l * u, (0.8 + r() * 1.4) * u); } if (r() < 0.6) { const x = (0.15 + r() * 0.7) * n, yy = (y + h / 2) * n; for (let q = 5; q; q--) { g.strokeStyle = `rgba(62,32,8,${0.5 - q * 0.06})`; g.lineWidth = 1.3 * u; g.beginPath(); g.ellipse(x, yy, q * 4.6 * u, q * 2.4 * u, 0, 0, 7); g.stroke(); } } }
    if (k) for (const x of [0, 0.43, 0.87]) { if (x === 0.43 && k !== 2) continue; ret(x - 0.004, 0, 0.138, 1, 'rgba(30,14,2,.45)'); ret(x, 0, 0.13, 1, `rgb(${cor.map(c => c - 22).join(',')})`, 196, 214); for (let q = 0; q < 14; q++) { g.fillStyle = `rgba(60,30,6,${0.06 + r() * 0.12})`; g.fillRect((x + r() * 0.13) * n, r() * n, 1.3 * u, (60 + r() * 200) * u); } for (let t = 0; t < T; t++) for (const a of [0.035, 0.095]) { g.fillStyle = 'rgba(28,24,22,.85)'; g.beginPath(); g.arc((x + a) * n, (t + 0.5) / T * n, 3.4 * u, 0, 7); g.fill(); } }
    if (k === 1) for (const x of [0.36, 0.6]) { g.fillStyle = '#120c06'; d.fillStyle = cz(4, 240); for (const c of [g, d]) { c.beginPath(); c.ellipse(x * n, 0.36 * n, 0.05 * n, 0.032 * n, 0, 0, 7); c.fill(); } }
  })));
  [0, 1, 2, 3].forEach(k => rosto(13, k, () => { ret(0, 0, 1, 1, '#1a1c22', 128, 130); if (k) { ret(0, 0, 1, 0.3, '#24272e', 180, 120); ret(0, 0.3, 1, 0.05, '#0d0e12', 60, 200); } else for (let a = 0; a < 8; a++) for (let b = 0; b < 6; b++) ret(0.04 + a * 0.117, 0.05 + b * 0.155, 0.088, 0.12, '#22252c', 176, 120); }));   // tampa preta de manga palete
  [0, 1, 2, 3].forEach(k => rosto(14, k, () => { ret(0, 0, 1, 1, '#8b5a26', 128, 220); const n = F, u = n / 512; for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${r() < 0.7 ? '52,26,6' : '232,186,128'},${0.05 + r() * 0.13})`; g.fillRect(r() * n - 40, r() * n, (60 + r() * 260) * u, (0.8 + r() * 1.6) * u); } if (!k) for (let i = 1; i < 5; i++) vinco(0, i / 5, 1, i / 5, 0.8); }));
  [0, 1, 2, 3].forEach(k => rosto(15, k, () => { papelao('#c9a077', k); vinco(0.33, 0, 0.33, 1, 0.6); vinco(0.66, 0, 0.66, 1, 0.6); if (k) vinco(0, 0.5, 1, 0.5, 0.6); for (const x of [0.13, 0.465, 0.795]) fita(x, 0, 0.07, k ? 0.14 : 1, true); if (k === 1) { etiqueta(0.7, 0.66, 0.24, 0.2, 0.02); etiqueta(0.36, 0.2, 0.22, 0.18, -0.02); } }));   // caixas sob filme

  const tex = cv.map((c, i) => { const t = new THREE.CanvasTexture(c); t.encoding = i ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = Math.min(leve ? 4 : 8, V3.ren.capabilities.getMaxAnisotropy()); return t; });
  V3.M.caixa = V3.mat('#ffffff', {map: tex[0], bumpMap: tex[1], bumpScale: leve ? 0.02 : 0.03, roughnessMap: tex[1], roughness: 1, envMapIntensity: 0.55});

  // ===================== a forma da caixa: quina boleada em medida de verdade, lados que estufam, topo que cede, canto amassado =====================
  // pele = (quadro x, quadro y, sorte da forma, sorte do tom); a conta é feita na placa de vídeo, caixa por caixa
  const deformar = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `attribute vec4 pele; attribute vec3 canto; attribute vec2 face; varying float vTom;\n#include <common>`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv += pele.xy; vTom = pele.w;')
      .replace('#include <beginnormal_vertex>', `vec3 esc = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) ); float vazia = step( esc.x, 1e-5 ); esc = max( esc, vec3( 1e-4 ) );
        float s1 = fract( pele.z * 7.31 ), s2 = fract( pele.z * 13.7 ), s3 = fract( pele.z * 29.3 ), barriga = ( 1.0 - face.x * face.x ) * ( 1.0 - face.y * face.y ), topo = step( 0.9, normal.y );
        vec3 dn = normal; dn += ( vec3( face.x, 0.0, face.y ) * topo * ( s1 - 0.35 ) * 0.09 ); vec3 objectNormal = normalize( dn ) * esc;`)
      .replace('#include <begin_vertex>', `float rq = min( 0.05, 0.16 * min( esc.x, min( esc.y, esc.z ) ) ); 
        #ifdef LONGE
        vec3 p = canto * 0.5 * esc;
        #else
        vec3 p = canto * ( 0.5 * esc - rq ) + normal * rq;
        #endif
       
        p += normal * barriga * mix( mix( -0.012, 0.03, s1 ) * min( esc.x, esc.z ), mix( -0.03, 0.022, s2 ) * min( esc.x, esc.z ), topo );
        if ( s3 > 0.6 && canto.y > 0.5 ) { vec2 qual = vec2( s1 > 0.5 ? 1.0 : -1.0, s2 > 0.5 ? 1.0 : -1.0 ); float a = step( 0.5, dot( step( vec2( 0.5 ), canto.xz * qual ), vec2( 0.5 ) ) - 0.4 ); p -= a * vec3( qual.x, 1.3, qual.y ) * ( s3 - 0.55 ) * 0.14 * min( 1.0, esc.y ); }
        p.xz += ( vec2( s2, s3 ) - 0.5 ) * 0.018 * canto.y * esc.y; vec3 transformed = p / esc * ( 1.0 - vazia );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', 'varying float vTom;\n#include <common>').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix( vec3( 0.86, 0.85, 0.84 ), vec3( 1.09, 1.08, 1.06 ), vTom );');
  };
  V3.M.caixa.onBeforeCompile = deformar;
  V3.geoCaixa = (() => {                                              // cinco faces (o fundo não aparece), cada uma com 4 x 4 quadros
    const pos = [], nor = [], uv = [], can = [], fac = [], ind = [], f = F / L, e = 2.5 / L, N = leve ? [-1, -0.999, 0.999, 1] : [-1, -0.999, 0, 0.999, 1];
    for (const [k, X, Y, Z] of [[2, [0, 0, -1], [0, 1, 0], [1, 0, 0]], [2, [0, 0, 1], [0, 1, 0], [-1, 0, 0]], [0, [1, 0, 0], [0, 0, -1], [0, 1, 0]], [1, [1, 0, 0], [0, 1, 0], [0, 0, 1]], [3, [-1, 0, 0], [0, 1, 0], [0, 0, -1]]]) {
      const b = pos.length / 3;
      for (const v of N) for (const u of N) {
        const bu = Math.abs(u) === 1 ? u : 0, bv = Math.abs(v) === 1 ? v : 0, l = Math.hypot(1, bu, bv), n = [0, 1, 2].map(q => (Z[q] + X[q] * bu + Y[q] * bv) / l), c = [0, 1, 2].map(q => Z[q] + X[q] * Math.sign(Math.abs(u) > 0.5 ? u : 0) + Y[q] * Math.sign(Math.abs(v) > 0.5 ? v : 0));
        can.push(...c); nor.push(...n); fac.push(Math.abs(u) > 0.5 ? Math.sign(u) : 0, Math.abs(v) > 0.5 ? Math.sign(v) : 0); pos.push(...c.map((q, i) => q * 0.47 + n[i] * 0.03));
        const su = (u * (Math.abs(u) === 1 ? 1 : 0.955) + 1) / 2, sv = (v * (Math.abs(v) === 1 ? 1 : 0.955) + 1) / 2; uv.push((k % 2) * f + e + su * (f - 2 * e), 1 - (k > 1 ? 2 : 1) * f + e + sv * (f - 2 * e));
      }
      const m = N.length; for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = b + j * m + i; if ((i + j) % 2) ind.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); else ind.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); }
    }
    const g = V3.malha(pos, nor, ind, uv); g.setAttribute('canto', new THREE.Float32BufferAttribute(can, 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(fac, 2)); return g;
  })();
  V3.geoCaixaLonge = (() => {                                         // a mesma caixa para quando está longe: cinco faces lisas, com a luz virando na quina
    const f = F / L, e = 2.5 / L, pos = [], nor = [], uv = [], can = [], fac = [], ind = [];
    for (const [k, X, Y, Z] of [[2, [0, 0, -1], [0, 1, 0], [1, 0, 0]], [2, [0, 0, 1], [0, 1, 0], [-1, 0, 0]], [0, [1, 0, 0], [0, 0, -1], [0, 1, 0]], [1, [1, 0, 0], [0, 1, 0], [0, 0, 1]], [3, [-1, 0, 0], [0, 1, 0], [0, 0, -1]]]) {
      const b = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [0, 1, 2].map(q => Z[q] + X[q] * u + Y[q] * v), n = [0, 1, 2].map(q => Z[q] + (X[q] * u + Y[q] * v) * 0.16), l = Math.hypot(...n); can.push(...c); pos.push(...c.map(q => q / 2)); nor.push(...n.map(q => q / l)); fac.push(u, v); uv.push((k % 2) * f + e + (u + 1) / 2 * (f - 2 * e), 1 - (k > 1 ? 2 : 1) * f + e + (v + 1) / 2 * (f - 2 * e)); } ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = V3.malha(pos, nor, ind, uv); g.setAttribute('canto', new THREE.Float32BufferAttribute(can, 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(fac, 2)); return g;
  })();
  V3.M.caixaLonge = V3.M.caixa.clone(); V3.M.caixaLonge.bumpMap = null; V3.M.caixaLonge.defines = Object.assign({}, V3.M.caixaLonge.defines, {LONGE: 1}); V3.M.caixaLonge.onBeforeCompile = deformar;
  V3.pele = (tipo, r) => { const l = PELES[tipo] || PELES.parda, i = l[Math.floor((r ? r() : 0) * l.length) % l.length]; return [(i % 4) / 4, -Math.floor(i / 4) / 4]; };

  // ---------- caixa, saco, filme ----------
  const loteCaixa = V3.lote('caixa', V3.geoCaixa, V3.M.caixa, {longe: V3.geoCaixaLonge, matLonge: V3.M.caixaLonge, lim: leve ? 26 : 46});
  const rC = semente(41);
  V3.caixa = (x, y, z, w, h, d, o = {}) => loteCaixa.add(mtx(x, y + h / 2, z, o.ry || 0, w, h, d), null, V3.pele(o.tipo || 'parda', o.r || rC));
  const geoSaco = nome => {                                               // saco plástico cheio, com pregas; a etiqueta fica em cima
    const g = V3.modelo(nome).clone(), p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), a = g.attributes.ao; for (let i = 0; i < n; i++) { uv[i * 2] = p.getX(i) + 0.5; uv[i * 2 + 1] = 0.5 - p.getZ(i); const k = 0.42 + 0.58 * a.getX(i); c[i * 3] = k; c[i * 3 + 1] = k * (0.94 + 0.06 * k); c[i * 3 + 2] = k * 0.9; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  };
  V3.geoSacoLonge = geoSaco(leve ? 'sacoMini' : 'sacoLeve'); V3.geoSacoErmo = geoSaco('sacoMini'); V3.geoSaco = geoSaco(leve ? 'sacoLeve' : 'saco');
  V3.M.saco = V3.mat('#ffffff', {vertexColors: true, roughness: 0.3, envMapIntensity: 1, map: V3.tela(256, 256, (g, w) => {
    g.fillStyle = '#f2c018'; g.fillRect(0, 0, w, w); const q = semente(9); for (let i = 0; i < 60; i++) { g.strokeStyle = q() < 0.5 ? 'rgba(255,240,150,.18)' : 'rgba(150,96,0,.12)'; g.lineWidth = 1 + q() * 5; g.beginPath(); const x = q() * w, y = q() * w; g.moveTo(x, y); g.quadraticCurveTo(x + (q() - 0.5) * 90, y + (q() - 0.5) * 90, x + (q() - 0.5) * 150, y + (q() - 0.5) * 150); g.stroke(); }
    g.fillStyle = 'rgba(90,60,0,.25)'; g.fillRect(w * 0.315, w * 0.39, w * 0.38, w * 0.24); g.fillStyle = '#fbfaf5'; g.fillRect(w * 0.31, w * 0.38, w * 0.38, w * 0.24); g.fillStyle = '#17191e'; g.fillRect(w * 0.33, w * 0.4, w * 0.2, w * 0.03); for (let i = 0; i < 3; i++) g.fillRect(w * 0.33, w * (0.45 + i * 0.02), w * (0.12 + i * 0.03), 2); for (let x = 0.33; x < 0.66; x += 0.014) g.fillRect(w * x, w * 0.53, w * (0.004 + q() * 0.006), w * 0.065); g.fillRect(w * 0.58, w * 0.4, w * 0.09, w * 0.09);
  })});
  const loteSaco = V3.lote('saco', V3.geoSaco, V3.M.saco, {longe: V3.geoSacoLonge});
  V3.meiaVolta = () => (rC() < 0.5 ? Math.PI : 0);                       // metade dos sacos entra virada
  V3.saco = (x, y, z, w, h, d, o = {}) => loteSaco.add(mtx(x, y + h / 2, z, (o.ry || 0) + V3.meiaVolta(), w, h, d, 0, o.rz || 0));
  // ---------- filme esticado: película que abraça a carga, bem esticada, com as voltas e as pregas pegando a luz ----------
  const texFilme = V3.tela(512, 512, (g, w, h) => {
    g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, w, h); const q = semente(3), onda = (y, q1, larg, cor) => { g.strokeStyle = cor; g.lineWidth = larg; for (const k of [-w, 0, w]) { g.beginPath(); g.moveTo(k, y); g.bezierCurveTo(k + w * 0.3, y + q1, k + w * 0.7, y - q1, k + w, y); g.stroke(); } };
    for (let i = 0; i < 5; i++) { const y = i * h / 5 + 20; g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(0, y, w, h / 9); onda(y, 5, 2.2, 'rgba(255,255,255,.5)'); onda(y + h / 9, 5, 1.4, 'rgba(255,255,255,.3)'); }
    for (let i = 0; i < 150; i++) { const a = q(); onda(q() * h, (q() - 0.5) * 34, 0.6 + q() * 2.4, a < 0.6 ? `rgba(255,255,255,${0.08 + q() * 0.34})` : `rgba(0,0,0,${0.1 + q() * 0.22})`); }
  }, {repete: true, dado: true});
  M.filme.bumpMap = texFilme; M.filme.bumpScale = 0.03; M.filme.alphaMap = texFilme; M.filme.opacity = 0.42; M.filme.vertexColors = true; M.filme.roughness = 0.16;
  const novoFilme = () => ({pos: [], nor: [], uv: [], ind: [], cor: []}), F0 = novoFilme();
  const casco = p => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const v = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), m = l => { const h = []; for (const q of l) { while (h.length > 1 && v(h[h.length - 2], h[h.length - 1], q) <= 1e-6) h.pop(); h.push(q); } h.pop(); return h; }; return m(p).concat(m(p.slice().reverse())); };
  // itens: [{x, z, w, d, ry, y0, y1}]; em cada altura o contorno é o casco do que existe ali; na vertical fica reto, sem afundar
  V3.filme = (xc, zc, itens, y0, F = F0) => {
    const N = leve ? 28 : 60, NJ = leve ? 6 : 11, topo = Math.max(...itens.map(q => q.y1)) + 0.015, alt = topo - y0, R = [], K = [], q0 = 0.3;
    for (let j = 0; j <= NJ; j++) {
      const y = y0 + alt * j / NJ, p = [[-q0, -q0], [q0, -q0], [q0, q0], [-q0, q0]]; for (const q of itens) if (y >= q.y0 - 0.05 && y <= q.y1 + 0.03) { const c = Math.cos(q.ry || 0), s = Math.sin(q.ry || 0), k = q.mole ? 0.86 : 1; for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = a * q.w / 2 * k, v = b * q.d / 2 * k; p.push([q.x - xc + u * c + v * s, q.z - zc - u * s + v * c]); } }
      const h = casco(p), L = [], C = [], ar = h.map((a, i) => { const b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return [n[0], n[1], a[0] * n[0] + a[1] * n[1] + 0.032]; });
      for (let i = 0; i < N; i++) { const f = i / N * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); let so = 0, m1 = 0, m2 = 0; for (const [nx, nz, o] of ar) { const v = (nx * c + nz * s) / Math.max(0.05, o); if (v <= 0) continue; so += Math.pow(v, 42); if (v > m1) { m2 = m1; m1 = v; } else if (v > m2) m2 = v; } L.push(1 / Math.pow(so, 1 / 42)); C.push(Math.pow(m2 / m1, 9)); }
      R.push(L); K.push(C);
    }
    for (let i = 0; i < N; i++) for (let a = 0; a < NJ;) { let m = a + 1, ms = -1e9; for (let b = a + 1; b <= NJ; b++) { const s = (R[b][i] - R[a][i]) / (b - a); if (s >= ms) { ms = s; m = b; } } for (let b = a + 1; b < m; b++) R[b][i] = R[a][i] + ms * (b - a); a = m; }     // filme esticado: sem barriga para dentro
    const pos = [], uv = [], ind = [], cor = [], aneis = R.map((l, j) => [l, y0 + alt * j / NJ, K[j], 1]); aneis.push([R[NJ].map(v => v - 0.05), topo + 0.012, K[NJ], 1.25], [R[NJ].map(v => v * 0.8 - 0.06), topo + 0.004, K[NJ].map(() => 0), 0]);
    aneis.forEach(([l, y, k, a], j) => { let c = 0; for (let i = 0; i <= N; i++) { const f = i / N * Math.PI * 2, v = l[i % N]; pos.push(xc + Math.cos(f) * v, y, zc + Math.sin(f) * v); if (i) c += v * Math.PI * 2 / N; uv.push(c / 2.6, (y - y0) / 2.2 + (j > NJ ? (j - NJ) * 0.1 : 0)); cor.push(1, 1, 1, Math.min(2.2, 0.62 + 1.25 * k[i % N]) * a); } if (j) for (let i = 0; i < N; i++) { const b = (j - 1) * (N + 1) + i; ind.push(b, b + N + 1, b + 1, b + 1, b + N + 1, b + N + 2); } });
    const g = V3.malha(pos, null, ind, uv), n = g.attributes.normal.array, b0 = F.pos.length / 3, liso = (a, b) => { for (let k = 0; k < 3; k++) { const m = (n[a * 3 + k] + n[b * 3 + k]) / 2; n[a * 3 + k] = n[b * 3 + k] = m; } }; for (let j = 0; j < aneis.length; j++) liso(j * (N + 1), j * (N + 1) + N);
    for (const v of pos) F.pos.push(v); for (const v of n) F.nor.push(v); for (const v of uv) F.uv.push(v); for (const v of cor) F.cor.push(v); for (const v of ind) F.ind.push(v + b0); return F;
  };
  const geoFilme = F => { const g = V3.malha(F.pos, F.nor, F.ind, F.uv); g.setAttribute('color', new THREE.Float32BufferAttribute(F.cor, 4)); return g; }; V3.geoDoFilme = (itens, y0) => geoFilme(V3.filme(0, 0, itens, y0, novoFilme()));      // o filme de uma carga só, que pode andar
  V3.fecharFilmes = () => { if (!F0.ind.length) return; const m = new THREE.Mesh(geoFilme(F0), M.filme); m.name = 'filme'; m.renderOrder = 4; V3.cena.add(m); };

  // ---------- palete de madeira, plataforma preta com rodízios, fitas de arquear ----------
  const geoPalete = V3.geoPalete = V3.geoDe(o => {
    const tab = ['#bd8a4c', '#ae7a3e', '#c69458', '#a9733a', '#b98548', '#c28e50', '#ad7a3f'];
    for (let i = 0; i < 7; i++) o.cubo(tab[i], -1.09 + i * 0.363, 0.34, (i % 3 - 1) * 0.012, 0.3, 0.065, 2.05, {b: 0.02, ry: (i % 2 - 0.5) * 0.008});
    for (const z of [-0.92, 0, 0.92]) { o.cubo('#9c6a32', 0, 0.275, z, 2.46, 0.065, 0.22, {b: 0.02}); for (const x of [-1.1, 0, 1.1]) o.cubo('#91602a', x, 0.155, z, 0.24, 0.175, 0.22, {b: 0.022}); o.cubo('#a37036', 0, 0.036, z, 2.46, 0.065, 0.22, {b: 0.02}); }
  });
  const geoPaleteLonge = V3.geoDe(o => {
    const tabua = (cor, x, y, z, w, h, d) => o.geo(V3.geo.cub, cor, mtx(x, y, z, 0, w, h, d)); for (let i = 0; i < 7; i++) tabua(['#bd8a4c', '#ae7a3e', '#c69458', '#a9733a', '#b98548', '#c28e50', '#ad7a3f'][i], -1.09 + i * 0.363, 0.34, 0, 0.3, 0.065, 2.05);
    for (const z of [-0.92, 0, 0.92]) { tabua('#9c6a32', 0, 0.275, z, 2.46, 0.065, 0.22); for (const x of [-1.1, 0, 1.1]) tabua('#91602a', x, 0.155, z, 0.24, 0.175, 0.22); tabua('#a37036', 0, 0.036, z, 2.46, 0.065, 0.22); }
  });
  const lotePalete = V3.lote('palete', geoPalete, M.fosco, {longe: geoPaleteLonge});
  V3.palete = (x, z, ry = 0, y = 0, s = 1) => { lotePalete.add(mtx(x, y, z, ry, s, 1, s)); return y + 0.375; };   // devolve a altura do tampo
  V3.rodizio = (o, x, z, r = 0.14, alt = 0.32, cinza = '#7b828d') => {            // garfo giratório com a roda de borracha
    o.geo(torno([[0, -0.075], [r * 0.45, -0.075], [r * 0.9, -0.07], [r, -0.045], [r, 0.045], [r * 0.9, 0.07], [r * 0.45, 0.075], [0, 0.075]], 14), '#17191e', mtx(x, r, z, 0, 1, 1, 1, 0, Math.PI / 2)); o.cil('#aab0b9', x, r, z, r * 0.42, 0.165, {eixo: 'x', seg: 10});
    for (const s of [-1, 1]) o.cubo(cinza, x + s * 0.098, r + (alt - r) * 0.44, z + 0.012, 0.028, (alt - r) * 1.1 + 0.08, 0.13, {b: 0.012}); o.cubo(cinza, x, alt - 0.03, z + 0.02, 0.225, 0.035, 0.19, {b: 0.012}); o.cil(cinza, x, alt - 0.005, z + 0.03, 0.085, 0.05, {seg: 10});
  };
  const geoPlat = V3.geoDe(o => {
    o.laje('#1a1c22', 0, 0.385, 0, 2.5, 0.15, 1.92, {rc: 0.16, b: 0.05}); o.laje('#24272f', 0, 0.462, 0, 2.28, 0.02, 1.7, {rc: 0.1, b: 0.01, baixo: false});
    for (const x of [-0.98, 0.98]) for (const z of [-0.72, 0.72]) V3.rodizio(o, x, z, 0.14, 0.32);
  });
  const geoPlatLonge = V3.geoDe(o => {
    o.laje('#1a1c22', 0, 0.385, 0, 2.5, 0.15, 1.92, {rc: 0.16, b: 0.05, nc: 3}); for (const x of [-0.98, 0.98]) for (const z of [-0.72, 0.72]) { o.geo(torno([[0.13, -0.07], [0.14, 0], [0.13, 0.07], [0, 0.07]], 9), '#17191e', mtx(x, 0.14, z, 0, 1, 1, 1, 0, Math.PI / 2)); o.geo(V3.geo.cub, '#7b828d', mtx(x, 0.24, z, 0, 0.225, 0.14, 0.13)); }
  });
  const lotePlat = V3.lote('plataforma', geoPlat, M.tinta, {longe: geoPlatLonge});
  V3.plataforma = (x, z, ry = 0) => { lotePlat.add(mtx(x, 0, z, ry)); return 0.472; };
  V3.fitas = (o, x, y, z, w, h, d) => {                                            // cintas de arquear em volta da pilha, com a fivela
    for (const k of [0.33, 0.95]) for (const [dx, dz, a, b] of [[0, d / 2 + 0.012, w, 0], [0, -d / 2 - 0.012, w, 0], [w / 2 + 0.012, 0, d, 1], [-w / 2 - 0.012, 0, d, 1]]) o.cubo('#1b2350', x + dx, y + h * k, z + dz, b ? 0.022 : a + 0.03, 0.07, b ? a + 0.03 : 0.022, {b: 0.008});
    for (const dx of [-0.62, 0.62]) { o.cubo('#1b2350', x + dx, y + h + 0.012, z, 0.07, 0.022, d + 0.03, {b: 0.008}); for (const s of [-1, 1]) o.cubo('#1b2350', x + dx, y + h / 2, z + s * (d / 2 + 0.014), 0.07, h + 0.02, 0.022, {b: 0.008}); o.cubo('#8d949f', x + dx, y + h + 0.03, z + d * 0.2, 0.1, 0.03, 0.14, {b: 0.01}); }
  };

  // ---------- tambor azul, latas de tinta, pneus, rolo de plástico ----------
  const sg = leve ? 16 : 26;
  const loteTambor = V3.lote('tambor', junta([torno([[0, 0.02], [0.4, 0.02], [0.44, 0], [0.465, 0.03], [0.47, 0.08], [0.468, 0.4], [0.488, 0.43], [0.488, 0.47], [0.468, 0.5], [0.468, 0.9], [0.488, 0.93], [0.488, 0.97], [0.468, 1.0], [0.465, 1.3], [0.478, 1.33], [0.478, 1.38], [0.45, 1.42], [0.41, 1.42], [0.4, 1.385], [0, 1.385]], sg), torno([[0, 1.385], [0.075, 1.385], [0.075, 1.425], [0.05, 1.44], [0, 1.44]], 12).translate(0.24, 0, 0), torno([[0, 1.385], [0.05, 1.385], [0.05, 1.42], [0, 1.43]], 10).translate(-0.26, 0, 0.05)]), V3.mat('#0d4a96', {roughness: 0.36, envMapIntensity: 1}), {longe: torno([[0, 0.02], [0.44, 0], [0.468, 0.08], [0.488, 0.45], [0.468, 0.5], [0.468, 0.9], [0.488, 0.95], [0.468, 1], [0.478, 1.36], [0.43, 1.42], [0.4, 1.385], [0, 1.385]], leve ? 12 : 16)});
  V3.tambor = (x, y, z, s = 1) => loteTambor.add(mtx(x, y, z, rC() * 6, s, s, s));
  const sl = leve ? 14 : 22, lataCorpo = V3.lote('lata', torno([[0, 0.01], [0.25, 0.01], [0.27, 0], [0.292, 0.012], [0.292, 0.035], [0.28, 0.05], [0.28, 0.6], [0.292, 0.615], [0.296, 0.64], [0.285, 0.665], [0.262, 0.665], [0.255, 0.64], [0, 0.64]], sl), V3.mat('#e9ebef', {roughness: 0.32, metalness: 0.55, envMapIntensity: 1.1}), {longe: torno([[0, 0.01], [0.285, 0], [0.281, 0.06], [0.281, 0.6], [0.295, 0.63], [0.262, 0.665], [0, 0.64]], 12)});
  const lataCor = V3.lote('lata-cor', V3.geoDe(o => { o.geo(torno([[0.2815, 0.085], [0.2835, 0.09], [0.2835, 0.565], [0.2815, 0.57]], sl), '#ffffff', mtx(0, 0, 0)); o.geo(torno([[0, 0.655], [0.2, 0.655], [0.215, 0.668], [0.24, 0.668], [0.248, 0.65]], sl), '#ffffff', mtx(0, 0, 0)); }), M.lustro, {longe: V3.geoDe(o => { o.geo(torno([[0.2835, 0.09], [0.2835, 0.565]], 12), '#ffffff', mtx(0, 0, 0)); o.geo(torno([[0, 0.655], [0.215, 0.668], [0.248, 0.65]], 12), '#ffffff', mtx(0, 0, 0)); })});
  const lataFaixa = V3.lote('lata-faixa', torno([[0.284, 0.25], [0.2855, 0.255], [0.2855, 0.43], [0.284, 0.435]], sl), V3.mat('#f7f8fa', {roughness: 0.5}), {sombra: false, longe: torno([[0.2855, 0.253], [0.2855, 0.432]], 12)});
  const alca = V3.lote('lata-alca', new THREE.TorusGeometry(0.235, 0.012, 5, 12, Math.PI), V3.mat('#8a9099', {metalness: 0.8, roughness: 0.35}), {sombra: false, longe: new THREE.TorusGeometry(0.235, 0.012, 3, 6, Math.PI)});
  V3.CORES_TINTA = ['#c4141f', '#0f7d43', '#1156bd', '#5e35a5', '#e2b110', '#e67b12', '#474c57'];
  V3.lata = (x, y, z, cor) => { const a = rC() * 6; lataCorpo.add(mtx(x, y, z, a)); lataCor.add(mtx(x, y, z, a), cor); lataFaixa.add(mtx(x, y, z, a)); alca.add(mtx(x, y + 0.6, z, a, 1.2, 1, 1, 1.15)); };
  const geoPneu = V3.geoDe(o => {                                     // flanco com o friso, ombro e banda de rodagem com sulcos
    const p = [[0.37, 0.075], [0.395, 0.03], [0.43, 0.022], [0.455, 0.03], [0.47, 0.012], [0.55, 0.01], [0.61, 0.03], [0.648, 0.07], [0.656, 0.11], [0.642, 0.12], [0.642, 0.135], [0.658, 0.142], [0.66, 0.2]], t = p.concat(p.slice(0, -1).reverse().map(([a, b]) => [a, 0.4 - b]), [[0.35, 0.3], [0.345, 0.2], [0.35, 0.1], [0.37, 0.075]]); o.geo(torno(t, leve ? 20 : 28), '#24262c', mtx(0, 0, 0));
    if (!leve) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; for (const s of [-1, 1]) o.geo(V3.geo.cub, '#1d1f24', mtx(Math.cos(a + s * 0.06) * 0.652, 0.2 + s * 0.095, Math.sin(a + s * 0.06) * 0.652, -a, 0.026, 0.075, 0.1)); }
  });
  const geoPneuLonge = V3.geoDe(o => o.geo(torno(leve ? [[0.36, 0.1], [0.47, 0.012], [0.61, 0.03], [0.662, 0.2], [0.61, 0.37], [0.47, 0.388], [0.36, 0.3]] : [[0.37, 0.075], [0.47, 0.012], [0.6, 0.026], [0.65, 0.1], [0.662, 0.2], [0.65, 0.3], [0.6, 0.374], [0.47, 0.388], [0.37, 0.325], [0.348, 0.2], [0.37, 0.075]], leve ? 18 : 24), '#24262c', mtx(0, 0, 0)));
  const lotePneu = V3.lote('pneu', geoPneu, V3.mat('#ffffff', {vertexColors: true, roughness: 0.66, envMapIntensity: 0.9}), {longe: geoPneuLonge, ermo: V3.geoDe(o => o.geo(torno([[0.36, 0.08], [0.47, 0.012], [0.625, 0.05], [0.662, 0.2], [0.625, 0.35], [0.47, 0.388], [0.36, 0.32], [0.36, 0.08]], 12), '#24262c', mtx(0, 0, 0)))});
  V3.pneu = (x, y, z, s = 1) => lotePneu.add(mtx(x, y, z, rC() * 6, s, s, s));
  const loteRolo = V3.lote('rolo', V3.geoDe(o => { const p = [[0.13, -0.498], [0.44, -0.498], [0.475, -0.492]]; for (let i = 0; i < 9; i++) { const y = -0.48 + i * 0.12; p.push([0.496, y + 0.008], [0.5, y + 0.06], [0.494, y + 0.112]); } p.push([0.475, 0.492], [0.44, 0.498], [0.13, 0.498]); o.geo(torno(p, leve ? 18 : 28), '#dfebf6', mtx(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2)); o.cil('#c8a77c', 0, 0, 0, 0.13, 1.02, {eixo: 'x', seg: 16}); o.cil('#3c2c1a', 0, 0, 0, 0.1, 1.024, {eixo: 'x', seg: 14, b: 0.002}); }), V3.mat('#ffffff', {vertexColors: true, roughness: 0.16, envMapIntensity: 1.4}), {longe: V3.geoDe(o => { o.geo(torno([[0.13, -0.498], [0.44, -0.498], [0.495, -0.48], [0.498, 0], [0.495, 0.48], [0.44, 0.498], [0.13, 0.498]], 14), '#dfebf6', mtx(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2)); o.cil('#c8a77c', 0, 0, 0, 0.13, 1.02, {eixo: 'x', seg: 8}); })});
  V3.rolo = (x, y, z, comp, r = 0.42, ry = 0) => loteRolo.add(mtx(x, y + r, z, ry, comp, r * 2, r * 2));

  // Pilha de caixas arqueadas num palete (as grandes da Área BIG) e pilha sob filme (flow)
  V3.pilhaGrande = (x, z, niveis, o, r) => {
    const y = V3.palete(x, z), h = 0.86, w = 2.3, d = 1.78, t = V3.pele('parda', r); let topo = 0;
    for (let i = 0; i < niveis; i++) loteCaixa.add(mtx(x + (r() - 0.5) * 0.03, y + h * (i + 0.5), z + (r() - 0.5) * 0.03, (r() - 0.5) * 0.02, topo = w - i * 0.05, h - 0.012, d - i * 0.03), null, t);
    V3.fitas(o, x, y, z, w, h * niveis, d); return y + h * niveis;
  };
  /** Arruma volumes variados num palete, em duas camadas: por(saco, x, y, z, w, h, d, giro) para cada um, a partir do meio do tampo. Devolve a altura da carga. */
  V3.empilhar = (r, alto, por) => {
    const j = k => (r() - 0.5) * k, h1 = 0.72 + r() * 0.3, h2 = (0.85 + r() * 0.5) * alto, W = 2.26, D = 1.78, n1 = 2 + Math.floor(r() * 2), n2 = 1 + Math.floor(r() * 3), am = r();
    for (let i = 0; i < n1; i++) { const w = W / n1, s = am < 0.4 && i === n1 - 1; por(s, w * (i + 0.5) - W / 2, 0, s ? 0 : j(0.05), w - (s ? 0.02 : 0.03), h1 * (s ? 0.98 : 1), D - (s ? 0.1 : r() * 0.12), s ? 0 : j(0.025)); }
    for (let i = 0; i < n2; i++) { const w = W / n2, hh = h2 * (0.8 + r() * 0.2), s = am > 0.72 && i === 0; por(s, w * (i + 0.5) - W / 2, h1, s ? 0 : j(0.05), w - (s ? 0.04 : 0.05), hh * (s ? 0.72 : 1), D - (s ? 0.16 : 0.08 + r() * 0.2), s ? 0 : j(0.05)); }
    return h1 + h2;
  };
  const tipoDeCaixa = r => (r() < 0.2 ? 'branca' : r() < 0.12 ? 'vermelha' : 'parda');
  /** A mesma arrumação, só como lista, para uma carga que anda (cenas/topo.js). Sorteia na mesma ordem de V3.pilhaFilme. */
  V3.volumes = (r, alto = 1) => { const l = []; V3.empilhar(r, alto, (saco, x, y, z, w, h, d, ry) => l.push({saco, x, y, z, w, h, d, ry, pele: saco ? null : V3.pele(tipoDeCaixa(r), r)})); return l; };
  V3.pilhaFilme = (x, z, r, alto = 1) => {                                         // caixas variadas no palete, cobertas com filme
    const y = V3.palete(x, z), itens = [], topo = V3.empilhar(r, alto, (saco, cx, y0, cz, w, h, d, ry) => {
      cx += x; cz += z; y0 += y; itens.push({x: cx, z: cz, w, d, ry, y0, y1: y0 + h * (saco ? 0.94 : 1), mole: saco}); if (saco) V3.saco(cx, y0, cz, w, h, d); else V3.caixa(cx, y0, cz, w, h, d, {tipo: tipoDeCaixa(r), r, ry});
    }); V3.filme(x, z, itens, y - 0.1); return y + topo;
  };
}, 5);
V3.modulo('filme-fim', V3 => V3.fecharFilmes(), 97);
