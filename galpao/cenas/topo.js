// Galpão 4D do volumoso · CENAS DA PARTE DE CIMA, em volta sem fim. No Recebimento, alguém entra pela passagem puxando um palete cheio, confere
// os volumes com o coletor, deixa o palete na fila do Flow e volta com a transpaleteira vazia para buscar outro. Na Área PS, uma pessoa tira
// um volume da caixa, procura a etiqueta, busca outra na impressora se ela faltar, cola e devolve. Quem abastece o Flow e quem está nas
// bancadas ficam como estão, por decisão do dono.
'use strict';
V3.modulo('cenas-topo', V3 => {
  const {px, pz, mtx, ZERO} = V3, PI = Math.PI, entre = (a, b, k) => a + (b - a) * k, suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

  // ===================== a transpaleteira e as cargas: peças soltas, que se apagam do lado de fora da parede =====================
  // Ela segue quem a puxa como um reboque: o eixo (x, z) vai atrás da alça, e as rodas dos garfos (gx, gz) vão atrás do eixo.
  const some = m => { const q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; return V3.queSome(q); }, [EX, EY] = V3.transpaleteira.eixo, LINHA = pz(249) - 1, CABO = Math.hypot(0.9, 1.82), DEITA = Math.atan2(0.9, 1.82), GARFO = 2.7, CARGA = 1.55 - EX, PUXA = V3.PUXA, BRACO = Math.sqrt(CABO ** 2 - (PUXA.alto - EY) ** 2);      // CABO: o comprimento dele; DEITA: a inclinação em que foi desenhado; BRACO: até onde ele chega, esticado na mão de quem puxa
  const EIXO = V3.quem('recebimento').casa.x + PUXA.braco + BRACO, T = {x: EIXO, z: LINHA, gx: EIXO + GARFO, gz: LINHA, na: 1, quem: null, carga: null}, CASA = Object.assign({}, T), punho = {x: 0, y: 0, z: 0, ry: 0, atras: true};      // na: o cabo na mão, e ela vai atrás (1), ou de pé, solto (0)
  const pintura = some(V3.M.tinta), corpo = V3.avulsa(pintura, b => V3.transpaleteira.corpo(b, true)), cabo = V3.avulsa(pintura, V3.transpaleteira.cabo), jogo = new THREE.Group(); jogo.name = 'transpaleteira'; jogo.add(corpo, cabo); for (const m of [corpo, cabo]) m.matrixAutoUpdate = false; V3.cena.add(jogo); V3.viva(corpo, 3.4); V3.viva(cabo, 2.2);
  // Duas cargas: a que está chegando e a que já espera na fila do Flow. Nenhuma tem saco. tem: o palete; k: cada volume (0 = não está)
  const cargas = [V3.volumes(V3.semente(82), 0.8), V3.naDoca].map((vol, i) => ({i, vol: vol.map(v => Object.assign({}, v, {y: v.y + 0.375})), x: 0, y: 0, z: 0, ry: 0, tem: 0, k: vol.map(() => 0)})), NC = cargas.length, NV = Math.max(...cargas.map(q => q.vol.length)), peca = (nome, geo, m, n, pele) => { const im = V3.instanciar(geo, m, n, pele); im.castShadow = false; im.name = 'carga:' + nome; V3.cena.add(im); return im; };
  const imC = peca('caixa', V3.geoCaixa, some(V3.M.caixa), NV * NC, true), imP = peca('palete', V3.geoPalete, some(V3.M.fosco), NC), sombra = V3.instanciar(V3.geo.cub, new THREE.MeshBasicMaterial(), NC * (NV + 1)), filme = some(V3.M.filme); V3.silhueta(sombra); sombra.layers.set(1);
  for (const q of cargas) { const m = q.filme = new THREE.Mesh(V3.geoDoFilme(q.vol.map(v => ({x: v.x, z: v.z, w: v.w, d: v.d, ry: v.ry, y0: v.y, y1: v.y + v.h})), 0.275), filme); m.name = 'carga:filme'; m.renderOrder = 4; m.matrixAutoUpdate = false; V3.cena.add(m); for (let j = 0; j < NV; j++) { imC.setMatrixAt(q.i * NV + j, ZERO); sombra.setMatrixAt(q.i * (NV + 1) + j, ZERO); if (q.vol[j]) imC.geometry.attributes.pele.setXY(q.i * NV + j, ...q.vol[j].pele); } }
  V3.vivo(marca => { for (const q of cargas) if (q.tem) marca(q.x, 1, q.z, 2.2); });
  const M = new THREE.Matrix4(), dentro = x => x < V3.CASA.X1 + 1.8;
  function desenhar(q) {
    M.copy(mtx(q.x, q.y, q.z, q.ry)); const cheia = q.k.every(k => k === 1), faz = dentro(q.x), por = (im, i, m) => { im.setMatrixAt(i, m ? m.premultiply(M) : ZERO); im.instanceMatrix.needsUpdate = true; };
    q.vol.forEach((v, j) => { const k = q.k[j], m = () => mtx(v.x, v.y + v.h * k / 2, v.z, v.ry, v.w * k, v.h * k, v.d * k); por(imC, q.i * NV + j, k && m()); por(sombra, q.i * (NV + 1) + j, k && faz && m()); });
    por(imP, q.i, q.tem && mtx(0, 0, 0, 0, q.tem, q.tem, q.tem)); por(sombra, q.i * (NV + 1) + NV, q.tem && faz && mtx(0, 0.19 * q.tem, 0, 0, 2.46 * q.tem, 0.36 * q.tem, 2.05 * q.tem)); q.filme.visible = cheia && q.tem === 1; q.filme.matrix.copy(M); q.filme.matrixWorldNeedsUpdate = true; V3.sombraViva();
  }
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  function assentar() {                                                // põe o corpo, o cabo, a alça e a carga no lugar
    let ux = T.gx - T.x, uz = T.gz - T.z; const l = Math.hypot(ux, uz); ux /= l; uz /= l; const giro = Math.atan2(-uz, ux), a = T.quem; A.set(-ux * 0.17, 0.985, -uz * 0.17);      // solto, o cabo fica quase de pé
    if (a && T.na) { const dx = a.x - Math.sin(a.ry) * PUXA.braco - T.x, dz = a.z - Math.cos(a.ry) * PUXA.braco - T.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, BRACO) / CABO; B.set(dx / d * s, Math.sqrt(1 - s * s), dz / d * s); A.lerp(B, suave(T.na)).normalize(); }
    corpo.matrix.copy(mtx(T.x - ux * EX, 0, T.z - uz * EX, giro)); cabo.matrix.copy(mtx(T.x, EY, T.z, Math.atan2(A.z, -A.x), 1, 1, 1, 0, Math.acos(A.y) - DEITA)); corpo.matrixWorldNeedsUpdate = cabo.matrixWorldNeedsUpdate = true; jogo.visible = Math.min(T.x, T.gx) < V3.CASA.X1 + 4; V3.sombraViva();
    Object.assign(punho, {x: T.x + A.x * CABO, y: EY + A.y * CABO, z: T.z + A.z * CABO, ry: Math.atan2(A.x, A.z)}); const q = T.carga; if (q) { q.x = T.x + ux * CARGA; q.z = T.z + uz * CARGA; q.ry = giro; desenhar(q); }
  }
  let era = [];
  V3.animar(() => {                                                    // quem puxa andou, ou o cabo mudou de lugar: o resto vai atrás
    const a = T.quem, vai = [a.x, a.z, a.ry, T.na]; if (vai.every((v, i) => v === era[i])) return; era = vai; const gx = a.x - Math.sin(a.ry) * PUXA.braco, gz = a.z - Math.cos(a.ry) * PUXA.braco, dx = gx - T.x, dz = gz - T.z, d = Math.hypot(dx, dz);
    if (T.na === 1 && d > BRACO) { const k = 1 - BRACO / d; T.x += dx * k; T.z += dz * k; const ux = T.gx - T.x, uz = T.gz - T.z, l = Math.hypot(ux, uz); T.gx = T.x + ux / l * GARFO; T.gz = T.z + uz / l * GARFO; }
    assentar();
  });
  const FILA = {x: 34.6, z: -35.1}, VOLTA = LINHA + 1.55;              // FILA: o lugar do palete que espera, do lado da doca; VOLTA: até onde a transpaleteira vazia abre para dar a volta
  /** Tudo de volta à primeira cena: um palete cheio na transpaleteira, com a pessoa na alça, e o outro na fila. */
  function arrumar() { const p = V3.quem('recebimento'); Object.assign(T, CASA, {quem: p, carga: cargas[0]}); cargas.forEach((q, i) => { Object.assign(q, {y: i ? 0 : 0.07, tem: 1, k: q.vol.map(() => 1)}); if (i) desenhar(Object.assign(q, FILA, {ry: 0})); }); assentar(); }
  arrumar();

  // ===================== recebimento =====================
  const FORA = V3.CASA.X1 + 8.6, PARA = BRACO + PUXA.braco, longe = q => !V3.naVista(q.x, 1.2, q.z, 0) || V3.longeDaCamera(q.x, 1.2, q.z) > 60;      // PARA: a distância de quem puxa até o eixo; longe: ninguém está olhando esta carga de perto
  const mudar = (c, seg, f) => { let t = 0; return c.tarefa(dt => { t = Math.min(1, t + dt / seg); f(suave(t), t); return t >= 1; }); };
  V3.novaCena('recebimento', {titulo: 'O recebimento traz o palete para o Flow', pronta: true, sempre: true, pausa: [2, 4], limite: 400, async roda(c) {
    const a = await c.chama('recebimento'), p = a.p, SOLTO = V3.pose('parado', {luva: true, t: 4, segura: ['coletor']}); c.depois(() => { p.some = false; p.forca = 0; p.presa = {}; a.mira(null, 0.01); arrumar(); }); let naFila = cargas[1];
    const pega = async () => { V3.agarrar(p, punho, {D: PUXA.D}, 0.4); await mudar(c, 0.45, k => { T.na = k * 0.999; }); }, larga = () => { V3.largar(p, 0.22, 'D'); mudar(c, 0.5, k => { T.na = 1 - k; }).catch(() => {}); };
    const puxa = async (pts, vel, forca, o) => { p.forca = forca; await c.espera(0.16); await a.anda(pts, Object.assign({vel, acel: 1.7, raio: 2.2}, o)); p.forca = 0; };
    /** Em volta do palete, pelo lado da doca: alguns volumes, um de cada vez, e de volta para a frente do cabo, com a mão na alça. */
    const confere = async n => {
      const q = T.carga, NQ = q.vol.length, z = q.z - 1.86; larga(); a.pose(SOLTO, 0.4); await c.espera(0.2); await a.anda([[T.x - 1.1, z + 0.25], [q.x - 0.9, z]], {vel: 2.2, raio: 1}); await a.vira(0); await a.pose('coletor', 0.4); let ultimo = -1;
      for (let i = 0; i < n; i++) {
        ultimo = (ultimo + 1 + Math.floor(c.acaso(0, NQ - 1))) % NQ; const v = q.vol[ultimo], alvo = {x: q.x + v.x, y: q.y + v.y + v.h * 0.55, z: q.z + v.z - v.d / 2}, perto = Math.max(q.x - 1, Math.min(q.x + 1, alvo.x)); if (Math.abs(perto - p.x) > 0.5) await a.ajeita([perto, z], 0.3 + Math.abs(perto - p.x) * 0.45);
        a.mira(alvo, 0.3); await a.pose(V3.mirar(p, alvo), 0.42, {antes: 0.25, depois: 0.35}); await c.espera(c.acaso(0.4, 0.8)); a.mira(null, 0.3); await a.pose('coletor', 0.4); await c.espera(c.acaso(0.4, 1.1));
      }
      a.pose(SOLTO, 0.4); const volta = a.anda([[T.x - 0.1, z], [T.x - 1, T.z - 1.4], [T.x - PARA + 0.02, T.z]], {vel: 2.1, raio: 0.9}); volta.catch(() => {}); await c.quando(() => p.x < T.x - 1); await c.junto([pega(), volta]); await a.vira(-PI / 2); T.na = 1;
    };
    /** O Flow vai gastando a carga que ficou na fila. De perto os volumes sumiriam no ar: por isso, só com a câmera longe. */
    const gasta = async (q, demora) => { await c.espera(demora); for (let j = q.vol.length - 1; j >= 0; j--) { await c.espera(c.acaso(0.7, 1.6)); await c.quando(() => !c.sempre || longe(q)); await mudar(c, 0.35, k => { q.k[j] = 1 - k; desenhar(q); }); } await c.espera(1); await c.quando(() => !c.sempre || longe(q)); await mudar(c, 0.35, k => { q.tem = 1 - k; desenhar(q); }); naFila = null; };

    gasta(naFila, 2.5).catch(() => {}); V3.agarrar(p, punho, {D: PUXA.D}, 0.01); a.pose(SOLTO, 0.6); await c.espera(c.acaso(0.6, 1.6));
    for (let n = 0; c.sempre || !n; n++) {
      c.passo('confere os volumes que chegaram'); do { await confere(3); } while (naFila); await c.quando(() => !V3.recebimento.parado);
      c.passo('puxa o palete pelo caminho do Flow'); await puxa([[41, LINHA], [38, -35.75], [FILA.x - CARGA - PARA, -34.95]], 2.4, 0.6, {raio: 1.6}); const q = naFila = T.carga;
      c.passo('baixa o palete na fila'); a.mira({x: q.x, y: 1.2, z: q.z}, 0.5); await c.espera(0.45); await mudar(c, 0.55, k => { q.y = 0.07 * (1 - k); desenhar(q); }); T.carga = null; gasta(q, c.acaso(9, 15)).catch(() => {}); await c.espera(0.35); a.mira(null, 0.4);
      c.passo('volta com a transpaleteira vazia'); const x = FILA.x - CARGA - PARA - 4.8; await puxa([[x, FILA.z], [x, VOLTA], [x + 6, VOLTA], [FORA, LINHA + 0.4]], 2.7, 0.25, {raio: 1.85}); p.some = true;
      await c.espera(c.acaso(3, 7)); await c.quando(() => !V3.recebimento.parado);
      c.passo('entra pela passagem com outro palete cheio'); const nova = cargas.find(e => e !== q); Object.assign(nova, {y: 0.07, tem: 1, k: nova.vol.map(() => 1)}); p.x = FORA - 3.4; p.z = LINHA; p.ry = -PI / 2; Object.assign(T, {x: p.x + PARA, z: LINHA, gx: p.x + PARA + GARFO, gz: LINHA, carga: nova}); p.some = false;
      await puxa([[CASA.x - PARA, LINHA]], 2.4, 0.6); await c.espera(0.3);
    }
  }});

  // ===================== Área PS: o volume que chegou sem etiqueta =====================
  const PS = V3.naPS, volume = V3.avulsa(V3.M.tinta, PS.volume), adesivo = V3.avulsa(V3.M.tinta, PS.etiqueta), q = Object.assign({}, PS.dentro), NA_MESA = {x: -18.02, y: PS.mesa + 0.135, z: -34.2, ry: -0.18}, POSTO = -36.42;      // q: onde o volume está agora
  adesivo.position.y = 0.134; volume.add(adesivo); volume.name = 'volume-ps'; volume.matrixAutoUpdate = volume.visible = false; V3.cena.add(volume); V3.viva(volume, 0.7);
  const por = o => { Object.assign(q, o); volume.matrix.copy(mtx(q.x, q.y, q.z, q.ry)); volume.matrixWorldNeedsUpdate = true; V3.sombraViva(); }, volta = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lado = l => ({p: [l * 0.225, 0.02, -0.02], f: [-l * 0.12, -0.3, 0.95], n: [-l, 0.02, -0.12], r: 0.012, fecha: 0.14, abre: 0.4}), DUAS = {D: lado(1), E: lado(-1)}, mao = (p, f, n, fecha, treme = 0) => ({p, f, n, r: 0.006, fecha, treme});
  const COM_ELA = V3.pose('parado', {t: 3, k: 14, pega: {D: mao([0.3, 2.62, 0.72], [-0.3, 0.1, 0.95], [-0.12, 0.98, -0.14], 0.2, 0.01)}}); V3.objeto('etiqueta', {mao: 'D', pose: COM_ELA, material: 'tinta', lugar: mtx(0.255, 2.655, 0.88, -0.3, 1, 1, 1, -0.1), faz: PS.etiqueta});
  const NO_FUNDO = V3.pose('mesa', {t: 27, k: 12, pega: {D: mao([0.29, 2.84, 1.1], [-0.12, -0.5, 0.86], [-0.96, -0.1, -0.16], 0.12), E: mao([-0.29, 2.84, 1.1], [0.12, -0.5, 0.86], [0.96, -0.1, -0.16], 0.12)}}), APOIADA = V3.pose('mesa', {t: 20, k: 16}), LENDO = V3.pose('mesa', {t: 4, k: 24}), NA_IMPRESSORA = V3.pose('mesa', {t: 21, k: 16});
  V3.novaCena('area-ps', {titulo: 'Área PS: o volume sem etiqueta', pronta: true, sempre: true, pausa: [4, 9], async roda(c) {
    const a = await c.chama('area-ps'), p = a.p, z = p.casa.z - 0.1; c.depois(() => { p.presa = {}; a.solta('etiqueta'); a.mira(null, 0.01); volume.visible = false; });
    const leva = (alvo, seg, alto = 0) => { const de = Object.assign({}, q); return mudar(c, seg, k => { const o = alvo(); por({x: entre(de.x, o.x, k), y: entre(de.y, o.y, k) + Math.sin(PI * k) * alto, z: entre(de.z, o.z, k), ry: de.ry + volta(o.ry - de.ry) * k}); }); };
    const passa = (x, seg, fim = z) => { const x0 = p.x, z0 = p.z; return mudar(c, seg, k => { p.x = entre(x0, x, k); p.z = entre(z0, fim, k) - 0.2 * Math.sin(PI * k); }); };      // de lado, ao longo da mesa: um pouco para trás, e o joelho não bate nela
    const noPeito = (gira, y = 2.74) => () => ({x: p.x, y, z: p.z + 0.92, ry: gira}), sem = !c.sempre || c.acaso(0, 1) < 0.65;
    c.passo('tira um volume da caixa'); por(PS.dentro); a.mira(q, 0.35); a.pose(NO_FUNDO, 0.6); await passa(PS.dentro.x, 0.65); V3.agarrar(p, q, DUAS, 0.5); await c.espera(0.6); volume.visible = true; adesivo.visible = !sem; const sobe = leva(noPeito(0), 0.95, 0.16); await c.espera(0.22); a.pose(LENDO, 0.8); await sobe;
    c.passo('procura a etiqueta'); await c.espera(0.4); await leva(noPeito(0.8), 0.5); await c.espera(c.acaso(0.3, 0.7)); await leva(noPeito(-0.7), 0.7); await c.espera(c.acaso(0.4, 0.8));
    if (sem) {
      c.passo('deixa na mesa e busca uma etiqueta na impressora'); a.pose(APOIADA, 0.8); await c.junto([passa(NA_MESA.x, 1), leva(() => NA_MESA, 1.05, 0.08)]); V3.largar(p, 0.28); await c.espera(0.2); a.mira(null, 0.4); a.pose('parado', 0.45); await a.ajeita([NA_MESA.x - 0.1, z - 0.34], 0.4);
      await a.anda([[-18.9, -35.72], [-20.35, -35.86], [PS.boca.x + 0.28, POSTO]], {vel: 2.3, raio: 0.9}); await a.vira(PI); a.mira(PS.boca, 0.3); a.pose(NA_IMPRESSORA, 0.5); V3.agarrar(p, PS.boca, {D: mao([0, 0.07, 0.12], [0, -0.5, -0.87], [0, -0.87, 0.5], 0.3)}, 0.5); await c.espera(1);
      a.segura('etiqueta'); V3.largar(p, 0.4, 'D'); a.mira(null, 0.5); await a.pose(COM_ELA, 0.5); await c.espera(0.35);
      c.passo('cola a etiqueta'); await a.anda([[-20.35, -35.86], [-18.9, -35.72], [NA_MESA.x, z - 0.34]], {vel: 2.3, raio: 0.9}); await a.vira(0); a.mira(q, 0.3); a.pose(APOIADA, 0.5); a.ajeita([NA_MESA.x, z], 0.4); V3.agarrar(p, q, {D: mao([0.02, 0.145, -0.03], [-0.15, -0.12, 0.98], [0, -0.99, -0.12], 0.04)}, 0.5); await c.espera(0.52); a.solta('etiqueta'); adesivo.visible = true; await c.espera(0.45);
      V3.agarrar(p, q, DUAS, 0.4); await c.espera(0.5);
    }
    c.passo('devolve para a caixa'); a.pose(LENDO, 0.5); await c.junto([passa(PS.dentro.x, 0.95), leva(noPeito(0.1, 2.86), 0.95, 0.06)]); a.pose(NO_FUNDO, 0.6); await leva(() => PS.dentro, 0.65); volume.visible = false; V3.largar(p, 0.35); await c.espera(0.25); a.mira(null, 0.4);
    await c.junto([passa(p.casa.x, 0.7, p.casa.z), a.pose(p.casa.pose, 0.7)]);
  }});
}, 80);
