// Galpão 4D do volumoso · SAÍDA: leva qualquer gaiola do lugar dela até o fim do corredor da expedição, empurrada por uma pessoa, sem
// encostar em nada. No fim do arquivo está a CENA de demonstração.
//   V3.saida.caminho(g)          por onde ela sai (só calcula): {tipo, tot, etapas, em(d)}; null se o lugar não for de rua nem de sombra
//   V3.saida.livre(g)            true quando ninguém está usando a faixa por onde ela passa
//   V3.saida.levar(g, p, {aoFim})   a pessoa p aparece junto da gaiola g, assim que a faixa dela estiver livre, e a leva até as duas sumirem, mesmo
//                                que a cena pare; no fim, aoFim(true). Devolve false, sem fazer nada, quando não dá: lugar sem caminho, ninguém
//                                para levar ou aparelho que pede pouco movimento
//   V3.saida.parar(g)            para no ato: some com a gaiola e com quem leva, devolve as vizinhas e chama aoFim(false). Aceita o id; sem nada, para todas
//   V3.saida.indo()              [{x, z, lado, falta}] de cada gaiola que está saindo ou esperando a vez; falta: a distância até o fim
//   V3.saida.maximo              quantas andam ao mesmo tempo
// Para outra gaiola que ande pelos mesmos corredores (a do reprocesso, em goleiro.js):
//   V3.saida.lista               as que estão saindo, por dentro: c (o caminho), d (quanto já andou) e v (a velocidade). Só para ler
//   V3.saida.freios              funções f(a): até que distância do caminho dela a gaiola a pode ir agora (Infinity: sem limite)
//   V3.saida.por(a, dt)          põe a gaiola a.g e quem a leva, a.quem, no ponto a.d do caminho a.c: o corpo, o olhar e as mãos
// Na página do galpão a rota vai numa etiqueta em cima de quem leva; no painel, num rótulo (js/rotulos.js), que lê g.quem.
// Por onde sai: pelo MEIO da rua, quando a frente está livre; pelo VÃO de trás, quando a carretilha ou uma ilhota tapa a frente (atrás da Rua 1
// há espaço); a da sombra do Lado B, pelo meio das duas fileiras dela; a do Lado A, de lado, direto para o corredor. Na rua a gaiola não gira.
'use strict';
V3.modulo('saida', V3 => {
  const {pz, CASA, GAIOLA} = V3, GA = V3.gaiolas, PI = Math.PI;
  const MW = GAIOLA.w / 2 + 0.0225, MD = GAIOLA.d / 2 + 0.0225;        // meia largura e meio fundo da gaiola, com a borda zebrada
  const ZB = pz(1488), FIM = CASA.X0 - 6, VIRA = 3.1;                   // o corredor de baixo, onde tudo some, e quanto cada curva avança
  const ATRAS = 2.45, FUNDO = 2, JUNTO = 1.56, CORPO = MD + 0.66;    // de quem leva até o centro dela: pela lateral, pelo fundo e no aperto, com os braços dobrados. CORPO: quem anda rente a uma fileira
  const ABRE = 0.5, ABRE_VAO = 0.6, ACEL = 3.2, FREIA = 4.4;            // quanto as vizinhas se afastam; arrancada e freada (por segundo, por segundo)
  const suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, entre = (a, b, k) => a + (b - a) * k, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), limite = (v, m) => Math.max(-m, Math.min(m, v));

  // ===================== as medidas de cada rua =====================
  const ruas = new Map(), daRua = o => o && V3.RUAS.find(r => r.lado === o.lado && r.n === o.n);
  function medir(r) {                                                  // s: para que lado (x) fica o corredor; o resto são linhas (z) por onde passa o centro
    let m = ruas.get(r); if (m) return m; const s = r.lado === 'B' ? -1 : 1, p = GA.lugar(r, 'r', 0), zT = p.z, zB = GA.lugar(r, 'r', 9).z, cima = V3.RUAS.find(u => u.lado === r.lado && u.n === r.n - 1);
    const roda = r.trilho.z + V3.CARRETILHA.larg / 2 + 0.085, teto = cima ? GA.lugar(cima, 'r', 9).z + MD - ABRE_VAO : pz(301) + 0.0225;      // acima do vão: a fileira de baixo da outra rua, já afastada, ou as gaiolas da bancada
    m = {s, zT, zB, boca: p.x + s * MW, meio: (zT + zB) / 2, trilho: (roda + zB - MD) / 2, vao: (teto + zT - MD) / 2, ponta: s < 0 ? r.trilho.x0 : r.trilho.x1, corr: GA.corredor[r.lado] - 1.15}; ruas.set(r, m); return m;
  }
  const ilhotas = (r, menos) => GA.lista.filter(c => c && c !== menos && c.area === 'i' && c.rua && c.rua.n === r.n && c.rua.lado === r.lado);

  // ===================== o caminho =====================
  // Uma lista de pontos: [distância, gaiola x, z, giro, pessoa x, z, rumo]. A distância é a de quem andou mais entre um ponto e outro: nenhum dos
  // dois passa da velocidade da etapa. Cada etapa: {nome, de, ate, v, para (freia no fim), pausa (segundos parado no começo), vez (o que tem de
  // estar livre para entrar), via (o corredor em que ela passa a andar), maos (quem leva segura a gaiola)}.
  const CURVA = (() => { let c = 0; for (let i = 0; i < 400; i++) c += Math.cos(PI / 2 * suave((i + 0.5) / 400)) / 400; return 1 / c; })();      // comprimento de uma curva macia que avança 1
  function caminho(g) {
    const r = daRua(g.rua); if (!r || !['r', 'i', 's'].includes(g.area)) return null;
    const m = medir(r), {s, zT, corr} = m, e = -s, x0 = g.x, z0 = g.z, P = [], etapas = []; let u = null, tot = 0, atras = (g.area === 's' && s < 0) || (g.area === 'r' && g.k === 8) ? 2.12 : ATRAS;      // na sombra do Lado B e na última da ponta a volta é apertada: quem leva vai mais perto até o corredor
    const ponto = (x, z, ry, qx, qz, qr) => {
      if (u) { ry = u[3] + volta(ry - u[3]); qr = u[6] + volta(qr - u[6]); const l = Math.max(Math.hypot(x - u[1], z - u[2]), Math.hypot(qx - u[4], qz - u[5]), Math.abs(qr - u[6]) * 0.5); if (l < 1e-6) return; tot += l; }
      P.push(u = [tot, x, z, ry, qx, qz, qr]);
    };
    const etapa = (nome, o, f) => { const q = Object.assign({nome, de: tot, v: 3.6, maos: true}, o); f(); q.ate = tot; etapas.push(q); }, olhar = (x, z, qx, qz) => Math.atan2(x - qx, z - qz);
    /** Onde a pessoa aparece, já virada para a gaiola: só se vê depois que a faixa fica livre e as vizinhas se afastam. */
    const surge = (x, z) => etapa('surge', {vez: 'faixa', maos: false, pausa: ondas.length ? 0.4 : 0.25}, () => ponto(x0, z0, 0, x, z, olhar(x0, z0, x, z)));
    const mexer = (nome, o, n, f) => etapa(nome, o, () => { for (let i = 0; i <= n; i++) { const [x, z, qx, qz, qr] = f(i / n); ponto(x, z, 0, qx, qz, qr === undefined ? olhar(x, z, qx, qz) : qr); } });      // a gaiola não gira; a pessoa, se nada disser outra coisa, olha para ela
    /** Daqui em diante a pessoa vai presa atrás dela: a gaiola vira junto com o rumo (h). h0: o rumo em que ela está sem girar. */
    const preso = (x, z, h, h0) => ponto(x, z, h - h0, x - Math.sin(h) * atras, z - Math.cos(h) * atras, h);
    const virar = (h, gira, avanca, h0) => { const L = avanca * CURVA, n = 40; let x = u[1], z = u[2]; for (let i = 0; i < n; i++) { const q = h + gira * suave((i + 0.5) / n); x += Math.sin(q) * L / n; z += Math.cos(q) * L / n; preso(x, z, h + gira * suave((i + 1) / n), h0); } };
    const ateOFim = h0 => {                                            // pelo corredor da rua e, depois, pelo de baixo
      atras = ATRAS;
      etapa('corredor', {v: 5.4, via: 'c' + r.lado}, () => preso(corr, ZB - VIRA, 0, h0));
      etapa('dobra', {v: 4, vez: 'corredor', via: 'baixo'}, () => virar(0, -PI / 2, VIRA, h0)); etapa('expedicao', {v: 5.4, via: 'baixo'}, () => preso(FIM, ZB, -PI / 2, h0));
    };
    const tirar = {v: 2.4, para: true, pausa: 0.34, solta: true};      // solta: a gaiola deixa o lugar dela

    // ---------- pela faixa (o meio da rua, o vão ou o meio da sombra), com a pessoa atrás: ela entra, passa da gaiola, tira a gaiola do lugar e segue ----------
    // dir: para que lado (x) as duas vão; zG e zQ: a linha da gaiola e a da pessoa em cada x
    const seguir = (dir, zG, zQ, o, de, longe) => {            // com a gaiola já na faixa, a partir de x = de
      const a = -dir, h0 = dir * PI / 2, avanca = Math.min(VIRA, Math.abs(corr - de) - 0.05), xv = corr - dir * avanca, n = Math.max(1, Math.ceil(Math.abs(xv - de) / 0.15));
      etapa('rua', o, () => { for (let i = 1; i <= n; i++) { const x = entre(de, xv, i / n), z = zG(x), qx = x + a * entre(longe || atras, atras, suave(i / 12)), qz = zQ(qx); ponto(x, z, 0, qx, qz, olhar(x, z, qx, qz)); } });
      etapa('curva', {v: 4, vez: 'corredor', via: 'c' + r.lado}, () => virar(h0, volta(-h0), avanca, h0)); ateOFim(h0);
    };
    const pelaFaixa = (dir, zG, zQ, v) => {
      const a = -dir, z1 = zG(x0), l = Math.sign(z1 - z0) || 1, D = Math.abs(z1 - z0), xq = x0 + a * 1.75, x1 = x0 + a * atras, q1 = zQ(x1);      // l: para que lado (z) ela sai da fileira; D: quanto anda até a faixa
      if (D > 2) {                                                     // faixa larga: puxa de frente, com as duas mãos, e contorna a quina enquanto ela vem
        surge(x0 + a * 0.25, z0 + l * FUNDO);
        mexer('tira', tirar, 60, k => { const d = D * k, u = (d - 0.1) / (D - 0.1) * 1.28; return [x0, z0 + l * d, x0 + a * entre(0.25, atras, suave(u)), z0 + l * (d + entre(FUNDO, (q1 - z1) * l, suave(u - 0.28)))]; });
      } else {                                                         // faixa estreita: puxa pela quina, já do lado da esteira
        const zq = zQ(xq) - l * Math.min(0.7, Math.max(0, Math.abs(z0 - zQ(xq)) - CORPO)); surge(xq, zq);
        mexer('tira', tirar, 48, k => [x0, entre(z0, z1, k), entre(xq, x1, suave(k)), entre(zq, q1, suave(k))]);
      }
      seguir(dir, zG, zQ, {v}, x0);
    };

    let tipo, usa, ondas = []; const ilhas = g.area === 's' ? [] : ilhotas(r, g), naFrente = g.area === 'r' && g.k < 9 && (g.k > 4 || ilhas.some(c => c.k === g.k));
    if (g.area === 's' && s < 0) { tipo = 'sombra'; usa = [['s', r.n]]; const z = () => m.meio; pelaFaixa(1, z, z, 3.6); }
    else if (g.area === 's') {                                         // sombra do Lado A: atrás dela está a parede. A pessoa puxa de frente, gira junto com ela e já sai empurrando pelo corredor
      tipo = 'lateral'; usa = []; surge(x0 - ATRAS, z0);
      etapa('tira', Object.assign({}, tirar, {v: 3, para: false, vez: 'corredor', via: 'cA'}), () => { for (let i = 1; i <= 60; i++) { const k = i / 60, w = Math.max(0, (k - 0.3) / 0.7); preso(entre(x0, corr, suave(k)), z0 + 2.7 * w * w, PI / 2 * (1 - suave((k - 0.2) / 0.8)), PI / 2); } }); ateOFim(PI / 2);
    } else if (naFrente) {                                             // pelo vão de trás: só a fileira de baixo da rua de cima se afasta
      tipo = 'vao'; usa = [['v', r.n]]; if (r.n > 1) ondas = [{n: r.n - 1, baixo: true, dz: -ABRE_VAO, gente: 0.25}]; const zv = m.vao, folga = r.n > 1 ? 0.16 : 0;
      if (g.k < 8) pelaFaixa(s, () => zv, () => zv + folga, 3.6);
      else {                                                           // a última, encostada na esteira: não cabe ninguém atrás. A pessoa puxa de frente, andando de ré, e no fim da rua passa para trás
        const xo = m.boca + s * (MW + 1.6), zq = Math.min(zv + 0.3, z0 - CORPO); surge(x0 + s * 2, zq);
        mexer('tira', tirar, 40, k => [x0, entre(z0, zv, k), x0 + s * entre(2, atras, suave(k)), entre(zq, zv, suave(k))]);
        const xm = s * Math.min(s * xo, s * corr - 3.65), re = (de, ate) => k => { const x = entre(de, ate, k); return [x, zv, x + s * entre(atras, FUNDO, suave((x - x0) / (xo - x0) * 6 - 5)), zv]; };      // xm: daqui em diante quem puxa já pisa no corredor (no Lado A), e espera a vez
        mexer('rua', {v: 3, para: xm === xo, re: true}, 90, re(x0, xm)); if (xm !== xo) mexer('boca', {v: 3, para: true, re: true, vez: 'corredor', via: 'c' + r.lado}, 20, re(xm, xo));
        etapa('troca', {v: 4, para: true, maos: false}, () => { for (let i = 1; i <= 50; i++) { const k = i / 50, f = PI * k, q = entre(FUNDO, atras, k) + 0.2 * Math.sin(2 * f) ** 2; ponto(xo, zv, 0, xo + s * q * Math.cos(f), zv - Math.min(q, 1.8) * Math.sin(f), -s * entre(entre(PI / 2, PI - f, suave(k * 5)), -PI / 2, suave(k * 5 - 4))); } });
        seguir(s, () => zv, () => zv, {v: 3.6, pausa: 0.24}, xo);
      }
    } else {                                                           // pelo meio da rua
      const zi = ilhas.length || g.area === 'i' ? (Math.max(...ilhas.concat(g.area === 'i' ? g : []).map(c => c.z)) + m.zB) / 2 : 0, q = x => (x - m.ponta) * e, zona = x => suave((4.2 - q(x)) / 3.2);      // q: quanto x entra na parte da carretilha; perto das ilhotas a faixa desce e as duas fileiras abrem
      const zG = zi ? x => entre(m.trilho, zi, zona(x)) : x => entre(m.meio, m.trilho, suave((q(x) + 4.6) / 3.45)), zQ = zi ? zG : x => entre(m.meio, m.trilho, suave((q(x) + 2.9) / 2.3));
      tipo = g.area === 'i' ? 'ilhota' : 'meio'; usa = [['m', r.n]]; if (zi) ondas = [{n: r.n, cima: true, dz: -ABRE, gente: 0.7, zona}, {n: r.n, baixo: true, dz: ABRE, gente: 0.7, zona}];
      if (g.area === 'r' && g.k === 17) {                              // a última de baixo, encostada na esteira: a pessoa empurra pelo vão, entra no lugar que ficou vazio e passa para trás dela
        const z1 = zG(x0), za = z0 + JUNTO, xb = x0 + s * 2.4; usa.push(['v', r.n + 1]); for (const o of ondas) o.gente = 0; surge(x0, za);
        mexer('tira', tirar, 40, k => { const z = entre(z0, z1, k); return [x0, z, x0, z + entre(JUNTO, 1.9, suave(k))]; });
        mexer('canto', {v: 2.6, para: true}, 40, k => { const f = suave((k - 0.38) / 0.62); return [entre(x0, xb, suave(k / 0.8)), z1, entre(x0, xb + e * 2, f), entre(z1 + 1.9, z1, f)]; });
        seguir(s, zG, zQ, {v: 3.6}, xb, 2);
      } else pelaFaixa(s, zG, zQ, zi ? 3.3 : 3.6);
    }
    const em = (d, o = {}) => {                                        // acha o trecho (guardando onde estava, que é quase sempre o mesmo) e mistura as duas pontas
      let i = o.i || 1; while (i > 1 && d < P[i - 1][0]) i--; while (i < P.length - 1 && d > P[i][0]) i++; const a = P[i - 1], b = P[i], k = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0] || 1)));
      o.i = i; o.x = entre(a[1], b[1], k); o.z = entre(a[2], b[2], k); o.ry = entre(a[3], b[3], k); o.s = Math.min(1, Math.max(0, (tot - d) / 3)); o.qx = entre(a[4], b[4], k); o.qz = entre(a[5], b[5], k); o.qr = entre(a[6], b[6], k); return o;
    };
    return {tipo, lado: r.lado, rua: r.n, s, corr, boca: m.boca, x0, z0, tot, etapas, usa, ondas, em, entra: (etapas.find(q => q.nome === 'curva') || {de: 0}).de};      // entra: a distância em que ela começa a dobrar para o corredor
  }

  // ===================== as mãos =====================
  // Cada mão escolhe sozinha onde segurar no tubo de cima, pelo lugar onde a pessoa vai estar daqui a pouco, e troca de ponto quando fica ruim:
  // uma de cada vez, como quem dá a volta numa gaiola sem largar dela.
  const TX = GAIOLA.w / 2 - 0.062, TZ = GAIOLA.d / 2 - 0.062, TUBO = [], OUTRA = {D: 'E', E: 'D'};
  for (let k = -7; k < 8; k++) for (const l of [1, -1]) { TUBO.push([k * 0.11, l * TZ, 0, -l]); if (Math.abs(k) < 6) TUBO.push([l * TX, k * 0.11, -l, 0]); }      // [x, z, para onde fica o lado de dentro], no espaço da gaiola
  /** Quanto custa segurar neste ponto com esta mão (l: 1 = D, -1 = E); 9 = não dá. outra: onde está a outra mão; fila: a gaiola ainda está entre as vizinhas, e dos tubos dos lados só se alcança a ponta (1 ou -1: para que lado, em z, fica a faixa). */
  function custo(o, l, [x, z, nx, nz], outra, fila) {
    const c = Math.cos(o.ry), s = Math.sin(o.ry), fx = Math.sin(o.qr), fz = Math.cos(o.qr), dx = o.x + x * c + z * s - o.qx - l * 0.4 * fz - 0.36 * fx, dz = o.z + z * c - x * s - o.qz + l * 0.4 * fx - 0.36 * fz;      // do ombro até o ponto
    const longe = Math.hypot(dx, dz), lado = l * (dx * fz - dz * fx), entra = (dx * (nx * c + nz * s) + dz * (nz * c - nx * s)) / longe; if (longe > 1.33 || dx * fx + dz * fz < 0 || entra < 0.35 || (nx && fila && z * fila < 0.4)) return 9;
    return Math.abs(longe - 1) * 0.8 + 0.7 * Math.abs(lado - 0.05) + 2 * Math.max(0, -lado - 0.25) + 0.4 * (1 - entra) + (outra ? 2.5 * Math.max(0, 0.5 - Math.hypot(x - outra[0], z - outra[1])) : 0);
  }
  function maos(a, dt) {
    const p = a.quem, q = a.c.etapas[a.n], quer = q.maos, o = a.c.em(Math.min(a.c.tot, a.d + Math.max(0.05, a.v * 0.5)), a.f), fila = Math.abs(o.z - a.c.z0) < 1.5 && Math.abs(o.x - a.c.x0) < 0.1 && a.c.tipo !== 'lateral' ? Math.sign(o.qz - o.z) : 0;
    for (const m in OUTRA) {
      const l = m === 'D' ? 1 : -1, h = a.mao[m], outra = a.mao[OUTRA[m]]; h.t += dt; if (h.q && !quer) { V3.largar(p, 0.28, m); h.q = null; h.t = 0; } if (!quer || h.t < 0.5 || (outra.q && outra.t < 0.22)) continue;
      const agora = h.q ? custo(o, l, h.q, outra.q, fila) : 9; if (agora < 0.16) continue; let bom = null, v = 9; for (const t of TUBO) { const k = custo(o, l, t, outra.q, fila); if (k < v) { v = k; bom = t; } }
      if (bom && agora - v > 0.16 && (!h.q || Math.hypot(bom[0] - h.q[0], bom[1] - h.q[1]) > 0.25)) { V3.agarrar(p, a.g, {[m]: {p: [bom[0], GAIOLA.h - 0.042, bom[1]], f: [bom[2] * 0.99, 0.14, bom[3] * 0.99], n: [bom[2] * 0.14, -0.99, bom[3] * 0.14], r: 0.042, fecha: 0.95, abre: 0.28}}, h.q ? 0.24 : 0.28); h.q = bom; h.t = 0; } else if (h.q && agora === 9) { V3.largar(p, 0.28, m); h.q = null; h.t = 0; }
    }
  }

  // ===================== quem pode passar =====================
  const indo = [], freios = [], tortas = new Map();     // tortas: gaiola vizinha → quanto está fora do lugar agora
  // Faixas: m = o meio de uma rua, v = o vão de trás dela, s = o meio da sombra. Um vão nunca abre junto com o meio das ruas dos dois lados dele.
  const briga = ([t, n], [u, k]) => (t === u ? n === k : t === 's' || u === 's' ? false : t === 'v' ? n === k || n === k + 1 : k === n || k === n + 1);
  function faixaLivre(a) {                                             // por ordem de chegada: só quem veio antes segura a vez
    for (const b of indo) { if (b === a) break; if (!b.fora && b.c.lado === a.c.lado && a.c.usa.some(p => b.c.usa.some(q => briga(p, q)))) return false; } return true;
  }
  // Todas acabam no mesmo lugar: nos corredores, quem tem menos caminho pela frente está na frente, venha de onde vier.
  const LONGE = 5.4, naBoca = a => a.c.tot - Math.max(a.d, a.c.entra), resta = a => (a.via ? naBoca(a) : a.c.tot - a.d);      // LONGE: do centro de uma gaiola ao da seguinte, com quem leva a primeira no meio. naBoca: quem ainda manobra na boca da rua conta como quem já está entrando
  function corredorLivre(a, via) {                                     // para entrar num corredor: ninguém passando ali nem chegando rápido demais para esperar
    for (const b of indo) if (b !== a && b.via === via) {      // quem está parado lá atrás espera: senão os dois esperam um pelo outro
      const f = naBoca(a) - resta(b); if (f < -2.8 && b.v < 0.05) continue; if (f < LONGE && f > -LONGE - 0.5 - b.v * b.v / (2 * FREIA)) return false; }
return true;
  }
  const vez = (a, q) => (q.vez === 'faixa' ? faixaLivre(a) : corredorLivre(a, q.via));

  // ===================== as vizinhas: abrem quando a gaiola chega perto e voltam depois que ela passa =====================
  const janela = (d, cheio) => 1 - suave((d - cheio) / 2.2), fora = (x, a, b) => Math.max(0, Math.min(a, b) - x, x - Math.max(a, b));
  function abrir() {
    for (const g of tortas.keys()) g.alvoZ = 0;
    for (const a of indo) if (!a.fora && a.entrou) for (const o of a.c.ondas) for (const g of GA.lista) {
      if (!g || !g.rua || g === a.g || g.rua.n !== o.n || g.rua.lado !== a.c.lado || !(o.baixo ? g.area === 'r' && g.k > 8 : g.area === 'i' || (g.area === 'r' && g.k < 5))) continue;
      const w = Math.max(a.abre * janela(fora(g.x, a.g.x, a.quem.x), MW * 2 + 0.2) * (o.zona ? o.zona(a.g.x) : 1), a.gente * o.gente * janela(Math.abs(g.x - a.quem.x), MW + 0.75) * (o.zona ? o.zona(a.quem.x) : 1)); if (w < 0.002) continue;
      if (!tortas.has(g)) { tortas.set(g, 0); g.alvoZ = 0; } if (Math.abs(o.dz * w) > Math.abs(g.alvoZ)) g.alvoZ = o.dz * w;
    }
    for (const [g] of tortas) { if (GA.lista[g.i] === g) GA.desviar(g, 0, g.alvoZ); if (!g.alvoZ) tortas.delete(g); }
  }

  // ===================== o movimento, quadro a quadro =====================
  const olho = new THREE.Vector3(), RODA = [[0.82, 0.64], [0.82, -0.64], [-0.82, 0.64], [-0.82, -0.64]];
  function por(a, dt) {                                                // põe a gaiola, a etiqueta e a pessoa onde elas estão agora
    const {g, quem: p, o} = a, q = a.c.etapas[a.n], ax = g.x, az = g.z; a.c.em(a.d, o);
    if (a.saiu) {
      g.x = o.x; g.z = o.z; g.ry = o.ry; g.s = o.s; g.y = 0; const c = Math.cos(g.ry), s = Math.sin(g.ry); for (const [x, z] of RODA) g.y = Math.max(g.y, V3.altoDoPiso(g.x + x * c + z * s, g.z + z * c - x * s)); GA.desenhar(g);      // a roda mais alta manda
      if (g.eti) { const h = Math.max(0.9, Math.min(2.6, V3.cam.position.distanceTo(olho.set(g.x, 4, g.z)) * 0.021)); const q = p.some || p.vulto < 0.5 ? null : p; g.eti.position.set(q ? q.x : g.x, q ? q.piso + 4.3 * q.alt + 0.1 + h / 2 : g.y + GA.CH + 0.55 + h / 2, q ? q.z : g.z); g.eti.scale.set(h * g.eti.userData.r, h, 1); }
    }
    const v = Math.hypot(o.qx - p.x, o.qz - p.z) / Math.max(dt, 1e-4), gira = volta(o.qr - p.ry); p.x = o.qx; p.z = o.qz; p.ry += limite(gira, 11 * dt); p.anda = Math.min(1, Math.max(v / 1.3, Math.min(0.5, Math.abs(gira) / Math.max(dt, 1e-4) * 0.3))); if (p.anda < 0.02) p.anda = 0;
    const l = a.c.em(Math.min(a.c.tot, a.d + 4.5), a.l), adiante = q.re ? 0.8 * Math.max(0, Math.sin(a.d * 0.55)) : a.saiu && q.maos ? limite(volta(Math.atan2(l.x - p.x, l.z - p.z) - p.ry), 0.7) : 0; p.olha = (p.olha || 0) + (adiante - (p.olha || 0)) * Math.min(1, dt * 3);      // o olhar vai na frente; de ré, espia por cima do ombro
    const foi = Math.hypot(g.x - ax, g.z - az), puxa = foi > 1e-5 ? ((g.x - ax) * Math.sin(p.ry) + (g.z - az) * Math.cos(p.ry)) / foi : a.puxa || 1, f = q.maos && a.n && a.passe >= a.n ? limite((a.v - a.va) / Math.max(dt, 1e-4) / ACEL, 1) * 0.6 + (a.v > 0.2 ? 0.4 : 0) : 0; a.puxa = puxa; a.va = a.v; p.forca += (f * puxa - p.forca) * Math.min(1, dt * 8);      // empurra ou puxa com o peso do corpo; na freada, segura
    maos(a, dt);
  }
  function comecar(a) {                                                // entrou numa etapa
    const q = a.c.etapas[a.n]; a.t = 0; if (a.passe < a.n) a.passe = q.vez ? -1 : a.n;
    if (q.solta) { GA.soltar(a.g); a.g.rua = null; a.saiu = true; if (a.g.rota && !V3.cfg.painel) { a.g.eti = V3.etiqueta(a.g.rota, 'cam'); V3.cena.add(a.g.eti); } }
  }
  function passo(a, dt) {
    const E = a.c.etapas, q = E[a.n]; let lim = 0, ate = Infinity; for (const f of freios) ate = Math.min(ate, f(a));      // ate: até onde outra gaiola deixa ela ir agora. Quem não vai conseguir terminar uma etapa não pega a vez, e não prende quem vem atrás
    if (a.passe < a.n && q.ate <= ate && vez(a, q)) { a.passe = a.n; a.via = q.via || a.via; if (!a.n) a.entrou = true; }
    if (!a.n && a.entrou && !a.surgiu && a.t >= q.pausa - 0.25) { a.surgiu = true; V3.surgir(a.quem, 0.12); }
    if (a.passe >= a.n && q.pausa && a.t < q.pausa) a.t += dt;
    else if (a.passe >= a.n) {
      lim = q.v;
      for (let j = a.n + 1; j < E.length && E[j].de - a.d < 6; j++) {  // o que vem pela frente: etapa mais lenta, parada ou corredor ocupado
        const n = E[j], falta = Math.max(0, n.de - a.d); let v = E[j - 1].para || n.pausa ? 0 : n.v; if (v && n.vez && a.passe < j) { if (falta < v * v / (2 * FREIA) + 0.3 && n.ate <= ate && vez(a, n)) { a.passe = j; a.via = n.via || a.via; } else v = 0; }
        lim = Math.min(lim, Math.sqrt(v * v + 2 * FREIA * falta)); if (!v) break;
      }
      if (q.para) lim = Math.min(lim, Math.sqrt(2 * FREIA * (q.ate - a.d)));
      if (a.via) { for (const b of indo) if (b !== a && (b.via === a.via || b.via === 'baixo')) { const f = resta(a) - resta(b); if (f > 0) lim = Math.min(lim, f > LONGE ? Math.sqrt(b.v * b.v + 2 * FREIA * (f - LONGE)) : b.v * Math.max(0, 1 - (LONGE - f) / 2.2)); } }      // quem vai na frente
      if (ate < Infinity) lim = Math.min(lim, Math.sqrt(2 * FREIA * Math.max(0, ate - a.d)));
    }
    const antes = a.v; a.v = Math.min(lim, a.v + ACEL * dt); a.d = Math.min(q.ate, a.d + (antes + a.v) / 2 * dt); a.gente = Math.min(1, a.gente + (a.entrou ? dt * 3.4 : 0)); if (a.saiu) a.abre = Math.min(1, a.abre + dt / 0.42); por(a, dt);
    if (q.nome === 'corredor' || ((a.quem.x - a.c.boca) * a.c.s > 1.2 && (a.g.x - a.quem.x) * a.c.s > 1)) a.fora = true;      // as duas saíram da rua: a faixa fica livre
    if (a.passe < a.n || a.t < (q.pausa || 0) || a.d < q.ate - 0.003) return false; a.d = q.ate; if (q.para) a.v = 0; if (a.n === E.length - 1) return true; a.n++; comecar(a); return false;
  }
  function acabar(a, chegou) {
    const p = a.quem; indo.splice(indo.indexOf(a), 1); if (V3.aoSumir) V3.aoSumir(a.g); GA.apagar(a.g);
    V3.largar(p, 0); p.anda = p.forca = p.olha = 0; V3.soltar(p); p.some = true; if (a.aoFim) a.aoFim(chegou);
  }
  V3.animar(dt => { for (let i = 0; i < indo.length;) if (GA.lista[indo[i].g.i] !== indo[i].g) acabar(indo[i], false); else if (passo(indo[i], dt)) acabar(indo[i], true); else i++; if (indo.length || tortas.size) abrir(); });

  V3.saida = {
    maximo: V3.fraco ? 5 : 9, lista: indo, freios, por, caminho, livre: g => { const c = caminho(g); return !!c && faixaLivre({c}); }, tortas,
    levar(g, quem, {aoFim} = {}) {
      const c = V3.calmo || !quem ? null : caminho(g); if (!c) return false;
      const a = {g, quem, c, aoFim, via: '', d: 0, v: 0, va: 0, n: 0, t: 0, passe: -1, abre: 0, gente: 0, o: {}, l: {}, f: {}, mao: {D: {q: null, t: 1}, E: {q: null, t: 1}}}; c.em(0, a.o); Object.assign(quem, {x: a.o.qx, z: a.o.qz, ry: a.o.qr, pose: 'leva', de: null, some: false, vulto: 0, vv: 0, novo: true}); g.quem = quem; indo.push(a); comecar(a); return true;
    },
    parar(x) { for (const a of indo.slice()) if (x === undefined || a.g === x || a.g.id === x) acabar(a, false); abrir(); },
    indo: () => indo.map(a => ({x: a.g.x, z: a.g.z, lado: a.c.lado, falta: a.c.tot - a.d})),
  };
}, 74);

