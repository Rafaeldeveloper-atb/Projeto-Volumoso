// O que acontece em volta das ruas do Galpão 4D, sem bip nenhum. Cada parte roda sozinha: node telas/entorno.test.js [veiculos pedestres goleiro reprocesso vez areas parada palete etiqueta horas]
//   veiculos     um por vez, na ordem, entram pela ENTRADA DE VEÍCULOS, dobram à direita de quem dirige e somem na passagem, sem encostar em nada
//   pedestres    a faixa verde sai reta pelos dois lados, sem parede no caminho; quem anda por ela só some lá fora, e ninguém atravessa ninguém
//   goleiro      o PS vai até o goleiro, os dois conversam de frente um para o outro e voltam para o posto
//   reprocesso   alguém leva a gaiola do reprocesso até a bancada do Flow e a traz de volta, sem atravessar nada, e parada no meio ela volta ao lugar
//   vez          com gaiolas saindo das 14 ruas, o reprocesso dá a vez: ninguém se encosta e ninguém fica preso
//   areas        Área BIG, Tintas e Pneus e os líderes: a volta simples, sem atravessar nada
//   parada       o recebimento para e volta, sozinho ou pelo botão Fechar do stage; e nenhum volume da esteira entra em outro
//   palete       quem recebe entra pela passagem puxando o palete, confere, deixa na fila e busca outro, sem encostar em nada e sem nada sumir de perto
//   etiqueta     a Área PS tira um volume da caixa, põe a etiqueta que faltava e devolve, com as mãos nele e sem tocar na mesa
//   horas        três horas seguidas: nenhuma cena para, e ninguém fica preso esperando a vez
// As folgas são medidas com as peças de verdade (1 = 40 cm).
'use strict';
const {abrirGalpao, medidor} = require('./galpao');
const PARTES = {}, so = process.argv.slice(2), LEVE = {rapido: 1, semao: 1};
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 900)); } };

/** Vai para dentro da página: mede a distância entre as peças de um objeto que anda e tudo o que está parado em volta, em cada faixa de altura de 20 cm (F = 2 por unidade; perto de uma mesa, F = 4 e L = 0,05). */
function regua() {
  let L = 0.1; const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Matrix4();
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
    mapa(area, fora, passo = 0.1, F = 2) {
      L = passo; const T = 7 * F, nx = Math.ceil((area[1] - area[0]) / L) + 1, nz = Math.ceil((area[3] - area[2]) / L) + 1, f = Array.from({length: T}, () => new Float32Array(nx * nz).fill(99)), D = Math.SQRT2; pontos(V3.cena, area, m => oculto(m) || fora(m), p => { f[Math.floor(p.y * F)][Math.round((p.z - area[2]) / L) * nx + Math.round((p.x - area[0]) / L)] = 0; }); L = 0.1;
      for (const c of f) { for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const e = k * nx + i; let v = c[e]; if (i) v = Math.min(v, c[e - 1] + 1); if (k) { v = Math.min(v, c[e - nx] + 1); if (i) v = Math.min(v, c[e - nx - 1] + D); if (i < nx - 1) v = Math.min(v, c[e - nx + 1] + D); } c[e] = v; } for (let k = nz - 1; k >= 0; k--) for (let i = nx - 1; i >= 0; i--) { const e = k * nx + i; let v = c[e]; if (i < nx - 1) v = Math.min(v, c[e + 1] + 1); if (k < nz - 1) { v = Math.min(v, c[e + nx] + 1); if (i) v = Math.min(v, c[e + nx - 1] + D); if (i < nx - 1) v = Math.min(v, c[e + nx + 1] + D); } c[e] = v; } }
      return (x, y, z) => { const i = Math.round((x - area[0]) / passo), k = Math.round((z - area[2]) / passo), b = Math.floor(y * F); return b < 0 || b >= T || i < 0 || k < 0 || i >= nx || k >= nz ? 99 : f[b][k * nx + i] * passo; };
    },
  };
}
/** Vai para dentro da página: as voltas sem fim ficam paradas, e só acontece a cena que o teste pedir, com TOCAR(nome). */
function porPedido() {
  for (const [, d] of V3.cenas.lista) { const roda = d.roda; d.roda = (c, x) => (c.sempre ? c.espera(1e9) : roda(c, x)); } V3.cenas.parar();
  window.TOCAR = (nome, o) => { V3.cenas.parar(nome); return V3.cenas.tocar(nome, null, Object.assign({camera: false}, o)); }; window.GENTE = m => m.name === 'pessoas' || m.name.startsWith('na-mao');
}
/** O corpo não atravessa nada: tronco, cabeça, pernas e pés não chegam mais perto do que o combinado; mão e braço podem pousar na mesa. */
const inteiro = (r, folga) => Object.entries(r).every(([nome, partes]) => nome === 'gente' || Object.entries(partes).every(([k, v]) => /^(mão|braço)$/.test(k) || v[0] >= folga));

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
  chk('veículos: entre um e outro, uma pausa', v.chegadas.slice(1).every(c => c.espera >= 5.9 && c.espera <= 14.3) && v.chegadas.slice(0, -1).every(c => c.dura > 6 && c.dura < 16), v.chegadas); chk('veículos: ninguém fica no caminho deles', v.gente.length === 0, v.gente.slice(0, 5)); chk('veículos: o carro volta de outra cor', v.chegadas[1].cor !== v.chegadas[4].cor, v.chegadas); chk('veículos: o caminhão parado do turno saiu de cena', !v.parado, v.parado); await pg.context().close();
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

