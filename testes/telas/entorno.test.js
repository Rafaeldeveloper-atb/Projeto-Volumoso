// O que acontece em volta das ruas do Galpão 4D, sem bip nenhum. Os veículos: um por vez, na ordem, entram pela ENTRADA DE VEÍCULOS, dobram à direita de
// quem dirige e somem na passagem, sem encostar em poste, parede, baliza, defensa ou gente (a folga é medida com as peças de verdade).
//   node telas/entorno.test.js [veiculos]
'use strict';
const {abrirGalpao} = require('./galpao');
const PARTES = {}, so = process.argv.slice(2), LEVE = {rapido: 1, semao: 1};
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 900)); } };

/** Vai para dentro da página: mede a distância entre as peças de um objeto que anda e tudo o que está parado em volta, em cada faixa de altura de 20 cm. */
function regua() {
  const L = 0.1, V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Matrix4();
  /** Os pontos da superfície de tudo o que há em raiz, de 0,1 em 0,1. fora(malha): não conta. */
  function pontos(raiz, area, fora, poe) {
    V3.cena.updateMatrixWorld(true); raiz.traverse(m => {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || m.material.blending === THREE.AdditiveBlending || fora(m)) return; const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) { M.copy(m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(k, Q); M.multiply(Q); } for (let i = 0; i + 2 < n; i += 3) {
        const [a, b, c] = [0, 1, 2].map(e => (ix ? ix.getX(i + e) : i + e)); A.fromBufferAttribute(p, a).applyMatrix4(M); B.fromBufferAttribute(p, b).applyMatrix4(M); C.fromBufferAttribute(p, c).applyMatrix4(M); if (Math.max(A.x, B.x, C.x) < area[0] || Math.min(A.x, B.x, C.x) > area[1] || Math.max(A.z, B.z, C.z) < area[2] || Math.min(A.z, B.z, C.z) > area[3] || Math.max(A.y, B.y, C.y) < 0.3 || Math.min(A.y, B.y, C.y) > 7) continue;
        const s = Math.min(300, Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / L))); for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { V.set(0, 0, 0).addScaledVector(A, u / s).addScaledVector(B, v / s).addScaledVector(C, 1 - (u + v) / s); if (V.y > 0.3 && V.y < 7 && V.x > area[0] && V.x < area[1] && V.z > area[2] && V.z < area[3]) poe(V); } } }
    });
  }
  const oculto = m => { for (let o = m; o; o = o.parent) if (!o.visible) return true; return false; };
  window.REGUA = {
    pontos, oculto,
    /** O mapa do que está parado numa área [x0, x1, z0, z1]: em cada faixa de altura, a distância até o ponto mais perto. */
    mapa(area, fora) {
      const nx = Math.ceil((area[1] - area[0]) / L) + 1, nz = Math.ceil((area[3] - area[2]) / L) + 1, f = Array.from({length: 14}, () => new Float32Array(nx * nz).fill(99)), D = Math.SQRT2; pontos(V3.cena, area, m => oculto(m) || fora(m), p => { f[Math.floor(p.y * 2)][Math.round((p.z - area[2]) / L) * nx + Math.round((p.x - area[0]) / L)] = 0; });
      for (const c of f) { for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const e = k * nx + i; let v = c[e]; if (i) v = Math.min(v, c[e - 1] + 1); if (k) { v = Math.min(v, c[e - nx] + 1); if (i) v = Math.min(v, c[e - nx - 1] + D); if (i < nx - 1) v = Math.min(v, c[e - nx + 1] + D); } c[e] = v; } for (let k = nz - 1; k >= 0; k--) for (let i = nx - 1; i >= 0; i--) { const e = k * nx + i; let v = c[e]; if (i < nx - 1) v = Math.min(v, c[e + 1] + 1); if (k < nz - 1) { v = Math.min(v, c[e + nx] + 1); if (i) v = Math.min(v, c[e + nx - 1] + D); if (i < nx - 1) v = Math.min(v, c[e + nx + 1] + D); } c[e] = v; } }
      return (x, y, z) => { const i = Math.round((x - area[0]) / L), k = Math.round((z - area[2]) / L), b = Math.floor(y * 2); return b < 0 || b > 13 || i < 0 || k < 0 || i >= nx || k >= nz ? 99 : f[b][k * nx + i] * L; };
    },
  };
}

