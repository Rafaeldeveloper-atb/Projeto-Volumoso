// Galpão 4D do volumoso · CENAS DO GOLEIRO, em volta sem fim. O PS sai do posto e conversa com o goleiro. Enquanto isso, outra pessoa pega a
// gaiola do REPROCESSO, sobe com ela pelo corredor da expedição e pelo do Lado B até a bancada do Flow, confere o que veio e a traz de volta,
// vazia. Essa gaiola é do cenário: não é do sistema, não entra em conta nenhuma e dá sempre a vez para as que estão saindo.
'use strict';
V3.modulo('cenas-goleiro', V3 => {
  const {pz} = V3, GA = V3.gaiolas, SAI = V3.saida, PI = Math.PI, MW = V3.GAIOLA.w / 2 + 0.0225, MD = V3.GAIOLA.d / 2 + 0.0225;      // meia largura e meio fundo da gaiola, com a borda
  const suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, entre = (a, b, k) => a + (b - a) * k, volta = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ===================== a conversa =====================
  const mao = (x, y, z, f, n, fecha = 0.12) => ({p: [x, y, z], f, n, r: 0, fecha, treme: 0.018}), gesto = (k, D, E) => V3.pose('parado', {k, pega: {D, E}});
  // quem fala abre a mão na frente do corpo, com a palma para cima, e a outra acompanha ou fica solta; quem ouve junta as mãos ou deixa os braços soltos
  const FALA = [gesto(2, null, mao(-0.34, 2.8, 0.84, [0.16, 0.2, 0.97], [0.3, 0.9, -0.25])), gesto(4, null, mao(-0.56, 2.94, 0.88, [-0.2, 0.3, 0.93], [0.2, 0.92, -0.3])),
    gesto(3, mao(0.5, 2.78, 0.76, [0.16, 0.24, 0.96], [-0.25, 0.92, -0.25]), mao(-0.5, 2.78, 0.76, [-0.16, 0.24, 0.96], [0.25, 0.92, -0.25])), gesto(5, mao(0.26, 2.62, 0.74, [-0.2, 0.12, 0.97], [-0.55, 0.8, -0.2]), mao(-0.26, 2.68, 0.78, [0.2, 0.12, 0.97], [0.55, 0.8, -0.2]))], OUVE = ['ouve', 'ouve', 'parado'];
  /** A pose de quem aponta para um ponto do galpão, com a mão que fica do lado dele e o braço quase esticado. */
  const apontar = (p, o) => {
    const c = Math.cos(p.ry), s = Math.sin(p.ry), dx = o.x - p.x, dz = o.z - p.z, l = dx * c - dz * s > 0 ? 1 : -1, v = [dx * c - dz * s - l * 0.42, o.y - 3.42, dx * s + dz * c - 0.06], n = Math.hypot(...v), f = v.map(q => q / n), lado = [-l * 0.55, -0.83, 0], q = lado[0] * f[0] + lado[1] * f[1];
    const h = mao(l * 0.42 + f[0] * 1.1, 3.42 + f[1] * 1.1, 0.06 + f[2] * 1.1, f, lado.map((e, i) => e - q * f[i]), 0.5); return gesto(2, l > 0 ? h : null, l > 0 ? null : h);
  };
  const rosto = q => { const o = {baixa: 0, get x() { return q.x; }, get y() { return q.piso + 3.95 * q.alt - o.baixa; }, get z() { return q.z; }}; return o; };      // o rosto de alguém, para olhar. baixa: quem olha abaixa a cabeça um pouco
  /** Sai da mesa ou chega nela de frente, com passinhos curtos: quem está encostado não dá uma passada inteira. */
  const ajeita = (a, [x, z], seg) => { const p = a.p, x0 = p.x, z0 = p.z; let t = 0; return a.c.tarefa(dt => { t = Math.min(1, t + dt / seg); const k = suave(t); p.x = entre(x0, x, k); p.z = entre(z0, z, k); return t >= 1; }); };
  const paraAMesa = async a => { const l = a.p.casa; await a.vira(l.ry, 2.8); await Promise.all([ajeita(a, [l.x, l.z], 1), a.pose(l.pose, 0.7)]); };
  const MESA = {x: 14.4, y: 2.3, z: 33.2}, JUNTO = [16.95, 35.55], RECUA = [14.5, 34.75], FORA = [19.25, 38.42], IDA_PS = [[19.35, 37.4], [18.2, 35.75]];      // FORA: um passo para trás da mesa do PS
  V3.novaCena('conversa', {titulo: 'O PS conversa com o goleiro', pronta: true, sempre: true, pausa: [6, 14], async roda(c) {
    const [ps, gol] = await c.junto([c.chama('ps'), c.chama('goleiro')]), olhos = new Map([[ps, rosto(gol.p)], [gol, rosto(ps.p)]]), encara = (a, seg) => a.mira(olhos.get(a), seg); c.depois(() => { for (const a of [ps, gol]) a.mira(null, 0.4); });
    const concorda = (a, n) => { const o = olhos.get(a); let t = 0; return c.tarefa(dt => { t += dt / 0.44; o.baixa = t < n ? 0.36 * Math.sin(PI * (t % 1)) ** 2 : 0; return t >= n; }); };      // que sim, com a cabeça
    let ultima = -1; const fala = async (a, b, n) => {
      b.pose(c.sorteia(OUVE), 0.6); for (let i = 0; i < n; i++) { let q = ultima; while (q === ultima) q = Math.floor(c.acaso(0, FALA.length)); ultima = q; await a.pose(FALA[q], c.acaso(0.36, 0.52), {antes: 0.12, depois: 0.35}); await c.espera(c.acaso(0.3, 0.8)); }
      concorda(b, c.sorteia([1, 2])); await a.pose('parado', 0.5);
    };
    const mostra = async (a, b, o) => {                                // o olhar vai antes da mão, e quem ouve olha para lá um pouco depois
      b.pose('parado', 0.5); a.mira(o, 0.35); await c.espera(0.22); const braco = a.pose(apontar(a.p, o), 0.46, {antes: 0.35, depois: 0.3}); await c.espera(0.45); b.mira(o, 0.4); await braco; await c.espera(c.acaso(0.9, 1.5));
      encara(a, 0.35); await a.pose(FALA[0], 0.46, {antes: 0.1, depois: 0.3}); encara(b, 0.4); await c.espera(0.35); await concorda(b, 2);
    };
    c.passo('o PS vai até o goleiro'); ps.pose('parado', 0.45); await c.espera(0.25); const veio = ajeita(ps, FORA, 0.8).then(() => ps.anda([...IDA_PS, JUNTO], {vel: 2.5, raio: 0.9})); veio.catch(() => {}); await c.espera(1.3); encara(gol, 0.5); await c.espera(0.35);
    gol.pose('parado', 0.5); await ajeita(gol, RECUA, 0.8); await c.junto([gol.vira(ps, 2.8), veio.then(() => { encara(ps, 0.4); return ps.vira(gol, 2.8); })]);
    c.passo('o PS pergunta do volume que está na mesa'); await fala(ps, gol, 2); await mostra(ps, gol, MESA);
    c.passo('o goleiro explica'); await fala(gol, ps, 3);
    c.passo('o PS mostra o reprocesso'); await mostra(ps, gol, {x: V3.reprocesso[1].x, y: 2, z: V3.reprocesso[1].z}); await fala(gol, ps, 1);
    c.passo('combinado: cada um volta para o posto'); await c.junto([concorda(ps, 1), concorda(gol, 2)]); for (const a of [ps, gol]) { a.mira(null, 0.45); a.pose('parado', 0.45); }
    await c.espera(0.15); await c.junto([paraAMesa(gol), ps.anda([...IDA_PS.slice().reverse(), FORA], {vel: 2.5, raio: 0.9}).then(() => paraAMesa(ps))]);
  }});

  // ===================== o caminho do reprocesso =====================
  // Como o de V3.saida: uma lista de pontos, [distância, gaiola x, z, giro, pessoa x, z, rumo], e as etapas {nome, de, ate, v, para, pausa, maos}.
  const g = V3.reprocesso[0], LUGAR = {x: g.x, z: g.z}, SOBE = GA.corredor.B + 1.25, BAIXO = pz(1488), FLOW = -32, FIM = 4.6, BEIRA = 42.5;      // SOBE: o lado do corredor que as gaiolas de saída não usam; BEIRA: onde se anda a pé, fora do caminho delas
  const VIRA = 3.1, ATRAS = 2.45, ACEL = 3.2, FREIA = 4.4, CURVA = (() => { let c = 0; for (let i = 0; i < 400; i++) c += Math.cos(PI / 2 * suave((i + 0.5) / 400)) / 400; return VIRA / c; })();      // CURVA: o comprimento de uma curva macia que avança VIRA
  function trajeto(riscar) {
    const P = [], etapas = []; let u = null, tot = 0;
    const ponto = (x, z, ry, qx, qz, qr) => { if (u) { ry = u[3] + volta(ry - u[3]); qr = u[6] + volta(qr - u[6]); tot += Math.max(Math.hypot(x - u[1], z - u[2]), Math.hypot(qx - u[4], qz - u[5]), Math.abs(qr - u[6]) * 0.5); } P.push(u = [tot, x, z, ry, qx, qz, qr]); };
    const etapa = (nome, o, f) => { const q = Object.assign({nome, de: tot, maos: true}, o); f(); q.ate = tot; etapas.push(q); }, preso = (x, z, h, h0) => ponto(x, z, h - h0, x - Math.sin(h) * ATRAS, z - Math.cos(h) * ATRAS, h);      // preso: a pessoa atrás da gaiola, no rumo h; com o rumo h0, a gaiola está sem girar
    riscar({
      etapa, ponto, reto: (nome, v, x, z, h, h0, para) => etapa(nome, {v, para}, () => preso(x, z, h, h0)),
      curva: (nome, h, gira, h0) => etapa(nome, {v: 3.4}, () => { let [, x, z] = u; for (let i = 0; i < 40; i++) { const q = h + gira * suave((i + 0.5) / 40); x += Math.sin(q) * CURVA / 40; z += Math.cos(q) * CURVA / 40; preso(x, z, h + gira * suave((i + 1) / 40), h0); } }),
      perto: (nome, o, f) => etapa(nome, o, () => { for (let i = 0; i <= 48; i++) { const [z, qx, qz] = f(i / 48); ponto(LUGAR.x, z, 0, qx, qz, Math.atan2(LUGAR.x - qx, z - qz)); } }),      // junto do lugar dela: a gaiola só vai e vem, e a pessoa, olhando para ela, passa de um lado para o outro
    });
    const em = (d, o = {}) => { let i = o.i || 1; while (i > 1 && d < P[i - 1][0]) i--; while (i < P.length - 1 && d > P[i][0]) i++; const a = P[i - 1], b = P[i], k = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0] || 1))); o.i = i; ['x', 'z', 'ry', 'qx', 'qz', 'qr'].forEach((n, j) => { o[n] = entre(a[j + 1], b[j + 1], k); }); o.s = 1; return o; };
    return {tipo: 'reprocesso', x0: LUGAR.x, z0: LUGAR.z, tot, etapas, em, achados: new WeakMap(), pontos: Array.from({length: Math.ceil(tot / 0.3) + 1}, (_, i) => { const d = Math.min(tot, i * 0.3); return Object.assign(em(d), {d}); })};
  }
  const X = LUGAR.x + 0.25, D = BAIXO - LUGAR.z, IDA = trajeto(({etapa, ponto, reto, curva, perto}) => {
    etapa('chega', {v: 2.4, maos: false, para: true}, () => { const h = Math.atan2(LUGAR.x - X, -2); ponto(LUGAR.x, LUGAR.z, 0, X, BEIRA, PI); ponto(LUGAR.x, LUGAR.z, 0, X, LUGAR.z + 3, h); ponto(LUGAR.x, LUGAR.z, 0, X, LUGAR.z + 2, h); });      // chega já virada para ela: quem gira parado antes de puxar começa com o pé errado
    perto('tira', {v: 2.2, para: true, pausa: 0.5}, k => { const d = D * k, q = Math.max(0, d - 0.1) / (D - 0.1) * 1.28; return [LUGAR.z + d, LUGAR.x + entre(0.25, ATRAS, suave(q)), LUGAR.z + d + entre(2, 0, suave(q - 0.28))]; });      // puxa de frente, com as duas mãos, e contorna a quina enquanto ela vem
    reto('expedicao', 4, SOBE + VIRA, BAIXO, -PI / 2, -PI / 2); curva('sobe', -PI / 2, -PI / 2, -PI / 2); reto('corredor', 4, SOBE, FLOW + VIRA, -PI, -PI / 2); curva('dobra', -PI, -PI / 2, -PI / 2); reto('flow', 3.4, FIM, FLOW, -PI * 1.5, -PI / 2, true);
  }), VOLTA = trajeto(({etapa, ponto, reto, curva, perto}) => {
    etapa('pega', {v: 1, pausa: 0.5}, () => ponto(FIM, FLOW, -PI, FIM + ATRAS, FLOW, -PI / 2)); reto('flow', 4, SOBE + VIRA, FLOW, -PI / 2, PI / 2); curva('dobra', -PI / 2, PI / 2, PI / 2); reto('corredor', 4, SOBE, BAIXO - VIRA, 0, PI / 2); curva('desce', 0, PI / 2, PI / 2); reto('expedicao', 4, LUGAR.x, BAIXO, PI / 2, PI / 2, true);
    perto('contorna', {v: 2.4, para: true}, k => [BAIXO, LUGAR.x - 0.25 - (ATRAS - 0.25) * Math.cos(k * PI / 2), BAIXO + 1.85 * Math.sin(k * PI / 2)]);
    perto('guarda', {v: 2, para: true}, k => [entre(BAIXO, LUGAR.z, k), LUGAR.x - 0.25, entre(BAIXO + 1.85, LUGAR.z + 2, k)]);
    etapa('larga', {v: 2, maos: false, para: true}, () => ponto(LUGAR.x, LUGAR.z, 0, LUGAR.x - 0.25, BEIRA, PI));
  });
  // no corredor de baixo ele vai direto, sem parar: as gaiolas dos dois lados passam por ali
  IDA.direto = [0, IDA.etapas.find(e => e.nome === 'corredor').de + 2]; VOLTA.direto = [VOLTA.etapas.find(e => e.nome === 'corredor').ate - 3, VOLTA.tot];

  // ===================== a vez de cada um =====================
  // Onde o caminho dele cruza o de uma gaiola que sai, só entra um de cada vez, e ele dá a vez: espera quem já está no trecho e quem chega antes de
  // ele sair dali. Quem aparece depois que ele entrou é que espera. Ele nunca para em cima do caminho de alguém: trechos emendados valem como um só.
  const FOLGA = 0.9, TOLERA = 0.4, EMENDA = 1, PACIENCIA = 30; let ele = null;      // PACIENCIA: os segundos que ele espera, no máximo, antes de pedir passagem. ele: o reprocesso andando agora
  const meia = (o, x, z) => MW * Math.abs(x * Math.cos(o.ry) - z * Math.sin(o.ry)) + MD * Math.abs(x * Math.sin(o.ry) + z * Math.cos(o.ry)), ateACaixa = (x, z, o) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = x - o.x, dz = z - o.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - MW), Math.max(0, Math.abs(dx * s + dz * c) - MD)); };
  const vao = (a, b) => { let v = -9; for (const r of [a.ry, a.ry + PI / 2, b.ry, b.ry + PI / 2]) { const x = Math.cos(r), z = -Math.sin(r); v = Math.max(v, Math.abs((a.x - b.x) * x + (a.z - b.z) * z) - meia(a, x, z) - meia(b, x, z)); } return v; };
  const encosta = (a, b) => ateACaixa(a.qx, a.qz, b) < 0.75 || ateACaixa(b.qx, b.qz, a) < 0.75 || Math.hypot(a.qx - b.qx, a.qz - b.qz) < 1.25 || vao(a, b) < 0.2;
  /** Os trechos em que o caminho dele (T) e o de uma gaiola que sai (c) se atrapalham: [{e0, e1: a distância no dela; r0, r1: no dele; fim: onde ele deixa de atrapalhar esta}]. */
  function encontros(T, c) {
    let l = T.achados.get(c); if (l) return l; T.achados.set(c, l = []); let z = null, o = {};
    for (let d = 0; d < c.tot; d += 0.3) {
      c.em(d, o); let r0 = Infinity, r1 = -1; for (const p of T.pontos) if (Math.abs(p.x - o.x) < 6 && Math.abs(p.z - o.z) < 6 && encosta(p, o)) { r0 = Math.min(r0, p.d); r1 = p.d; }
      if (r1 < 0) { z = null; continue; } if (!z) l.push(z = {e0: d, e1: d, r0, r1}); z.e1 = d + 0.3; z.r0 = Math.min(z.r0, r0); z.r1 = Math.max(z.r1, r1);
    }
    for (const z of l) { z.fim = z.r1; if (z.r1 > T.direto[0] && z.r0 < T.direto[1]) { z.r0 = Math.min(z.r0, T.direto[0]); z.r1 = Math.max(z.r1, T.direto[1]); } } return l;
  }
  // jaVai: a gaiola que sai não consegue mais parar antes do trecho, ou já está nele. tomou: o trecho já é do reprocesso. passou: ele não consegue mais parar antes
  const freia = s => s.v * s.v / (2 * FREIA), jaVai = (a, z) => a.d + freia(a) > z.e0 - FOLGA + TOLERA, tomou = (s, z) => z.r0 < s.livre + EMENDA, passou = (s, z) => s.d > 0 && s.d + freia(s) > z.r0 - FOLGA + TOLERA;
  SAI.freios.push(a => {                                               // até onde a gaiola que sai pode ir agora
    const s = ele; let ate = Infinity; if (s) for (const z of encontros(s.c, a.c)) if (a.d < z.e1 && z.fim > s.d && !jaVai(a, z) && (tomou(s, z) || passou(s, z))) ate = Math.min(ate, z.e0 - FOLGA); return ate;
  });
  function podeIr(s, dt) {                                             // até onde o reprocesso pode ir agora. s.livre: até onde o caminho já é dele
    const l = []; s.espera = null; for (const a of SAI.lista) for (const z of encontros(s.c, a.c)) if (a.d < z.e1 && z.fim > s.d) l.push([z, a]); l.sort((p, q) => p[0].r0 - q[0].r0);
    for (let i = 0; i < l.length;) {
      const z0 = l[i][0], para = z0.r0 - FOLGA, trecho = []; let r1 = -1; while (i < l.length && (!trecho.length || l[i][0].r0 < r1 + EMENDA)) { trecho.push(l[i]); r1 = Math.max(r1, l[i++][0].r1); }
      const dentro = trecho.find(([z, a]) => jaVai(a, z)); if (passou(s, z0) || (tomou(s, z0) && !dentro)) { s.livre = Math.max(s.livre, r1); continue; }
      const cansou = s.parado >= PACIENCIA, vem = dentro || (!cansou && trecho.find(([z, a]) => (z.e0 - a.d) / 5.4 < (z.fim - s.d) / 3.4 + 1)); if (cansou || (!vem && para < s.d + freia(s) + s.v * dt * 1.5 + 0.1)) s.livre = Math.max(s.livre, r1);      // chegou a hora de entrar: o trecho é dele
      if (vem) { s.espera = vem[1].g; return para; }
    }
    return Infinity;
  }

  /** Leva a gaiola por um trajeto, com a pessoa presa a ela. */
  function andar(c, a, T) {
    const s = ele = {g, quem: a.p, c: T, saiu: true, d: 0, v: 0, va: 0, n: 0, passe: 0, t: 0, livre: -9, parado: 0, espera: null, o: {}, l: {}, f: {}, mao: {D: {q: null, t: 1}, E: {q: null, t: 1}}}, E = T.etapas; if (c.ensaio) c.riscar(T.pontos.map(p => [p.x, p.z])); if (E[0].maos) a.pose('leva', 0.4);
    return c.tarefa(dt => {
      const q = E[s.n]; let lim = 0; if (q.pausa && s.t < q.pausa) s.t += dt;
      else {
        lim = Math.min(q.v, Math.sqrt(2 * FREIA * Math.max(0, podeIr(s, dt) - s.d))); if (q.para) lim = Math.min(lim, Math.sqrt(2 * FREIA * (q.ate - s.d)));
        for (let j = s.n + 1; j < E.length && !E[j - 1].para && E[j].de - s.d < 6; j++) lim = Math.min(lim, Math.sqrt((E[j].pausa ? 0 : E[j].v ** 2) + 2 * FREIA * Math.max(0, E[j].de - s.d)));
      }
      const antes = s.v; s.v = Math.min(lim, s.v + ACEL * dt); s.d = Math.min(q.ate, s.d + (antes + s.v) / 2 * dt); s.parado = s.v < 0.05 && s.espera ? s.parado + dt : 0; SAI.por(s, dt);
      if (s.parado && s.olha !== s.espera) { const e = s.olha = s.espera; a.mira({get x() { return e.x; }, y: 2, get z() { return e.z; }}, 0.5); } else if (s.olha && s.v > 0.3) { s.olha = null; a.mira(null, 0.5); }      // esperando, acompanha com o olhar a gaiola que passa
      if (s.t < (q.pausa || 0) || s.d < q.ate - 0.003) return false; s.d = q.ate; if (q.para) s.v = 0; if (s.n === E.length - 1) return true;
      s.passe = ++s.n; s.t = 0; if (E[s.n].maos !== q.maos) a.pose(E[s.n].maos ? 'leva' : 'parado', 0.4); return false;
    }).then(() => { ele = null; V3.largar(a.p, 0.3); a.p.anda = a.p.forca = 0; a.olha(null, 0.4); a.mira(null, 0.4); });
  }

  // ===================== o que vai dentro da gaiola =====================
  const CHEIA = g.cx.slice(), M = new THREE.Matrix4(), V = new THREE.Vector3(), longe = () => !V3.naVista(g.x, 1.5, g.z, 0) || V3.longeDaCamera(g.x, 1.5, g.z) > 60;      // longe: ninguém está olhando esta gaiola de perto
  const noVolume = k => { M.multiplyMatrices(g.m, CHEIA[k].m); const [x, y, z] = [12, 13, 14].map(i => M.elements[i]); return {x, y, z}; };
  /** O volume k sai da gaiola ou entra nela. De perto ele sumiria no ar: por isso, só com a câmera longe. */
  function mexer(c, k, entra) {
    const v = CHEIA[k], q = {m: v.m.clone(), pele: v.pele}; let t = 0; g.cx[k] = q; GA.vestir(g);
    return c.tarefa(dt => { t = Math.min(1, t + dt / 0.4); const e = Math.max(1e-3, entra ? suave(t) : 1 - suave(t)); q.m.copy(v.m).scale(V.set(e, e, e)); q.m.elements[13] += (1 - e) * 0.8; if (t >= 1) { if (entra) g.cx[k] = v; else g.cx.length = k; } GA.desenhar(g); return t >= 1; });
  }

  V3.novaCena('reprocesso', {titulo: 'O reprocesso volta para o Flow', pronta: true, sempre: true, pausa: [60, 120], limite: 400, async roda(c) {
    let inteira = false; c.depois(() => { ele = null; if (inteira) return; Object.assign(g, LUGAR, {y: 0, ry: 0, s: 1, cx: CHEIA.slice()}); GA.vestir(g); GA.desenhar(g); V3.sombra(); });      // parou no meio: ela volta para o lugar, cheia
    if (!c.ensaio) { await c.espera(c.acaso(8, 16)); await c.quando(() => V3.pessoas.length < 40 || V3.pessoas.some(p => p.reserva && p.some && !p.espera)); }
    c.passo('alguém vem buscar o reprocesso'); const a = c.entra({x: 0, z: -99, some: true, luva: true}); c.segue(g, {de: [9, 13, 15]}); await a.entraPor('corredor', [[45, BEIRA], [X, BEIRA]], {vel: 3.3}); await a.vira(PI);
    c.passo('leva a gaiola pelo corredor da expedição e sobe o do Lado B'); await andar(c, a, IDA);
    c.passo('na bancada do Flow, confere o que veio'); a.pose('parado', 0.4); await a.anda([[2.85, -33.1], [3.7, -33.85], [FIM, -33.9]], {vel: 2.2, raio: 0.5}); await a.vira(0); a.segura('coletor'); await a.pose('coletor', 0.5);
    for (let n = 0; g.cx.length; n++) {                                // um volume por vez: mira, e ele sai. Com alguém olhando de perto, ela só vai conferindo
      const sai = c.ensaio || longe(), k = sai ? g.cx.length - 1 : Math.floor(c.acaso(0, g.cx.length)), o = noVolume(k); a.mira(o, 0.25); await a.pose(V3.mirar(a.p, o), 0.4, {antes: 0.2, depois: 0.3}); await c.espera(0.2); if (sai) await mexer(c, k, false); else await c.espera(0.4);
      if (n % 3 === 2) { a.mira(null, 0.3); await a.pose('coletor', 0.4); await c.espera(c.acaso(0.3, 0.8)); }
    }
    V3.sombra(); a.mira(null, 0.3); await a.pose('coletor', 0.35); await a.pose('parado', 0.45); a.solta('coletor');
    c.passo('traz a gaiola vazia de volta'); await a.anda([[6.5, -33.75], [FIM + ATRAS, -33], [FIM + ATRAS, FLOW]], {vel: 2.2, raio: 0.7}); await a.vira(-PI / 2); await andar(c, a, VOLTA);
    c.passo('o reprocesso está no lugar, e quem levou vai embora'); await c.espera(0.3); await a.saiPor('corredor', [[LUGAR.x + 3, BEIRA], [45, BEIRA]], {vel: 3.3});
    c.passo('ela vai enchendo de novo'); while (g.cx.length < CHEIA.length) { await c.espera(c.ensaio ? 0.3 : c.acaso(2, 6)); await c.quando(() => c.ensaio || longe()); await mexer(c, g.cx.length, true); }
    V3.sombra(); inteira = true;
  }});
}, 80);
