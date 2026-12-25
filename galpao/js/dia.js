// Galpão 4D do volumoso · DIA: a operação de agora. Só no modo painel (galpao/?painel): o estado da planilha chega pela ponte e aqui vira
// gaiola no lugar certo. Quem decide lugar, conta e regra é o sistema; aqui nada disso é calculado de novo.
//   Começo do dia   gaiolas com produtos em todas as fileiras, nas sombras e no XPT, sem rota (cenário). Na ilhota, só com stage.
//   Stage           a gaiola daquele lugar passa a mostrar a rota.
//   Saída           ela some do lugar, que fica vazio até o novo dia.
//   Bip desfeito    o mapa volta ao que era.
//   Sombra cheia    a planta tem poucos lugares na sombra de cada rua, e no dia a dia ela passa deles. As figuras mostram quem está lá: primeiro a gaiola
//                   da rota aberta e a que acabou de chegar, que acendem; depois, na ordem, as outras. O resto é o "+N" (js/rotulos.js).
// Cada bip de coletor ou celular, e cada saída dada no painel, é avisado ao diretor (js/diretor.js) uma vez só, na hora. Na primeira carga, na volta da
// aba, com uma janela cheia por cima e com bip antigo, o estado certo entra direto, sem animação. Se o diretor falhar, o mapa continua certo.
'use strict';
V3.dia = {
  fase: () => 'inicio',                                                // 'inicio' | 'stage' | 'expedicao' | 'fim'
  ruas: () => [],                                                      // [{lado, rua, letras: ['VF'], fora: [], gaiolas: 12}]
  faltam: () => [],                                                    // [{rota: 'VF4', n: 3, pontos: [[x, z], …]}]
  cenario() {},                                                        // (false) tira do mapa as gaiolas sem rota: fica só o que está no stage
  ultimo: () => null,                                                  // o último bip: {tipo: 'stage' | 'saida', lado, rua, x, z, ha: segundos}
  agora: () => Date.now(),                                             // a hora certa, em milissegundos
  aoMudar() {},                                                        // chama a função quando algo muda
};

