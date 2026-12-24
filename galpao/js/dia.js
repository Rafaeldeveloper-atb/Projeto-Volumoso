// Galpão 4D do volumoso · DIA: a operação de agora. Só no modo painel (galpao/?painel): o estado da planilha chega pela ponte e aqui vira
// gaiola no lugar certo. Quem decide lugar, conta e regra é o sistema; aqui nada disso é calculado de novo.
//   Começo do dia   gaiolas com produtos em todas as fileiras, nas sombras e no XPT, sem rota (cenário). Na ilhota, só com stage.
//   Stage           a gaiola daquele lugar passa a mostrar a rota.
//   Saída           ela some do lugar, que fica vazio até o novo dia.
//   Bip desfeito    o mapa volta ao que era.
// Cada bip de coletor ou celular é avisado ao diretor (js/diretor.js) uma vez só, na hora. Na primeira carga, na volta da aba, com uma janela
// cheia por cima e com bip antigo, o estado certo entra direto, sem animação. Se o diretor falhar, o mapa continua certo.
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
  const {RUAS, ruaXpt} = V3, GA = V3.gaiolas, RECENTE = 12000, SUMIR = 240000;      // RECENTE: bip mais velho que isto não é mais de agora; SUMIR: nenhuma saída demora tanto, nem com a fila cheia na mesma rua
  const ruaDe = (lado, n) => (n ? RUAS.find(r => r.lado === lado && r.n === n) : ruaXpt[lado]);

  // ===================== os lugares, cada um com a gaiola que está nele =====================
  // l: {rua, area, k, desenhado: existe na planta, cenario: começa o dia com gaiola, c: a gaiola da planilha, g: a gaiola na tela}
  const lugares = new Map(), sorte = V3.semente(321), chave = c => `${c.side}-${c.rua}-${c.area}-${c.pos}`;
  function lugarDe(c) {
    let l = lugares.get(chave(c)); if (l) return l;
    const rua = ruaDe(c.side, c.rua); l = {rua, area: c.area, k: c.pos, desenhado: !!GA.lugares(rua, c.area)[c.pos], cenario: false, semente: lugares.size * 7919 + 17, nivel: 0.72 + sorte() * 0.38, c: null, g: null};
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
  function arrumar(l, c, saiu) {
    if (c) { const a = l.c; if (!l.g && l.desenhado) l.g = nova(l); if (l.g && !(a && a.id === c.id && a.rota === c.rota && a.fora === c.fora)) GA.rotular(l.g, {id: c.id, rota: c.rota, rotas: c.r, fora: c.fora}); }
    else if (l.cenario && !saiu) { if (!l.g) l.g = nova(l); else if (l.c) GA.rotular(l.g); }
    else if (l.g) { GA.apagar(l.g); l.g = null; }
    l.c = c; vestir(l);
  }
  /** A gaiola da sombra que passou do desenho, para o diretor: não tem figura, mas quem bipou aparece, e o último lugar da sombra acende. */
  const semFigura = (l, c) => Object.assign({i: -1, id: c.id, rota: c.rota, rotas: c.r, rua: l.rua, area: l.area, k: l.k}, GA.lugar(l.rua, l.area, l.k));
  let comCenario = true;
  /** Com o cenário fora, a gaiola sem rota não aparece; o lugar dela continua guardado. */
  function vestir(l) { const s = comCenario || l.c ? 1 : 0; if (l.g && l.g.s !== s) { l.g.s = s; GA.desenhar(l.g); V3.sombra(); } }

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
  const diretor = (f, ...a) => proteger('diretor.' + f, () => V3.diretor[f](...a));
  function parar(...novoDia) { diretor('limpar', ...novoDia); for (const s of saindo.splice(0)) GA.apagar(s.g); }
  function assistir() { desde = document.hidden || coberto ? Infinity : agora(); if (desde === Infinity) parar(); }
  document.addEventListener('visibilitychange', assistir);

  /** Um bip de saída (ou de chegada, quando ninguém bipou a saída): a gaiola sai das contas e, se o diretor assumir, vai andando do ponto exato
   *  onde estava. A que foi stageada e saiu entre duas consultas também aparece saindo. */
  function sair(c, dev) {
    if (!c || c.st === 'arm') return; const l = lugarDe(c), estava = l.c && l.c.id === c.id; if (!estava && conhecidas.has(c.id)) return; conhecidas.set(c.id, c);
    let g = null; if (estava) { g = l.g; l.c = l.g = null; } if (!g) { g = nova(l); if (g) GA.rotular(g, {id: c.id, rota: c.rota, rotas: c.r, fora: c.fora}); }
    if (!g) return; GA.soltar(g); if (diretor('bipouSaida', g, {dev}) === true) saindo.push({g, l, ate: V3.agora() + SUMIR}); else GA.apagar(g);
  }
  /** Uma gaiola acabou de entrar no stage: a rota dela acende por uns segundos (js/rotulos.js) e, se ela não coube na rua, o arco mostra para onde foi. O stage feito no
   *  próprio painel acende na hora, antes de a planilha responder; quando o bip dele chega, nada se repete. */
  const jaEntrou = new Map(), faz = k => (jaEntrou.has(k) ? V3.agora() - jaEntrou.get(k) : Infinity);      // lugar → quando acendeu
  function acender(l, c, veio) { if (l.g) l.g.novo = V3.agora(); if (veio) proteger('rotulos.arco', () => V3.rotulos.arco(ponto(veio), ponto(c), c.id)); jaEntrou.set(chave(c), V3.agora()); }
  function entrou(onde, de) { const p = doLugar(onde), l = p && lugares.get(chave(p)); if (l && l.c && faz(chave(p)) > 1500) acender(l, l.c, doLugar(de)); }
  /** O primeiro dia que chega com a câmera voando se arruma em partes, dez lugares por quadro: tudo de uma vez, o voo da abertura perdia uns quatro quadros. */
  let fila = []; const umaParte = n => { for (const [k, l, c, saiu] of fila.splice(0, n)) { arrumar(l, c, saiu); if (!c) jaEntrou.delete(k); if (!l.desenhado && !l.c) lugares.delete(k); } };
  const avisar = () => { for (const f of ouvintes) proteger('aoMudar', f); };
  V3.animar(() => { if (!fila.length) return; umaParte(V3.voando() ? 10 : fila.length); if (!fila.length) avisar(); });      // só com o último lugar arrumado as letras de cada rua estão certas
  function receber(d) {
    const e = ler(d); if (!e) return; umaParte(fila.length); const outroDia = antes && e.ini !== antes.ini, primeira = !antes || outroDia; desvio = e.agora - Date.now();
    if (outroDia) { jaEntrou.clear(); parar(true); proteger('vistas.parar', () => V3.vistas.parar()); }
    const noStage = new Map(), sairam = new Set(), porId = new Map();
    for (const c of e.cages) { const k = chave(c); porId.set(c.id, c); if (c.st !== 'arm') { sairam.add(k); continue; } const o = noStage.get(k); if (!o || c.seq >= o.seq) noStage.set(k, c); }
    for (const s of saindo.slice()) { const c = porId.get(s.g.id); if (!c || c.st === 'arm') diretor('desfez', s.g.id); }      // desfizeram a saída, mesmo que o aviso chegue tarde: uma gaiola nunca está em dois lugares
    const bips = primeira ? [] : e.ev.filter(v => v.seq > visto && !v.desfeito && v.t > desde && e.agora - v.t < RECENTE), daMao = v => v.origem !== 'painel';      // daMao: de coletor ou celular
    for (const v of bips) for (const id of v.ids) { if (v.tipo === 'desfazer') diretor('desfez', id); else if (daMao(v) && (v.tipo === 'saida' || v.tipo === 'chegada')) sair(porId.get(id), v.dev); }
    for (const c of noStage.values()) lugarDe(c);
    fila = [...lugares].map(([k, l]) => [k, l, noStage.get(k) || null, sairam.has(k)]); if (!primeira || !V3.voando()) umaParte(fila.length);
    for (const v of bips) if (v.tipo === 'stage') for (const id of v.ids) { const c = porId.get(id), l = c && lugares.get(chave(c)); if (!l || l.c !== c) continue; if (daMao(v) || faz(chave(c)) > 30000) acender(l, c, v.veio); if (daMao(v)) diretor('bipouStage', l.g || semFigura(l, c), {dev: v.dev}); }
    visto = e.ev.reduce((m, v) => Math.max(m, v.seq), primeira ? 0 : visto); antes = e; conhecidas = porId; if (primeira) assistir();
    if (!fila.length) avisar();
  }
  V3.animar((dt, t, tempo) => {                                        // quem assumiu uma saída e não terminou: a gaiola some assim mesmo
    if (tempo - vez < 2000) return; vez = tempo;
    for (let i = saindo.length - 1; i >= 0; i--) { const s = saindo[i]; if (GA.lista[s.g.i] !== s.g) saindo.splice(i, 1); else if (tempo > s.ate) { saindo.splice(i, 1); GA.apagar(s.g); } }
  });

  // ===================== o que se pergunta sobre o dia =====================
  const cheios = () => [...lugares.values()].filter(l => l.c), ponto = c => { const p = GA.lugar(ruaDe(c.side, c.rua), c.area, c.pos); return [p.x, p.z]; };
  Object.assign(V3.dia, {
    receber, entrou, agora,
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
    onde: ids => ids.map(id => conhecidas.get(id)).filter(Boolean).map(ponto),      // onde estão essas gaiolas: [[x, z], …]
    /** Da rua até a sombra: {a, b}, em [x, z], da primeira gaiola que está na rua ao meio da fileira de trás das que estão na sombra. null: elas não estão nos dois lugares. */
    ateASombra(ids) {
      const l = ids.map(id => conhecidas.get(id)).filter(c => c && c.st === 'arm' && c.rua), som = l.filter(c => c.area === 's').map(ponto), na = l.find(c => c.area !== 's'), xs = som.map(p => p[0]);
      return som.length && na ? {a: ponto(na), b: [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...som.map(p => p[1]))]} : null;
    },
    cobrir(on) { if (!!on !== coberto) { coberto = !!on; assistir(); } },      // uma janela cheia do painel abriu (true) ou fechou (false) por cima
    /** O que está na tela, gaiola por gaiola. As da sombra além do desenho entram na conta, sem figura (desenhada: false). */
    retrato: () => cheios().map(({c, g}) => { const v = g && GA.lista[g.i] === g && g.s > 0 ? g : null; return v ? {id: v.id, r: v.rotas, side: v.rua.lado, rua: v.rua.n, area: v.area, pos: v.k, fora: v.fora, desenhada: true, x: v.x, z: v.z} : {id: c.id, r: c.r, side: c.side, rua: c.rua, area: c.area, pos: c.pos, fora: c.fora, desenhada: false}; }),
  });
}, 58);
