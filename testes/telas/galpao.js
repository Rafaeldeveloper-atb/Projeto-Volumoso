// O que o teste e o fotógrafo do Galpão 4D têm em comum: um servidor com a pasta do projeto, o navegador com 3D por software e a
// página aberta num tamanho. Com passo: true, o tempo do galpão só anda quando se pede (pg.evaluate(s => V3.adiantar(s), 5)).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const {navegador} = require('./comum');
const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png'};
const CELULAR = {viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true};

async function abrirGalpao() {
  const srv = http.createServer((q, r) => {
    let rel = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(RAIZ, rel); if (!f.startsWith(RAIZ + path.sep)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*'}); r.end(b); });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const br = await navegador().launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), sujeira = [];
  /** o: {tam: {width, height}, celular, passo, calmo, busca: {vista, hora, cena...}, antes: o que roda na página antes de ela abrir} */
  async function pagina(o = {}) {
    const ctx = await br.newContext(Object.assign({viewport: o.tam || {width: 1280, height: 720}}, o.celular ? CELULAR : {}, o.calmo ? {reducedMotion: 'reduce'} : {})), pg = await ctx.newPage(), qs = new URLSearchParams(o.busca || {});
    // os avisos do próprio 3D por software (sem placa de vídeo) não são da página
    pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) sujeira.push(m.type() + ': ' + m.text()); });
    pg.on('pageerror', e => sujeira.push('erro: ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' ')));
    if (o.passo) { qs.set('passo', '1'); await pg.addInitScript(() => { let s = 20261223; Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }); }      // sempre o mesmo sorteio: a foto de hoje compara com a de amanhã
    if (o.antes) await pg.addInitScript(o.antes);
    await pg.goto(`http://127.0.0.1:${srv.address().port}/galpao/?${qs}`); await pg.waitForSelector('#carga.fora, #carga.erro', {timeout: 120000, state: 'attached'}); return pg;
  }
  const naoMontou = pg => pg.evaluate(() => (window.V3 ? V3.erros : ['o 3D não abriu']).concat(document.querySelector('#carga').classList.contains('erro') ? [document.querySelector('#cargaT').textContent] : []));
  return {pagina, naoMontou, sujeira, br, porta: srv.address().port, fechar: async () => { await br.close(); srv.close(); }};
}

/**
 * As medidas que se tiram de dentro da página: pg.evaluate(medidor) põe tudo em window.MEDIR.
 *   pes()                 quanto o pé escorrega ou afunda, andando, virando e trocando de pose
 *   maos()                quantos pontos da mão entram no que ela segura
 *   mira()                em frente a cada rua e ao XPT: o erro da mira e a que distância o coletor fica da placa
 *   par()                 quanto duas pessoas na mesma pose diferem
 *   corpo(cena, dados)    toca a cena e mede, com a malha de verdade, quanto cada parte do corpo entra na gaiola que leva e nas outras (1 = 40 cm)
 *   roca(pessoas, dist, s) acompanha essas pessoas por s segundos e diz a menor distância de cada parte do corpo até o que está parado
 *   encher({ilhotas})     todos os lugares das ruas e das sombras com gaiola
 *   saidas(['B2r7'], n)   tira essas gaiolas, até n ao mesmo tempo, e mede a cada quadro a menor folga da gaiola e de quem leva até as outras
 *                         gaiolas, o que é fixo no galpão e as outras pessoas; no fim, o que não voltou ao lugar
 */
function medidor() {
  const V3 = window.V3, GA = V3.gaiolas, T = V3.tempo, W = V3.GAIOLA.w / 2 + 0.0225, D = V3.GAIOLA.d / 2 + 0.0225, baldes = new Map(), chave = (a, b) => a * 4096 + b, vistos = []; let aCada = null;
  V3.cena.visible = false; T.tocando = false; V3.longeDaCamera = () => 5; V3.naVista = () => true; V3.nivelar(); V3.cenas.parar(); V3.cena.traverse(o => { if (o.name === 'pessoas') vistos.push(o); }); V3.animar(dt => aCada && aCada(dt), true);
  const geo = vistos[0].geometry, at = geo.attributes, ossos = () => V3.ren.properties.get(vistos[0].material).uniforms.ossos.value.image.data, JUNTAS = {peD: 13, peE: 16};
  /** Um ponto da malha do corpo, com a pele, onde ele está agora. */
  function pele(p, i, o) {
    const d = ossos(), x = at.position.getX(i), y = at.position.getY(i), z = at.position.getZ(i); o.set(0, 0, 0);
    for (let q = 0; q < 4; q++) { const w = at.skinWeight.array[i * 4 + q], k = (p.i * 19 + at.skinIndex.array[i * 4 + q]) * 12; if (w) { o.x += w * (d[k] * x + d[k + 1] * y + d[k + 2] * z + d[k + 3]); o.y += w * (d[k + 4] * x + d[k + 5] * y + d[k + 6] * z + d[k + 7]); o.z += w * (d[k + 8] * x + d[k + 9] * y + d[k + 10] * z + d[k + 11]); } } return o;
  }
  const gente = o => V3.figurante(Object.assign({x: -15, z: 33.4, ry: 0, pose: 'parado', alt: 1, largo: 1}, o)), dispensa = p => { V3.soltar(p); p.some = true; };
  async function cena(roda, seg = 30) { let fim = false; V3.novaCena('medida', {titulo: 'medida', pronta: true, async roda(c) { await roda(c); fim = true; }}); V3.cenas.tocar('medida', null, {camera: false}); for (let t = 0; t < seg && !fim; t++) await V3.adiantar(1); return fim; }

  // ---------- o corpo ----------
  async function pes() {
    const SOLA = [[0.265, 0, -0.2375], [0.2925, 0, 0.425]], out = {};
    for (const [nome, f] of Object.entries({anda: a => a.anda([[-13, 30], [-17, 27]]), vira: async a => { await a.vira(2.4); await a.vira(-0.8); }, pose: async a => { await a.pose('bipar', 0.4); await a.c.espera(0.4); await a.pose('parado', 0.4); }})) {
      let ator = null, antes = null; const r = out[nome] = {escorrega: 0, afunda: 0};
      aCada = () => { if (!ator) return; const agora = []; for (const l of [1, -1]) for (const [x, y, z] of SOLA) { const v = V3.noCorpo(ator.p, l > 0 ? 'peD' : 'peE', x * l, y, z); agora.push([v.x, v.y, v.z, ator.p.pes[l].no]); r.afunda = Math.max(r.afunda, -v.y); } if (antes) agora.forEach((v, i) => { const u = antes[i]; if (v[3] && u[3] && v[1] < 0.02 && u[1] < 0.02) r.escorrega = Math.max(r.escorrega, Math.hypot(v[0] - u[0], v[2] - u[2])); }); antes = agora; };
      await cena(async c => { const a = c.entra({x: -15, z: 33.4, ry: Math.PI, pose: 'parado'}); await c.espera(0.4); ator = a; await f(a); await c.espera(0.6); ator = null; }); aCada = null;
    } return out;
  }
  async function maos() {
    const lado = {D: [], E: []}, v = new THREE.Vector3(), inv = new THREE.Matrix4(), out = {}, p = gente(); for (let i = 0; i < at.position.count; i++) if (Math.round(at.peca.getX(i)) === 9) lado[at.position.getX(i) > 0 ? 'D' : 'E'].push(i);
    for (const [pose, nome, m] of [['prancheta', 'prancheta', 'D'], ['saida', 'prancheta', 'D'], ['viraPrancheta', 'prancheta', 'D'], ['coletor', 'coletor', 'E'], ['saida', 'coletor', 'E'], ['miraSaida', 'coletor', 'E']]) {
      V3.soltar(p); V3.segurar(p, nome); V3.posar(p, pose, 0.1); await V3.adiantar(0.8, 0.05); inv.copy(p.mao[m].malha.matrix).invert(); const r = out[pose + ' · ' + nome] = {entra: 0, passa: 0, encosta: 9};
      for (const i of lado[m]) { pele(p, i, v).applyMatrix4(inv); const [w, h0, h1, d] = nome === 'coletor' ? [0.1, 0.01, 0.08, 0.22] : [0.31, -0.018, 0.028, 0.43], dentro = Math.abs(v.x) < w && Math.abs(v.z) < d; if (dentro && v.y > h0 && v.y < h1) r.entra++; if (dentro && nome === 'prancheta' && v.y >= h1) r.passa++; r.encosta = Math.min(r.encosta, Math.hypot(Math.max(0, Math.abs(v.x) - w), Math.max(0, h0 - v.y, v.y - h1), Math.max(0, Math.abs(v.z) - d))); }
    } dispensa(p); return out;
  }
  async function mira() {
    const l = [...V3.RUAS, {lado: 'B', n: 0}, {lado: 'A', n: 0}].map(r => { const f = V3.frenteDaRua(r), p = gente({x: f.x, z: f.z, ry: f.ry, pose: 'saida', alt: 0.95 + 0.08 * Math.random(), largo: 0.96 + 0.12 * Math.random()}); return {r, f, p}; });
    await V3.adiantar(0.3, 0.05); for (const o of l) V3.posar(o.p, V3.mirar(o.p, o.f.alvo, 'miraSaida'), 0.3); await V3.adiantar(1.2, 0.05); const out = {erro: 0, longe: 0, pessoas: l.length};
    for (const {f, p} of l) { const a = V3.noObjeto(p, 'coletor', 0, 0.05, -0.24), b = V3.noObjeto(p, 'coletor', 0, 0.05, -1.24).sub(a), q = new THREE.Vector3(f.alvo.x, f.alvo.y, f.alvo.z).sub(a); out.erro = Math.max(out.erro, b.angleTo(q) * 180 / Math.PI); out.longe = Math.max(out.longe, q.length()); dispensa(p); } return out;
  }
  async function par() {
    const ps = [gente({x: -15, pose: 'saida'}), gente({x: -13, pose: 'saida'})], v = [new THREE.Vector3(), new THREE.Vector3()], r = {mao: 0, cabeca: 0}, ini = {};
    aCada = () => { for (const [k, onde] of [['mao', (p, o) => V3.palma(p, 'E', o)], ['cabeca', (p, o) => V3.noCorpo(p, 'cabeca', 0, 4.2, 0.4, o)]]) { ps.forEach((p, i) => { onde(p, v[i]); v[i].x -= p.x; }); const d = v[0].clone().sub(v[1]); ini[k] = ini[k] || d.clone(); r[k] = Math.max(r[k], d.distanceTo(ini[k])); } };
    await V3.adiantar(6, 0.1); aCada = null; ps.forEach(dispensa); return r;
  }

  const NOMES = ['tronco', 'tronco', 'tronco', 'cabeça', 'cabeça', 'braço', 'braço', 'mão', 'braço', 'braço', 'mão', 'perna', 'perna', 'pé', 'perna', 'perna', 'pé', 'mão', 'mão'], dono = [];      // de que parte do corpo é cada ponto da malha
  for (let i = 0; i < at.position.count; i++) { let b = 0, w = -1; for (let q = 0; q < 4; q++) if (at.skinWeight.array[i * 4 + q] > w) { w = at.skinWeight.array[i * 4 + q]; b = at.skinIndex.array[i * 4 + q]; } dono.push(NOMES[b]); }
  async function corpo(nome, dados, ate = 60) {
    const v = new THREE.Vector3(), r = {}, dela = dados.p && dados.p.g, ja = new Set(V3.pessoas.filter(p => !p.some)); let fim = null, seg = 0;
    aCada = dt => {
      seg += dt; for (const p of V3.pessoas) {
        if (p.some || p.vulto < 0.5 || ja.has(p)) continue; const cx = GA.lista.filter(g => g && Math.hypot(g.m.elements[12] - p.x, g.m.elements[14] - p.z) < 3.6).map(g => { const e = g.m.elements, k = Math.hypot(e[0], e[2]); return {g, x: e[12], y: e[13], z: e[14], c: e[0] / k, s: e[8] / k, w: V3.GAIOLA.w / 2 * k, d: V3.GAIOLA.d / 2 * k, h: 2.86 * k}; });
        for (let i = 0; i < dono.length; i += 3) { pele(p, i, v); if (v.y < 0.06) continue; for (const q of cx) { if (q.g === dela && dono[i] === 'mão') continue; const dx = v.x - q.x, dz = v.z - q.z, f = Math.min(q.w - Math.abs(dx * q.c - dz * q.s), q.d - Math.abs(dx * q.s + dz * q.c), q.h + q.y - v.y); if (f > 0.02) { const k = dono[i] + (q.g === dela ? ' na gaiola que leva' : ' em outra gaiola'); if (f > (r[k] || 0)) r[k] = +f.toFixed(3); } } }
      }
    };
    V3.cenas.tocar(nome, dados, {camera: false}).then(ok => { fim = ok; }); await new Promise(ok => setTimeout(ok, 0)); for (let t = 0; t < ate && fim === null; t += 0.5) await V3.adiantar(0.5, 1 / 20); aCada = null; return {fim, seg: Math.round(seg), r};
  }

  /** Acompanha pessoas enquanto o tempo anda: a que distância cada parte do corpo passa do que está parado (dist(x, y, z), o mapa da REGUA de entorno.test.js), e uma da outra. */
  async function roca(quem, dist, seg, passo = 0.1) {
    const v = new THREE.Vector3(), r = {gente: [9]}; let t = 0; for (const p of quem) r[p.nome] = {};
    aCada = dt => {
      t += dt; for (const p of quem) for (let i = 0; i < dono.length; i += 4) { pele(p, i, v); if (v.y < 0.3) continue; const d = dist(v.x, v.y, v.z), o = r[p.nome][dono[i]]; if (!o || d < o[0]) r[p.nome][dono[i]] = [+d.toFixed(2), +t.toFixed(1), +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; }
      for (const p of quem) for (const q of V3.pessoas) if (q !== p && aVista(q)) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < r.gente[0]) r.gente = [+d.toFixed(2), +t.toFixed(1), p.nome, q.nome || 'alguém']; }
    };
    for (let k = 0; k < seg; k++) await V3.adiantar(1, passo); aCada = null; return r;
  }

  // ---------- o que é fixo: as arestas de tudo o que fica entre 0,25 e 4,3 de altura, numa grade de 0,04 ----------
  function fixos() {
    if (baldes.size) return; const v = [0, 1, 2].map(() => new THREE.Vector3()), M = new THREE.Matrix4(), WM = new THREE.Matrix4(), jaTem = new Set();
    const por = (x, z, nome) => { const k = Math.round(x / 0.04) * 100000 + Math.round(z / 0.04); if (jaTem.has(k)) return; jaTem.add(k); const q = chave(Math.floor(x) + 200, Math.floor(z) + 200); if (!baldes.has(q)) baldes.set(q, []); baldes.get(q).push([x, z, nome]); };
    const corta = (p, y, s) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = (a[1] - y) * s, db = (b[1] - y) * s; if (da >= 0) o.push(a); if (da * db < 0) { const k = da / (da - db); o.push([0, 1, 2].map(e => a[e] + (b[e] - a[e]) * k)); } }); return o; };
    V3.cena.updateMatrixWorld(true); V3.cena.traverse(m => {
      if (!m.isMesh || !m.geometry.attributes.position || ['gaiola', 'pessoas'].includes(m.name) || m.name.startsWith('na-mao') || (m.material && m.material.visible === false)) return; for (let o = m; o; o = o.parent) if (!o.visible && o !== V3.cena) return;
      const p = m.geometry.attributes.position, ix = m.geometry.index, tot = ix ? ix.count : p.count, c = m.isInstancedMesh ? m.count : 1;
      for (let i = 0; i < c; i++) {
        if (m.isInstancedMesh) { m.getMatrixAt(i, M); WM.multiplyMatrices(m.matrixWorld, M); } else WM.copy(m.matrixWorld);
        for (let k = 0; k + 2 < tot; k += 3) {
          for (let e = 0; e < 3; e++) v[e].fromBufferAttribute(p, ix ? ix.getX(k + e) : k + e).applyMatrix4(WM); if (Math.max(v[0].y, v[1].y, v[2].y) < 0.25 || Math.min(v[0].y, v[1].y, v[2].y) > 4.3) continue;
          const l = corta(corta(v.map(q => [q.x, q.y, q.z]), 0.25, 1), 4.3, -1); l.forEach((a, e) => { const b = l[(e + 1) % l.length], q = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.035)); for (let u = 0; u <= q; u++) por(a[0] + (b[0] - a[0]) * u / q, a[2] + (b[2] - a[2]) * u / q, m.name || 'sem nome'); });
        }
      }
    });
  }
  const perto = (x, z, r, f) => { for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) for (let b = Math.floor(z - r); b <= Math.floor(z + r); b++) (baldes.get(chave(a + 200, b + 200)) || []).forEach(f); };
  const naCaixa = (px, pz, o) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = px - o.x, dz = pz - o.z, a = Math.abs(dx * c - dz * s) - o.w, b = Math.abs(dx * s + dz * c) - o.d; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
  const cantos = o => { const c = Math.cos(o.ry), s = Math.sin(o.ry); return [[-o.w, -o.d], [o.w, -o.d], [o.w, o.d], [-o.w, o.d]].map(([a, b]) => [o.x + a * c + b * s, o.z - a * s + b * c]); };
  function entreCaixas(a, b) {
    const A = cantos(a), B = cantos(b); let vao = -1e9; for (const o of [a, b]) for (const [ex, ez] of [[Math.cos(o.ry), -Math.sin(o.ry)], [Math.sin(o.ry), Math.cos(o.ry)]]) { const pr = P => P.map(q => q[0] * ex + q[1] * ez), u = pr(A), v = pr(B); vao = Math.max(vao, Math.min(...v) - Math.max(...u), Math.min(...u) - Math.max(...v)); }
    return vao <= 0 ? vao : Math.min(...A.map(q => naCaixa(q[0], q[1], b)), ...B.map(q => naCaixa(q[0], q[1], a)));
  }
  const bolas = p => { const c = Math.cos(p.ry) * 0.28, s = -Math.sin(p.ry) * 0.28; return [[p.x, p.z, 0.5], [p.x + c, p.z + s, 0.3], [p.x - c, p.z - s, 0.3]]; };      // o corpo e os dois ombros
  const caixaDe = g => { const e = g.m.elements, k = Math.hypot(e[0], e[2]); return {x: e[12], z: e[14], ry: Math.atan2(e[8], e[10]), w: W * k, d: D * k, g}; }, aVista = p => !p.some && p.vulto > 0.5;

  // ---------- as saídas ----------
  function encher({ilhotas} = {}) {
    for (const g of GA.lista.slice()) if (g && g.rua) GA.apagar(g); for (const p of T.plano) p.g = null;
    for (const r of V3.RUAS) for (const a of ilhotas ? ['r', 'i', 's'] : ['r', 's']) GA.lugares(r, a).forEach((_, k) => GA.nova(Object.assign({rota: 'V' + r.lado + (k + 1), rua: r, area: a, k, nivel: 0.7}, GA.lugar(r, a, k)))); return GA.lista.filter(g => g && g.rua).length;
  }
  async function saidas(quais, juntas = 9) {
    fixos(); const fila = quais.map(t => { const m = t.match(/^([AB])(\d)([ris])(\d+)$/); return [t, GA.lista.find(g => g && g.rua && g.rua.lado === m[1] && g.rua.n === +m[2] && g.area === m[3] && g.k === +m[4])]; }), casa = new Map(GA.lista.filter(Boolean).map(g => [g, Array.from(g.m.elements)])), andam = new Map(), r = {menor: {}, recusou: [], salto: 0, tempo: 0, chegou: 0};
    const anota = (k, v, t, com) => { if (v < (r.menor[k] || [9])[0]) r.menor[k] = [+v.toFixed(3), t, com]; }, quem = g => (g.rua ? g.rua.lado + g.rua.n + g.area + g.k : 'cenário');
    aCada = dt => {
      r.tempo += dt; for (const [t, a] of andam) {
        const {g, p} = a, eu = caixaDe(g), vizinhas = GA.lista.filter(q => q && q !== g && Math.hypot(q.m.elements[12] - g.x, q.m.elements[14] - g.z) < 7).map(caixaDe); if (a.gx !== undefined) r.salto = Math.max(r.salto, Math.hypot(g.x - a.gx, g.z - a.gz)); a.gx = g.x; a.gz = g.z;
        if (Math.hypot(g.x - a.x0, g.z - a.z0) > 0.01) { for (const q of vizinhas) anota('gaiola e gaiola', entreCaixas(eu, q), t, quem(q.g)); perto(g.x, g.z, 2.6, q => { const v = naCaixa(q[0], q[1], eu); if (v < 0 && naCaixa(q[0], q[1], a.casa) < Math.min(0, v + 0.003)) return; anota('gaiola e o que é fixo', v, t, q[2]); }); for (const q of V3.pessoas) if (aVista(q) && q !== p) for (const [x, z, b] of bolas(q)) anota('gaiola e gente', naCaixa(x, z, eu) - b, t, q.nome || 'alguém'); }
        if (aVista(p)) { for (const [x, z, b] of bolas(p)) { for (const q of vizinhas) anota('quem leva e gaiola', naCaixa(x, z, q) - b, t, quem(q.g)); anota('quem leva e a gaiola dela', naCaixa(x, z, eu) - b, t, ''); perto(x, z, 1.6, q => anota('quem leva e o que é fixo', Math.hypot(q[0] - x, q[1] - z) - b, t, q[2])); } for (const q of V3.pessoas) if (aVista(q) && q !== p) anota('gente e gente', Math.hypot(q.x - p.x, q.z - p.z) - 1, t, q.nome || 'alguém'); }
      }
    };
    for (let t = 0; (fila.length || andam.size) && t < 900; t += 0.5) {
      while (fila.length && andam.size < juntas) { const [t, g] = fila.shift(), p = V3.figurante({pose: 'parado', vulto: 0}); casa.delete(g); if (V3.saida.levar(g, p, {aoFim: ok => { andam.delete(t); r.chegou += ok ? 1 : 0; }})) andam.set(t, {g, p, x0: g.x, z0: g.z, casa: caixaDe(g)}); else r.recusou.push(t); } await V3.adiantar(0.5);
    }
    aCada = null; await V3.adiantar(1); r.presas = [...andam.keys()]; r.fora = [...casa].filter(([g, m]) => GA.lista[g.i] === g && m.some((v, i) => v !== g.m.elements[i])).map(([g]) => quem(g)); r.indo = V3.saida.indo().length; r.tempo = Math.round(r.tempo); return r;
  }
  window.MEDIR = {pes, maos, mira, par, corpo, roca, encher, saidas};
}
module.exports = {abrirGalpao, medidor, RAIZ};
