// Galpão 4D do volumoso · CENA: a chegada dos veículos. Um por vez, sem fim: um caminhão, depois um carro, depois um furgão. Cada um sai do escuro
// lá de fora, entra pela ENTRADA DE VEÍCULOS, dobra à direita de quem dirige (a esquerda da imagem, como a seta pintada no chão), segue para a
// expedição e some na passagem ao lado do portão.
// Quem segue o caminho são as rodas da frente; as de trás vão atrás delas, como num veículo de verdade. Por isso o caminhão abre a curva antes de
// dobrar. A conta inteira (lugar, giro, velocidade) é feita uma vez, na partida: ver planejar(). O caminho de cada um foi procurado com as peças
// de verdade em volta: nada encosta em poste, parede, baliza ou defensa, nem o espelho. Mudou um caminho? O teste do galpão mede a folga de novo.
'use strict';
V3.modulo('cena-veiculos', V3 => {
  const {CASA, mtx, torno, fraco} = V3, PI = Math.PI, LONGE = CASA.Z0 - 25, FIM = CASA.X0 - 14, PASSO = 0.25, limite = (v, a, b) => Math.max(a, Math.min(b, v)), macio = (a, b, x) => { const t = limite((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const some = o => V3.queSome(V3.mat('#ffffff', Object.assign({vertexColors: true}, o)), CASA.Z0 - 6), lataria = some({roughness: 0.28, envMapIntensity: 0.9}), vidro = some({roughness: 0.12, metalness: 0.2, envMapIntensity: 1.3}), borracha = some({roughness: 0.55});
  // Medidas do modelo, em unidades de 40 cm, a partir do meio do eixo de trás, com a frente para +z; k: o tamanho dele no galpão (1 = o do modelo).
  // tras e frente: até onde vai o corpo; eixo: de um eixo ao outro; roda: o raio; bitola: do meio até cada roda. farol, freio e seta: onde fica cada luz.
  // vel e curva: a velocidade na reta e na curva. vai: por onde passam as rodas da frente (o x lá fora, o x no portão, o z em que ele já está de frente
  // para o portão; o z, o x e o z da curva; e quanto cada canto é aberto).
  // cores: na ordem das peças do modelo (js/modelos.js); a primeira é a da lataria, e tons traz as das próximas voltas.
  const TIPOS = [
    {nome: 'caminhão', modelo: 'caminhao', k: 0.92, larg: 5.04, alt: 6.45, tras: 4.2, frente: 8.4, eixo: 6.4, roda: 0.985, bitola: 2.16, vel: 5.6, curva: 2.9, vai: [-36.28, -37.43, -42.2, -36.94, -42.14, -35.45, 6.13],
      farol: [2, 2.42, 8.45], freio: [2.05, 1.42, -4.3], seta: [2.5, 2.45, 7.7], cores: ['#eef0f3', '#0a121c', '#1c1f26', '#d4d8de', '#e8eef6', '#ff9414', '#8d939d', '#3a3f49']},
    {nome: 'carro', modelo: 'carro', k: 1, larg: 4.35, alt: 3.7, tras: 2, frente: 8.4, eixo: 6.4, roda: 0.75, bitola: 1.88, vel: 7.4, curva: 3.7, vai: [-36.28, -37.15, -41.22, -37.47, -41.19, -34.99, 5.23],
      farol: [1.6, 1.78, 8.1], freio: [1.82, 2.08, -1.86], seta: [2.05, 1.75, 7.5], cores: ['#838b97', '#0a121c', '#1c1f26', '#d4d8de', '#e8eef6', '#ff9414', '#8d939d', '#23262d', '#a80f18', '#f0f2f5'], tons: ['#838b97', '#22395c', '#641a20', '#343941']},
    {nome: 'furgão', modelo: 'furgao', k: 1, larg: 4.15, alt: 4.75, tras: 2.2, frente: 8.8, eixo: 6.8, roda: 0.75, bitola: 1.8, vel: 6.6, curva: 3.4, vai: [-36.23, -37.14, -43.18, -37.21, -41.17, -34.97, 5.61],
      farol: [1.52, 1.86, 8.5], freio: [1.94, 2.1, -2.24], seta: [1.98, 1.84, 7.9], cores: ['#eef0f2', '#0a121c', '#23262d', '#d4d8de', '#e8eef6', '#ff9414', '#8d939d', '#23262d', '#a80f18', '#f6f7f9']},
  ];

  // ===================== as peças =====================
  /** O caminhão: a cabine pronta e, atrás dela, o baú de alumínio com as faixas refletivas, o chassi, os para-lamas, o tanque e as portas de trás. */
  const caminhao = (t, cabine) => V3.avulsa(lataria, b => {
    const ate = t.frente - 4.75, L = ate + t.tras, z = (ate - t.tras) / 2, y0 = 1.6, H = t.alt - y0, y = y0 + H / 2, W = t.larg - 0.04, fim = -t.tras; b.geo(cabine, '#ffffff', mtx(0, 0, t.frente));
    b.cubo('#f1f3f5', 0, y, z, W, H, L, {b: 0.1, n: 2}); for (const s of [-1, 1]) {
      const lado = s * W / 2, faixas = 9, vincos = 7; for (const v of [y0 + 0.1, t.alt - 0.08]) b.cubo('#c2c7cf', lado - s * 0.02, v, z, 0.13, 0.24, L + 0.05, {b: 0.04}); for (const v of [fim + 0.06, ate - 0.06]) b.cubo('#c2c7cf', lado - s * 0.05, y, v, 0.18, H, 0.18, {b: 0.06});
      for (let i = 1; i < vincos; i++) b.cubo('#e3e6eb', lado + s * 0.004, y, fim + i * L / vincos, 0.035, H - 0.5, 0.09, {b: 0.015}); for (let i = 0; i < faixas; i++) b.cubo(i % 2 ? '#f4f5f7' : '#c4161f', lado + s * 0.03, y0 + 0.38, fim + (i + 0.5) * L / faixas, 0.03, 0.2, L / faixas - 0.06, {b: 0.01});
      b.cubo('#22262e', s * 0.95, 1.1, (fim + 6.3) / 2, 0.24, 0.5, 6.1 - fim, {b: 0.05}); b.cubo('#1a1d23', s * (t.bitola - 0.28), 1.5, 0, 1.15, 0.07, 2.4, {b: 0.03}); b.cubo('#1a1d23', s * (t.bitola - 0.1), 0.98, -1.35, 0.95, 1.05, 0.06, {b: 0.025}); b.cil('#aeb4bd', s * 1.75, 0.98, 2.9, 0.46, 1.7, {eixo: 'z', seg: 20, b: 0.08});
      b.cubo('#a80f18', s * 2.05, 1.42, fim + 0.02, 0.62, 0.26, 0.1, {b: 0.03}); for (const v of [y0 + 0.7, y, t.alt - 0.7]) b.cubo('#8d939d', lado - s * 0.24, v, fim - 0.03, 0.34, 0.14, 0.05, {b: 0.02}); b.cil('#9aa0aa', s * 0.42, y, fim - 0.09, 0.045, H - 0.4, {seg: 10}); b.cubo('#5c636e', s * 0.42, y - 0.9, fim - 0.13, 0.34, 0.1, 0.07, {b: 0.025});
    }
    b.cubo('#c2c7cf', 0, t.alt - 0.08, ate + 0.01, W - 0.2, 0.22, 0.1, {b: 0.035}); b.cubo('#9aa0aa', 0, y, fim - 0.012, 0.05, H - 0.2, 0.03, {b: 0.01}); b.cubo('#2a2e36', 0, 1.02, fim + 0.1, W - 0.3, 0.26, 0.2, {b: 0.06}); b.cubo('#f0f2f5', 0, 1.42, fim - 0.02, 0.98, 0.32, 0.04, {b: 0.012}); b.cubo('#f7f8fa', 0, 1.26, t.frente + 0.29, 0.9, 0.29, 0.03, {b: 0.012});
  });
  // as rodas nascem em pé, com o eixo em x e o lado de fora em +x
  const deitar = mtx(0, 0, 0, 0, 1, 1, 1, 0, -PI / 2), pneu = (b, r, m, dentro) => b.geo(torno([[dentro, -m * 0.86], [dentro + 0.03, -m], [r * 0.86, -m], [r * 0.965, -m * 0.84], [r, -m * 0.6], [r, m * 0.6], [r * 0.965, m * 0.84], [r * 0.86, m], [dentro + 0.03, m], [dentro, m * 0.86]], fraco ? 18 : 30), '#1a1c21', deitar);
  const RODAS = {
    leve: V3.geoDe(b => {                                              // aro de liga, com cinco raios duplos
      pneu(b, 0.75, 0.245, 0.47); b.geo(torno([[0.46, 0.02], [0, 0.02]], 20), '#2a2e35', deitar); b.geo(torno([[0.5, 0.225], [0.485, 0.24], [0.45, 0.2], [0.4, 0.13]], fraco ? 18 : 28), '#c9ced6', deitar); b.cil('#c9ced6', 0.13, 0, 0, 0.11, 0.16, {eixo: 'x', seg: 14, b: 0.03});
      for (let i = 0; i < 10; i++) { const a = Math.floor(i / 2) * PI * 0.4 + (i % 2 ? 0.16 : -0.16); b.cubo('#c3c8d1', 0.14, Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.09, 0.38, 0.075, {rx: a, b: 0.02}); } }),
    pesada: V3.geoDe(b => { pneu(b, 0.985, 0.28, 0.53); b.geo(torno([[0.54, 0.25], [0.535, 0.275], [0.52, 0.26], [0.47, 0.14], [0.4, 0], [0.25, 0.02], [0.24, 0.16], [0.18, 0.16], [0.17, 0.05], [0, 0.05]], fraco ? 16 : 26), '#b9bfc8', deitar);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.cil('#8b919b', 0.16, Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.032, 0.07, {eixo: 'x', seg: 6}); } }),
  };
  // as luzes: seis pontos que brilham (dois faróis, dois freios, a seta da frente e a de trás) e a claridade dos faróis no chão
  const BRILHO = V3.tela(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); for (const [a, f] of [[0, 1], [0.16, 0.72], [0.42, 0.2], [1, 0]]) q.addColorStop(a, `rgba(255,255,255,${f})`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const soma = {vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}, luzes = new THREE.PointsMaterial(Object.assign({size: 5, map: BRILHO}, soma)), LUZ = {farol: [1, 0.93, 0.78], freio: [1, 0.1, 0.06], seta: [1, 0.52, 0.06]};
  const CLARAO = (() => {
    const p = [], c = [], ind = [], N = 10, M = 12; for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { const u = i / N, v = k / M * 2 - 1, f = Math.pow(1 - u, 1.6) * macio(0, 0.14, u + 0.02) * (1 - v * v) ** 2 * (0.75 + 0.25 * Math.cos(v * PI * 1.5) ** 2) * 0.3; p.push(v * (1.9 + u * 2.3), 0.05, u * 8.5); c.push(f, f * 0.95, f * 0.8); if (i < N && k < M) { const a = i * (M + 1) + k; ind.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ind); return g;
  })();

  /** O caminho inteiro de um tipo, de PASSO em PASSO: onde está o eixo de trás, para onde o veículo aponta, quanto as rodas esterçam (vira), a velocidade (v) e quanto ela sobe ou desce (a). */
  function planejar(t) {
    const [xa, xb, za, zb, xc, zc, raio] = t.vai, eixo = t.eixo * t.k, l = V3.trilha([[xa, LONGE], [xa, za - 6], [xb, za], [xb, zb], [xc, zc], [FIM, zc]], raio), FINO = 5, q = []; let x = xa, z = LONGE - eixo;
    for (let i = 0; i * PASSO / FINO <= l.tot; i++) { const f = l.em(i * PASSO / FINO), ux = f.x - x, uz = f.z - z, m = eixo / Math.hypot(ux, uz); x = f.x - ux * m; z = f.z - uz * m; if (i % FINO) continue; const ry = Math.atan2(ux, uz), e = (f.ry === null ? ry : f.ry) - ry; q.push({x, z, ry, vira: Math.atan2(Math.sin(e), Math.cos(e)), v: 0, a: 0}); }
    const n = q.length, alisa = (c, m) => { const l = q.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - m); j <= Math.min(n - 1, i + m); j++, k++) s += q[j][c]; return s / k; }); q.forEach((p, i) => { p[c] = l[i]; }); };
    alisa('vira', 3); for (const p of q) p.v = t.vel + (t.curva - t.vel) * macio(0.12, 0.62, Math.abs(p.vira));      // devagar na curva…
    for (let i = n - 2; i >= 0; i--) q[i].v = Math.min(q[i].v, Math.sqrt(q[i + 1].v ** 2 + 6 * PASSO)); for (let i = 1; i < n; i++) q[i].v = Math.min(q[i].v, Math.sqrt(q[i - 1].v ** 2 + 4 * PASSO));      // … freando antes dela e pegando velocidade depois, sem tranco
    alisa('v', 4); for (let i = 0; i < n - 1; i++) q[i].a = (q[i + 1].v ** 2 - q[i].v ** 2) / (2 * PASSO); alisa('a', 4); return q;
  }
  for (const t of TIPOS) {                                             // tudo montado e escondido na partida: a primeira chegada não dá tranco
    const pesado = t.modelo === 'caminhao', todas = V3.pintar(V3.modelo(t.modelo), t.cores), semVidro = V3.so(todas, t.cores.map((_, i) => i).filter(i => i !== 1)), g = t.g = new THREE.Group(), corpo = t.corpo = new THREE.Group(), tudo = new THREE.Group(); g.name = 'veiculo:' + t.modelo; t.meio = (t.frente - t.tras) / 2;
    const casco = t.casco = pesado ? caminhao(t, semVidro) : new THREE.Mesh(semVidro, lataria), janelas = new THREE.Mesh(V3.so(todas, [1]), vidro); if (pesado) janelas.position.z = t.frente; casco.castShadow = casco.receiveShadow = true; corpo.add(casco, janelas);
    t.lugares = []; for (const vira of [true, false]) for (const s of [-1, 1]) { const z = vira ? t.eixo : 0; t.lugares.push({x: s * t.bitola, z, s, vira}); if (pesado && !vira) t.lugares.push({x: s * (t.bitola - 0.6), z, s: -s, vira}); }      // atrás, o caminhão tem rodas em dupla
    t.rodas = V3.instanciar(pesado ? RODAS.pesada : RODAS.leve, borracha, t.lugares.length); const pontos = t.pontos = new THREE.BufferGeometry(), seis = [[1, t.farol], [-1, t.farol], [1, t.freio], [-1, t.freio], [-1, t.seta], [-1, t.freio]]; pontos.setAttribute('position', new THREE.Float32BufferAttribute(seis.flatMap(([s, [x, y, z]]) => [s * x, y, z]), 3)); pontos.setAttribute('color', new THREE.BufferAttribute(new Float32Array(18), 3));
    const brilho = new THREE.Points(pontos, luzes); brilho.renderOrder = 6; corpo.add(brilho); t.clarao = new THREE.Mesh(CLARAO, new THREE.MeshBasicMaterial(soma)); t.clarao.position.z = t.frente - 0.2; t.clarao.renderOrder = 5;
    tudo.add(corpo, t.rodas, t.clarao); tudo.position.z = -t.meio * t.k; tudo.scale.setScalar(t.k); g.add(tudo); g.visible = false; V3.cena.add(g); V3.viva(g, Math.hypot((t.frente + t.tras) / 2, t.larg / 2, t.alt) * t.k); t.q = planejar(t);
  }

  // ===================== a chegada =====================
  const M = new THREE.Matrix4(), A = new THREE.Matrix4();
  /** Põe o veículo no ponto d do caminho dele, com o corpo, as rodas e as luzes de acordo, e devolve a velocidade ali. tempo: os segundos desde que ele apareceu. */
  function por(t, d, tempo) {
    const i = Math.min(t.q.length - 2, Math.floor(d / PASSO)), f = Math.min(1, d / PASSO - i), em = c => t.q[i][c] + (t.q[i + 1][c] - t.q[i][c]) * f, ry = em('ry'), meio = t.meio * t.k, x = em('x') + Math.sin(ry) * meio, z = em('z') + Math.cos(ry) * meio, v = em('v'), vira = em('vira'), a = em('a');
    t.g.position.set(x, 0, z); t.g.rotation.y = ry; t.corpo.rotation.set(limite(-a * 0.0055, -0.014, 0.018), 0, limite(v * v * Math.sin(vira) / t.eixo * 0.012, -0.02, 0.02));      // freou: a frente abaixa; na curva, o corpo cai um pouco para fora
    t.lugares.forEach((r, n) => { M.makeRotationX(r.s * d / (t.roda * t.k)); A.makeRotationY((r.vira ? limite(vira, -0.52, 0.52) : 0) + (r.s > 0 ? 0 : PI)); A.setPosition(r.x, t.roda, r.z); t.rodas.setMatrixAt(n, M.premultiply(A)); }); t.rodas.instanceMatrix.needsUpdate = true;
    const saiu = macio(0, 7, CASA.X0 - (x + Math.sin(ry) * (t.frente - t.meio) * t.k)), aceso = macio(0, 9, d) * (1 - saiu), vaiVirar = Math.abs(vira) > 0.1 || (z < CASA.Z0 - 2 && z > CASA.Z0 - 14), c = t.pontos.attributes.color, luz = (n, cor, q) => c.setXYZ(n, cor[0] * q * aceso, cor[1] * q * aceso, cor[2] * q * aceso), pisca = vaiVirar && tempo * 1.5 % 1 < 0.55 ? 1 : 0, freia = a < -0.35 ? 1 : 0.16;
    luz(0, LUZ.farol, 0.9); luz(1, LUZ.farol, 0.9); luz(2, LUZ.freio, freia); luz(3, LUZ.freio, freia); luz(4, LUZ.seta, pisca); luz(5, LUZ.seta, pisca); c.needsUpdate = true; t.clarao.material.color.setScalar(aceso); V3.sombraViva(); return v;
  }
  /** Troca só a tinta da lataria, com as dobras escuras de sempre. */
  function tinta(t, cor) { const {color, peca, ao} = t.casco.geometry.attributes, q = new THREE.Color(cor); for (let i = 0; i < color.count; i++) if (peca.getX(i) < 0.5) { const f = 1 - 0.75 * (1 - ao.getX(i)); color.setXYZ(i, q.r * f, q.g * f, q.b * f); } color.needsUpdate = true; }
  const noCaminho = () => { const p = V3.cam.position; return V3.dentro && p.x < V3.px(568.5) && p.z < V3.pz(291); };      // a câmera de quem anda por dentro está bem ali: o próximo espera

  if (!V3.calmo && V3.caminhao) { V3.caminhao.folga = true; V3.caminhao.g.visible = false; }      // o caminhão parado do turno só fica para quem pede pouco movimento no aparelho
  let vez = 0; V3.veiculos = {tipos: TIPOS, por, passo: PASSO};        // para os testes
  V3.novaCena('veiculos', {titulo: 'Chegada de veículos', pronta: true, sempre: true, pausa: [6, 14], async roda(c) {
    if (!vez && !c.ensaio) await c.espera(5); await c.quando(() => !noCaminho());
    const volta = Math.floor(vez / TIPOS.length), t = TIPOS[vez++ % TIPOS.length], fim = (t.q.length - 1) * PASSO; let d = 0, tempo = 0; if (t.tons) tinta(t, t.tons[volta % t.tons.length]);
    c.depois(() => { t.g.visible = false; V3.sombraViva(); }); por(t, 0, 0); t.g.visible = true; c.passo(`um ${t.nome} chega, dobra à direita e some na passagem`);
    await c.tarefa(dt => { tempo += dt; d = Math.min(fim, d + por(t, d, tempo) * dt); return d >= fim; });
  }});
}, 80);
