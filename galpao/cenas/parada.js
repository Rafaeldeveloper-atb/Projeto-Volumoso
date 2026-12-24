// Galpão 4D do volumoso · CENA: O RECEBIMENTO PARA. É o sinal de que o stage terminou e a saída vai começar. Os últimos volumes descem da mesa da
// bancada, alguém avisa com a mão, outro aperta o botão, a luz do sinaleiro passa de verde para vermelha e a esteira freia até parar. Aí cada um
// descansa do seu jeito.
// São duas partes: V3.recebimento é o que acontece na bancada, e continua parado depois que a câmera vai embora; a CENA, no fim do arquivo, é a
// câmera e a legenda. Só na página do galpão: a planilha não avisa quando o recebimento para, e o painel só mostra o que é de verdade.
'use strict';
V3.modulo('cena-parada', V3 => {
  const {px, pz} = V3, E = V3.esteiraCentral, PI = Math.PI, suave = k => k * k * (3 - 2 * k), entre = (a, b, k) => a + (b - a) * k;

  // ===================== o sinaleiro, na beira da bancada da direita: a lâmpada verde, a vermelha e o botão de parar =====================
  const X = px(1570) - 0.15, Z = pz(286) - 1.02, BOTAO = {x: X + 0.19, y: 2.74, z: Z, ry: 0}, LAMPADA = {x: X, y: 5.12, z: Z}; let luz = () => {};
  if (!V3.cfg.painel) {
    const o = V3.obra('esteira', V3.M.tinta), PRETO = '#20242c'; o.laje('#2c3242', X, 2.015, Z, 0.27, 0.05, 0.27, {rc: 0.05, b: 0.015}); o.cil('#b9bfc8', X, 3.26, Z, 0.036, 2.46, {seg: 12}); o.cubo('#f0c419', X + 0.03, BOTAO.y, Z, 0.2, 0.27, 0.2, {b: 0.035}); o.cil('#c8261f', X + 0.16, BOTAO.y, Z, 0.08, 0.07, {eixo: 'x', seg: 20, b: 0.022});
    for (const [y, h] of [[4.5, 0.09], [4.92, 0.05], [5.33, 0.07]]) o.cil(PRETO, X, y, Z, 0.165, h, {seg: 20, b: 0.02});
    const vidro = V3.geoDe(b => { for (let i = 0; i < 7; i++) b.cil(i % 2 ? '#ffffff' : '#cfcfcf', 0, (i - 3) * 0.05, 0, i % 2 ? 0.15 : 0.142, 0.05, {seg: 20, b: 0.008}); }), im = V3.instanciar(vidro, new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false}), 2); im.castShadow = im.receiveShadow = false; im.name = 'sinaleiro';
    const CORES = [['#25d366', '#0d4526'], ['#5b1410', '#ff2a1c']].map(l => l.map(c => new THREE.Color(c))); [4.72, LAMPADA.y].forEach((y, i) => im.setMatrixAt(i, V3.mtx(X, y, Z)));      // [recebendo, parado]: a verde e a vermelha
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: V3.tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 63); for (const [a, f] of [[0, 0.95], [0.22, 0.6], [0.5, 0.2], [1, 0]]) q.addColorStop(a, `rgba(255,42,24,${f})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, toneMapped: false})); halo.position.set(LAMPADA.x, LAMPADA.y, LAMPADA.z); halo.visible = false; halo.renderOrder = 5; V3.cena.add(im, halo);
    let desde = 0; luz = parado => { CORES.forEach((l, i) => im.setColorAt(i, l[+parado])); im.instanceColor.needsUpdate = true; if (parado && !halo.visible) desde = V3.agora(); halo.visible = parado; }; luz(false);
    V3.animar((dt, t, agora) => { if (!halo.visible) return; const s = (agora - desde) / 1000; halo.scale.setScalar(1.7 + 2.3 * Math.exp(-s * 3.2) + 0.14 * Math.sin(s * 3)); });      // acende com um clarão e fica pulsando de leve
  }

  // ===================== o que cada um faz =====================
  const MESA = pz(193), NA_CAIXA = l => ({p: [l * 0.43, -0.04, -0.12], f: [-l * 0.12, -0.25, 1], n: [-l, 0.12, 0], r: 0, fecha: 0.12}), DURA = 120;      // DURA: quantos segundos fica parado, se ninguém pedir a saída
  /** Quem abastece encosta na mesa, põe a última caixa nos roletes e a empurra: ela vai embora com as outras. */
  async function ultimaCaixa(c, a, espera) {
    const p = a.p, v = p.caixa, y0 = v.y, z0 = v.z, x0 = v.x; let t = 0; await c.espera(espera); V3.agarrar(p, v, {D: NA_CAIXA(1), E: NA_CAIXA(-1)}, 0.08); a.mira({x: x0, y: 2.2, z: MESA + 0.9}, 0.3); a.ajeita([p.x, MESA - 0.52], 0.85);
    await c.tarefa(dt => { t = Math.min(1, t + dt / 1.05); const k = suave(t), pousa = suave(Math.max(0, (t - 0.72) / 0.28)); v.z = entre(z0, MESA + 0.55, k); v.y = entre(y0 + 0.17 * suave(Math.min(1, t / 0.45)), 2.05 + v.h / 2 + 0.01, pousa); return t >= 1; });
    v.desce(); V3.largar(p, 0.34); a.mira(v, 0.3); await a.pose('parado', 0.45); await a.ajeita([p.casa.x, p.casa.z + 0.14], 0.8);
  }
  /** O aviso com a mão, para os outros três. */
  async function avisa(c, a, para) { a.mira(V3.rosto(para.p), 0.35); a.pose('parado', 0.4); await a.ajeita([a.x - 0.04, a.z - 0.12], 0.5); a.vira(PI / 2 + 0.42, 2.6); await a.pose('pare', 0.42, {antes: 0.35, depois: 0.4}); await c.espera(0.95); }
  /** Quem está do lado do sinaleiro aperta o botão com a palma da mão. */
  async function aperta(c, a, de, aoApertar) {
    const olho = V3.rosto(de.p), b = Object.assign({}, BOTAO); a.mira(olho, 0.35); await c.espera(0.4); a.gesto('concorda', {olho}); a.pose('parado', 0.4); await a.ajeita([a.x + 0.06, Z - 0.56], 0.8); a.mira(b, 0.25);
    V3.agarrar(a.p, b, {D: {p: [0.05, 0.02, 0], f: [-0.12, 0.96, 0.1], n: [-1, -0.12, 0], r: 0, fecha: 0.08}}, 0.42); await c.espera(0.44); let t = 0; await c.tarefa(dt => { t = Math.min(1, t + dt / 0.09); b.x = BOTAO.x - 0.05 * t; return t >= 1; }); aoApertar(); await c.espera(0.3); b.x = BOTAO.x; V3.largar(a.p, 0.4, 'D'); await c.espera(0.4);
  }

  // ===================== o recebimento parado =====================
  let agora = null;                                                    // {c: a rodada, vermelha, pronto: parou de vez, volta: já pode voltar}
  async function roteiro(c, e) {
    const [b1, b2, f1, f2] = await c.junto(['bancada-1', 'bancada-2', 'flow-1', 'flow-2'].map(n => c.chama(n))), todos = [b1, b2, f1, f2], volumes = [...E.mesa, f1.p.caixa, f2.p.caixa];
    c.depois(() => { for (const a of todos) { a.mira(null, 0.3); V3.largar(a.p, 0.01); } for (const v of volumes) if (!v.cresce) v.volta(); });
    const olham = (alvo, seg = 0.35) => todos.forEach((a, i) => { a.mira(alvo, seg + i * 0.05); });
    c.passo('os últimos volumes descem'); E.fechar(true); for (const v of E.mesa) v.desce(); const servem = [ultimaCaixa(c, f1, 0.6), ultimaCaixa(c, f2, 0.9)];
    const aviso = c.espera(1.5).then(() => { c.passo('alguém da bancada avisa que acabou'); return avisa(c, b1, f1); });
    const botao = c.espera(2.1).then(() => aperta(c, b2, b1, () => { e.vermelha = true; luz(true); c.passo('a luz fica vermelha'); olham(LAMPADA); }));
    const freio = c.quando(() => e.vermelha).then(() => { let t = 0; return c.tarefa(dt => { t = Math.min(1, t + dt / 1.9); E.ritmo = 1 - suave(t); return t >= 1; }); });
    await c.junto([...servem, aviso, botao, freio]);
    c.passo('recebimento parado'); e.pronto = true; const vai = () => e.volta, descanso = [], junto = q => { q.catch(() => {}); descanso.push(q); }, UMA = V3.pose('umaNaCintura', {cE: [0, 0], cD: [0, 0]});      // UMA: sem o pé para trás, porque ali há um palete
    // cada um descansa do seu jeito; os dois que abasteciam conversam, e os da bancada olham em volta
    junto((async () => { b1.mira(null, 0.5); b1.pose('cintura', 0.6); while (!vai()) { await c.espera(c.acaso(2.6, 4.6), vai); if (vai()) return; b1.mira(c.sorteia([V3.rosto(b2.p), V3.rosto(f1.p), {x: E.x, y: 2, z: -20}]), 0.6); await b1.pose(b1.p.pose === 'cintura' ? UMA : 'cintura', 0.7); } })());
    junto((async () => { b2.mira(null, 0.5); await c.espera(0.2); b2.pose('cruza', 0.65); await b2.vira(-PI / 2 - 0.3, 2); while (!vai()) { await c.espera(c.acaso(3, 5), vai); if (vai()) return; b2.mira(c.sorteia([V3.rosto(b1.p), V3.rosto(f2.p), {x: E.x, y: 2, z: -18}]), 0.6); } })());
    junto((async () => {
      f1.mira(null, 0.4); f2.mira(null, 0.4); f1.pose('enxuga', 0.5).then(() => c.espera(0.7)).then(() => f1.pose('umaNaCintura', 0.6)).catch(() => {}); await c.espera(0.35); await f2.pose('alonga', 0.7, {antes: 0.1, depois: 0.2}); await c.espera(0.8); await f2.pose('parado', 0.7); if (vai()) return;
      const o1 = V3.rosto(f1.p), o2 = V3.rosto(f2.p); f1.mira(o2, 0.4); f2.mira(o1, 0.4); await c.junto([f1.vira(0.75, 2.2), f2.vira(-0.75, 2.2)]); let fala = 0;
      for (let vez = 0; !vai(); vez++) {
        const [a, b, olho] = vez % 2 ? [f1, f2, o1] : [f2, f1, o2]; for (let i = 0; i < 2 && !vai(); i++) { fala = (fala + 1 + Math.floor(c.acaso(0, V3.FALA.length - 1))) % V3.FALA.length; await a.pose(V3.FALA[fala], c.acaso(0.4, 0.55), {antes: 0.12, depois: 0.35}); await c.espera(c.acaso(0.4, 0.9), vai); }
        b.gesto('concorda', {olho, vezes: 1}); await a.pose(c.sorteia(['parado', 'umaNaCintura', 'cruza']), 0.6); await c.espera(c.acaso(0.8, 2.2), vai);
      }
    })());
    // até a saída que vem depois terminar. Outro stage, o passeio ou dois minutos sem ninguém pedir a saída também fazem o recebimento voltar
    let t = 0, saiu = false; await c.tarefa(dt => { const sai = V3.cenas.tocando('saida'); t += dt; saiu = saiu || sai; return e.volta || V3.cenas.tocando('stage') || (!!V3.noPasseio && V3.noPasseio()) || (saiu ? !sai : t > DURA); }); e.volta = true; await c.junto(descanso);
    c.passo('o recebimento volta'); luz(false); E.fechar(false); t = 0; for (const a of todos) { a.mira(null, 0.4); a.pose('parado', 0.4); }
    await c.junto([c.tarefa(dt => { t = Math.min(1, t + dt / 1.5); E.ritmo = suave(t); return t >= 1; }), ...todos.map(async a => { const l = a.p.casa; await a.vira(l.ry, 2.8); await a.ajeita([l.x, l.z], 0.9); }), c.espera(0.5).then(() => { for (const v of volumes) v.volta(0.6); })]); await c.junto(todos.map(a => a.pose(a.p.casa.pose, 0.6)));
  }
  V3.recebimento = {
    get parado() { return !!agora; },
    /** Para o recebimento. Devolve como está indo: {vermelha, pronto, c}; c.limpar() desfaz tudo na hora. */
    parar(ensaio) {
      if (agora) agora.c.limpar(); const c = V3.cenas.abrir('bancada-parada'), e = agora = {c, vermelha: false, pronto: false, volta: false}; c.ensaio = !!ensaio;
      c.depois(() => { E.ritmo = 1; E.fechar(false); luz(false); if (agora === e) agora = null; }); roteiro(c, e).catch(q => { if (!q.parou) throw q; }).finally(() => c.limpar()); return e;
    },
    /** Volta a receber, com cada um andando para o posto dele. */
    voltar() { if (agora) agora.volta = true; },
  };

  // ===================== a cena =====================
  V3.novaCena('parada', {titulo: 'O recebimento para', pronta: true, pode: () => !V3.cfg.painel, async roda(c) {
    let foi = false; const e = V3.recebimento.parar(c.ensaio); c.depois(() => { if (!foi) e.c.limpar(); });                    // parou no meio: tudo volta. Foi até o fim: o recebimento continua parado
    const r = V3.livre(), empe = (r.x1 - r.x0) / (r.y1 - r.y0) < 0.8, camera = (p, a, seg, fov) => { if (empe) { a[0] = 14.35; p = p.map((q, i) => a[i] + (q - a[i]) * 1.38); } c.camera(p, a, seg, fov); };      // tela em pé: mais longe e no meio dos quatro
    camera([17, 8.6, -20.5], [14.6, 2.5, -33.4], 1.8, 44); await c.quando(() => e.vermelha || e.c.limpa); camera([16.5, 7.7, -22.2], [14.9, 2.6, -33.2], 4.6, 42);      // a luz acendeu: a câmera chega mais perto, bem devagar
    await c.quando(() => e.pronto || e.c.limpa); c.legenda('Recebimento parado'); await c.espera(2.8); foi = true;
    if (c.ensaio) { V3.recebimento.voltar(); await c.quando(() => e.c.limpa); }
  }});
}, 80);