PARTES.pedestres = async () => {
  const g = await abrirGalpao(), pg = await g.pagina({passo: true, tam: {width: 320, height: 200}, busca: Object.assign({vista: 'geral', semui: 1}, LEVE)});
  const r = await pg.evaluate(async () => {
    const {X0, X1} = V3.CASA, raio = new THREE.Raycaster(), alvos = [], r = {bate: [], parede: 0, zmin: 99, zmax: 0, perto: 99, sumiuDentro: 0, saiuPor: {esquerda: 0, direita: 0}, quem: 0}; raio.camera = V3.cam; raio.far = 3.7; V3.cena.updateMatrixWorld(true);
    V3.cena.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.position && o.material.visible !== false && !/pessoas|veu|luzes|chao/.test(o.name)) alvos.push(o); });
    /** Alguma coisa atravessada na linha da parede, vindo de 3 passos lá fora? */
    const tapado = (lado, y, z) => { raio.ray.origin.set((lado < 0 ? X0 : X1) + lado * 3, y, z); raio.ray.direction.set(-lado, 0, 0); const b = raio.intersectObjects(alvos, false)[0]; return b ? b.object.name + ' a ' + b.distance.toFixed(1) : ''; };
    for (const lado of [-1, 1]) for (const y of [1, 2.5, 4]) for (const z of [42.9, 43.74, 44.4, 45.1, 45.7]) { const b = tapado(lado, y, z); if (b) r.bate.push(['faixa', lado, y, z, b]); }      // as duas pontas da área segura
    for (const y of [1, 2.5, 4]) for (const v of [112, 140, 170, 200, 230]) { const b = tapado(1, y, V3.pz(v)); if (b) r.bate.push(['quina', y, v, b]); }      // a quina do recebimento, ao lado da Doca 5
    for (const lado of [-1, 1]) if (tapado(lado, 2.5, V3.pz(800))) r.parede++;      // e onde há parede, o raio bate
    V3.cena.visible = false; await V3.adiantar(3, 0.1); const antes = new Map(), viu = new Set();
    V3.animar(() => {
      const l = V3.pessoas.filter(p => !p.some && p.z > 42.5 && Math.abs(Math.cos(p.ry)) < 0.4); for (const p of l) { viu.add(p.i + ' ' + Math.sign(Math.sin(p.ry))); r.zmin = Math.min(r.zmin, p.z); r.zmax = Math.max(r.zmax, p.z); if (p.vulto < 0.95 && p.x > X0 + 0.5 && p.x < X1 - 0.5) r.sumiuDentro++; for (const q of l) if (q !== p && Math.abs(q.z - p.z) < 0.5) r.perto = Math.min(r.perto, Math.abs(q.x - p.x)); }
      for (const [p, x] of antes) if (!l.includes(p) && (x < X0 || x > X1)) r.saiuPor[x < X0 ? 'esquerda' : 'direita']++; antes.clear(); for (const p of l) antes.set(p, p.x);
    }, true);
    await V3.adiantar(240, 0.05); r.quem = viu.size; return Object.assign(r, {erros: V3.erros});
  });
  chk('pedestres: a área segura sai reta pelos dois lados, e a quina do recebimento está aberta: nenhuma parede no caminho', !r.bate.length && r.parede === 2, r); chk('pedestres: quatro minutos na linha deles, sem pisar no corredor das gaiolas', r.zmin > 43.5 && r.zmax < 45.4, r);
  chk('pedestres: quem anda pela faixa só some e só aparece do lado de fora', r.sumiuDentro === 0 && r.saiuPor.esquerda > 0 && r.saiuPor.direita > 0, r); chk('pedestres: ninguém passa por dentro de ninguém', r.perto > 1.2, r); chk('pedestres: nenhum erro', !r.erros.length && !g.sujeira.length, [r.erros, g.sujeira]); await g.fechar();
};

