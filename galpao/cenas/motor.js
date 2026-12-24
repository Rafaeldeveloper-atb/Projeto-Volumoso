// Galpão 4D do volumoso · MOTOR DAS CENAS: quem entra, por onde anda, que gesto faz e em que ordem.
//
// Uma cena é uma função assíncrona, um passo depois do outro. O guia com exemplos é galpao/LEIA-ME.md.
//   V3.novaCena('nome', {titulo, pronta, pode, sempre, limite, pausa: [min, max], async roda(c, dados) { ... }})
//     pronta: false = só roda no ensaio (?cena=nome); true = entra no ar.   pode: () => dá para fazer agora?
//     sempre: true = roda sozinha, de novo e de novo, com uma pausa sorteada entre uma volta e outra.
//     limite: quantos segundos ela pode durar (150, se não disser). Passou disso, ela se desfaz.
// Dentro dela, c é a rodada de agora:
//   c.entra({x, z, ry, pose})   alguém emprestado para a cena          await c.chama('ps')      quem já mora no galpão
//   await c.espera(2)           segundos do galpão                     await c.quando(() => …)  até a condição valer
//   await c.junto([a, b])       ao mesmo tempo                         c.passo('texto')         o que acontece agora
//   await c.camera(p, a, seg)   leva a câmera                          c.segue(ator)            a câmera acompanha
//   c.traz(objeto3D)            objeto que só existe nesta cena        await c.toca('outra')    uma cena dentro da outra
//   await c.bip(ator, alvo)     o feixe do coletor até o alvo          await c.tela('painel')   a réplica do sistema ao lado
//   c.gaiola(x, z)              uma gaiola só desta cena               c.prende(p)             a gaiola do turno espera a cena
//   c.depois(f)                 desfaz algo quando esta cena acabar    c.depoisDeTudo(f)       só quando a de fora acabar
// E cada ator:
//   await a.anda([[x, z], …])   por um caminho de curvas macias        await a.vira([x, z])     vira para um ponto
//   await a.pose('bipar', 0.3)  troca de pose aos poucos               a.olha([x, z])           só a cabeça
//   await a.gesto('bipar', {alvo})   um gesto inteiro                  a.mira({x, y, z})        a cabeça segue um ponto (null: solta)
//   await a.aparece()           no lugar, sem vir andando              await a.desaparece()
//   a.segura('coletor')         na mão, até soltar                     a.naMao('prancheta')    onde está o que ela segura
//   await a.empurra(g, […])     empurra alguma coisa                   await a.leva(p)         leva a gaiola do turno para a expedição
//   await a.ajeita([x, z], 0.8)   passinhos curtos, sem virar: para encostar numa mesa ou sair dela
//   await a.volta()             volta andando para o posto dela        a.vaiEmbora(…)          sai sozinha enquanto a cena segue
//   await a.entraPor('expedicao', […])   e   await a.saiPor('expedicao', […])   (quem sai por uma passagem some)
// Acabou, parou no meio ou deu erro: gente, objetos e câmera voltam sozinhos ao que eram.
'use strict';
V3.modulo('cenas', V3 => {
  const {CASA, PASSAGENS} = V3, cenas = new Map(), tarefas = new Set(), rodadas = new Set(), PAROU = {parou: true}, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const volta = a => Math.atan2(Math.sin(a), Math.cos(a)), limite = (v, m) => Math.max(-m, Math.min(m, v)), ponto = o => (Array.isArray(o) ? o : [o.x, o.z]);
  const letreiro = document.getElementById('legenda'), FEIXE = new THREE.MeshBasicMaterial({color: '#ff2418', vertexColors: true, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false}), ALTO = new THREE.Vector3(0, 1, 0);
  // a luz do leitor: um leque fraco, da janela do coletor até o alvo, e a linha viva em cima dele. De z 0 a -1, com largura 1; cada bip estica o seu
  const LEQUE = new THREE.BufferGeometry(); { const p = [], c = [], tri = (...l) => { for (const [x, y, z, a] of l) { p.push(x, y, z); c.push(1, 1, 1, a); } }; tri([0, 0, 0, 0.85], [-0.5, 0, -1, 0.3], [0.5, 0, -1, 0.3]); for (const [h, a] of [[0.045, 0.4], [0.014, 1]]) tri([-0.5, -h, -0.985, a], [0.5, -h, -0.985, a], [0.5, h, -0.985, a], [-0.5, -h, -0.985, a], [0.5, h, -0.985, a], [-0.5, h, -0.985, a]); LEQUE.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); LEQUE.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); }

  // o clarão do bip em cima do QR: abre e apaga; os que já apagaram servem para o próximo
  const CLARAO = V3.tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.2, 'rgba(255,240,130,.95)'); q.addColorStop(0.45, 'rgba(255,210,0,.5)'); q.addColorStop(1, 'rgba(255,200,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), claroes = [];
  { const a = new THREE.Mesh(LEQUE, FEIXE), b = new THREE.Sprite(new THREE.SpriteMaterial({map: CLARAO, transparent: true, depthWrite: false, depthTest: false, toneMapped: false})); let n = 0; for (const o of [a, b]) { o.frustumCulled = false; o.scale.setScalar(1e-4); V3.cena.add(o); } V3.animar(() => { if (n < 4 && ++n === 4) V3.cena.remove(a, b); }); }      // já na abertura a placa de vídeo prepara a luz do leitor e o clarão: o primeiro bip não engasga
  const clarao = () => claroes.find(s => !s.parent) || (claroes.push(new THREE.Sprite(new THREE.SpriteMaterial({map: CLARAO, transparent: true, depthWrite: false, depthTest: false, toneMapped: false}))), claroes[claroes.length - 1]);

  // ===================== caminho de curvas macias =====================
  // Um ponto pode levar uma condição: [x, z, () => livre]. Quem chega espera ali até ela valer.
  V3.trilha = (pts, raio = 1.2) => {
    pts = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 0.01); const l = [], porta = [];
    pts.forEach((p, i) => {
      if (p[2]) porta.push({i: l.length, livre: p[2]}); if (!i || i === pts.length - 1) { l.push([p[0], p[1]]); return; }
      const a = pts[i - 1], b = pts[i + 1], la = dist(a, p), lb = dist(b, p), r = Math.min(raio, la * 0.48, lb * 0.48), q0 = [0, 1].map(k => p[k] + (a[k] - p[k]) / la * r), q1 = [0, 1].map(k => p[k] + (b[k] - p[k]) / lb * r);
      for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; l.push([0, 1].map(e => u * u * q0[e] + 2 * u * t * p[e] + t * t * q1[e])); }
    });
    const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + dist(l[i], l[i - 1])); let i = 1;
    return {pts: l, tot: d[d.length - 1], portas: porta.map(p => ({d: d[p.i], livre: p.livre})), em: s => {
      while (i > 1 && s < d[i - 1]) i--; while (i < l.length - 1 && s > d[i]) i++; if (l.length < 2) return {x: l[0][0], z: l[0][1], ry: null};
      const a = l[i - 1], b = l[i], k = Math.max(0, Math.min(1, (s - d[i - 1]) / (d[i] - d[i - 1]))); return {x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, ry: Math.atan2(b[0] - a[0], b[1] - a[1])};
    }};
  };

  // Uma pessoa por vez em cada passagem; na da expedição, a gaiola que vem vindo tem a preferência.
  const cruzando = (q, eu) => q.com && q.com !== eu && !q.com.some && Math.hypot(q.com.x - q.x, q.com.z - q.z) < 11.5;
  const gaiolaVindo = () => !!V3.saida && V3.saida.indo().some(g => g.falta < 36 && g.x > CASA.X0 - 4);      // a uns 5 segundos do portão, ou menos
  const livre = (q, p) => { if (cruzando(q, p) || (q.nome === 'expedicao' && gaiolaVindo())) return false; q.com = p; return true; };

  // ===================== ator: uma pessoa dentro de uma cena =====================
  class Ator {                                                         // p.em: a rodada em que a pessoa está; p.casa: o lugar de quem mora no galpão
    constructor(c, p) { this.c = c; this.p = p; c.atores.add(this); }
    get x() { return this.p.x; }
    get z() { return this.p.z; }
    get ry() { return this.p.ry; }
    anda(pts, o = {}) { const p = this.p, vel = o.vel || 2.9; return this.c.percorre(p, pts, Object.assign({vel}, o, {passo: v => { p.anda = Math.min(1, v / (vel * 0.55)); }})).then(() => { p.anda = 0; }); }
    vira(alvo, gira = 3.4) {
      const p = this.p, para = () => (typeof alvo === 'number' ? alvo : Math.atan2(ponto(alvo)[0] - p.x, ponto(alvo)[1] - p.z));
      return this.c.tarefa(dt => { const d = volta(para() - p.ry), k = Math.min(1, Math.abs(d) * 2); p.ry += limite(d, gira * dt * Math.max(0.25, k)); p.anda = Math.min(0.5, k * 0.5); if (Math.abs(d) > 0.01) return false; p.anda = 0; return true; });
    }
    /** Passinhos curtos até um ponto bem perto, sem virar o corpo: para sair de uma mesa ou encostar nela sem dar uma passada inteira. */
    ajeita([x, z], seg = 0.8) { const p = this.p, x0 = p.x, z0 = p.z; let t = 0; return this.c.tarefa(dt => { t = Math.min(1, t + dt / seg); const k = t * t * (3 - 2 * t); p.x = x0 + (x - x0) * k; p.z = z0 + (z - z0) * k; return t >= 1; }); }
    olha(alvo, seg = 0.4) { const p = this.p, de = p.olha || 0, para = alvo ? limite(volta(Math.atan2(ponto(alvo)[0] - p.x, ponto(alvo)[1] - p.z) - p.ry), 1.1) : 0; let t = 0; return this.c.tarefa(dt => { t = Math.min(1, t + dt / seg); p.olha = de + (para - de) * t * t * (3 - 2 * t); return t >= 1; }); }
    pose(pose, seg = 0.4, o) { V3.posar(this.p, pose, seg, o); return this.c.espera(seg); }
    /** Olha para um ponto do galpão ({x, y, z}), corpo parado; null: volta a olhar para onde a pose manda. */
    mira(alvo, seg) { V3.olhar(this.p, alvo, seg); }
    /** Um gesto inteiro, com começo, meio e fim: ver V3.GESTOS, em cenas/poses.js. */
    gesto(nome, o) { return V3.GESTOS[nome](this, o); }
    /** Aparece no lugar, sem vir andando (quem entrou com vulto: 0), e some do mesmo jeito. */
    aparece(seg = 0.45) { V3.surgir(this.p, seg); return this.c.espera(seg); }
    desaparece(seg = 0.4) { this.c.atores.delete(this); V3.sumir(this.p, seg); return this.c.espera(seg); }
    segura(nome) { V3.segurar(this.p, nome); }
    solta(nome) { V3.soltar(this.p, nome); }
    empurra(coisa, pts, o = {}) {                                      // a coisa vai pelo caminho e a pessoa vai atrás dela, com as mãos na barra
      const p = this.p, longe = o.longe || 1.95; V3.posar(p, 'empurrar', 0.35);
      return this.c.percorre(coisa, pts, Object.assign({vel: 2.6, raio: 2.2, gira: 2.2}, o, {passo: v => { p.x = coisa.x - Math.sin(coisa.ry) * longe; p.z = coisa.z - Math.cos(coisa.ry) * longe; p.ry = coisa.ry; p.anda = Math.min(1, v / 1.4); if (coisa.desenha) coisa.desenha(); }})).then(() => { p.anda = 0; });
    }
    /** Onde está agora o que a pessoa segura: {x, y, z}. */
    naMao(nome) { const o = Object.values(this.p.mao).find(o => o.nome === nome); if (!o) return null; if (!o.centro) { o.malha.geometry.computeBoundingSphere(); o.centro = o.malha.geometry.boundingSphere.center; } return o.centro.clone().applyMatrix4(o.malha.matrix); }
    /** Leva uma gaiola do turno do lugar dela até a expedição, onde os dois somem: mesmo que a cena pare, os dois chegam lá. */
    leva(p) { this.c.atores.delete(this); V3.tempo.levar(p, this.p); return this.c.quando(() => !V3.tempo.saindo(p)); }
    /** Volta andando para o lugar e a pose de quem mora no galpão. */
    async volta(pts = [], o) { const l = this.p.casa; await this.anda([...pts, [l.x, l.z]], o); await this.vira(l.ry); await this.pose(l.pose, 0.4); }
    async entraPor(nome, pts = [], o) {
      const q = PASSAGENS[nome], p = this.p; p.some = p.espera = true; p.x = q.fora; p.z = q.pe; p.ry = -q.lado * Math.PI / 2; await this.c.quando(() => { if (!livre(q, p)) return false; p.some = p.espera = false; return true; }).catch(e => { p.espera = false; throw e; }); await this.anda([[q.x - q.lado * 3, q.pe], ...pts], o);
    }
    /** Sai por uma passagem. Ocupada, a pessoa espera a vez no último ponto de pts, que fica fora do caminho de quem entra e de quem sai: parada na boca, ela trancaria quem já está com a vez, e os dois ficariam ali para sempre. */
    async saiPor(nome, pts = [], o) { const q = PASSAGENS[nome], p = this.p, vez = () => livre(q, p); await this.anda([...pts.map((t, i) => (i === pts.length - 1 ? [t[0], t[1], vez] : t)), [q.x - q.lado * 3, q.pe, vez], [q.fora, q.pe]], o); this.sai(); }
    /** Vai embora sozinho, por este caminho e pela passagem, enquanto a cena segue ou já acabou. */
    vaiEmbora(nome, pts) { const c = new Rodada('embora', {}); rodadas.add(c); this.c.atores.delete(this); this.c = c; c.atores.add(this); this.saiPor(nome, pts).catch(e => { if (e !== PAROU) throw e; }).finally(() => c.limpar()); }
    sai() {                                                            // fora de cena: quem mora aqui volta ao lugar e à pose dele
      const p = this.p, l = p.casa; this.c.atores.delete(this); if (p.casa && p.em !== this.c) return; p.anda = p.embalo = 0; p.em = null; if (!l) { p.some = true; V3.soltar(p); return; }      // outra cena já chamou: fica com ela
      p.x = l.x; p.z = l.z; p.ry = l.ry; p.olha = l.olha; if (p.pose !== l.pose) V3.posar(p, l.pose, 0.4);
    }
  }

  // ===================== rodada: uma cena acontecendo =====================
  class Rodada {
    constructor(nome, o) { this.nome = nome; this.pai = o.pai || null; this.sempre = !!o.sempre; this.viva = true; this.comCamera = !!o.camera; this.ensaio = !!o.ensaio; this.atores = new Set(); this.coisas = []; this.filhas = []; this.n = 0; this.alvo = null; }
    // f(dt) a cada quadro, até devolver true. As outras esperas são feitas com esta.
    tarefa(f) { const q = !this.viva ? Promise.reject(PAROU) : new Promise((ok, nao) => tarefas.add({c: this, f, ok, nao})); q.catch(() => {}); return q; }
    espera(seg, ate) { let t = 0; return this.tarefa(dt => (t += dt) >= seg || (!!ate && !!ate())); }      // ate(): alguma coisa aconteceu, não espera mais
    quando(f) { return this.tarefa(() => !!f()); }
    passagemLivre(q, p) { return livre(q, p); }                       // reserva a passagem do portão para esta pessoa
    junto(l) { return Promise.all(l); }
    acaso(a, b) { return a + Math.random() * (b - a); }
    sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
    entra(o) { const p = V3.figurante(Object.assign({pose: 'parado'}, o)); if (!p) throw new Error('não há mais lugar para gente no galpão'); return new Ator(this, p); }
    async chama(nome) {                                                // uma cena com câmera tira a pessoa da cena que roda sempre; entre iguais, espera a vez
      const p = V3.quem(nome); if (!p) throw new Error('ninguém se chama ' + nome); if (p.em && (this.sempre || !p.em.sempre)) await this.quando(() => !p.em);
      const antes = p.em; p.em = this; if (antes) antes.limpar(); return new Ator(this, p);
    }
    prende(p) { p.presa = true; this.depois(() => { p.presa = false; }); }                // esta gaiola do plano não sai pela hora do turno enquanto a cena trabalha com ela
    gaiola(x, z, o) { const g = V3.gaiolaSolta(x, z, o); g.desenha = () => { g.s = Math.max(0, Math.min(1, 1 - (Math.max(CASA.X0 - g.x, g.x - CASA.X1) - 0.6) / 3)); V3.gaiolas.desenhar(g); }; g.desenha(); this.depois(() => V3.gaiolas.apagar(g)); return g; }      // só desta cena; some fora da parede
    depois(f) { this.coisas.push(f); }
    depoisDeTudo(f) { let c = this; while (c.pai) c = c.pai; c.depois(f); }
    traz(o) { V3.cena.add(o); this.depois(() => V3.cena.remove(o)); return o; }
    /** Acabou, mas ninguém some: a cena fica como está, com a pessoa ali, até alguém fechar. */
    async ficar(a) { this.fica = true; for (;;) await a.gesto('espera', {rua: a.frente && a.frente.alvo}); }
    async tela(nome, o) { const t = V3.replica.abrir(nome, o); this.depois(() => t.fechar()); await this.quando(() => t.pronta() || t.falhou()); if (t.falhou()) t.fechar(); else t.comecar(); return t; }      // sem a página do sistema, a cena segue sem ela (ver cenas/replica.js)
    /** Um clarão que abre e apaga num ponto do galpão. */
    acende(o, tam) { const f = clarao(); let t = 0; f.position.set(o.x, o.y, o.z); f.renderOrder = 7; this.traz(f); this.tarefa(dt => { t = Math.min(1, t + dt / 0.55); f.scale.setScalar(tam * (0.25 + 0.75 * Math.sqrt(t))); f.material.opacity = 0.95 * (1 - t) ** 1.4; return t >= 1; }).then(() => V3.cena.remove(f), () => {}); }
    async bip(ator, alvo, {anel = alvo} = {}) {                        // alvo: {x, y, z}. A luz vermelha sai da janela do coletor até ele, um clarão abre em cima e o anel amarelo marca o chão. anel: a gaiola que esse bip acendeu, ou false
      const m = this.traz(new THREE.Mesh(LEQUE, FEIXE)), de = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(); let t = 0; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 6; if (anel) V3.gaiolas.onda(anel.x, anel.z);
      this.acende(alvo, 1.5); if (anel && anel !== alvo) this.acende({x: anel.x, y: 2.75, z: anel.z + 0.8}, 3.4);
      const luz = () => { const q = V3.noObjeto(ator.p, 'coletor', 0, 0.05, -0.24); if (q) de.copy(q); else de.set(ator.x, 2.9, ator.z); z.set(de.x - alvo.x, de.y - alvo.y, de.z - alvo.z); x.crossVectors(ALTO, z).normalize().multiplyScalar(0.02 + 0.38 * Math.min(1, t / 0.05, Math.max(0, (0.28 - t) / 0.07))); y.crossVectors(z, x).normalize(); m.matrix.makeBasis(x, y, z).setPosition(de); m.matrixWorldNeedsUpdate = true; };
      luz(); await this.tarefa(dt => { t += dt; luz(); return t >= 0.28; }); V3.cena.remove(m);
    }
    percorre(o, pts, {vel = 2.9, raio = 1.2, acel = 3.2, gira = 6, embalo, fixo, passo, teto} = {}) {      // o: qualquer coisa com x, z e ry; embalo: não freia no fim (vem outro trecho em seguida); fixo: anda sem virar; teto(): a velocidade máxima agora (quem vai na frente segura quem vem atrás)
      const t = V3.trilha([[o.x, o.z], ...pts], raio); let d = 0, v = o.embalo || 0; o.embalo = 0; if (this.ensaio) this.riscar(t.pts);
      return this.tarefa(dt => {
        const freio = v * v / (2 * acel) + 1, porta = t.portas.find(q => q.d > d - 0.01 && q.d - d < freio && !q.livre()), falta = (porta ? porta.d : t.tot) - d, para = porta || !embalo ? Math.sqrt(2 * acel * Math.max(0, falta)) : vel, alvo = t.em(Math.min(t.tot, d + 0.05)).ry, dif = alvo === null || fixo ? 0 : volta(alvo - o.ry);
        v = Math.min(v + acel * dt, vel * Math.max(0, Math.cos(limite(dif, Math.PI / 2))), para, teto ? teto() : vel); d += Math.min(v * dt, Math.max(0, falta)); const e = t.em(d);
        o.x = e.x; o.z = e.z; o.ry += limite(dif * Math.min(1, dt * 9), gira * dt); if (passo) passo(Math.abs(dif) > 1.2 ? vel * 0.3 : v); if (t.tot - d > 0.004) return false; if (embalo) o.embalo = v; return true;
      });
    }
    camera(p, a, seg = 1.6, fov) { this.alvo = null; if (!this.comCamera || !V3.filmar(p, a, seg, fov)) return Promise.resolve(); return this.espera(seg); }
    segue(o, {de = [7, 8.5, 11], alto = 1.6, macio = 2.6} = {}) {        // até a próxima c.camera() ou o fim da cena
      const s = this.alvo = {}, a = new THREE.Vector3(), b = new THREE.Vector3();
      this.tarefa(dt => { if (this.alvo !== s || !this.comCamera) return true; const k = 1 - Math.exp(-dt * macio); a.set(o.x, alto, o.z); b.set(a.x + de[0], a.y + de[1], a.z + de[2]); V3.ctl.target.lerp(a, k); V3.cam.position.lerp(b, k); return false; });
    }
    passo(texto) { const l = V3.cenas.diario; this.n++; l.push({cena: this.nome, n: this.n, texto}); if (l.length > 300) l.shift(); if (this.ensaio) this.legenda(`${this.n} · ${texto}`); }
    legenda(texto) { letreiro.textContent = texto; letreiro.hidden = !texto; this.falou = true; }
    async toca(nome, dados) { const f = rodar(nome, dados, {pai: this, camera: this.comCamera, ensaio: this.ensaio, sempre: this.sempre}); this.filhas.push(f); if (!await f.fim) throw PAROU; }
    riscar(pts) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, 0.05, z))), new THREE.LineBasicMaterial({color: '#FF2E9A', toneMapped: false})); this.traz(l); }      // no ensaio, o caminho aparece no chão
    limpar() {
      if (this.limpa) return; this.limpa = true; this.viva = false; this.alvo = null; for (const t of [...tarefas]) if (t.c === this) { tarefas.delete(t); t.nao(PAROU); }
      for (const f of this.filhas) f.limpar(); for (const a of [...this.atores]) a.sai(); for (const f of this.coisas.reverse()) f(); if (this.falou) { letreiro.hidden = true; letreiro.textContent = ''; } rodadas.delete(this);
    }
  }

  function rodar(nome, dados, o) {
    const d = cenas.get(nome), c = new Rodada(nome, o); rodadas.add(c);
    c.fim = (async () => { try { await d.roda(c, dados || {}); return true; } catch (e) { if (e !== PAROU) throw e; return false; } finally { c.limpar(); } })(); return c;
  }
  async function repetir(nome) { const {pausa: [a, b] = [1, 4]} = cenas.get(nome); for (;;) { await rodar(nome, null, {sempre: true}).fim; await new Promise(ok => { let t = a + Math.random() * (b - a); tarefas.add({c: null, f: dt => (t -= dt) <= 0, ok, nao: ok}); }); } }

  // ===================== o que o resto do galpão usa =====================
  V3.novaCena = (nome, d) => { cenas.set(nome, d); };
  V3.cenas = {
    lista: cenas, diario: [],                                          // diario: os passos que já aconteceram (o teste confere)
    tocar(nome, dados, o = {}) {                                       // promessa (true = foi até o fim), ou null quando a cena não está pronta, não pode agora ou o aparelho pede pouco movimento
      const d = cenas.get(nome); if (!d || V3.calmo || (!d.pronta && !o.ensaio) || (d.pode && !d.pode())) return null;
      const ja = [...rodadas].find(c => c.nome === nome); if (ja && !ja.fica) return ja.fim; for (const c of [...rodadas]) if (c.principal) c.limpar();      // uma cena com câmera de cada vez
      const c = rodar(nome, dados, Object.assign({camera: true}, o)); let t = 0; c.principal = true;
      c.tarefa(dt => !c.fica && (t += dt) > (d.limite || 150)).then(() => c.limpar(), () => {}); return c.fim;      // nenhuma cena prende a tela: se passar do limite, em segundos, ela se desfaz
    },
    /** Uma rodada sem roteiro, sem câmera e sem hora de acabar, para quem dirige as pessoas de fora (js/diretor.js). Quem abriu fecha: c.limpar(). */
    abrir(nome) { const c = new Rodada(nome, {}); c.fica = true; rodadas.add(c); return c; },
    parar(nome) { for (const c of [...rodadas]) if (!nome || c.nome === nome) c.limpar(); },
    tocando: nome => [...rodadas].some(c => c.nome === nome),
    ocupado: nome => { for (const c of rodadas) if (!c.sempre && !c.fica && (!nome || c.nome === nome)) return true; return false; },      // alguma cena andando (ou esta), fora as que rodam sempre e as que já acabaram e esperam o Fechar
    soltarCamera() { for (const c of rodadas) { c.comCamera = false; c.alvo = null; } },      // quem está olhando mexeu na câmera: ela é dele
  };
  let comecou = false;
  V3.animar(dt => {
    if (!comecou) { comecou = true; if (!V3.calmo) for (const [nome, d] of cenas) if (d.sempre && d.pronta && nome !== V3.cfg.cena) repetir(nome); }
    for (const t of [...tarefas]) { if (!tarefas.has(t)) continue; let fim; try { fim = t.f(dt); } catch (e) { tarefas.delete(t); t.nao(e); continue; } if (fim) { tarefas.delete(t); t.ok(); } }
  });
}, 72);