if (V3.cfg.painel) V3.modulo('dia', V3 => {
  const {RUAS, ruaXpt} = V3, GA = V3.gaiolas, RECENTE = 12000, SUMIR = 240000, NOVA = 6000;      // RECENTE: bip mais velho que isto não é mais de agora; SUMIR: nenhuma saída demora tanto, nem com a fila cheia na mesma rua; NOVA: por quanto tempo a que acabou de chegar numa sombra cheia fica à vista (o mesmo da luz dela, em js/rotulos.js)
  const ruaDe = (lado, n) => (n ? RUAS.find(r => r.lado === lado && r.n === n) : ruaXpt[lado]);

  // ===================== os lugares, cada um com a gaiola que está nele =====================
  // O dia da planilha pode chegar com o galpão ainda montando: a câmera e o relógio dele nascem depois deste arquivo.
  const voando = () => !!V3.voando && V3.voando(), relogio = () => (V3.agora ? V3.agora() : 0);
  // l: {rua, area, k, desenhado: existe na planta, cenario: começa o dia com gaiola, c: a gaiola da planilha, g: a gaiola na tela, m: na sombra cheia, a
  // gaiola que passou do desenho e que a figura daqui está mostrando, saiu: já saiu gaiola daqui hoje, volta: a figura foi embora mostrando outra, e a da dona entra quando ela se afastar, novo: quando a gaiola daqui chegou}
  const lugares = new Map(), sorte = V3.semente(321), chave = c => `${c.side}-${c.rua}-${c.area}-${c.pos}`;
  function lugarDe(c) {
    let l = lugares.get(chave(c)); if (l) return l;
    const rua = ruaDe(c.side, c.rua); l = {rua, area: c.area, k: c.pos, desenhado: !!GA.lugares(rua, c.area)[c.pos], cenario: false, semente: lugares.size * 7919 + 17, nivel: 0.72 + sorte() * 0.38, c: null, g: null, m: null, saiu: false, volta: false, novo: -1e9};
    lugares.set(chave(c), l); return l;
  }
  const saindo = [];                                                   // {g, l, ate}: as que o diretor está levando, o lugar de onde saíram e até quando
  function nova(l) {                                                   // se a que saiu ainda está ali, esperando quem leve, ela dá o lugar
    for (const s of saindo) if (s.l === l && s.g.rua) GA.apagar(s.g); return GA.nova(Object.assign({rua: l.rua, area: l.area, k: l.k, semente: l.semente, nivel: l.nivel}, GA.lugar(l.rua, l.area, l.k)));
  }
  for (const rua of [...RUAS, ruaXpt.B, ruaXpt.A]) for (const area of rua.n ? ['r', 's', 'i'] : ['x']) GA.lugares(rua, area).forEach((v, k) => {
    if (!v) return; const l = lugarDe({side: rua.lado, rua: rua.n, area, pos: k}); l.cenario = area !== 'i'; if (l.cenario) l.g = nova(l);      // o meio da rua fica livre: é por onde as gaiolas saem
  });
  /** Deixa o lugar como a planilha diz: com a gaiola da rota, vazio (a que estava saiu) ou, se nada passou por ele hoje, com a de cenário. */
  function arrumar(l, c, saiu) { l.c = c; l.saiu = saiu; figurar(l); }
  function figurar(l) {
    const c = l.m || l.c;
    if (c) {
      if (!l.g && l.desenhado) { if ((l.m || l.volta) && saindoDaqui(l)) { falta = true; return; } l.g = nova(l); l.volta = false; }
      const g = l.g, casa = lugares.get(chave(c)); if (g && !(g.id === c.id && g.rota === c.rota && !g.fora === !c.fora)) { GA.rotular(g, {id: c.id, rota: c.rota, rotas: c.r, fora: c.fora}); g.novo = casa ? casa.novo : 0; }      // a luz de quem acabou de chegar vai com a gaiola, e não com a figura
    }
    else if (l.cenario && !l.saiu) { if (!l.g) l.g = nova(l); else if (l.g.rota) GA.rotular(l.g); }
    else if (l.g) { GA.apagar(l.g); l.g = null; }
    vestir(l);
  }
  /** O lugar cuja figura mostra esta gaiola agora. */
  const mostra = id => { for (const l of lugares.values()) if (l.g && l.g.id === id && (l.m || l.c)) return l; return null; };
  /** A gaiola que saiu deste lugar ainda está nele, esperando quem leve, ou muito perto: outra figura ali passaria por dentro dela. */
  const saindoDaqui = l => saindo.some(s => { if (s.l !== l || GA.lista[s.g.i] !== s.g) return false; const p = GA.lugar(l.rua, l.area, l.k); return !!s.g.rua || Math.hypot(s.g.x - p.x, s.g.z - p.z) < 3.4; });

  // ===================== a sombra que passou do desenho =====================
  let pedidas = new Set(), escolhida = 0, falta = false, ateQuando = 0;      // pedidas: as gaiolas da rota aberta no painel; escolhida: a que está escolhida na ficha dela; falta: uma figura está esperando o lugar vagar; ateQuando: até lá, uma recém-chegada fica à vista
  /** Decide que gaiola cada figura da sombra mostra: a escolhida na ficha (3), a da rota aberta (2), a que acabou de chegar (1) e, num lugar vazio, a próxima da fila (0). Quem já está à vista não troca de
   *  lugar, e ninguém esconde uma gaiola que interesse tanto quanto ela. */
  function representar() {
    const agora = relogio(), sombras = new Map(), recente = c => { const l = lugares.get(chave(c)); return !!l && agora - l.novo < NOVA; }, quer = c => (c.id === escolhida ? 3 : pedidas.has(c.id) ? 2 : recente(c) ? 1 : 0); falta = false; if (agora >= ateQuando) ateQuando = 0;
    for (const l of lugares.values()) if (l.area === 's') { const k = l.rua.lado + l.rua.n; if (!sombras.has(k)) sombras.set(k, {casas: [], mais: []}); sombras.get(k)[l.desenhado ? 'casas' : 'mais'].push(l); }
    for (const {casas, mais} of sombras.values()) {
      const l = mais.filter(l => l.c).sort((a, b) => a.k - b.k).map(l => l.c); if (!l.length && !casas.some(q => q.m || q.volta)) continue;
      const vai = new Map(), dada = new Set(), dar = (q, c) => { vai.set(q, c); dada.add(c.id); }, cede = (q, c) => !vai.has(q) && (!q.c || quer(c) > quer(q.c)), fila = l.filter(quer).sort((a, b) => quer(b) - quer(a)), resto = l.filter(c => !quer(c));
      for (const c of [...fila, ...resto]) { const q = casas.find(q => q.m && q.m.id === c.id && cede(q, c)); if (q) dar(q, c); }
      for (const c of fila) if (!dada.has(c.id)) { const livres = casas.filter(q => cede(q, c)), q = livres.find(q => !q.c) || livres.pop(); if (q) dar(q, c); }
      for (const q of casas) if (!q.c && !vai.has(q)) { const c = resto.find(c => !dada.has(c.id)); if (c) dar(q, c); }      // um lugar vazio com gaiola sobrando: a sombra não fica vazia no mapa enquanto não ficar de verdade
      for (const q of casas) { q.m = vai.get(q) || null; figurar(q); }
    }
  }
  /** O painel abriu uma rota (os ids das gaiolas dela no stage, e a que está escolhida na ficha) ou fechou (nenhum). */
  function pedir(ids, qual = 0) { const l = ids || []; if (qual === escolhida && l.length === pedidas.size && l.every(id => pedidas.has(id))) return; pedidas = new Set(l); escolhida = qual; if (antes) representar(); }
  /** A gaiola da sombra que passou do desenho e que nenhuma figura mostra, para o diretor: quem bipou aparece, e o último lugar da sombra acende. */
  const semFigura = (l, c) => Object.assign({i: -1, id: c.id, rota: c.rota, rotas: c.r, rua: l.rua, area: l.area, k: l.k}, GA.lugar(l.rua, l.area, l.k));
  let comCenario = true;
  /** Com o cenário fora, a gaiola sem rota não aparece; o lugar dela continua guardado. */
  function vestir(l) { const s = comCenario || l.c || l.m ? 1 : 0; if (l.g && l.g.s !== s) { l.g.s = s; GA.desenhar(l.g); V3.sombra(); } }

  // ===================== o que chega da planilha =====================
  const letra = r => r.replace(/\d+$/, ''), nome = r => (r.length > 1 && r.every(x => letra(x) === letra(r[0])) ? letra(r[0]) + r.map(x => x.slice(letra(r[0]).length)).join('·') : r.join('·'));      // gaiola mista: VX6·7·8, como no painel
  const inteiro = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, texto = v => typeof v === 'string' && v.length > 0 && v.length < 13;
  /** O lugar da gaiola da mesma rota que já estava na rua, quando a nova não coube e foi para a sombra. */
  const doLugar = p => (p && /^[AB]$/.test(p.side) && inteiro(p.rua, 7) && (!p.rua || /^[ris]$/.test(p.area)) && inteiro(p.pos, 999) ? {side: p.side, rua: p.rua, area: p.rua ? p.area : 'x', pos: p.pos} : null);
  /** Confere o formato: só entra o que é gaiola ou bip da planilha, e só com o que se usa aqui. */
  function ler(d) {
    if (!d || !Array.isArray(d.cages)) return null;
    const cages = d.cages.filter(c => c && /^[AB]$/.test(c.side) && inteiro(c.rua, 7) && (!c.rua || /^[ris]$/.test(c.area)) && inteiro(c.pos, 999) && /^(arm|cam|ok)$/.test(c.st) && Array.isArray(c.r) && c.r.length && c.r.every(texto))
      .map(c => ({id: c.id, r: c.r.slice(), rota: nome(c.r), side: c.side, rua: c.rua, area: c.rua ? c.area : 'x', pos: c.pos, st: c.st, seq: +c.seq || 0, fora: !!c.fora}));
    const ev = (Array.isArray(d.ev) ? d.ev : []).filter(e => e && +e.seq > 0 && Array.isArray(e.ids)).map(e => ({seq: +e.seq, t: +e.t || 0, tipo: e.tipo, dev: String(e.dev || ''), origem: e.origem, ids: e.ids.slice(), desfeito: !!e.desfeito, veio: doLugar(e.prev)}));
    return {ini: +d.ini || 0, agora: +d.agora || Date.now(), cages, ev};
  }

  let antes = null, conhecidas = new Map(), visto = 0, desvio = 0, desde = Infinity, coberto = false, vez = 0;      // conhecidas: id → gaiola; desde: a hora em que alguém começou a olhar
  const ouvintes = [], agora = () => Date.now() + desvio;
  const proteger = (quem, f) => { try { return f(); } catch (e) { if (V3.erros.length < 50) V3.erros.push(`${quem}: ${e.message}`); return false; } };
  const diretor = (f, ...a) => (V3.diretor ? proteger('diretor.' + f, () => V3.diretor[f](...a)) : false);      // sem ele, o galpão ainda está montando
  function parar(...novoDia) { diretor('limpar', ...novoDia); for (const s of saindo.splice(0)) GA.apagar(s.g); }
  function assistir() { desde = document.hidden || coberto ? Infinity : agora(); if (desde === Infinity) parar(); }
  document.addEventListener('visibilitychange', assistir);

  /** A figura que vai embora com esta gaiola, já fora do lugar: a que a mostrava ou, para uma que passou do desenho e ninguém mostrava, a do último lugar da sombra (a dona dele
   *  volta quando ela se afastar). A que foi stageada e saiu entre duas consultas ganha uma. {g, l: de onde ela sai}, ou null. */
  function tirar(c, l) {
    let q = mostra(c.id); if (!q && !l.desenhado) { const casas = [...lugares.values()].filter(q => q.desenhado && q.area === l.area && q.rua.lado === l.rua.lado && q.rua.n === l.rua.n && q.g && (q.m || q.c)); q = casas.filter(q => !pedidas.has((q.m || q.c).id)).pop() || casas.pop() || null; }
    if (!q && (l.g || !l.desenhado)) return null; const g = q ? q.g : nova(l); if (!g) return null;      // sem figura para levar, ela sai sem animação: uma nova nasceria em cima de outra
    q = q || l; q.g = null; q.m = null; q.saiu = true; q.volta = !!q.c && q.c.id !== c.id; if (g.id !== c.id) GA.rotular(g, {id: c.id, rota: c.rota, rotas: c.r, fora: c.fora}); return {g, l: q};
  }
  /** Um bip de saída (ou de chegada, quando ninguém bipou a saída): a gaiola sai das contas e, se o diretor assumir, vai andando do ponto exato onde estava. Devolve a figura
   *  que vai andando, ou null. */
  function sair(c, dev) {
    if (!c || c.st === 'arm') return null; const l = lugarDe(c), estava = l.c && l.c.id === c.id; if (!estava && conhecidas.has(c.id)) return null; conhecidas.set(c.id, c);
    const v = tirar(c, l); if (estava) { l.c = null; l.saiu = true; } if (!v) return null;
    GA.soltar(v.g); if (diretor('bipouSaida', v.g, {dev}) === true) { saindo.push({g: v.g, l: v.l, ate: V3.agora() + SUMIR}); return v.g; } GA.apagar(v.g); return null;
  }
  /** A saída dada no próprio painel: anda já, sem esperar a planilha responder. Quando o bip dela chegar, nada se repete. Devolve as figuras que vão andando. */
  const darSaida = ids => (antes && !coberto && !document.hidden ? ids.map(id => conhecidas.get(id)).filter(c => c && c.st === 'arm').map(c => sair(Object.assign({}, c, {st: 'cam'}), 'Painel')).filter(Boolean) : []);
  /** Uma gaiola acabou de entrar no stage: a rota dela acende por uns segundos (js/rotulos.js) e, se ela não coube na rua, o arco mostra para onde foi. O stage feito no
   *  próprio painel acende na hora, antes de a planilha responder; quando o bip dele chega, nada se repete. */
  const jaEntrou = new Map(), faz = k => (jaEntrou.has(k) ? relogio() - jaEntrou.get(k) : Infinity);      // lugar → quando acendeu
  function acender(l, c, veio) { l.novo = relogio(); if (l.area === 's') { ateQuando = l.novo + NOVA; representar(); } const q = mostra(c.id); if (q) q.g.novo = l.novo; if (veio) proteger('rotulos.arco', () => V3.rotulos.arco(ponto(veio), ponto(c), c.id)); jaEntrou.set(chave(c), l.novo); }
  function entrou(onde, de) { const p = doLugar(onde), l = p && lugares.get(chave(p)); if (l && l.c && faz(chave(p)) > 1500) acender(l, l.c, doLugar(de)); }
  /** O primeiro dia que chega com a câmera voando se arruma em partes, dez lugares por quadro: tudo de uma vez, o voo da abertura perdia uns quatro quadros. */
  let fila = []; const umaParte = n => { for (const [k, l, c, saiu] of fila.splice(0, n)) { arrumar(l, c, saiu); if (!c) jaEntrou.delete(k); if (!l.desenhado && !l.c) lugares.delete(k); } };
  const avisar = () => { for (const f of ouvintes) proteger('aoMudar', f); };
  V3.animar(() => { if (!fila.length) return; umaParte(voando() ? 10 : fila.length); if (!fila.length) { representar(); avisar(); } });      // só com o último lugar arrumado as letras de cada rua estão certas
  function receber(d) {
    const e = ler(d); if (!e) return; umaParte(fila.length); const outroDia = antes && e.ini !== antes.ini, primeira = !antes || outroDia; desvio = e.agora - Date.now();
    if (outroDia) { jaEntrou.clear(); parar(true); proteger('vistas.parar', () => V3.vistas.parar()); }
    const noStage = new Map(), sairam = new Set(), porId = new Map();
    for (const c of e.cages) { const k = chave(c); porId.set(c.id, c); if (c.st !== 'arm') { sairam.add(k); continue; } const o = noStage.get(k); if (!o || c.seq >= o.seq) noStage.set(k, c); }
    for (const s of saindo.slice()) { const c = porId.get(s.g.id); if (!c || c.st === 'arm') diretor('desfez', s.g.id); }      // desfizeram a saída, mesmo que o aviso chegue tarde: uma gaiola nunca está em dois lugares
    const bips = primeira ? [] : e.ev.filter(v => v.seq > visto && !v.desfeito && v.t > desde && e.agora - v.t < RECENTE), daMao = v => v.origem !== 'painel';      // daMao: de coletor ou celular
    for (const v of bips) for (const id of v.ids) { if (v.tipo === 'desfazer') diretor('desfez', id); else if (daMao(v) && (v.tipo === 'saida' || v.tipo === 'chegada')) sair(porId.get(id), v.dev); }
    for (const c of noStage.values()) lugarDe(c);
    conhecidas = porId; fila = [...lugares].map(([k, l]) => [k, l, noStage.get(k) || null, sairam.has(k)]); if (!primeira || !voando()) { umaParte(fila.length); representar(); }
    for (const v of bips) if (v.tipo === 'stage') for (const id of v.ids) { const c = porId.get(id), l = c && lugares.get(chave(c)); if (!l || l.c !== c) continue; if (daMao(v) || faz(chave(c)) > 30000) acender(l, c, v.veio); if (daMao(v)) { const q = mostra(c.id); diretor('bipouStage', q ? q.g : semFigura(l, c), {dev: v.dev}); } }
    visto = e.ev.reduce((m, v) => Math.max(m, v.seq), primeira ? 0 : visto); antes = e; if (primeira) assistir();
    if (!fila.length) avisar();
  }
  let olhou = 0;
  V3.animar((dt, t, tempo) => {                                        // quem assumiu uma saída e não terminou: a gaiola some assim mesmo
    if ((falta || ateQuando) && tempo - olhou > 250) { olhou = tempo; representar(); }
    if (tempo - vez < 2000) return; vez = tempo;
    for (let i = saindo.length - 1; i >= 0; i--) { const s = saindo[i]; if (GA.lista[s.g.i] !== s.g) saindo.splice(i, 1); else if (tempo > s.ate) { saindo.splice(i, 1); GA.apagar(s.g); } }
  });

  // ===================== o que se pergunta sobre o dia =====================
  const cheios = () => [...lugares.values()].filter(l => l.c), ponto = c => { const q = c.area === 's' && mostra(c.id), p = q ? q.g : GA.lugar(ruaDe(c.side, c.rua), c.area, c.pos); return [p.x, p.z]; };      // na sombra cheia, onde está a figura que a mostra
  Object.assign(V3.dia, {
    receber, entrou, darSaida, pedir, agora,
    fase() { const s = antes ? antes.cages : [], ha = s.some(c => c.st === 'arm'), foi = s.some(c => c.st !== 'arm'); return ha ? (foi ? 'expedicao' : 'stage') : foi ? 'fim' : 'inicio'; },
    ruas() {
      const m = new Map(); for (const {c} of cheios()) { const k = c.side + c.rua, r = m.get(k) || m.set(k, {lado: c.side, rua: c.rua, letras: [], fora: [], gaiolas: 0}).get(k); r.gaiolas++; for (const x of c.r.map(letra)) { const l = c.fora ? r.fora : r.letras; if (!l.includes(x)) l.push(x); } }
      return [...m.values()].map(r => { r.letras.sort(); r.fora = r.fora.filter(x => !r.letras.includes(x)).sort(); return r; });      // fora: as letras que só estão ali por gaiola fora do lugar
    },
    faltam() {                                                         // só a rota que já teve gaiola expedida e ainda tem no stage
      const m = new Map(); for (const c of antes ? antes.cages : []) for (const rota of c.r) { const q = m.get(rota) || m.set(rota, {rota, n: 0, foi: 0, pontos: []}).get(rota); if (c.st === 'arm') { q.n++; q.pontos.push(ponto(c)); } else q.foi++; }
      return [...m.values()].filter(q => q.n && q.foi).map(({rota, n, pontos}) => ({rota, n, pontos}));
    },
    ultimo() {
      const v = antes && antes.ev.filter(v => !v.desfeito && (v.tipo === 'stage' || v.tipo === 'saida') && conhecidas.has(v.ids[0])).pop(); if (!v) return null;
      const c = conhecidas.get(v.ids[0]), [x, z] = ponto(c); return {tipo: v.tipo, lado: c.side, rua: c.rua, x, z, ha: Math.max(0, Math.round((agora() - v.t) / 1000))};
    },
    aoMudar(f) { ouvintes.push(f); },
    cenario(on) { if (!!on === comCenario) return; comCenario = !!on; for (const l of lugares.values()) vestir(l); },
    /** Quantas gaiolas que passaram do desenho estão num lugar desta sombra que tinha ficado vazio. */
    trazidas(lado, rua) { let n = 0; for (const l of lugares.values()) if (l.m && !l.c && l.g && l.rua.lado === lado && l.rua.n === rua) n++; return n; },
    onde: ids => ids.map(id => conhecidas.get(id)).filter(Boolean).map(ponto),      // onde estão essas gaiolas: [[x, z], …]
    /** Da rua até a sombra: {a, b}, em [x, z], da primeira gaiola que está na rua ao meio da fileira de trás das que estão na sombra. null: elas não estão nos dois lugares. */
    ateASombra(ids) {
      const l = ids.map(id => conhecidas.get(id)).filter(c => c && c.st === 'arm' && c.rua), som = l.filter(c => c.area === 's').map(ponto), na = l.find(c => c.area !== 's'), xs = som.map(p => p[0]);
      return som.length && na ? {a: ponto(na), b: [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...som.map(p => p[1]))]} : null;
    },
    cobrir(on) { if (!!on !== coberto) { coberto = !!on; assistir(); } },      // uma janela cheia do painel abriu (true) ou fechou (false) por cima
    /** O que está na tela, gaiola por gaiola. A da sombra que nenhuma figura mostra entra na conta, com desenhada: false. alem: a figura está mostrando uma que passou do desenho. */
    retrato() {
      const em = new Map(); for (const l of lugares.values()) if (l.g && (l.m || l.c) && GA.lista[l.g.i] === l.g && l.g.s > 0) em.set(l.g.id, l);
      return cheios().map(({c}) => { const l = em.get(c.id), v = l && l.g; return v ? Object.assign({id: v.id, r: v.rotas, side: v.rua.lado, rua: v.rua.n, area: v.area, pos: l.m ? c.pos : v.k, fora: v.fora, desenhada: true, x: v.x, z: v.z}, l.m ? {alem: true} : {}) : {id: c.id, r: c.r, side: c.side, rua: c.rua, area: c.area, pos: c.pos, fora: c.fora, desenhada: false}; });
    },
  });
}, 58);