PARTES.veiculos = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 480, height: 270}, busca: LEVE}); await pg.evaluate(regua);
  chk('veículos: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  // ---------- a folga ----------
  const folga = await pg.evaluate(() => {
    const T = V3.veiculos.tipos, daqui = m => { for (let o = m; o; o = o.parent) if (/^veiculo:/.test(o.name) || o.name === 'pessoas' || o.name === 'ceu') return true; return false; }, dist = REGUA.mapa([-62, -22, -58, -27], daqui), r = {}, W = new THREE.Vector3();
    for (const t of T) {
      const fim = (t.q.length - 1) * V3.veiculos.passo; let menor = 9, onde = null; V3.veiculos.por(t, 0, 0); t.g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(t.g.matrixWorld).invert(), vistos = new Set(), casco = []; REGUA.pontos(t.corpo, [-999, 999, -999, 999], () => false, p => { W.copy(p).applyMatrix4(inv); const c = [Math.round(W.x * 10), Math.round(W.y * 2), Math.round(W.z * 10)].join(); if (!vistos.has(c)) { vistos.add(c); casco.push(W.x, W.y, W.z); } });
      const borda = []; for (let i = 0; i < casco.length; i += 3) borda.push(casco.slice(i, i + 3)); const ve = (p, d) => { const v = dist(p.x, p.y, p.z); if (v < menor) { menor = v; onde = [d, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]; } };
      for (let d = 0; d <= fim; d += 0.5) { V3.veiculos.por(t, d, 0); t.g.updateMatrixWorld(true); for (const [x, y, z] of borda) ve(W.set(x, y, z).applyMatrix4(t.g.matrixWorld), d); REGUA.pontos(t.rodas, [-62, -22, -58, -27], () => false, p => ve(p, d)); }
      r[t.nome] = {folga: +menor.toFixed(2), onde};
    } return r;
  });
  chk('veículos: nada encosta: poste, parede, baliza, defensa (nem o espelho, nem a roda virada)', folga['caminhão'].folga >= 0.2 && folga.carro.folga >= 0.45 && folga['furgão'].folga >= 0.45, folga);
  // ---------- a chegada ----------
  const v = await pg.evaluate(async () => {
    V3.cena.visible = false; const T = V3.veiculos.tipos, l = [], C = V3.CASA, r = {juntos: 0, gente: [], ordem: []}; let antes = null, saiu = 0, t = 0; const noChao = (t, p) => { const m = t.g.matrixWorld.clone().invert(), q = new THREE.Vector3(p.x, 0, p.z).applyMatrix4(m); return Math.abs(q.x) < t.larg / 2 * t.k + 0.6 && Math.abs(q.z) < (t.frente + t.tras) / 2 * t.k + 0.6; };
    for (; t < 95 && l.length < 5; t += 0.1) {
      await V3.adiantar(0.1, 0.05); const v = T.filter(t => t.g.visible); r.juntos = Math.max(r.juntos, v.length); const a = v[0] || null; if (a && a !== antes) { l.push({nome: a.nome, espera: +(t - saiu).toFixed(1), de: [a.g.position.x, a.g.position.z], dura: t, cor: a.tons ? a.casco.geometry.attributes.color.getX([...a.casco.geometry.attributes.peca.array].indexOf(0)) : 0}); }
      if (!a && antes) { const u = l[l.length - 1]; u.dura = +(t - u.dura).toFixed(1); saiu = t; } if (a) { const u = l[l.length - 1]; u.para = [a.g.position.x, a.g.position.z, a.g.rotation.y]; for (const p of V3.pessoas) if (!p.some && noChao(a, p)) r.gente.push([a.nome, +t.toFixed(1), +p.x.toFixed(1), +p.z.toFixed(1)]); } antes = a;
    }
    r.chegadas = l; r.dentro = l.every(u => u.de[1] < C.Z0 - 20 && u.de[0] > V3.px(92) && u.de[0] < V3.px(380)) && l.slice(0, -1).every(u => u.para[0] < C.X0 - 8 && u.para[1] > V3.pz(122) && u.para[1] < V3.pz(250) && Math.abs(u.para[2] + Math.PI / 2) < 0.12); r.parado = V3.caminhao.g.visible; r.passos = V3.cenas.diario.filter(d => d.cena === 'veiculos').map(d => d.texto); return r;
  });
  chk('veículos: um caminhão, um carro, um furgão, e de novo, um por vez', v.juntos === 1 && v.chegadas.map(c => c.nome).join() === 'caminhão,carro,furgão,caminhão,carro', v); chk('veículos: entram pelo portão, dobram à direita de quem dirige e somem na passagem', v.dentro, v.chegadas);
  chk('veículos: entre um e outro, uma pausa', v.chegadas.slice(1).every(c => c.espera >= 5.9 && c.espera <= 14.3) && v.chegadas.slice(0, -1).every(c => c.dura > 6 && c.dura < 16), v.chegadas); chk('veículos: ninguém fica no caminho deles', v.gente.length === 0, v.gente.slice(0, 5)); chk('veículos: o carro volta de outra cor', v.chegadas[1].cor !== v.chegadas[4].cor, v.chegadas); chk('veículos: o caminhão parado do turno saiu de cena', !v.parado, v.parado);
  // ---------- quem anda por dentro está bem no caminho: o próximo espera ----------
  const espera = await pg.evaluate(async () => {
    V3.cenas.parar('veiculos'); V3.travado = true; const ativo = () => V3.veiculos.tipos.some(t => t.g.visible), poe = (x, y, z) => { V3.cam.position.set(x, y, z); V3.ctl.target.set(x - 4, y, z); }; poe(-36, 5, -34); for (let i = 0; i < 250; i++) { poe(-36, 5, -34); await V3.adiantar(0.1, 0.1); } const dentro = V3.dentro, veio = ativo(); poe(-20, 90, 60); let foi = false; for (let i = 0; i < 40 && !foi; i++) { poe(-20, 90, 60); await V3.adiantar(0.1, 0.1); foi = ativo(); } V3.travado = false; return {dentro, veio, foi};
  });
  chk('veículos: com a câmera bem no caminho, o próximo espera ela sair', espera.dentro && !espera.veio && espera.foi, espera); await pg.context().close();
  // ---------- o peso ----------
  pg = await g.pagina({passo: true, tam: {width: 1280, height: 720}, busca: {vista: 'geral', semui: 1, nitidez: 0.4}});
  const peso = await pg.evaluate(async () => {
    const F = V3.fluidez, R = V3.ren, r = {tri: 0, pecas: 0}, viu = new Set(); V3.cenas.lista.get('pedestres').roda = c => c.espera(1e9); V3.cenas.parar('pedestres'); await V3.adiantar(4.6, 0.1); const f0 = F.refez.fixa, v0 = F.refez.viva, a = {...R.info.memory};
    for (let i = 0; i < 26 && viu.size < 1; i++) { await V3.adiantar(0.2, 0.1); for (const t of V3.veiculos.tipos) if (t.g.visible) viu.add(t.nome); } for (let i = 0; i < 20; i++) { await V3.adiantar(0.5, 0.25); r.tri = Math.max(r.tri, Math.round(F.desenhou.tri / 1000)); r.pecas = Math.max(r.pecas, F.desenhou.pecas); } r.fixa = F.refez.fixa - f0; r.viva = F.refez.viva - v0; r.viu = [...viu]; r.memoria = [a, {...R.info.memory}]; return r;
  });
  chk('veículos: a visão geral continua no peso combinado com um deles passando', peso.viu.length === 1 && peso.tri <= 680 && peso.pecas <= 140, peso); chk('veículos: a sombra do que está parado não se refaz, só a deles', peso.fixa === 0 && peso.viva > 10, peso); await pg.context().close();
  // aberta como nos computadores de verdade, que preparam os programas da placa em paralelo na partida: a primeira chegada não prepara nada na hora
  pg = await g.pagina({tam: {width: 96, height: 54}, busca: {vista: 'geral', semui: 1, nivel: 0, nitidez: 0.4}}); await pg.context().addInitScript(() => { const P = WebGL2RenderingContext.prototype, ext = P.getExtension, ver = P.getProgramParameter; P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? {COMPLETION_STATUS_KHR: 37297} : ext.call(this, n); }; P.getProgramParameter = function (p, n) { return n === 37297 || ver.call(this, p, n); }; });
  await pg.goto(pg.url()); await pg.waitForSelector('#carga.fora, #carga.erro', {timeout: 120000, state: 'attached'}); const novos = await pg.evaluate(async () => { V3.cenas.parar('veiculos'); await V3.adiantar(0.2, 0.1); const n = V3.ren.info.programs.length, r = {}; for (const t of V3.veiculos.tipos) { V3.veiculos.por(t, 24, 1); t.g.visible = true; await V3.adiantar(0.2, 0.1); r[t.nome] = V3.ren.info.programs.length - n; t.g.visible = false; } return r; });
  chk('veículos: a primeira chegada não prepara nenhum programa novo na placa de vídeo', Object.values(novos).every(n => n === 0), novos); await pg.context().close();
  // ---------- quem pede pouco movimento no aparelho ----------
  pg = await g.pagina({passo: true, calmo: true, tam: {width: 480, height: 270}, busca: LEVE}); const calmo = await pg.evaluate(async () => { V3.cena.visible = false; let veio = false; for (let i = 0; i < 60; i++) { await V3.adiantar(0.5, 0.25); veio = veio || V3.veiculos.tipos.some(t => t.g.visible); } return {veio, folga: !!V3.caminhao.folga}; });
  chk('veículos: com pouco movimento pedido, nenhum passa e o caminhão fica parado, como antes', !calmo.veio && !calmo.folga, calmo); await pg.context().close();
  // ---------- dentro do painel ----------
  pg = await g.pagina({passo: true, tam: {width: 480, height: 270}, busca: Object.assign({painel: 1}, LEVE)}); const painel = await pg.evaluate(async () => { V3.cena.visible = false; let veio = null; for (let i = 0; i < 40 && !veio; i++) { await V3.adiantar(0.5, 0.25); const t = V3.veiculos.tipos.find(t => t.g.visible); if (t) veio = t.nome; } return {veio, erros: V3.erros, ocupado: V3.cenas.ocupado()}; });
  chk('veículos: também chegam no mapa do painel, sem ocupar a vez das cenas do bip', painel.veio === 'caminhão' && !painel.erros.length && !painel.ocupado, painel); await pg.context().close();
  chk('veículos: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

(async () => {
  for (const p of Object.keys(PARTES)) if (!so.length || so.includes(p)) await PARTES[p]();
  console.log(falhas ? `entorno: FALHAS: ${falhas}` : 'entorno: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('entorno: parou:', e); process.exit(1); });