PARTES.goleiro = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); chk('goleiro: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  await pg.evaluate(regua); await pg.evaluate(porPedido); await pg.evaluate(() => { window.DIST = REGUA.mapa([8, 24, 30, 43], GENTE); }); await pg.evaluate(medidor);
  const r = await pg.evaluate(async () => {
    const ps = V3.quem('ps'), gol = V3.quem('goleiro'), l = [ps, gol], casa = () => l.map(p => [p.x, p.z, p.ry, p.pose === p.casa.pose, !p.em].join(' ')).join(' | '), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), d = V3.cenas.diario, r = {vira: 0, perto: 9, longe: 0, poses: new Set(), cortes: []}, era = casa(); let vendo = false;
    V3.animar(() => { if (!vendo || !d.length || !/pergunta|explica|mostra/.test(d[d.length - 1].texto)) return; const e = Math.hypot(ps.x - gol.x, ps.z - gol.z); r.perto = Math.min(r.perto, e); r.longe = Math.max(r.longe, e); for (const [a, b] of [[ps, gol], [gol, ps]]) { r.vira = Math.max(r.vira, Math.abs(volta(Math.atan2(b.x - a.x, b.z - a.z) - a.ry))); r.poses.add(a.pose); } }, true);
    d.length = 0; vendo = true; TOCAR('conversa').then(ok => { r.foi = ok; }); r.roca = await MEDIR.roca(l, DIST, 45); vendo = false; r.passos = d.filter(q => q.cena === 'conversa').map(q => q.texto); r.voltou = casa() === era; r.poses = r.poses.size;
    for (let n = 1; n <= r.passos.length; n++) { d.length = 0; let fim = null; TOCAR('conversa').then(ok => { fim = ok; }); for (let t = 0; t < 60 && d.filter(q => q.cena === 'conversa').length < n; t += 0.1) await V3.adiantar(0.1, 0.05); await V3.adiantar(0.9, 0.05); V3.cenas.parar('conversa'); await V3.adiantar(1, 0.05); if (casa() !== era || fim !== false) r.cortes.push([n, fim, casa()]); } return r;
  });
  chk('goleiro: a conversa vai até o fim, com todos os passos', r.foi === true && r.passos.length === 5, r); chk('goleiro: ninguém atravessa mesa, gaiola ou poste', inteiro(r.roca, 0.1), r.roca); chk('goleiro: ninguém se encosta', r.roca.gente[0] > 1.4, r.roca.gente);
  chk('goleiro: conversam de frente um para o outro, a um passo e meio, com gestos variados', r.vira < 0.12 && r.perto > 1.9 && r.longe < 3 && r.poses >= 5, [r.vira, r.perto, r.longe, r.poses]); chk('goleiro: no fim, e parada em qualquer passo, os dois estão no posto', r.voltou && !r.cortes.length, [r.voltou, r.cortes]); await pg.context().close();
  // ---------- como no ar: sozinha, de novo e de novo ----------
  pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); const ar = await pg.evaluate(async () => { V3.cena.visible = false; const d = V3.cenas.diario; let n = 0, i = 0; for (let t = 0; t < 130; t++) { await V3.adiantar(1, 0.1); for (; i < d.length; i++) if (d[i].cena === 'conversa' && d[i].n === 1) n++; if (i >= 300) i = d.length = 0; } return {n, ocupado: V3.cenas.ocupado()}; });
  chk('goleiro: a conversa se repete sozinha, sem ocupar a vez das cenas do bip', ar.n >= 3 && ar.n <= 5 && !ar.ocupado, ar); await pg.context().close(); chk('goleiro: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

PARTES.reprocesso = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); await pg.evaluate(regua); await pg.evaluate(porPedido);
  await pg.evaluate(() => { const R = V3.reprocesso[0], x = R.x; R.x = 900; V3.gaiolas.desenhar(R); window.DIST = REGUA.mapa([-22, 49, -39, 46], GENTE); R.x = x; V3.gaiolas.desenhar(R); }); await pg.evaluate(medidor);
  const r = await pg.evaluate(async () => {
    const R = V3.reprocesso[0], era = JSON.stringify([R.x, R.z, R.ry, R.s, R.cx.length]), agora = () => JSON.stringify([R.x, R.z, R.ry, R.s, R.cx.length]), d = V3.cenas.diario, r = {gaiola: [9], salto: 0, menos: 9, mais: 0, cortes: [], sombras: 0, acordou: 0}, W = V3.GAIOLA.w / 2, D = V3.GAIOLA.d / 2, borda = []; let vendo = false, antes = null, mexeu = false, t = 0;
    for (let k = -1; k <= 1.001; k += 0.2) borda.push([k * W, -D], [k * W, D], [-W, k * D], [W, k * D]); const sombra = V3.sombra, acorda = V3.fluidez.acordar; V3.sombra = () => { mexeu = true; sombra(); }; V3.fluidez.acordar = (...a) => { if (vendo) r.acordou++; return acorda.apply(V3.fluidez, a); };
    V3.animar(dt => {                                                 // a cada quadro: a gaiola inteira longe do que está parado, sem salto, e quantas vezes a sombra das paradas se refaz
      if (!vendo) { mexeu = false; antes = null; return; } t += dt; if (mexeu) { r.sombras++; mexeu = false; } r.menos = Math.min(r.menos, R.cx.length); if (antes) r.salto = Math.max(r.salto, Math.hypot(R.x - antes[0], R.z - antes[1])); antes = [R.x, R.z]; const c = Math.cos(R.ry), s = Math.sin(R.ry);
      for (const [a, b] of borda) for (const y of [0.6, 1.6, 2.7]) { const v = DIST(R.x + a * c + b * s, y, R.z - a * s + b * c); if (v < r.gaiola[0]) r.gaiola = [+v.toFixed(2), +t.toFixed(1), +R.x.toFixed(1), +R.z.toFixed(1)]; }
    }, true);
    const quem = () => V3.pessoas.find(p => !p.some && !p.casa && !ja.has(p)), ja = new Set(V3.pessoas.filter(p => !p.some)); d.length = 0; vendo = true; TOCAR('reprocesso', {ensaio: true}).then(ok => { r.foi = ok; }); let p = null; for (let i = 0; i < 40 && !p; i++) { await V3.adiantar(0.1, 0.05); p = quem(); }
    p.nome = 'leva'; r.roca = await MEDIR.roca([p], DIST, 130); vendo = false; r.passos = d.filter(q => q.cena === 'reprocesso').map(q => q.texto); r.voltou = agora() === era; r.foiEmbora = p.some; delete p.nome;
    // de perto ela não se esvazia no ar; e o corpo, com a malha de verdade, não entra nela nem nas outras
    let cheia = 9, visto = 0; V3.animar(dt => { if (visto < 45) cheia = Math.min(cheia, R.cx.length); if (R.x > 4 && R.z < -31.9) visto += dt; V3.naVista = () => visto < 45; }, true); V3.cenas.parar('reprocesso'); r.corpo = await MEDIR.corpo('reprocesso', {p: {g: R}}, 230); r.deperto = [cheia, agora() === era];
    for (const seg of [2.5, 9, 14.5, 17, 24, 33, 46, 55, 66, 80, 96, 101, 108, 115]) { let fim = null; TOCAR('reprocesso', {ensaio: true}).then(ok => { fim = ok; }); await V3.adiantar(seg, 0.1); const q = quem(), onde = [seg, +R.x.toFixed(1), +R.z.toFixed(1), R.cx.length]; V3.cenas.parar('reprocesso'); await V3.adiantar(1, 0.1); if (agora() !== era || fim !== false || quem() || V3.saida.freios.some(f => f({c: {tot: 0}}) !== Infinity)) r.cortes.push([onde, fim, agora(), !!quem()]); } return r;
  });
  chk('reprocesso: a volta inteira acontece, do posto à bancada do Flow e de volta', r.foi === true && r.passos.length === 6 && r.voltou && r.foiEmbora && r.menos === 0, r); chk('reprocesso: a gaiola não encosta em nada, e anda sem salto', r.gaiola[0] >= 0.1 && r.salto < 0.45, [r.gaiola, r.salto]);
  chk('reprocesso: quem leva não atravessa nada nem ninguém', inteiro(r.roca, 0.1) && r.roca.gente[0] > 1.15, r.roca); chk('reprocesso: o corpo não entra na gaiola que leva nem nas outras', r.corpo.fim === true && Object.entries(r.corpo.r).every(([k, v]) => v <= (/^(tronco|cabeça)/.test(k) ? 0.06 : 0.2)), r.corpo);
  chk('reprocesso: com alguém olhando de perto, nenhum volume some no ar', r.deperto[0] === 6 && r.deperto[1], r.deperto); chk('reprocesso: parado em qualquer momento, a gaiola volta ao lugar, cheia, e a rua fica livre', !r.cortes.length, r.cortes);
  chk('reprocesso: a sombra do que está parado só se refaz quando ela sai, chega ou muda de carga, e o galpão segue no ritmo de descanso', r.sombras > 2 && r.sombras <= 24 && r.acordou === 0, [r.sombras, r.acordou]); await pg.context().close();
  // ---------- no painel, e com pouco movimento pedido ----------
  const andou = async o => { pg = await g.pagina(Object.assign({passo: true, tam: {width: 320, height: 180}}, o)); const q = await pg.evaluate(async () => { V3.cena.visible = false; const R = V3.reprocesso[0], x = R.x, z = R.z, saiu = new Set(); let foi = 0; for (let t = 0; t < 60; t++) { await V3.adiantar(1, 0.1); foi = Math.max(foi, Math.hypot(R.x - x, R.z - z)); for (const p of V3.pessoas) if (p.nome && p.casa && Math.hypot(p.x - p.casa.x, p.z - p.casa.z) > 1) saiu.add(p.nome); } return {foi, saiu: [...saiu], ocupado: V3.cenas.ocupado(), erros: V3.erros}; }); await pg.context().close(); return q; };
  const [painel, calmo] = [await andou({busca: Object.assign({painel: 1}, LEVE)}), await andou({calmo: true, busca: LEVE})];
  chk('reprocesso: também anda no mapa do painel, sem ocupar a vez das cenas do bip', painel.foi > 20 && !painel.ocupado && !painel.erros.length, painel); chk('com pouco movimento pedido no aparelho, ninguém sai do lugar', calmo.foi === 0 && !calmo.saiu.length, calmo); chk('reprocesso: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

PARTES.vez = async () => {
  const g = await abrirGalpao(), pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); await pg.evaluate(porPedido); await pg.evaluate(medidor);
  const r = await pg.evaluate(async () => {
    const quais = [], R = V3.reprocesso[0]; for (let i = 0; i < 4; i++) for (const n of [4, 7, 1, 6, 3, 5, 2]) for (const lado of ['B', 'A']) quais.push(lado + n + (i === 3 ? 's' : 'r') + (i === 3 ? n % 2 : (n * 5 + i * 7 + (lado === 'A' ? 3 : 0)) % 18)); MEDIR.encher();
    const parada = new Map(), r = {voltas: 0, maior: 0}; let indo = false, foi = 0; V3.longeDaCamera = () => 100; V3.naVista = () => false;
    V3.animar(dt => { for (const a of V3.saida.lista) if (a.saiu && a.v < 0.03) { const q = (parada.get(a) || 0) + dt; parada.set(a, q); if (q > r.maior) { r.maior = q; r.quem = a.g.rua ? a.g.rua.lado + a.g.rua.n : '?'; } } foi = Math.max(foi, Math.hypot(R.x - V3.reprocesso[1].x, R.z - V3.reprocesso[1].z)); if (!indo) { indo = true; TOCAR('reprocesso').then(ok => { indo = false; if (ok) r.voltas++; }); } }, true);
    r.saidas = await MEDIR.saidas(quais, 6); for (let t = 0; t < 200 && !r.voltas; t++) await V3.adiantar(1, 0.1); r.longe = foi; r.n = quais.length; return r;
  });
  chk('a vez: com seis gaiolas saindo juntas das 14 ruas, ninguém se encosta: nem gaiola, nem gente', Object.values(r.saidas.menor).every(m => m[0] >= 0) && r.saidas.salto < 0.2, r); chk('a vez: todas as saídas chegam, e o reprocesso faz a volta dele', r.saidas.chegou === r.n - r.saidas.recusou.length && r.saidas.recusou.length <= 2 && !r.saidas.presas.length && r.saidas.indo === 0 && r.voltas >= 1 && r.longe > 60, r);
  chk('a vez: nenhuma saída fica muito tempo esperando', r.maior < 22, [r.maior, r.quem]); chk('a vez: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

PARTES.areas = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); await pg.evaluate(regua); await pg.evaluate(porPedido);
  await pg.evaluate(() => { window.MAPAS = {'area-big': [-48.5, -24, -10, 1], tintas: [-48.5, -25, 14, 24], 'lider-b': [-40, -20, -4, 8], 'lider-topo': [-14, 8, -39, -26]}; for (const k in MAPAS) MAPAS[k] = REGUA.mapa(MAPAS[k], GENTE); }); await pg.evaluate(medidor);
  const r = await pg.evaluate(async () => {
    const r = {}; for (const [cena, quem] of [['area-big', ['area-big']], ['tintas', ['tintas']], ['lideres', ['lider-b', 'lider-topo']]]) for (let vez = 0; vez < 3; vez++) {
      const l = quem.map(n => V3.quem(n)), casa = () => l.map(p => [p.x, p.z, p.ry, p.pose === p.casa.pose, !p.em].join(' ')).join(' | '), era = casa(); let foi = null; const longe = Object.fromEntries(quem.map(n => [n, 0])), ver = quem.map(n => MAPAS[n]); V3.animar(() => { for (const p of l) longe[p.nome] = Math.max(longe[p.nome], Math.hypot(p.x - p.casa.x, p.z - p.casa.z)); });
      TOCAR(cena).then(ok => { foi = ok; }); const o = await MEDIR.roca(l, (x, y, z) => Math.min(...ver.map(f => f(x, y, z))), 42); r[cena + vez] = {foi, voltou: casa() === era, longe, o};
      foi = null; TOCAR(cena).then(ok => { foi = ok; }); await V3.adiantar(6 + vez * 5, 0.1); V3.cenas.parar(cena); await V3.adiantar(1, 0.1); r[cena + vez].cortada = foi === false && casa() === era;
    } return r;
  });
  for (const [nome, folga] of [['area-big', 0.3], ['tintas', 0.7], ['lideres', 0.2]]) { const l = [0, 1, 2].map(k => r[nome + k]); chk(`${nome}: a volta sai do lugar, termina e devolve cada um ao posto, também parada no meio`, l.every(q => q.foi === true && q.voltou && q.cortada && Object.values(q.longe).every(d => d > 3)), l); chk(`${nome}: ninguém atravessa mesa, palete ou volume, nem encosta em gente`, l.every(q => inteiro(q.o, folga) && q.o.gente[0] > 1.3), l.map(q => q.o)); }
  await pg.context().close();
  pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); const ar = await pg.evaluate(async () => { V3.cena.visible = false; const d = V3.cenas.diario, n = {}; let i = 0; for (let t = 0; t < 130; t++) { await V3.adiantar(1, 0.1); for (; i < d.length; i++) if (d[i].n === 1) n[d[i].cena] = (n[d[i].cena] || 0) + 1; if (i >= 300) i = d.length = 0; } return n; });
  chk('areas: as voltas se repetem sozinhas', ['area-big', 'tintas', 'lideres'].every(k => ar[k] >= 3 && ar[k] <= 9), ar);
  // ---------- o sorteio parado num número só: nenhuma volta sem fim pode ficar sorteando até dar certo, porque a página inteira pararia com ela ----------
  const presa = await pg.evaluate(async () => { const sempre = [...V3.cenas.lista].filter(([, d]) => d.sempre && d.pronta).map(([nome]) => nome), presa = []; for (const v of [0, 0.5, 0.999]) { let n = 0; Math.random = () => { if (++n > 4000) { presa.push([v, (V3.cenas.diario[V3.cenas.diario.length - 1] || {}).texto]); throw new Error('sorteio sem fim'); } return v; }; sempre.forEach(nome => V3.cenas.parar(nome)); for (let t = 0; t < 60; t++) { n = 0; await V3.adiantar(1, 0.1); } } return {presa, voltas: sempre.length}; });
  chk('areas: com qualquer sorteio, nenhuma volta prende a página', !presa.presa.length && presa.voltas >= 6, presa); await pg.context().close(); chk('areas: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

PARTES.parada = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); await pg.evaluate(regua); await pg.evaluate(porPedido); await pg.evaluate(medidor);
  await pg.evaluate(() => {
    window.DIST = REGUA.mapa([5, 24, -40, -26], m => GENTE(m) || m.name === 'volumes'); const E = V3.esteiraCentral, l = ['bancada-1', 'bancada-2', 'flow-1', 'flow-2'].map(n => V3.quem(n)), v = [...E.mesa, V3.quem('flow-1').caixa, V3.quem('flow-2').caixa], malhas = []; let luz = null; V3.cena.traverse(m => { if (m.name === 'volumes') malhas.push(m); if (m.name === 'sinaleiro') luz = m; });
    // os volumes da esteira e da mesa: algum está dentro de outro?
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(); window.JUNTOS = {pior: 0, vistos: 0}; window.VER = false; V3.animar(() => {
      if (!VER) return; const c = []; for (const m of malhas) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); M.decompose(P, Q, S); if (S.x > 0.05) c.push([P.x, P.y, P.z, S.x / 2, S.y / 2, S.z / 2]); } JUNTOS.vistos = Math.max(JUNTOS.vistos, c.length);
      for (let i = 0; i < c.length; i++) for (let k = i + 1; k < c.length; k++) JUNTOS.pior = Math.max(JUNTOS.pior, Math.min(...[0, 1, 2].map(e => c[i][e + 3] + c[k][e + 3] - Math.abs(c[i][e] - c[k][e]))));
    }, false, true);
    window.QUATRO = l; window.COMO = () => ({parado: V3.recebimento.parado, ritmo: E.ritmo, verde: luz.instanceColor.getY(0) > luz.instanceColor.getX(1), gente: l.map(p => [p.x, p.z, p.ry, p.pose === p.casa.pose, !p.em, !!p.presa.D, !!p.presa.E].join(' ')).join(' | '), volumes: v.map(p => [p.x, p.y, p.z, p.k, p.de, p.d].join(' ')).join(' | ')});
  });
  const r = await pg.evaluate(async () => {
    const d = V3.cenas.diario, r = {cortes: []}, igual = () => JSON.stringify(COMO()) === era; await V3.adiantar(0.5, 0.05); const era = JSON.stringify(COMO()); VER = true; await V3.adiantar(20, 0.1); r.andando = Object.assign({}, JUNTOS);
    d.length = 0; TOCAR('parada').then(ok => { r.foi = ok; }); r.vai = await MEDIR.roca(QUATRO, DIST, 16); r.passos = d.map(q => q.texto); r.parada = COMO(); r.gestos = QUATRO.filter(p => p.pose !== p.casa.pose).length; r.mesa = V3.esteiraCentral.mesa.every(v => v.z > -31);
    V3.recebimento.voltar(); r.volta = await MEDIR.roca(QUATRO, DIST, 6); r.voltou = igual() || COMO(); r.parando = Object.assign({}, JUNTOS);
    for (const seg of [0.4, 1.4, 2.6, 3.4, 4.6, 6.6]) { let fim = null; TOCAR('parada').then(ok => { fim = ok; }); await V3.adiantar(seg, 0.05); V3.cenas.parar('parada'); await V3.adiantar(1, 0.05); if (!igual() || fim !== false) r.cortes.push([seg, fim, COMO()]); }
    V3.cena.visible = false; TOCAR('parada'); await V3.adiantar(12, 0.1); V3.cenas.parar(); await V3.adiantar(1, 0.1); r.tudo = igual(); TOCAR('parada'); await V3.adiantar(100, 0.1); r.aindaParado = V3.recebimento.parado; await V3.adiantar(45, 0.1); r.sozinho = igual(); return r;
  });
  chk('parada: vai até o fim, na ordem, e o recebimento fica parado, com a luz vermelha', r.foi === true && r.passos.length === 4 && r.parada.parado && r.parada.ritmo === 0 && !r.parada.verde && r.mesa, r); chk('parada: cada um dos quatro descansa do seu jeito', r.gestos === 4, r.gestos);
  chk('parada: ninguém atravessa mesa, bancada, gaiola ou palete, nem encosta em gente', inteiro(r.vai, 0.1) && inteiro(r.volta, 0.1) && r.vai.gente[0] > 1.4 && r.volta.gente[0] > 1.4, [r.vai, r.volta]);
  chk('parada: o recebimento volta com tudo e todos no lugar', r.voltou === true && r.tudo && r.sozinho && r.aindaParado, r); chk('parada: interrompida em qualquer hora, devolve tudo', !r.cortes.length, r.cortes);
  chk('esteira: nenhum volume entra em outro, nem andando, nem parando, nem voltando', r.andando.vistos > 20 && r.andando.pior < 0.05 && r.parando.pior < 0.05, [r.andando, r.parando]); await pg.context().close();

  // ---------- pelos botões: o stage terminou, Fechar, o recebimento para, o mapa, a saída, e ele volta ----------
  pg = await g.pagina({passo: true, tam: {width: 480, height: 270}, busca: Object.assign({vista: 'geral'}, LEVE)}); const b = await pg.evaluate(async () => {
    const r = {}, clica = async (id, seg) => { document.querySelector(id).click(); await V3.adiantar(seg, 1 / 15); }, C = V3.cenas, foto = () => [V3.recebimento.parado, V3.esteiraCentral.ritmo, V3.vistas.atual().tipo, document.body.classList.contains('comtela'), ...['stage', 'parada', 'saida'].filter(n => C.tocando(n))].join(' '), ate = async (f, seg) => { for (let t = 0; t < seg && !f(); t += 0.5) { await V3.adiantar(0.5, 1 / 15); await new Promise(ok => setTimeout(ok, 0)); } }, acabou = n => () => C.tocando(n) && !C.ocupado(n);
    V3.cena.visible = false; await V3.adiantar(1, 0.1); await clica('#bStage', 3); await clica('#bFechar', 1.5); r.noMeio = foto(); await clica('#bStage', 1); await ate(acabou('stage'), 60); await clica('#bFechar', 1); r.fechou = foto(); await ate(() => !C.tocando('parada'), 30); await V3.adiantar(1.5, 1 / 15); r.parou = foto();
    await clica('#bSaida', 2); r.saindo = foto(); await ate(acabou('saida'), 120); await clica('#bFechar', 5); r.voltou = foto(); await clica('#bStage', 1); await ate(acabou('stage'), 60); await clica('#bFechar', 5); await clica('#bFechar', 1.5); r.pulou = foto(); return r;
  });
  chk('parada: fechar o stage terminado faz o recebimento parar, e a saída o traz de volta; fechar no meio, não', b.noMeio === 'false 1 geral false' && b.fechou === 'true 1 cena true parada' && b.parou === 'true 0 geral false' && b.saindo === 'true 0 cena true saida' && b.voltou === 'false 1 geral false' && b.pulou === 'false 1 geral false', b); await pg.context().close();
  // ---------- no painel, só o que é de verdade: a planilha não avisa quando o recebimento para ----------
  pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: Object.assign({painel: ''}, LEVE)}); const pn = await pg.evaluate(() => { let luz = 0; V3.cena.traverse(m => { if (m.name === 'sinaleiro') luz++; }); return {luz, cena: V3.cenas.tocar('parada'), parado: V3.recebimento.parado}; });
  chk('parada: no painel ela não toca, e não há sinaleiro', pn.luz === 0 && pn.cena === null && !pn.parado, pn); await pg.context().close(); chk('parada: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

PARTES.palete = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); await pg.evaluate(regua); await pg.evaluate(porPedido);
  const olho = () => {                                                // o que anda com quem recebe: a transpaleteira, o cabo e as duas cargas; e as caixas de cada um, para medir o corpo contra elas
    const jogo = V3.cena.getObjectByName('transpaleteira'), [corpo, cabo] = jogo.children, paletes = V3.cena.getObjectByName('carga:palete'), caixas = V3.cena.getObjectByName('carga:caixa'), M = new THREE.Matrix4(), v = new THREE.Vector3(), n = caixas.count / 2;
    window.SOLTAS = m => GENTE(m) || m.name.startsWith('carga:') || m.parent === jogo || m.name === 'volumes'; window.CARGA = i => { paletes.getMatrixAt(i, M); const e = M.elements; let cheias = 0; const m = new THREE.Matrix4(); for (let j = 0; j < n; j++) { caixas.getMatrixAt(i * n + j, m); if (Math.abs(m.determinant()) > 0.01) cheias++; } return {tem: Math.hypot(e[0], e[2]) > 0.99, x: e[12], y: e[13], z: e[14], ry: Math.atan2(-e[2], e[0]), cheias, m: M.clone()}; };
    window.JOGO = {corpo, cabo, paletes, caixas, n}; const p = V3.quem('recebimento'); window.COMO = () => JSON.stringify([[p.x, p.z, p.ry, p.some, p.pose === p.casa.pose, !!p.em, !!p.presa.D, !!p.presa.E, p.forca], [...corpo.matrix.elements, ...cabo.matrix.elements, ...paletes.instanceMatrix.array, ...caixas.instanceMatrix.array].map(x => +x.toFixed(3))]);
    /** Cada caixa em volta de quem puxa: {inversa, x0, x1, y0, y1, z0, z1}. */
    window.EM_VOLTA = () => { const l = [], poe = (m, ...c) => l.push([m.clone().invert(), c]); poe(corpo.matrix, -0.15, 0.19, 0.22, 0.62, -0.62, 0.62); poe(corpo.matrix, -0.41, -0.03, 0, 0.38, -0.26, 0.26); poe(corpo.matrix, 0.1, 2.9, 0, 0.26, 0.24, 0.6); poe(corpo.matrix, 0.1, 2.9, 0, 0.26, -0.6, -0.24); for (const i of [0, 1]) { const q = CARGA(i); if (q.tem) poe(q.m, -1.23, 1.23, 0, 0.375, -1.02, 1.02); } for (let j = 0; j < 2 * n; j++) { caixas.getMatrixAt(j, M); if (Math.abs(M.determinant()) > 0.01) { const e = M.elements, t = [0, 4, 8].map(k => Math.hypot(e[k], e[k + 1], e[k + 2]) / 2); poe(M.clone().scale(v.set(0.5 / t[0], 0.5 / t[1], 0.5 / t[2])), -t[0], t[0], -t[1], t[1], -t[2], t[2]); } } return l; };
    window.ATE = (l, x, y, z) => { let m = 9; for (const [i, c] of l) { v.set(x, y, z).applyMatrix4(i); const a = Math.max(c[0] - v.x, v.x - c[1]), b = Math.max(c[2] - v.y, v.y - c[3]), d = Math.max(c[4] - v.z, v.z - c[5]), f = Math.max(a, b, d); m = Math.min(m, f <= 0 ? f : Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0))); } return m; };
  };
  await pg.evaluate(olho); await pg.evaluate(() => { window.DIST = REGUA.mapa([17, 57, -40, -28], SOLTAS); }); await pg.evaluate(medidor);
  const r = await pg.evaluate(async () => {
    const p = V3.quem('recebimento'), d = V3.cenas.diario, C = V3.CASA, r = {folga: {carga: [9], garfo: [9], cabo: [9]}, mao: [0], salto: [0], deita: [90, 0], cortes: []}, v = new THREE.Vector3(), u = new THREE.Vector3(), era = COMO(); let t = 0, antes = null, volta = null, quando = -1, vendo = true;
    const anota = (k, x, y, z) => { if (x > C.X1 + 3) return; const e = DIST(x, y, z); if (e < r.folga[k][0]) r.folga[k] = [+e.toFixed(2), +t.toFixed(1), +x.toFixed(1), +y.toFixed(1), +z.toFixed(1)]; };
    V3.animar(dt => {
      if (!vendo) return; t += dt; const {corpo, cabo} = JOGO; for (const [x, z] of [[-0.41, 0], [-0.1, 0.62], [-0.1, -0.62], [1.5, 0.6], [1.5, -0.6], [2.9, 0.6], [2.9, -0.6]]) { v.set(x, 0.4, z).applyMatrix4(corpo.matrix); anota('garfo', v.x, 0.4, v.z); } for (const e of [0.4, 0.7, 1]) { v.set(-0.9 * e, 1.82 * e, 0).applyMatrix4(cabo.matrix); anota('cabo', v.x, v.y, v.z); }
      for (const i of [0, 1]) { const q = CARGA(i); if (q.tem) for (const y of [0.4, 1.4]) for (let a = -1; a <= 1; a += 0.25) for (const [x, z] of [[a * 1.23, 1.02], [a * 1.23, -1.02], [1.23, a * 1.02], [-1.23, a * 1.02]]) { v.set(x, 0, z).applyMatrix4(q.m); anota('carga', v.x, y, v.z); } }
      if (p.presa.D && p.presa.D.k >= 1 && !p.some) { const e = V3.palma(p, 'D', v).distanceTo(u.set(-0.9, 1.82, 0).applyMatrix4(cabo.matrix)); if (e > r.mao[0]) r.mao = [+e.toFixed(3), +t.toFixed(1)]; const g = Math.acos(Math.min(1, u.set(-0.9, 1.82, 0).transformDirection(cabo.matrix).y)) * 180 / Math.PI; r.deita = [Math.min(r.deita[0], g), Math.max(r.deita[1], g)]; }
      const e = corpo.matrix.elements; if (antes && e[12] < C.X1 + 3 && antes[0] < C.X1 + 3) { const s = Math.hypot(e[12] - antes[0], e[14] - antes[1]) / dt; if (s > r.salto[0]) r.salto = [+s.toFixed(2), +t.toFixed(1)]; } antes = [e[12], e[14]];
    }, true);
    d.length = 0; TOCAR('recebimento', {ensaio: true}).then(ok => { r.foi = ok; r.voltou = COMO() === era; }); let fila = null, dentro = 0, fora = false; V3.animar(() => { if (!vendo) return; if (p.some) fora = true; else if (fora && p.x < C.X1 && !dentro) dentro = [+p.z.toFixed(2), CARGA(1).tem, CARGA(1).cheias]; const s = d.length && d[d.length - 1].texto; if (/volta com/.test(s) && !fila) { const q = CARGA(0); fila = [q.x, q.z, q.ry, q.y]; } }, true);
    r.roca = await MEDIR.roca([p], (x, y, z) => { if (quando !== V3.agora()) { quando = V3.agora(); volta = EM_VOLTA(); } return Math.min(x < 52 ? DIST(x, y, z) : 9, ATE(volta, x, y, z)); }, 66, 1 / 20); vendo = false; r.fila = fila; r.dentro = dentro; r.passos = d.filter(q => q.cena === 'recebimento').map(q => q.texto);
    V3.cena.visible = false; for (const seg of [1.5, 6, 10, 15, 18, 21, 23.5, 27, 31, 34, 38, 42, 47, 50]) { let fim = null; TOCAR('recebimento', {ensaio: true}).then(ok => { fim = ok; }); await V3.adiantar(seg, 0.1); const onde = [seg, +p.x.toFixed(1), +p.z.toFixed(1), p.some]; V3.cenas.parar('recebimento'); await V3.adiantar(1, 0.05); if (COMO() !== era || fim !== false) { const a = JSON.parse(era), b = JSON.parse(COMO()); r.cortes.push([onde, fim, a[0], b[0], a[1].map((x, i) => [i, x, b[1][i]]).filter(q => q[1] !== q[2]).slice(0, 6)]); } } return r;
  });
  chk('palete: a volta inteira acontece, e no fim tudo está como na primeira cena', r.foi === true && r.voltou === true && r.passos.length === 5, r); chk('palete: ele entra pela passagem do Recebimento, cheio', r.dentro && r.dentro[0] > -35 && r.dentro[0] < -30.2 && r.dentro[1] && r.dentro[2] >= 4, r.dentro);
  chk('palete: a carga, os garfos e o cabo não encostam em nada, e andam sem salto', Object.values(r.folga).every(f => f[0] >= 0.5) && r.salto[0] < 3.2, [r.folga, r.salto]); chk('palete: a mão fica no cabo, que deita como quem puxa', r.mao[0] < 0.3 && r.deita[0] > 5 && r.deita[1] < 50, [r.mao, r.deita]);
  chk('palete: para alinhado na fila, com o palete no chão', r.fila && Math.abs(r.fila[2]) < 0.06 && r.fila[3] < 0.01, r.fila); chk('palete: quem puxa não atravessa nada: nem o palete, nem a transpaleteira, nem gente', inteiro(r.roca, 0.1) && r.roca.gente[0] > 3, r.roca); chk('palete: parado em qualquer momento, tudo volta ao lugar', !r.cortes.length, r.cortes); await pg.context().close();
  // ---------- como no ar: de longe, um palete depois do outro; de perto, nada some; e com o recebimento parado, ninguém traz mais ----------
  pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); const [ar, perto] = await Promise.all([pg, await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE})].map(async (pg, k) => { await pg.evaluate(() => { window.GENTE = () => false; }); await pg.evaluate(olho); return pg.evaluate(async k => {
    V3.cena.visible = false; V3.naVista = () => !!k; V3.longeDaCamera = () => (k ? 10 : 200); const p = V3.quem('recebimento'), r = {entrou: 0, parado: 0, sumiu: 0}, cheias = [0, 1].map(i => CARGA(i).cheias); let era = p.some; const vai = async seg => { for (let t = 0; t < seg; t += 0.5) { await V3.adiantar(0.5, 0.1); if (era && !p.some) r.entrou++; era = p.some; r.sumiu = Math.max(r.sumiu, ...[0, 1].map(i => cheias[i] - CARGA(i).cheias)); } };
    await vai(k ? 60 : 125); r.x = p.x; if (!k) { const n = r.entrou; V3.recebimento.parar(true); await vai(60); r.parado = r.entrou - n; r.ocupado = V3.cenas.ocupado(); } r.saiu = d(); function d() { return V3.cenas.diario.some(q => q.cena === 'recebimento' && /volta com/.test(q.texto)); } return r;
  }, k); }));
  chk('palete: de longe, chega um depois do outro, sem ocupar a vez das cenas do bip', ar.entrou >= 2 && ar.entrou <= 3 && ar.sumiu > 3 && !ar.ocupado, ar); chk('palete: com o recebimento parado, no máximo termina o que estava fazendo', ar.parado <= 1, ar); chk('palete: com alguém olhando de perto, nenhum volume some no ar, e quem recebe segue conferindo', perto.sumiu === 0 && perto.entrou === 0 && !perto.saiu && perto.x > 38, perto);
  chk('palete: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

PARTES.etiqueta = async () => {
  const g = await abrirGalpao(); let pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca: LEVE}); chk('etiqueta: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg)); await pg.evaluate(regua); await pg.evaluate(porPedido);
  await pg.evaluate(() => { window.VOLUME = V3.cena.getObjectByName('volume-ps'); window.DIST = REGUA.mapa([-23.6, -16.4, -37.7, -32.9], m => GENTE(m) || m === VOLUME || m.parent === VOLUME, 0.05, 4); }); await pg.evaluate(medidor);
  const r = await pg.evaluate(async () => {
    const p = V3.quem('area-ps'), d = V3.cenas.diario, como = () => [p.x, p.z, p.ry, p.pose === p.casa.pose, !p.em, VOLUME.visible, !!p.presa.D, !!p.presa.E, Object.keys(p.mao).join()].join(' '), era = como(), r = {mao: {D: [0], E: [0]}, foge: {D: [0], E: [0]}, salto: [0], cortes: []}, v = new THREE.Vector3(), antes = {}; let t = 0, vendo = true;
    V3.animar(dt => {
      if (!vendo) return; t += dt; const e = VOLUME.matrix.elements; if (VOLUME.visible && antes.v) { const s = v.set(e[12], e[13], e[14]).distanceTo(antes.v) / dt; if (s > r.salto[0]) r.salto = [+s.toFixed(1), +t.toFixed(1)]; } antes.v = VOLUME.visible ? new THREE.Vector3(e[12], e[13], e[14]) : null;
      for (const m of ['D', 'E']) { const h = p.presa[m]; V3.palma(p, m, v); if (h && h.k >= 1 && h.kv > 0) { const c = h.coisa, q = h.pega.p, a = Math.cos(c.ry), b = Math.sin(c.ry), s = Math.hypot(v.x - c.x - q[0] * a - q[2] * b, v.y - c.y - q[1], v.z - c.z + q[0] * b - q[2] * a); if (s > r.mao[m][0]) r.mao[m] = [+s.toFixed(3), +t.toFixed(1)]; } v.x -= p.x; v.z -= p.z; if (antes[m]) { const s = v.distanceTo(antes[m]) / dt; if (s > r.foge[m][0]) r.foge[m] = [+s.toFixed(1), +t.toFixed(1)]; } antes[m] = v.clone(); }
    }, true);
    d.length = 0; TOCAR('area-ps').then(ok => { r.foi = ok; r.voltou = como() === era; }); r.roca = await MEDIR.roca([p], DIST, 25, 1 / 15); vendo = false; r.passos = d.filter(q => q.cena === 'area-ps').map(q => q.texto);
    for (let seg = 0.6; seg < 17; seg += 1.3) { let fim = null; TOCAR('area-ps').then(ok => { fim = ok; }); await V3.adiantar(seg, 0.05); V3.cenas.parar('area-ps'); await V3.adiantar(1, 0.05); if (como() !== era || fim !== false) r.cortes.push([+seg.toFixed(1), fim, como()]); } return r;
  });
  chk('etiqueta: a volta inteira acontece, até a impressora e de volta, e a pessoa termina na pose dela', r.foi === true && r.voltou === true && r.passos.length === 5, r); chk('etiqueta: o corpo não encosta na mesa, na caixa nem na gaiola', inteiro(r.roca, 0.04), r.roca); chk('etiqueta: as duas mãos ficam no volume, e ele anda sem salto', r.mao.D[0] < 0.13 && r.mao.E[0] < 0.13 && r.salto[0] < 4.6, [r.mao, r.salto]);
  chk('etiqueta: nenhuma mão dá salto, nem ao trocar de ponto, nem ao soltar', r.foge.D[0] < 9 && r.foge.E[0] < 9, r.foge); chk('etiqueta: parada em qualquer momento, tudo volta ao lugar', !r.cortes.length, r.cortes); await pg.context().close();
  // ---------- como no ar, no galpão e no painel; e o volume que já veio com etiqueta só é conferido ----------
  const [ar, painel] = await Promise.all([LEVE, Object.assign({painel: 1}, LEVE)].map(async busca => { const pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca}); return pg.evaluate(async () => { V3.cena.visible = false; const d = V3.cenas.diario, n = {}, r = Math.random; let i = 0; const vai = async seg => { for (let t = 0; t < seg; t++) { await V3.adiantar(1, 0.1); for (; i < d.length; i++) n[d[i].cena + d[i].n] = (n[d[i].cena + d[i].n] || 0) + 1; if (i >= 300) i = d.length = 0; } }; await vai(70); const com = {...n}; Math.random = () => 0.9; await vai(30); for (const k in n) delete n[k]; await vai(40); Math.random = r; return {com, sem: n, ocupado: V3.cenas.ocupado(), erros: V3.erros}; }); }));
  for (const [onde, q] of [['galpão', ar], ['painel', painel]]) chk(`etiqueta: no ${onde}, ela se repete sozinha, o palete também anda, e nada ocupa a vez das cenas do bip`, q.com['area-ps1'] >= 2 && q.com.recebimento1 === 1 && q.com.recebimento2 >= 1 && q.sem['area-ps1'] >= 2 && q.sem['area-ps3'] >= 2 && !q.sem['area-ps4'] && !q.ocupado && !q.erros.length, q);
  chk('etiqueta: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

// ============================ horas e horas ============================
PARTES.horas = async () => {
  const g = await abrirGalpao(), PARADO = 120, limite = n => (n === 'reprocesso' ? 300 : 60);      // o reprocesso espera a gaiola encher de novo; as outras nunca ficam um minuto sem dar um passo
  await Promise.all([['no galpão', LEVE], ['no painel, com outro sorteio', Object.assign({painel: 1}, LEVE)]].map(async ([onde, busca], k) => {
    const pg = await g.pagina({passo: true, tam: {width: 320, height: 180}, busca}), r = await pg.evaluate(async k => {
      V3.cena.visible = false; let s = 90 + k; if (k) Math.random = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
      const d = V3.cenas.diario, poe = d.push.bind(d), sempre = [...V3.cenas.lista].filter(([n, q]) => q.pronta && q.sempre && n !== 'pedestres').map(([n]) => n), r = {maior: {}, vezes: {}, parado: [0], gente: 0}, foi = {}, imovel = new Map(); let seg = 0;
      const vao = n => { r.maior[n] = Math.max(r.maior[n] || 0, seg - (foi[n] || 0)); }; d.push = q => { vao(q.cena); foi[q.cena] = seg; if (q.n === 1) r.vezes[q.cena] = (r.vezes[q.cena] || 0) + 1; return poe(q); };
      for (; seg < 10800; seg++) {
        await V3.adiantar(1, 0.1); r.gente = Math.max(r.gente, V3.pessoas.length);
        for (const p of V3.pessoas) if (!p.casa) { const q = imovel.get(p) || {}, n = !p.some && Math.hypot(p.x - q.x, p.z - q.z) < 0.02 ? q.n + 1 : 0; imovel.set(p, {x: p.x, z: p.z, n}); if (n > r.parado[0]) r.parado = [n, +p.x.toFixed(1), +p.z.toFixed(1), seg]; }
      }
      sempre.forEach(vao); return Object.assign(r, {sempre, erros: V3.erros});
    }, k);
    const travou = r.sempre.filter(n => !(r.maior[n] < limite(n))); chk(`horas: em três horas ${onde}, nenhuma cena para`, r.sempre.length >= 7 && !travou.length && r.vezes.reprocesso >= 30 && !r.erros.length, [travou, r]); chk(`horas: ${onde}, ninguém que está de passagem fica preso esperando a vez`, r.parado[0] < PARADO && r.gente <= 20, [r.parado, r.gente]); await pg.context().close();
  }));
  chk('horas: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

(async () => {
  for (const p of Object.keys(PARTES)) if (!so.length || so.includes(p)) await PARTES[p]();
  console.log(falhas ? `entorno: FALHAS: ${falhas}` : 'entorno: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('entorno: parou:', e); process.exit(1); });
