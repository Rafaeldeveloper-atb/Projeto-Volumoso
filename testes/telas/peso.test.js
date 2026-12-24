// O que a abertura e o passeio pesam, e se nada some da tela por causa disso: só vai para a placa de vídeo o que a câmera vê, o que ela vê está
// sempre inteiro, e nada estreia no meio de um voo.
//   node telas/peso.test.js [leve inteiro]
'use strict';
const {abrirGalpao} = require('./galpao'), {peso} = require('./peso');
const SO = process.argv.slice(2), faz = p => !SO.length || SO.includes(p);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 600)); } };

/**
 * Roda no galpão aberto com passo=1. A cada parada do voo, procura nos lotes cada peça cujo meio está dentro da tela: as gaiolas, caixa por caixa,
 * com a forma e o tom de cada uma, e o que se repete pelo galpão. Nada é pintado de verdade.
 */
async function inteiro({cena, aCada}) {
  const V3 = window.V3, GL = WebGL2RenderingContext.prototype, guardados = {}, r = {olhou: 0, gaiolas: 0, pecas: 0, sumiu: [], trocou: []}, cara = new Map(), v = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { guardados[n] = GL[n]; GL[n] = () => {}; }
  const chave = (m, k = 0) => [12, 13, 14].map(j => Math.fround(m[k + j])).join(), naTela = e => { v.set(e[12], e[13], e[14]).project(V3.cam); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1; };
  const queVai = ims => {                                              // onde está cada peça que vai para a placa neste quadro
    const l = new Map(); for (const im of ims) if (im && im.visible) { const m = im.instanceMatrix.array, p = im.geometry.attributes.pele; for (let k = 0; k < im.count; k++) l.set(chave(m, k * 16), p ? [0, 1, 2, 3].map(j => p.array[k * 4 + j]).join() : ''); } return l;
  };
  const caixas = V3.cena.children.filter(o => o.isInstancedMesh && o.name === 'gaiola' && o.geometry.attributes.pele), lotes = [...new Set(V3.cena.children.filter(o => o.name.startsWith('lote:')).map(o => o.name.slice(5)))].map(n => V3.lote(n));
  const confere = t => {
    r.olhou++; const nos = queVai(caixas);
    for (const g of V3.gaiolas.lista) {
      if (!g || g.s <= 0.001) continue; const dentro = naTela(g.m.elements); if (dentro) r.gaiolas++;
      g.cx.forEach((c, q) => {
        const p = nos.get(chave(M.multiplyMatrices(g.m, c.m).elements)), k = g.i + '/' + q; if (p === undefined) { if (dentro) r.sumiu.push([t, 'gaiola', g.i]); return; }
        if (!cara.has(k)) cara.set(k, p); if (cara.get(k) !== p || !p.startsWith(c.pele.map(Math.fround).join() + ',')) r.trocou.push([t, k, p, cara.get(k), c.pele]);      // o desenho, a forma e o tom
      });
    }
    for (const l of lotes) { const vai = queVai([l.im, l.leve]); for (const m of l.ms) if (naTela(m.elements)) { r.pecas++; if (!vai.has(chave(m.elements))) r.sumiu.push([t, l.nome]); } }
  };
  try {
    if (cena === 'abertura') V3.vistas.abertura(); else V3.irPara('passeio'); const seg = cena === 'abertura' ? 7 : V3.rotaDoPasseio.volta + 1;
    for (let t = aCada; t <= seg; t += aCada) { await V3.adiantar(aCada, 0.05); confere(+t.toFixed(2)); }
  } finally { Object.assign(GL, guardados); }
  for (const k of ['sumiu', 'trocou']) r[k] = [r[k].length, ...r[k].slice(0, 8)]; return r;
}

(async () => {
  const G = await abrirGalpao(); try {
    const voos = [['abertura', 'a abertura', 0.25], ['passeio', 'o passeio', 0.5]];
    if (faz('leve')) {
      const pg = await G.pagina({passo: true, tam: {width: 1920, height: 1080}, busca: {painel: 1}});
      for (const [cena, nome] of voos) {
        const r = await pg.evaluate(peso, {cena}), mb = r.quadros.reduce((a, q) => a + q.mb, 0), x = {tri: Math.round(r.tri), fora: +(r.fora / r.tri).toFixed(2), pico: Math.round(r.pico), noPico: r.noPico};
        chk(`${nome}: só vai para a placa de vídeo o que a câmera vê`, r.tri < 750 && r.fora / r.tri < 0.25, x);
        chk(`${nome}: nenhum quadro pesa muito mais que os outros`, r.pico < 1000, x);
        chk(`${nome}: nada estreia no meio do voo: as peças e os programas já estão na placa`, mb < 0.1, r.quadros.filter(q => q.novas).map(q => [q.t, q.novas, +q.mb.toFixed(2)]));
      }
      await pg.close();
    }
    if (faz('inteiro')) {
      const pg = await G.pagina({passo: true, tam: {width: 1280, height: 720}, busca: {painel: 1, rapido: 1, semao: 1}});
      for (const [cena, nome, aCada] of voos) {
        const r = await pg.evaluate(inteiro, {cena, aCada});
        chk(`${nome}: nada do que está na tela falta, em nenhum momento`, r.olhou > 20 && r.gaiolas > 500 && r.pecas > 500 && !r.sumiu[0], r);
        chk(`${nome}: cada caixa é sempre a mesma, de perto e de longe`, r.gaiolas > 500 && !r.trocou[0], r.trocou);
      }
      const e = await pg.evaluate(() => V3.erros); chk('nenhum erro', !e.length, e); await pg.close();
    }
    chk('nada no console', !G.sujeira.length, G.sujeira);
  } finally { await G.fechar(); }
  console.log(`${ok} verificações certas, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
