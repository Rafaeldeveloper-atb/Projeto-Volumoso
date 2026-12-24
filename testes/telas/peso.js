// A régua de peso do Galpão 4D: o que a abertura e o passeio mandam para a placa de vídeo em cada quadro e, disso, quanto está fora da tela.
//   cd testes && node telas/peso.js [abertura | passeio] [passo, em segundos]
// Conta triângulos, desenhos, o que sobe para a placa no meio do caminho (peça, pintura ou programa novos) e o que ela recebe de novo a cada quadro
// (o lugar de cada peça que se vê). Nada é pintado de verdade: a conta é igual em qualquer computador, com ou sem placa de vídeo.
'use strict';

/** Roda dentro do galpão aberto com passo=1: pg.evaluate(peso, {cena, passo}). Cada quadro: {t, tri, fora, desenhos, novas, mb, refaz, de: cada peça}, com tri, fora e de em milhares, e refaz em MB. */
async function peso({cena, passo = 0.1}) {
  const V3 = window.V3, ren = V3.ren, GL = WebGL2RenderingContext.prototype, guardados = {}, quadros = [], pecas = {}; let q = null;
  const vista = new THREE.Frustum(), P = new THREE.Matrix4(), M = new THREE.Matrix4(), bola = new THREE.Sphere(), bytes = a => { const d = a[a.length - 1]; return !d ? 0 : d.byteLength === undefined ? (d.width || 0) * (d.height || 0) * 4 : d.byteLength; };
  const no = (nome, f, pinta) => { const de = guardados[nome] = GL[nome]; GL[nome] = function (...a) { if (q) f(a); if (!pinta) return de.apply(this, a); }; };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) no(n, () => { q.desenhos++; }, true);
  no('texImage2D', a => { if (bytes(a)) { q.novas++; q.mb += bytes(a) / 1e6; } }); no('texStorage2D', a => { q.novas++; q.mb += a[3] * a[4] * 4 / 1e6; });      // é por esta segunda que o three.js reserva o lugar de cada pintura
  no('generateMipmap', () => { q.novas++; }); no('linkProgram', () => { q.novas++; });
  no('bufferData', a => { q.novas++; q.mb += (typeof a[1] === 'number' ? a[1] : a[1].byteLength) / 1e6; }); no('bufferSubData', a => { q.refaz += (a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : a[2].byteLength) / 1e6; });
  const na = (g, m) => { if (!g.boundingSphere) g.computeBoundingSphere(); bola.copy(g.boundingSphere).applyMatrix4(m); return bola.radius > 0.001 && vista.intersectsSphere(bola); };
  const desenhar = ren.renderBufferDirect; ren.renderBufferDirect = (cam, c, g, m, o, grupo) => {
    if (q && cam === V3.cam) {
      const todos = g.index ? g.index.count : g.attributes.position.count, tri = Math.max(0, Math.min(todos, g.drawRange.start + g.drawRange.count) - g.drawRange.start) / 3000; let n = 1, vistas = 0;
      if (o.isInstancedMesh) { n = o.count; for (let i = 0; i < n; i++) { o.getMatrixAt(i, M); if (na(g, M.premultiply(o.matrixWorld))) vistas++; } } else if (g.isInstancedBufferGeometry) n = vistas = g.instanceCount; else vistas = na(g, o.matrixWorld) ? 1 : 0;
      const k = o.name || 'outras', p = pecas[k] = pecas[k] || {tri: 0, fora: 0}; for (const v of [q, p]) { v.tri += tri * n; v.fora += tri * (n - vistas); } q.de[k] = (q.de[k] || 0) + tri * n;
    }
    return desenhar.call(ren, cam, c, g, m, o, grupo);
  };
  try {
    if (cena === 'abertura') V3.vistas.abertura(); else V3.irPara('passeio'); const seg = cena === 'abertura' ? 8.5 : V3.rotaDoPasseio.volta + 1.5;
    for (let t = passo; t <= seg && (cena === 'passeio' || V3.cenas.tocando('abertura')); t += passo) {
      vista.setFromProjectionMatrix(P.multiplyMatrices(V3.cam.projectionMatrix, V3.cam.matrixWorldInverse)); q = {t: +t.toFixed(2), tri: 0, fora: 0, desenhos: 0, novas: 0, mb: 0, refaz: 0, de: {}};      // a câmera do quadro de antes: em um décimo de segundo a diferença é pequena
      await V3.adiantar(passo, passo); quadros.push(q); q = null;
    }
  } finally { ren.renderBufferDirect = desenhar; Object.assign(GL, guardados); }
  const media = k => quadros.reduce((a, v) => a + v[k], 0) / quadros.length; for (const p of Object.values(pecas)) { p.tri /= quadros.length; p.fora /= quadros.length; }
  const alto = quadros.reduce((a, v) => (v.tri > a.tri ? v : a)); return {quadros, pecas, tri: media('tri'), fora: media('fora'), desenhos: media('desenhos'), refaz: media('refaz'), pico: alto.tri, noPico: [alto.t, Object.entries(alto.de).sort((a, b) => b[1] - a[1]).slice(0, 5)], dura: quadros.length * passo};
}
module.exports = {peso};

if (require.main === module) (async () => {
  const [cena = 'passeio', passo = '0.1'] = process.argv.slice(2), G = await require('./galpao').abrirGalpao(), pg = await G.pagina({passo: true, tam: {width: 1920, height: 1080}, busca: {painel: 1}});
  const r = await pg.evaluate(peso, {cena, passo: Number(passo)}), mil = v => String(Math.round(v)).padStart(5), aCada = Math.max(1, Math.round(0.5 / Number(passo)));
  console.log('segundo · mil triângulos · deles, fora da tela · desenhos'); r.quadros.forEach((v, i) => { if (i % aCada === 0 || v.novas) console.log(`${v.t.toFixed(1).padStart(5)} ${mil(v.tri)} ${mil(v.fora)} ${mil(v.desenhos)}${v.novas ? `   subiram ${v.novas} coisas novas, ${v.mb.toFixed(2)} MB` : ''}`); });
  console.log('\nas peças que mais pesam (mil triângulos por quadro · fora da tela)'); for (const [nome, p] of Object.entries(r.pecas).sort((a, b) => b[1].tri - a[1].tri).slice(0, 12)) console.log(`${mil(p.tri)} · ${String(Math.round(p.fora / p.tri * 100)).padStart(3)}%  ${nome}`);
  console.log(`\no pico, aos ${r.noPico[0]} s: ${r.noPico[1].map(([n, v]) => `${n} ${Math.round(v)}`).join(' · ')}`);
  console.log(`${cena}: ${r.dura.toFixed(1)} s · ${mil(r.tri).trim()} mil triângulos por quadro, ${Math.round(r.fora / r.tri * 100)}% fora da tela · pico ${mil(r.pico).trim()} mil · ${Math.round(r.desenhos)} desenhos · ${Math.round(r.refaz * 1000)} KB refeitos`); await G.fechar();
})().catch(e => { console.error(e); process.exit(1); });
