// Galpão 3D do volumoso · LETREIROS: tudo que tem letra (placas das ruas, nomes das áreas, textos pintados no chão,
// avisos da parede) desenhado numa textura só, para sair nítido e num único desenho.
//   V3.letreiro(w, h, (g, W, H, u) => {...}, {x, y, z, ry, deitado, dy})  → w e h em unidades da cena; u = pontos por unidade
//   V3.pilula('TEXTO', x, z, {...})  → a plaquinha arredondada do desenho, no chão, com espessura e sombra
'use strict';
V3.modulo('letreiros', V3 => {
  const {M, caixaR} = V3;
  const LADO = V3.fraco || V3.cfg.rapido ? 2048 : 4096, DENS = LADO / 45;
  const c = document.createElement('canvas'); c.width = c.height = LADO;
  const g = c.getContext('2d'), pos = [], uv = [], ind = [], nor = [];
  let px = 4, py = 4, alt = 0, cheio = false;
  const A = new THREE.Vector3();
  V3.letreiro = (w, h, desenho, o = {}) => {
    const u = DENS * (o.nitido || 1), W = Math.ceil(w * u), H = Math.ceil(h * u);
    if (px + W + 4 > LADO) { px = 4; py += alt + 6; alt = 0; }
    if (py + H + 4 > LADO) { if (!cheio) { cheio = true; V3.erros.push('letreiros: a textura encheu'); } return; }
    g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, W, H); g.clip(); desenho(g, W, H, u); g.restore();
    const m = o.deitado ? V3.mtx(o.x, o.y || 0.02, o.z, o.ry || 0, 1, 1, 1, -Math.PI / 2) : V3.mtx(o.x, o.y, o.z, o.ry || 0, 1, 1, 1, o.rx || 0), b = pos.length / 3;
    for (const [a, b2] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      A.set(a * w / 2, b2 * h / 2, 0).applyMatrix4(m); pos.push(A.x, A.y, A.z);
      uv.push((px + (a > 0 ? W : 0)) / LADO, 1 - (py + (b2 > 0 ? 0 : H)) / LADO);
      A.set(0, 0, 1).transformDirection(m); nor.push(A.x, A.y, A.z);
    }
    ind.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); px += W + 6; alt = Math.max(alt, H);
  };
  const espaco = (g, px) => { if ('letterSpacing' in g) g.letterSpacing = px + 'px'; };
  // texto grosso centrado; cabe na largura (encolhe se precisar)
  V3.escrever = (g, txt, x, y, tam, cor, o = {}) => {
    g.font = `${o.peso || 900} ${tam}px Archivo, "Barlow Condensed", sans-serif`; espaco(g, (o.esp || 0) * tam);
    const lw = g.measureText(txt).width; let k = o.cabe && lw > o.cabe ? o.cabe / lw : 1;
    g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = cor; g.textAlign = o.alinha || 'center'; g.textBaseline = 'middle'; g.fillText(txt, (o.esp || 0) * tam / 2, tam * 0.045); g.restore(); espaco(g, 0);
  };
  // texto pintado no chão
  V3.pintado = (txt, x, z, larg, tam, cor = '#f3f1ec', ry = 0) => V3.letreiro(larg, tam * 1.25, (g, W, H, u) => V3.escrever(g, txt, W / 2, H / 2, tam * u, cor, {cabe: W * 0.99}), {x, z, ry, deitado: true, y: 0.014});

  // plaquinha com espessura (pílula): estilo navy (com o fio amarelo), branca, laranja ou contorno
  V3.pilula = (txt, x, z, o = {}) => {
    const tam = o.tam || 0.62, linhas = Array.isArray(txt) ? txt : [txt], estilo = o.estilo || 'branca', w = o.w, h = o.h || tam * 1.75 * (linhas.length > 1 ? linhas.length * 0.72 : 1), e = o.alto === undefined ? 0.16 : o.alto, y = o.y || 0;
    const raio = estilo === 'branca' || estilo === 'laranja' ? h / 2 : Math.min(0.24, h / 2);
    const fundo = {navy: '#2a3078', branca: '#fbfbfd', laranja: '#ee8d14', contorno: '#f2f2f6'}[estilo], letra = estilo === 'navy' || estilo === 'laranja' ? '#ffffff' : '#27306f';
    const ob = V3.obra('pilulas', M.tinta), ry = o.ry || 0, q = {rc: raio, b: Math.min(0.05, e * 0.4), nc: 12, ry};
    ob.laje(fundo, x, y + e / 2, z, w, e, h, q);
    if (estilo === 'navy') ob.em(x, y, z, ry, () => ob.laje('#f8e000', 0, e * 0.41, 0.13, w, e * 0.82, h, {rc: raio, b: 0.04, nc: 12}));
    V3.letreiro(w, h, (g, W, H, u) => {
      if (estilo === 'contorno') { g.strokeStyle = '#27306f'; g.lineWidth = 0.13 * u; caixaR(g, 0.1 * u, 0.1 * u, W - 0.2 * u, H - 0.2 * u, 0.22 * u); g.stroke(); }
      linhas.forEach((l, i) => V3.escrever(g, l, W / 2, H / 2 + (i - (linhas.length - 1) / 2) * tam * u * 1.06, tam * u, letra, {cabe: W * 0.9, esp: o.esp === undefined ? 0.02 : o.esp}));
    }, {x, z, ry, deitado: true, y: y + e + 0.012});
  };

  V3.fecharLetreiros = () => {
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = Math.min(8, V3.ren.capabilities.getMaxAnisotropy());
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ind);
    const m = new THREE.Mesh(geo, V3.mat('#ffffff', {map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.6, envMapIntensity: 0.4}));
    m.receiveShadow = true; m.renderOrder = 1; m.name = 'letreiros'; V3.cena.add(m);
  };
}, 4);
V3.modulo('letreiros-fim', V3 => V3.fecharLetreiros(), 98);