// ===================== a cena de demonstração =====================
// O colaborador em frente à rua bipa a gaiola e, depois, o QR da expedição, atrás da prancheta. Só então aparece OUTRA pessoa, que leva a
// gaiola do lugar dela até a expedição, onde as duas somem. Serve para gaiola de fileira, de ilhota e de sombra.
V3.modulo('cena-saida', V3 => {
  const T = V3.tempo, GA = V3.gaiolas, DE = /^([AB])([1-7])([ris])(\d+)$/.exec(new URLSearchParams(location.search).get('de') || ''), prontas = () => T.plano.filter(p => p.g && !p.g.y && !p.presa);
  /** No ensaio dá para escolher a gaiola: ?cena=saida&de=B3r7 (lado, rua, área e lugar: r fileira, i ilhota, s sombra). Se o lugar está vazio, ela só existe nesta cena. */
  function pedida(c) {
    if (!DE || !c.ensaio) return null; const rua = V3.RUAS.find(r => r.lado === DE[1] && r.n === +DE[2]), area = DE[3], k = +DE[4], ja = prontas().find(p => p.rua === rua && p.area === area && p.k === k); if (ja) return ja;
    const p = {rua, area, k, rota: rua.letra + (k + 1), ini: T.t - 60, fim: Infinity, vaga: 1}; p.g = GA.nova(Object.assign({rota: p.rota, rua, area, k, p}, GA.lugar(rua, area, k))); T.plano.push(p);
    c.depois(() => { T.plano.splice(T.plano.indexOf(p), 1); if (p.g) GA.apagar(p.g); }); return p;
  }
  V3.novaCena('saida', {titulo: 'Simular saída', pronta: true, pode: () => !!DE || prontas().length > 0, async roda(c, {p: qual, fica} = {}) {      // qual: a gaiola do plano que vai; sem isso, uma qualquer. fica: no fim, volta para quem bipou, que continua ali até fecharem
    const p = qual || pedida(c) || c.sorteia(prontas()), {g, rua} = p, v = V3.saida.caminho(g), s = v.s, a = V3.naRua(c, rua); let foi = false, bipou = false; c.prende(p);
    if (c.ensaio) { c.riscar(Array.from({length: 160}, (_, i) => v.em(v.tot * i / 159)).map(o => [o.x, o.z])); }
    c.passo(`um colaborador em frente à rua ${rua.n} do Lado ${rua.lado}`);
    const [painel] = await c.junto([c.tela('painel', {ver: {v: 'rua', side: rua.lado, r: rua.n}}), c.camera(...V3.vistaDaRua(rua), 1.3)]);
    await a.gesto('bipar', {alvo: a.frente.alvo, anel: g, aoBip: () => c.passo(`1º bip · a gaiola ${V3.codigoDe(p)}, ${p.rota}`)});
    a.gesto('bipar-prancheta', {aoBip: () => { bipou = true; c.passo('2º bip · o QR da expedição, atrás da prancheta'); painel.saida(p); }}).then(() => { a.mira({get x() { return g.x; }, y: 2, get z() { return g.z; }}, 0.4); return c.quando(() => foi || Math.hypot(g.x - a.x, g.z - a.z) > 14); }).then(() => a.mira(null, 0.5)).catch(() => {}); await c.quando(() => bipou); await c.espera(0.3);      // quem bipou acompanha a gaiola com o olhar e continua ali
    c.passo('outra pessoa leva a gaiola'); c.segue(g, {de: [s * 5.6, 8.8, 10.4], macio: 2.4});
    const levou = c.entra({pose: 'leva', luva: true, vulto: 0}).leva(p); levou.then(() => { foi = true; }, () => {}); await c.quando(() => foi || !g.rua); c.passo(`${p.rota} a caminho da expedição`);
    await levou;
    c.passo('a gaiola e quem levava saíram pela expedição'); if (fica) { await c.camera(...V3.vistaDaRua(rua), 1.4); await c.ficar(a); } await c.espera(0.3);
  }});
}, 80);
