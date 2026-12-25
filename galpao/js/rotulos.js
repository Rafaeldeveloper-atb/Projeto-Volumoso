// Galpão 4D do volumoso · RÓTULOS: o que se lê por cima do galpão no modo painel (galpao/?painel). Quem diz o que mostrar é o painel, por
// V3.ponte.mostrar({lado, rua, rota, ids, escolhida, nomes, falta, expede, contas, sobras}). Sem nomes, o mapa fica limpo: só as placas dos lados e do XPT e, por uns
// segundos, a rota da gaiola que acabou de ser stageada. Com nomes ("Ver rotas no mapa"):
//   Início               uma faixa por rua, com o número e as letras que estão nela; as placas dos lados sobem para o alto da lista
//   Lado, rua ou XPT     a rota de cada gaiola dali, numa faixa por fileira
// A rota procurada mostra sempre as gaiolas dela, e "Ver no mapa" (falta), só as gaiolas que ainda não foram expedidas, piscando em amarelo. Também piscam
// as que faltam na rua, no XPT ou na rota abertos, depois que a primeira dali saiu (expede).
// A sombra com mais gaiolas do que a planta tem de lugares ganha uma plaquinha, "+10 na sombra", que aponta para ela.
// Um rótulo nunca cobre outro. As gaiolas de uma fileira ficam sempre na mesma altura; se as fileiras se apertam, elas se afastam o mínimo; se
// nem assim cabe, a rua vira um rótulo só ("VF ×18"). O texto é desenhado numa folha por cima da imagem, e não dentro dela: continua nítido
// mesmo quando o galpão baixa a nitidez para não travar.
'use strict';
V3.rotulos = {mostrar() {}, sobre() {}, acender() {}, chegar() {}, arco() {}, olhar() {}, aberta: () => false, caixas: () => [], luzes: () => [], feixe: () => 0, arcos: () => 0, trilha: () => null};

if (V3.cfg.painel) V3.modulo('rotulos', V3 => {
  const {RUAS, ruaXpt, cam, cena, px, pz, calmo} = V3, GA = V3.gaiolas, {w: GW, d: GD, h: GH} = V3.GAIOLA, prender = THREE.MathUtils.clamp;
  const NOVO = 6000, PISCA = 1.2, VEU = 0.6, VEU_LISTA = 0.46;                           // NOVO: por quanto tempo a gaiola que acabou de entrar mostra a rota; PISCA: de quantos em quantos segundos; VEU: quanto escurece
  const MENOR = V3.fraco ? 8 : 9.5, MAIOR = V3.fraco ? 17 : 21, LINHA = 1.34;      // o tamanho da letra, em pixels, e a altura do rótulo (vezes a letra)
  const xPlaca = {B: px(911.5), A: px(2077)};

  // ===================== o que o painel pediu =====================
  const NADA = {lado: '', rua: null, rota: '', ids: null, escolhida: 0, nomes: false, falta: false, expede: false, procura: false, contas: null, sobras: [], paradas: []}; let P = NADA, ordem = new Map(), naMira = null, daMao = 0, aceso = null, pedidoNovo = true;      // ordem: gaiola → o número dela na rota aberta; naMira: debaixo da seta do mouse; daMao: a gaiola debaixo dela, com a rua, o XPT ou a rota aberta; aceso: o que o painel destacou
  const daRua = (r, lado, n) => r.lado === lado && r.n === n;
  /** O feixe de luz passa quando um lado, uma rua ou o XPT acaba de abrir. Voltar de uma rua para o lado dela, ou de uma rota para a rua dela, não repete. */
  const acabouDeAbrir = (de, p) => { if (p.falta || p.rota || !p.lado) return false; const lado = de.falta || de.rua === 0 ? '' : de.lado, rua = de.rua ? de.lado + de.rua : ''; return p.rua === null ? lado !== p.lado : p.rua ? rua !== p.lado + p.rua : de.rua !== 0 || de.lado !== p.lado; };
  /** A gaiola faz parte do que está em foco? */
  const noFoco = g => (P.ids ? P.ids.has(g.id) : P.rua !== null ? daRua(g.rua, P.lado, P.rua) : P.lado ? g.rua.lado === P.lado && (g.rua.n > 0 || P.falta) : true);
  /** O estilo do rótulo dela agora ('' = sem rótulo): normal | novo (acabou de entrar) | fora (do lugar) | falta (expedir) | cam (a caminho). */
  function estiloDe(g, agora) {
    if (!g.rota) return ''; if (g.solta) return 'cam'; const comum = g.fora ? 'fora' : 'normal';
    if (P.falta && !P.ids && P.rua === null) return noFoco(g) ? 'falta' : '';
    const novo = g.novo && agora - g.novo < NOVO && !(P.nomes && !P.lado && P.rua === null); if (novo || (aceso && aceso.id === g.id)) return novo && !g.fora ? 'novo' : comum;
    return P.ids ? (P.ids.has(g.id) ? comum : '') : P.nomes && (P.lado || P.rua !== null) && noFoco(g) ? comum : '';
  }
  /** O que se lê nela: a rota ou, com a rota aberta na ficha, qual das gaiolas dela é esta, com o mesmo número da ficha: "1/3". */
  const escrito = g => (!g.solta && P.ids && P.ids.size > 1 && ordem.has(g.id) ? `${ordem.get(g.id)}/${P.ids.size}` : g.rota);
  const EXTENSO = 13, extenso = t => t.replace('/', ' de ');            // onde a letra passa deste tamanho, em pixels, o número vai por extenso: "1 de 3"
  /** A luz em volta dela: 0 nenhuma | 1 amarela, piscando (falta expedir) | 2 amarela (a rota aberta, ou acabou de entrar) | 3 laranja (fora do lugar) | 4 forte: amarela, com o contorno grosso (o painel ou a seta do mouse apontou ou, na rota aberta, a gaiola escolhida na ficha, ou a única dela) | 5 laranja, piscando (falta expedir, e está fora do lugar) | 6 forte, piscando (a escolhida ou a única da rota aberta, quando ela falta expedir). */
  function luzDe(g, agora) {
    if (!g.rota || g.solta) return 0; if ((aceso && aceso.id === g.id) || (daMao === g.id && noFoco(g))) return 4;
    if (P.falta && !P.ids && P.rua === null) return noFoco(g) ? 1 : 0; const pisca = P.expede && (g.area === 's' || P.procura);      // regra do dono: em expedição, só piscam as da sombra. As da rua, nunca; a não ser as de uma rota, para quem veio da janela Vagas atrás delas
    if (P.ids && P.ids.has(g.id)) return g.id === P.escolhida || P.ids.size < 2 ? (pisca ? 6 : 4) : pisca ? 1 : 2; if (g.novo && agora - g.novo < NOVO) return 2;
    if (pisca && !P.ids && P.rua !== null && noFoco(g)) return g.fora ? 5 : 1;
    return g.fora && (P.ids || noFoco(g)) ? 3 : 0;
  }

  // ===================== a folha =====================
  // A folha é um pedaço de papel transparente por cima da imagem. Ela tem só o tamanho do que está escrito nela, e sai da tela quando não há nada: uma folha da
  // tela inteira, refeita a cada quadro, pesa mais num aparelho simples do que tudo o que se lê nela.
  const camada = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'rotulos'}));
  const novaFolha = () => { const el = camada.appendChild(document.createElement('canvas')); el.style.display = 'none'; return {el, c: el.getContext('2d'), x: 0, y: 0, vista: false}; }, folha = novaFolha(), c = folha.c;
  let W = 1, H = 1, PR = 1, virada = true;                             // virada: a tela mudou de tamanho
  const medirTela = () => { W = innerWidth; H = innerHeight; PR = Math.min(2, devicePixelRatio || 1); virada = true; }; medirTela(); addEventListener('resize', medirTela);
  const mostrarFolha = (f, on) => { if (f.vista !== on) { f.vista = on; f.el.style.display = on ? 'block' : 'none'; } return on; };
  /** Põe a folha, limpa, em cima deste pedaço da tela, com os pontos dela em cima dos da tela. O tamanho só muda quando o pedaço não cabe ou, com a câmera parada (justa), quando sobra demais. false: o pedaço está fora da tela. */
  function caber(f, x0, y0, x1, y1, justa) {
    x0 = Math.max(0, Math.floor(x0 * PR)); y0 = Math.max(0, Math.floor(y0 * PR)); const w = Math.min(Math.ceil(W * PR), Math.ceil(x1 * PR)) - x0, h = Math.min(Math.ceil(H * PR), Math.ceil(y1 * PR)) - y0, e = f.el, larg = e.width / f.pr, alt = e.height / f.pr; if (w <= 0 || h <= 0) return mostrarFolha(f, false);
    if (f.pr !== PR || w > e.width || h > e.height || (justa && e.width * e.height > w * h * 2 + 60000)) { const folga = justa ? 1 : 1.3, de = (v, max) => Math.min(Math.ceil(v * folga / 32) * 32, Math.ceil(max * PR)); f.pr = PR; e.width = de(w, W); e.height = de(h, H); }
    if (e.width / PR !== larg || e.height / PR !== alt) { e.style.width = e.width / PR + 'px'; e.style.height = e.height / PR + 'px'; } if (f.x !== x0 || f.y !== y0 || !f.pos) { f.x = x0; f.y = y0; f.pos = true; e.style.transform = `translate(${x0 / PR}px,${y0 / PR}px)`; }
    f.c.setTransform(1, 0, 0, 1, 0, 0); f.c.clearRect(0, 0, e.width, e.height); f.c.setTransform(PR, 0, 0, PR, -x0, -y0); return mostrarFolha(f, true);
  }
  const VP = new THREE.Matrix4(), antes = new Float64Array(16);      // Float64: arredondada em 32 bits, a conta de uma câmera parada parecia mudar a cada quadro
  /** Onde um ponto do galpão cai na tela, em pixels. fora: atrás da câmera. */
  function ver(x, y, z, o = {}) { const e = VP.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; o.x = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) / 2 * W; o.y = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) / 2 * H; o.fora = w <= 0; return o; }

  // A cara dos rótulos: vidro azul com letra branca. Só o que pede atenção tem cor: amarelo para a que acabou de entrar e a que está a caminho, laranja
  // para a que está fora do lugar.
  const VIDRO = 'rgba(15,18,56,.88)', FIO = 'rgba(255,255,255,.17)', CORES = {normal: ['', '#ffffff'], falta: ['', '#FFE600'], novo: ['#FFE600', '#17191E'], cam: ['#FFE600', '#17191E'], fora: ['#FF8A1F', '#17191E']}, larguras = new Map();
  /** A largura do texto, em letras (vezes o tamanho da letra). */
  const largo = t => { let l = larguras.get(t); if (!l) { c.font = V3.fonte(800, 100); larguras.set(t, l = c.measureText(t).width / 100); } return l; };
  function vidro(x, y, w, h, cor = VIDRO) {
    const r = Math.min(h * 0.3, 8); c.fillStyle = 'rgba(4,6,24,.34)'; V3.caixaR(c, x - 0.6, y + 0.4, w + 1.2, h + 1.6, r); c.fill(); c.fillStyle = cor; V3.caixaR(c, x, y, w, h, r); c.fill();
    if (cor === VIDRO) { c.strokeStyle = FIO; c.lineWidth = 1; V3.caixaR(c, x + 0.5, y + 0.5, w - 1, h - 1, r - 0.5); c.stroke(); }
  }
  function escrita(t, x, y, f, cor, larg) { c.font = V3.fonte(800, f); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = cor; c.fillText(t, x, y + f * 0.35, larg); }
  // Com a câmera andando, cada texto é uma figura pronta que só muda de lugar e de tamanho; parada, ele é escrito de novo, no tamanho exato.
  // V3.pincel guarda a figura na memória comum: na da placa de vídeo, o tablet a apagava quando a pessoa trocava de aplicativo, e o rótulo aparecia vazio.
  const figuras = new Map(), FF = 26; document.addEventListener('visibilitychange', () => { if (!document.hidden) { figuras.clear(); pedidoNovo = true; } });
  function figura(txt, cor) {
    const k = cor + txt; let f = figuras.get(k); if (f) return f; if (figuras.size > 700) figuras.clear();
    const w = FF * largo(txt) + 6, h = FF * 1.1, t = document.createElement('canvas'), g = V3.pincel(t); t.width = Math.ceil(w * PR); t.height = Math.ceil(h * PR); g.scale(PR, PR); g.font = V3.fonte(800, FF); g.textAlign = 'center'; g.fillStyle = cor; g.fillText(txt, w / 2, h / 2 + FF * 0.35); figuras.set(k, f = {t, w, h}); return f;
  }
  function letra(t, x, y, f, cor, larg, exato) { if (exato) escrita(t, x, y, f, cor, larg); else { const q = figura(t, cor), k = f / FF, kx = Math.min(k, larg / (q.w - 6)); c.drawImage(q.t, x - q.w * kx / 2, y - q.h * k / 2, q.w * kx, q.h * k); } }
  /** As gaiolas vizinhas de uma fileira dividem a mesma faixa, que segue a inclinação dela. */
  function regua(l, exato) {
    const a = l[0], b = l[l.length - 1], ang = l.length > 1 ? Math.atan2(b.y - a.y, b.x - a.x) : Math.atan(a.m || 0), longe = Math.hypot(b.x - a.x, b.y - a.y), h = a.h, forte = Math.max(...l.map(r => r.a)); if (!forte) return;
    c.save(); c.translate(a.x, a.y); c.rotate(ang); c.globalAlpha = forte; vidro(-a.w / 2, -h / 2, longe + (a.w + b.w) / 2, h);
    l.forEach((r, i) => {
      const x = Math.hypot(r.x - a.x, r.y - a.y), [fundo, cor] = CORES[r.estilo]; c.globalAlpha = r.a; if (fundo) { c.fillStyle = fundo; V3.caixaR(c, x - r.w / 2 + 1, -h / 2 + 1, r.w - 2, h - 2, Math.min(h * 0.24, 6)); c.fill(); }
      else if (i && !CORES[l[i - 1].estilo][0]) { const m = (x + Math.hypot(l[i - 1].x - a.x, l[i - 1].y - a.y)) / 2; c.fillStyle = FIO; c.fillRect(m - 0.5, -h * 0.26, 1, h * 0.52); }
      letra(r.txt, x, 0, r.f, cor, r.w - 3, exato);
    }); c.restore();
  }

  // ===================== as fileiras de cada lado, de trás para a frente =====================
  // f: {rua, z, x0, x1, passo, …}; numa rua, a sombra está na mesma linha das fileiras de cima e de baixo
  const FILAS = {B: [], A: []}, filaDe = new Map(), chave = (r, area, k) => r.lado + r.n + area + k;
  for (const rua of [...RUAS, ruaXpt.B, ruaXpt.A]) for (const area of rua.n ? ['r', 's', 'i'] : ['x']) GA.lugares(rua, area).forEach((v, k) => {
    if (!v) return; const p = GA.lugar(rua, area, k), l = FILAS[rua.lado]; let f = l.find(f => f.rua === rua.n && Math.abs(f.z - p.z) < 0.5); if (!f) l.push(f = {rua: rua.n, z: p.z, xs: [], a: {}, b: {}, q: {}, dy: null, f: 0});
    f.xs.push(p.x); filaDe.set(chave(rua, area, k), f);
  });
  for (const l of [FILAS.B, FILAS.A]) { l.sort((a, b) => a.z - b.z); for (const f of l) { f.xs.sort((a, b) => a - b); f.x0 = f.xs[0]; f.x1 = f.xs[f.xs.length - 1]; f.passo = Math.min(...f.xs.slice(1).map((x, i) => x - f.xs[i])); } }
  const filaDa = g => filaDe.get(chave(g.rua, g.area, g.k)) || null;
  /** O retângulo, no chão, de uma rua (0: o XPT) com a placa e a sombra dela, ou das sete ruas do lado (sem rua): [x0, z0, x1, z1]. */
  function area(lado, rua, sombra = true) {
    const l = FILAS[lado].filter(f => (rua === undefined ? f.rua : f.rua === rua)), xs = l.flatMap(f => f.xs), z = l.map(f => f.z); let x0 = Math.min(...xs) - GW / 2 - 0.45, x1 = Math.max(...xs) + GW / 2 + 0.45; const p = xPlaca[lado];
    if (!sombra) { if (lado === 'B') x0 = p - 2.2; else x1 = p + 2.2; } else { x0 = Math.min(x0, p - 2.2); x1 = Math.max(x1, p + 2.2); } return [x0, Math.min(...z) - GD / 2 - 0.55, x1, Math.max(...z) + GD / 2 + 0.5];
  }
  const daSombra = (lado, rua) => { const p = GA.lugares({lado, n: rua}, 's').map((_, k) => GA.lugar({lado, n: rua}, 's', k)); return [Math.min(...p.map(q => q.x)) - GW / 2 - 0.4, Math.min(...p.map(q => q.z)) - GD / 2 - 0.55, Math.max(...p.map(q => q.x)) + GW / 2 + 0.4, Math.max(...p.map(q => q.z)) + GD / 2 + 0.5]; };
  const areasDaRua = (lado, rua) => (rua ? [area(lado, rua, false), daSombra(lado, rua)] : [area(lado, 0)]);

  // ===================== arrumar: nenhum rótulo em cima de outro =====================
  /** O menor deslocamento que deixa cada linha pelo menos sep[i] abaixo da anterior. y e peso: um por linha, de cima para baixo. */
  function afastar(y, sep, peso) {
    const b = []; let s = 0; const soma = y.map((v, i) => (s += i ? sep[i - 1] : 0)); y.forEach((v, i) => { b.push({v: v - soma[i], p: peso[i], n: 1}); while (b.length > 1 && b[b.length - 2].v > b[b.length - 1].v) { const u = b.pop(), a = b[b.length - 1]; a.v = (a.v * a.p + u.v * u.p) / (a.p + u.p); a.p += u.p; a.n += u.n; } });
    const r = []; for (const q of b) for (let k = 0; k < q.n; k++) r.push(q.v + soma[r.length]); return r;
  }
  const familia = r => r.replace(/\d+$/, '');
  /** As letras de uma rua num rótulo só: "VF ×18", "VF, VG ×20". Se é uma rota só, a rota: "VF4", "VF4 ×3". Com uma rota aberta, até quatro números: "2 · 3 de 3". */
  function resumo(l) {
    if (l.length < 5 && P.ids && P.ids.size > 1 && l.every(it => ordem.has(it.g.id))) return `${l.map(it => ordem.get(it.g.id)).sort((a, b) => a - b).join(' · ')} de ${P.ids.size}`;
    if (l.every(it => it.txt === l[0].txt)) return l[0].txt + (l.length > 1 ? ` ×${l.length}` : ''); const n = new Map(); for (const it of l) for (const f of new Set(it.g.rotas.map(familia))) n.set(f, (n.get(f) || 0) + 1); const m = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0]); return `${m.slice(0, 2).join(', ')}${m.length > 2 ? '…' : ''} ×${l.length}`;
  }
  /** A plaquinha da sombra que tem mais gaiolas do que a planta: fica no corredor, com um bico que aponta para ela. Perto, o número e a legenda; longe, só o número. */
  const LEGENDA = 'na sombra';
  function aMais(e) {
    const z = e.fila.z + GD / 2, p = ver(e.x, GH * 0.55, z, {}), q = ver(e.x - e.s, GH * 0.55, z, {}), u = Math.hypot(q.x - p.x, q.y - p.y), perto = u > 21, f = perto ? prender(u * 0.72, 17, 27) : prender(u * 0.86, 12, 17), g = perto ? Math.max(11, f * 0.52) : 0;      // u: quantos pontos da tela vale um passo ali
    const w = Math.max(f * largo(e.txt), g * largo(LEGENDA)) + (perto ? 20 : 14), h = perto ? f * 0.86 + g * 1.12 + 15 : f * 1.12 + 7, s = q.x > p.x ? -1 : 1; return {txt: e.txt, estilo: 'mais', a: 1, x: p.x - s * (w / 2 + 10), y: p.y, w, h, f, g, s, fora: p.fora, tipo: 'mais', id: e.id};      // s: para que lado fica a sombra
  }
  function pintarMais(r) {
    const {x, y, w, h, f, g, s} = r, x0 = x - w / 2, y0 = y - h / 2, b = x + s * w / 2, R = g ? 8 : 6, faixa = g ? 4 : 3; c.fillStyle = 'rgba(4,6,24,.42)'; V3.caixaR(c, x0 - 1, y0 + 1, w + 2, h + 2.5, R + 1); c.fill();
    c.fillStyle = '#FFE600'; c.beginPath(); c.moveTo(b - s, y - h * 0.2); c.lineTo(b + s * 8, y); c.lineTo(b - s, y + h * 0.2); c.closePath(); c.fill(); V3.caixaR(c, x0, y0, w, h, R); c.fill(); c.fillStyle = '#2D3277'; V3.caixaR(c, x0, y0, w, h - faixa, R); c.fill();
    letra(r.txt, x, g ? y0 + 5 + f * 0.43 : y0 + (h - faixa) / 2, f, '#FFFFFF', w - 6, true); if (g) letra(LEGENDA, x, y0 + h - faixa - 4 - g * 0.5, g, '#D6DAFF', w - 8, true);
  }
  /** Os rótulos de um lado, vistos de frente ou do alto. Devolve o que desenhar; false: a câmera está ao longo das ruas, e isto não serve. */
  function porFileira(lado, itens, extras, dt, firme) {
    const filas = FILAS[lado], comUns = new Map(); for (const it of itens) { const f = it.fila; if (!comUns.has(f)) comUns.set(f, []); comUns.get(f).push(it); } for (const e of extras) if (!comUns.has(e.fila)) comUns.set(e.fila, []);
    const l = filas.filter(f => comUns.has(f)); if (!l.length) return [];
    for (const f of filas) { ver(f.x0, GH, f.z + GD / 2, f.a); ver(f.x1, GH, f.z + GD / 2, f.b); if (f.a.fora || f.b.fora) return false; f.m = (f.b.y - f.a.y) / (f.b.x - f.a.x); if (!(f.b.x > f.a.x) || Math.abs(f.m) > 0.32) return false; const p0 = ver(f.x0 + f.passo, GH, f.z + GD / 2, f.q).x - f.a.x, p1 = f.b.x - ver(f.x1 - f.passo, GH, f.z + GD / 2, f.q).x; f.p = Math.min(p0, p1); }
    const alt = (f, x) => f.a.y + (x - f.a.x) * f.m, ruas = [...new Set(l.map(f => f.rua))], letra = new Map(); let aperta = 1;
    // a letra: cabe entre as gaiolas vizinhas e, somando as linhas da rua, entre uma rua e a outra
    for (const r of ruas) {
      const minhas = l.filter(f => f.rua === r), p = Math.min(...minhas.map(f => f.p)), seus = minhas.flatMap(f => comUns.get(f)), tam = w => (p - 3.5) / (w * 0.88 + 0.34), longos = seus.filter(it => it.txt.includes('/')).map(it => largo(extenso(it.txt))), cabe = longos.length > 0 && tam(Math.max(...longos)) >= EXTENSO;
      for (const it of seus) it.diz = cabe ? extenso(it.txt) : it.txt; letra.set(r, tam(Math.max(1.5, ...(cabe ? longos : []), ...seus.filter(it => it.diz.length < 5).map(it => largo(it.diz)))));
      const de = filas.find(f => f.rua === r), i = filas.indexOf(de), prox = filas.slice(i).find(f => f.rua !== r), alto = prox ? prox.a.y - de.a.y : 0; if (r && alto) aperta = Math.min(aperta, (alto / minhas.length - 1.5) / LINHA / Math.min(MAIOR, letra.get(r)));
    }
    const menor = Math.min(...ruas.map(r => Math.min(MAIOR, letra.get(r)) * aperta)), sai = [];
    if (menor < MENOR) {                                               // não cabe: um rótulo por rua
      for (const r of ruas) {
        const juntos = l.filter(f => f.rua === r).flatMap(f => comUns.get(f)); if (!juntos.length) continue; const doLado = filas.filter(f => f.rua === r && f.xs.length > 5), i = filas.indexOf(filas.find(f => f.rua === r)), prox = filas.slice(i).find(f => f.rua !== r), ult = doLado[doLado.length - 1], pri = doLado[0], alto = prox ? prox.a.y - pri.a.y : (ult.a.y - pri.a.y) * 1.3;
        const txt = resumo(juntos), xc = (lado === 'B' ? pri.b.x - pri.p * 4 : pri.a.x + pri.p * 4), f = prender(Math.min((alto - 3) / LINHA, (pri.p * 8.6 - 4) / (largo(txt) + 0.34)), 6, 15), h = f * LINHA;
        sai.push({txt, estilo: juntos[0].estilo, a: Math.max(...juntos.map(it => it.a)), x: juntos.length > 1 ? xc : juntos[0].x, y: (alt(pri, xc) + alt(ult, xc)) / 2 + (alto * 0.12), w: f * (largo(txt) + 0.34) + 2, h, f, tipo: 'rua', id: lado + r});
      }
      for (const e of extras) sai.push(aMais(e));
      for (const f of filas) f.dy = null; return sai;
    }
    // a altura de cada linha: na beira de cima da frente da gaiola, afastando só o que encostar
    const y = [], sep = [], peso = [], x0 = Math.min(...filas.map(f => f.a.x)), x1 = Math.max(...filas.map(f => f.b.x)); l.forEach((f, i) => {
      f.quer = Math.min(MAIOR, letra.get(f.rua)) * aperta; const h = f.quer * LINHA; y.push(alt(f, (x0 + x1) / 2) + h / 2); peso.push(Math.max(1, comUns.get(f).length)); if (!i) return;
      const g = l[i - 1], d = Math.min(alt(f, x0) - alt(g, x0), alt(f, x1) - alt(g, x1)) - (alt(f, (x0 + x1) / 2) - alt(g, (x0 + x1) / 2)); sep.push((h + g.quer * LINHA) / 2 + 1.4 + Math.max(Math.abs(f.m), Math.abs(g.m)) * f.p - d);
    });
    const k = firme ? 1 : 1 - Math.exp(-dt * 14); afastar(y, sep, peso).forEach((v, i) => {
      const f = l[i], alvo = v - y[i]; if (f.dy === null || k === 1) { f.dy = alvo; f.f = f.quer; } else { f.dy += (alvo - f.dy) * k; f.f += (f.quer - f.f) * k; if (Math.abs(alvo - f.dy) + Math.abs(f.quer - f.f) > 0.05) mexendo = true; else { f.dy = alvo; f.f = f.quer; } }
      const h = f.f * LINHA, base = x => alt(f, x) + h / 2 + f.dy;
      const daFila = comUns.get(f).sort((a, b) => a.x - b.x); daFila.forEach((it, i) => { const prox = daFila[i + 1]; sai.push({txt: it.diz, estilo: it.estilo, a: it.a, x: it.x, y: base(it.x), w: Math.min(f.p - 0.5, f.f * (largo(it.diz) + 0.5) + 2), h, f: f.f, m: f.m, fim: !prox || prox.x - it.x > f.p * 1.4, tipo: 'gaiola', id: it.g.id}); });
      for (const e of extras) if (e.fila === f) sai.push(aMais(e));
    });
    for (const f of filas) if (!comUns.has(f)) f.dy = null; return sai;
  }
  /** Câmera solta ou ao longo das ruas: cada rótulo na gaiola dele. Se dois se encostam, fica o da frente. */
  function soltos(itens, extras) {
    const p = {}, q = {}, l = itens.map(it => { ver(it.wx, GH, it.wz, p); ver(it.wx + 1.22, GH, it.wz, q); const ex = Math.hypot(q.x - p.x, q.y - p.y); ver(it.wx, GH, it.wz + 1.22, q); const u = Math.max(ex, Math.hypot(q.x - p.x, q.y - p.y)) * 2, f = prender((u - 3.5) / 2.1, MENOR, MAIOR), txt = f >= EXTENSO ? extenso(it.txt) : it.txt; return {txt, estilo: it.estilo, a: it.a, x: it.x, y: it.y + f * LINHA / 2, w: f * (largo(txt) + 0.5) + 2, h: f * LINHA, f, fim: true, tipo: 'gaiola', id: it.g.id, it}; });
    for (const e of extras) { const m = aMais(e); if (!m.fora) l.push(m); }
    l.sort((a, b) => b.y - a.y); const sai = []; for (const r of l) { if (sai.some(o => Math.abs(o.x - r.x) < (o.w + r.w) / 2 + 1 && Math.abs(o.y - r.y) < (o.h + r.h) / 2 + 1)) continue; sai.push(r); } return sai;
  }

  /** A rota aberta tem gaiola na sombra? Só aí interessa saber quantas mais estão lá. */
  const naSombra = () => GA.lista.some(g => g && g.area === 's' && P.ids.has(g.id));
  /** s: {lado, rua, n}, quantas passaram do desenho, na conta do painel. As que uma figura já mostra num lugar vazio não contam. */
  function aSobra({lado, rua, n}) {
    const r = {lado, n: rua}, falta = n - V3.dia.trazidas(lado, rua); if (falta < 1) return null; const l = GA.lugares(r, 's').map((_, k) => GA.lugar(r, 's', k)), s = lado === 'B' ? -1 : 1, x = l.map(p => p.x * s), k = l.length - 1;      // s: para que lado, em x, fica a sombra, vista do corredor
    return {txt: '+' + falta, id: '+' + lado + rua, lado, s, x: Math.min(...x) * s - s * (GW / 2 + 0.1), fila: filaDe.get(chave(r, 's', k))};
  }

  // ===================== o véu, a luz das gaiolas e a área acesa =====================
  // Véu: escurece tudo o que não está em foco. Cada ponto da tela é uma linha de visão; o que ela atravessa dentro das áreas em foco fica claro.
  // A gaiola que está saindo leva a luz com ela, junto com quem a empurra, até a expedição.
  const NB = 32, NP = 28, NA = 9, veu = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: {volta: {value: new THREE.Matrix4()}, olho: {value: cam.position}, areas: {value: Array.from({length: NB}, () => new THREE.Vector4())}, velhas: {value: 0}, todas: {value: 0}, troca: {value: 1}, forca: {value: 0}, paradas: {value: Array.from({length: NP}, () => new THREE.Vector4())}, quanto: {value: new Float32Array(NP)}, quantas: {value: 0}, andam: {value: Array.from({length: NA}, () => new THREE.Vector4())}, indo: {value: 0}, feixes: {value: [new THREE.Vector4(), new THREE.Vector4()]}, luzes: {value: 0}, faixa: {value: new THREE.Vector4()}},
    vertexShader: 'uniform mat4 volta; uniform vec3 olho; varying vec3 raio; void main() { vec4 p = volta * vec4( position.xy, 1.0, 1.0 ); raio = p.xyz / p.w - olho; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: `uniform vec3 olho; uniform vec4 areas[ ${NB} ]; uniform vec4 paradas[ ${NP} ]; uniform float quanto[ ${NP} ]; uniform vec4 andam[ ${NA} ]; uniform vec4 feixes[ 2 ], faixa; uniform int velhas, todas, quantas, indo, luzes; uniform float troca, forca; varying vec3 raio;
      float dentro( vec4 r, float alto, vec3 inv ) { vec3 u = ( vec3( r.x, 0.0, r.y ) - olho ) * inv, v = ( vec3( r.z, alto, r.w ) - olho ) * inv, e = min( u, v ), s = max( u, v ); return min( s.x, min( s.y, s.z ) ) - max( e.x, max( e.y, e.z ) ); }
      float poca( vec4 q, vec3 d ) { vec2 o = olho.xz - q.xy; float a = dot( d.xz, d.xz ), b = dot( o, d.xz ), s = b * b - a * ( dot( o, o ) - q.z * q.z ); if ( s <= 0.0 ) return 0.0; s = sqrt( s ); float y0 = - olho.y / d.y, y1 = ( 4.4 - olho.y ) / d.y; return min( ( s - b ) / a, max( y0, y1 ) ) - max( ( - b - s ) / a, min( y0, y1 ) ); }
      vec2 soma( float u ) { return vec2( 0.42 * atan( u / 0.42 ), 1.7 * atan( u / 1.7 ) * 0.42 + 3.4 * exp( min( u, 0.0 ) / 3.4 ) * 0.34 ); }      // o miolo da faixa; a claridade em volta e o rastro
      vec2 luz( vec4 r, vec3 dir, vec3 inv ) {                         // faixa: onde ela está, a inclinação, o meio da área e a força
        vec3 u = ( vec3( r.x, 0.0, r.y ) - olho ) * inv, v = ( vec3( r.z, 3.3, r.w ) - olho ) * inv, e = min( u, v ), s = max( u, v ); float t0 = max( e.x, max( e.y, e.z ) ), t1 = min( s.x, min( s.y, s.z ) ); if ( t1 <= t0 ) return vec2( 0.0 );
        float k = dir.x + faixa.y * dir.z, u0 = olho.x + faixa.y * ( olho.z - faixa.z ) - faixa.x + k * t0, d = k * ( t1 - t0 ); if ( abs( d ) < 0.02 ) d = 0.02; return ( soma( u0 + d ) - soma( u0 ) ) / d * smoothstep( 0.0, 1.3, t1 - t0 ) * faixa.w;
      }
      void main() {
        vec3 dir = normalize( raio ) + vec3( 0.00001 ), inv = 1.0 / dir; float a = 0.0, b = 0.0; vec2 l = vec2( 0.0 );
        for ( int i = 0; i < ${NB}; i ++ ) { if ( i >= todas ) break; float d = dentro( areas[ i ], 3.3, inv ); if ( i < velhas ) a = max( a, d ); else b = max( b, d ); }
        float claro = mix( velhas > 0 ? smoothstep( 0.0, 1.3, a ) : 1.0, todas > velhas ? smoothstep( 0.0, 1.3, b ) : 1.0, troca ), escuro = forca * ( 1.0 - claro );
        for ( int i = 0; i < ${NP}; i ++ ) { if ( i >= quantas ) break; escuro = max( escuro, quanto[ i ] * smoothstep( 0.0, 1.0, dentro( paradas[ i ], 2.4, inv ) ) ); }
        for ( int i = 0; i < ${NA}; i ++ ) { if ( i >= indo ) break; escuro *= 1.0 - andam[ i ].w * smoothstep( 0.0, 3.0, poca( andam[ i ], dir ) ); }
        for ( int i = 0; i < 2; i ++ ) { if ( i >= luzes ) break; l = max( l, luz( feixes[ i ], dir, inv ) ); }
        gl_FragColor = vec4( vec3( 0.031, 0.039, 0.141 ) * escuro + vec3( 1.0, 0.92, 0.5 ) * l.x * 0.8 + vec3( 1.0, 0.78, 0.0 ) * l.y, escuro );      // o véu cobre; a luz soma
      }`, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, toneMapped: false}));
  veu.frustumCulled = false; veu.renderOrder = 40; veu.visible = false; veu.name = 'veu'; cena.add(veu); const uV = veu.material.uniforms; let areasAgora = [], chaveVeu = '[]'; uV.forca.value = VEU;
  function focar(l) {                                                  // l: os retângulos que ficam claros; nenhum: o véu sai
    const k = JSON.stringify(l); if (k === chaveVeu) return; const velhas = areasAgora.slice(0, NB / 2); chaveVeu = k; areasAgora = l.slice(0, NB / 2); [...velhas, ...areasAgora].forEach((r, i) => uV.areas.value[i].set(...r)); uV.velhas.value = velhas.length; uV.todas.value = velhas.length + areasAgora.length; uV.troca.value = calmo ? 1 : 0; veu.visible = true;
  }
  // O feixe de luz, o mesmo da planta: uma faixa amarela atravessa uma vez, da esquerda para a direita, o lado, a rua (com a sombra dela) ou o XPT que
  // acabou de abrir, assim que a câmera chega. A moldura da área, no chão, acende e apaga junto. Quem desenha é o véu: a luz tem a altura das gaiolas.
  /** A câmera já chegou? O painel só pede a vista dois quadros depois de dizer o que mostrar: com o lugar acabando de mudar, espera por ela; se não, começa já. */
  let lugarNovo = -1e9; const chegou = (o, agora) => { if (V3.voando()) { o.voou = true; return false; } return o.voou || agora - o.pediu > (o.pediu - lugarNovo < 300 ? 250 : 40); };
  const FEIXE = 1150, INCLINA = Math.tan(12 * Math.PI / 180); let feixe = null;      // quanto dura, em ms, e a inclinação; feixe: {areas, de, ate, meio, pediu, t0 (0: ainda esperando a câmera), voou, ha (0 a 1)}
  function pedirFeixe(areas) {
    if (calmo) return; const x0 = Math.min(...areas.map(r => r[0])), x1 = Math.max(...areas.map(r => r[2])), z0 = Math.min(...areas.map(r => r[1])), z1 = Math.max(...areas.map(r => r[3])), d = (z1 - z0) / 2 * INCLINA;
    feixe = {areas, de: x0 - d - 2.5, ate: x1 + d + 6, meio: (z0 + z1) / 2, pediu: V3.agora(), t0: 0, voou: false, ha: 0};
  }
  /** Anda com o feixe. true: ele está passando agora. */
  function passar(agora, vale) {
    if (feixe && !vale) feixe = null; if (feixe && !feixe.t0 && chegou(feixe, agora)) feixe.t0 = agora;
    if (feixe && feixe.t0) { feixe.ha = (agora - feixe.t0) / FEIXE; if (feixe.ha >= 1) feixe = null; } if (!feixe || !feixe.t0) { uV.luzes.value = 0; return false; }
    V3.fluidez.acordar(0.3); feixe.areas.forEach((r, i) => uV.feixes.value[i].set(...r)); uV.luzes.value = feixe.areas.length; uV.faixa.value.set(feixe.de + (feixe.ate - feixe.de) * (0.5 - 0.5 * Math.cos(Math.PI * feixe.ha)), INCLINA, feixe.meio, prender(Math.min(feixe.ha, 1 - feixe.ha) * 9, 0, 1)); return true;
  }
  // O arco: a gaiola que não coube na rua e foi para a sombra. Um risco de luz sai da gaiola da mesma rota que já estava na rua e cai no lugar da nova; a
  // ponta corre em CORRE, e o risco se apaga aos poucos até FICA. A trilha é o mesmo risco, da rua até a sombra da rota aberta: fica enquanto o "Ver
  // sombra" estiver aberto, com um ponto em cada ponta. Cada um tem a própria folha, por cima da dos rótulos, que não se refaz por causa dele. Enquanto a ponta
  // corre, ele anda a cada vez que a tela se renova, mesmo nos quadros em que o galpão descansa; depois está pronto, e apagar é só mudar a força da folha.
  const CORRE = 800, BRILHA = 260, FICA = 2400, livres = []; let arcos = [], trilha = null, comTrilha = false, riscando = false;      // arcos: [{a: [x, z], b: [x, z], id, pediu, voou, t0 (0: ainda esperando a câmera), f (a folha), caixa, larg, pronto}]; trilha: um deles, que fica; comTrilha: o "Ver sombra" está aberto; livres: folhas para os próximos
  const largar = r => { if (r && r.f) { mostrarFolha(r.f, false); r.f.el.style.opacity = ''; livres.push(r.f); r.f = null; } };
  function verTrilha() {
    const t = comTrilha && P.ids ? V3.dia.ateASombra([...P.ids]) : null; if (!t) { largar(trilha); trilha = null; return; }
    if (trilha && trilha.rota === P.rota) Object.assign(trilha, t, {caixa: null}); else { largar(trilha); trilha = Object.assign({rota: P.rota, fica: true, pediu: V3.agora(), voou: false, t0: calmo ? -9e9 : 0}, t); }
  }
  /** Quais riscos estão na tela agora. vale: a tela não é só do galpão (passeio, abertura). */
  function arquear(agora, vale, andou) {
    if (pedidoNovo) verTrilha(); riscando = vale; if (!vale) { arcos.forEach(largar); arcos = []; largar(trilha); return; }
    if (trilha && !trilha.t0 && chegou(trilha, agora)) trilha.t0 = agora;
    if (arcos.length) arcos = arcos.filter(r => { if (!r.t0 && chegou(r, agora)) r.t0 = agora; const fica = !(trilha && P.ids.has(r.id)) && (!r.t0 || agora - r.t0 < FICA); if (!fica) largar(r); return fica; }); riscar(agora, andou);
  }
  function riscar(agora, andou) {
    for (const r of trilha ? [trilha, ...arcos] : arcos) {
      if (!r.t0) continue; const s = agora - r.t0, corre = s < CORRE + BRILHA; if (corre || andou || !r.f || !r.caixa || !r.pronto) { pintarArco(r, s, andou); r.pronto = !corre; }
      if (r.f && !r.fica) r.f.el.style.opacity = s < FICA - 900 ? '' : prender((FICA - s) / 900, 0, 1).toFixed(3);
    }
  }
  V3.entreQuadros((dt, t, agora) => { if (riscando) riscar(agora, false); });
  const BEIRA = GD / 2 - 0.25, N = 36;                                 // as duas pontas ficam na beira de trás da gaiola, em cima: o rótulo dela, na beira da frente, continua inteiro
  /** O risco, da saída até a parte ate do caminho, em pontos da tela. null: ele passa por trás da câmera. */
  function caminho(r, ate) {
    const alto = prender(Math.hypot(r.a[0] - r.b[0], r.a[1] - r.b[1]) * 0.42, 4, 11), l = [];
    for (let i = 0; i <= N; i++) { const t = i / N * ate, u = 1 - t, m = 3 * u * t, x = r.a[0] * (u * u * u + m * u) + r.b[0] * (t * t * t + m * t), z = r.a[1] * (u * u * u + m * u) + r.b[1] * (t * t * t + m * t) - BEIRA, p = ver(x, GH + alto * m, z); if (p.fora) return null; l.push(p); } return l;
  }
  function pintarArco(r, s, andou) {
    if (andou || !r.caixa || !r.f) {                                   // onde ele cabe inteiro, com o brilho da ponta: a folha não muda enquanto ela corre
      const l = caminho(r, 1); if (!l) { largar(r); r.caixa = null; return; } const perto = ver(r.a[0] + 1, GH, r.a[1] - BEIRA), o = l[0], xs = l.map(p => p.x), ys = l.map(p => p.y), w = r.larg = prender(Math.hypot(perto.x - o.x, perto.y - o.y) * 0.15, 2.2, 5), m = w * 5.5 + 4;
      r.caixa = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]; if (!r.f) r.f = livres.pop() || novaFolha();
    }
    if (!caber(r.f, ...r.caixa, !andou)) return; const c = r.f.c, foi = prender(s / CORRE, 0, 1), l = caminho(r, foi * foi * (3 - 2 * foi)), p = l[N], w = r.larg, risco = (cor, larg, q) => { c.globalAlpha = q; c.strokeStyle = cor; c.lineWidth = larg; c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); };
    c.lineCap = c.lineJoin = 'round'; risco('rgba(8,10,36,.9)', w + 3, 0.5); risco('#FFD400', w + 7, 0.22); risco('#FFE600', w, 1);
    if (r.fica) for (const q of foi < 1 ? [l[0]] : [l[0], p]) { c.beginPath(); c.arc(q.x, q.y, w * 1.45, 0, Math.PI * 2); c.fillStyle = '#FFE600'; c.fill(); c.strokeStyle = 'rgba(8,10,36,.95)'; c.lineWidth = Math.max(1.5, w * 0.5); c.stroke(); }
    if (s < CORRE + BRILHA) { const R = w * 5.5, g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); g.addColorStop(0, 'rgba(255,252,220,1)'); g.addColorStop(0.2, 'rgba(255,240,120,.95)'); g.addColorStop(0.45, 'rgba(255,220,0,.4)'); g.addColorStop(1, 'rgba(255,210,0,0)'); c.globalAlpha = prender((CORRE + BRILHA - s) / BRILHA, 0, 1); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, R, 0, Math.PI * 2); c.fill(); }
  }
  // rua fora de uso: o mesmo véu, só em cima dela e da sombra dela, que escurece e clareia aos poucos
  const paradas = new Map();                                           // 'B7' → {lado, rua, q (quanto escurece agora)}
  function sombrear(k, vale) {
    for (const r of P.paradas) if (!paradas.has(r.lado + r.rua)) paradas.set(r.lado + r.rua, {lado: r.lado, rua: r.rua, q: 0}); if (!paradas.size) { uV.quantas.value = 0; return false; }
    let n = 0; for (const [id, r] of paradas) {
      const esta = vale && P.paradas.some(p => p.lado + p.rua === id), quer = !esta || P.ids ? 0 : P.falta || (P.rua === r.rua && P.lado === r.lado) ? VEU * 0.55 : VEU; if (r.q !== quer) { r.q += (quer - r.q) * k; if (Math.abs(quer - r.q) < 0.01) r.q = quer; }
      if (!r.q && !esta && vale) { paradas.delete(id); continue; } if (r.q) for (const a of areasDaRua(r.lado, r.rua)) { uV.paradas.value[n].set(...a); uV.quanto.value[n++] = r.q; }
    }
    uV.quantas.value = n; return n > 0;
  }
  // a luz: uma caixa fina em volta da gaiola, com as arestas fortes. A força vai no quarto número da cor: até 1; de 1 a 2, com o contorno grosso; de 2 a 3, piscando; de 3 em diante, as duas coisas
  const NL = 480, geoL = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), luz = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4); geoL.setAttribute('luz', luz);
  const matL = new THREE.ShaderMaterial({uniforms: {pulso: {value: 1}},
    vertexShader: 'attribute vec4 luz; uniform float pulso; varying vec3 vP, vN, vT; varying vec4 vL; varying float grosso; void main() { grosso = ( luz.a > 1.0 && luz.a < 2.0 ) || luz.a > 3.0 ? 2.1 : 1.0; vP = position - vec3( 0.0, 0.5, 0.0 ); vN = abs( normal ); vT = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) ); vL = vec4( luz.rgb, luz.a > 3.0 ? ( luz.a - 3.0 ) * pulso : luz.a >= 2.0 ? ( luz.a - 2.0 ) * pulso : luz.a > 1.0 ? luz.a - 1.0 : luz.a ); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'varying vec3 vP, vN, vT; varying vec4 vL; varying float grosso; void main() { vec3 e = ( 0.5 - abs( vP ) ) * vT + vN * 9.0; float aro = 1.0 - smoothstep( 0.04, 0.13, min( e.x, min( e.y, e.z ) ) / grosso ); gl_FragColor = vec4( vL.rgb, vL.a * max( aro, 0.3 + 0.22 * ( 0.5 - vP.y ) ) ); }', transparent: true, depthWrite: false, toneMapped: false});
  const luzes = new THREE.InstancedMesh(geoL, matL, NL), CORLUZ = [null, [1, 0.88, 0], [1, 0.9, 0.05], [1, 0.48, 0], [1, 0.93, 0.12], [1, 0.48, 0], [1, 0.93, 0.12]]; luzes.frustumCulled = false; luzes.renderOrder = 5; luzes.count = 0; luzes.name = 'luzes'; cena.add(luzes);
  // a área acesa: a rua ou a área debaixo da seta do mouse, no mapa ou na lista do painel
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({uniforms: {tam: {value: new THREE.Vector2(1, 1)}, forca: {value: 0}, fundo: {value: 0}}, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'uniform vec2 tam; uniform float forca, fundo; varying vec2 vUv; void main() { vec2 e = ( 0.5 - abs( vUv - 0.5 ) ) * tam; float aro = 1.0 - smoothstep( 0.14, 0.22, min( e.x, e.y ) ); gl_FragColor = vec4( 1.0, 0.9, 0.0, forca * max( aro, fundo ) ); }', transparent: true, depthWrite: false, toneMapped: false})), piso2 = new THREE.Mesh(piso.geometry, piso.material.clone());
  for (const m of [piso, piso2]) { m.renderOrder = 4; m.visible = false; m.position.y = 0.14; cena.add(m); }
  let acesas = '';
  /** fundo: quanto o chão de dentro também clareia (0: só a moldura). */
  function acenderAreas(l, fundo = 0.2) {
    const k = JSON.stringify([l, fundo]); if (k !== acesas) { acesas = k; [piso, piso2].forEach((m, i) => { const r = l[i]; if (r) { m.material.uniforms.fundo.value = fundo; m.position.set((r[0] + r[2]) / 2, 0.14, (r[1] + r[3]) / 2); m.scale.set(r[2] - r[0], 1, r[3] - r[1]); m.material.uniforms.tam.value.set(r[2] - r[0], r[3] - r[1]); } m.userData.quer = r ? 1 : 0; }); }
  }

  // ===================== as rotas de cada rua, no início =====================
  // Uma faixa por rua, em cima dela: o número e, em colunas, as letras que estão ali. Entram uma depois da outra, de cima para baixo.
  const ENTRA = 340, PASSO = 45; let daRuaAgora = new Map();             // daRuaAgora: 'B3' → as letras da rua (0: o XPT), por último as que só estão ali por gaiola fora do lugar; ENTRA: quanto cada faixa leva para entrar; PASSO: de quanto em quanto entra a próxima
  const lerRuas = () => { daRuaAgora = new Map(V3.dia.ruas().map(r => [r.lado + r.rua, [...r.letras.map(t => ({t})), ...r.fora.map(t => ({t, fora: true}))]])); pedidoNovo = true; }; V3.dia.aoMudar(lerRuas);
  function lista(lado, desde, some) {
    const xm = meioLado(lado)[0], l = RUAS.filter(r => r.lado === lado).map(r => { const p = ver(xm, 1.4, r.zPlaca, {}); return {n: r.n, z: r.zPlaca, x: p.x, y: p.y, fora: p.fora, l: daRuaAgora.get(lado + r.n) || []}; }), p = {}, q = {}; if (l.some(r => r.fora)) return [];
    const vao = Math.min(...l.slice(1).map((r, i) => r.y - l[i].y)); if (vao < 9) return []; const h = Math.min(vao - 4, 34), f = h * 0.7, f1 = FILAS[lado].find(f => f.xs.length > 5), B = lado === 'B', esteira = z => ver(B ? f1.x1 + GW / 2 : f1.x0 - GW / 2, 1.4, z, q).x + (B ? -3 : 3), sombra = z => ver(xPlaca[lado] + (B ? -5.4 : 5.4), 1.4, z, p).x, cabe = Math.abs(esteira(l[0].z) - sombra(l[0].z));      // cabe entre a esteira e a sombra
    const largura = Math.max(1, ...l.flatMap(r => r.l.map(x => largo(x.t)))) * f, coluna = largura + f * 0.5, num = f * 1.5, max = Math.max(2, Math.floor((cabe - num) / coluna)), linhas = l.map(r => (r.l.length > max ? [...r.l.slice(0, max - 1), {t: '+' + (r.l.length - max + 1), fora: r.l.slice(max - 1).some(x => x.fora)}] : r.l)), maior = num + Math.max(1, ...linhas.map(x => x.length)) * coluna + f * 0.1;
    return l.map((r, i) => { const e = some ? 1 : prender((desde - 90 - i * PASSO) / ENTRA, 0, 1), k = 1 - (1 - e) ** 3, w = num + Math.max(1, linhas[i].length) * coluna + f * 0.1; if (e < 1) mexendo = true; return {txt: `${r.n} ${r.l.map(x => x.t).join(' ')}`.trim(), estilo: 'lista', a: k, x: (B ? Math.min(r.x - maior / 2, esteira(r.z) - maior) : Math.max(r.x - maior / 2, esteira(r.z))) + w / 2, y: r.y + (1 - k) * h * 0.45, w, h, f, tipo: 'lista', id: lado + r.n, n: r.n, l: linhas[i], num, coluna, largura, parada: P.paradas.some(p => p.lado === lado && p.rua === r.n)}; });
  }
  function pintarLista(r) {
    const x = r.x - r.w / 2, y = r.y - r.h / 2, mira = naMira && naMira.lado === r.id[0] && naMira.rua === r.n; vidro(x, y, r.w, r.h, mira ? 'rgba(45,50,119,.96)' : VIDRO); escrita(String(r.n), x + r.num * 0.5, r.y, r.f, '#FFE600'); c.fillStyle = FIO; c.fillRect(x + r.num - 0.5, r.y - r.h * 0.26, 1, r.h * 0.52);
    if (!r.l.length) { c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(x + r.num + r.coluna / 2 - r.f * 0.24, r.y - 1, r.f * 0.48, 2); } r.l.forEach((q, i) => escrita(q.t, x + r.num + r.f * 0.3 + r.largura / 2 + i * r.coluna, r.y, r.f, q.fora ? '#FF9A3D' : '#ffffff'));
  }

  // ===================== as placas do início: Lado B, Lado A e o XPT de cada um, com quantas gaiolas =====================
  const meioLado = l => { const r = area(l, undefined, false), x = FILAS[l].find(f => f.xs.length > 5).xs.filter(v => Math.abs(v - xPlaca[l]) > 3 && (l === 'B' ? v > xPlaca.B : v < xPlaca.A)); return [(Math.min(...x) + Math.max(...x)) / 2, (r[1] + r[3]) / 2]; }, meioXpt = l => { const f = FILAS[l].filter(f => !f.rua); return [(Math.min(...f.map(q => q.x0)) + Math.max(...f.map(q => q.x1))) / 2, (f[0].z + f[f.length - 1].z) / 2]; };
  const marcos = [['B', 'Lado B', meioLado('B')], ['A', 'Lado A', meioLado('A')], ['xB', 'XPT B', meioXpt('B')], ['xA', 'XPT A', meioXpt('A')]].map(([k, nome, onde], i) => {
    const lado = k.slice(-1), cima = k.length > 1 ? null : [onde[0], FILAS[lado].find(f => f.xs.length > 5).z - GD / 2 - 0.3]; const e = document.createElement('div'); e.className = 'zp' + (k.length > 1 ? ' x' : ''); e.style.setProperty('--i', i); e.innerHTML = `<div><span class="pw"><i></i><span class="plate">${nome}</span></span><small><b>0</b> <span>gaiolas</span></small></div>`; camada.appendChild(e); return {k, e, onde, cima, n: 0, vai: 0, de: 0, t0: 0, x: 0, b: e.querySelector('b'), s: e.querySelector('small span')};
  });
  const escreverConta = (m, v) => { const t = String(Math.round(v)), era = m.b.textContent; if (era !== t) { if (era.length !== t.length) mediu = -9e9; m.b.textContent = t; m.s.textContent = t === '1' ? 'gaiola' : 'gaiolas'; } };

  /** O contorno, na tela, da gaiola fora do lugar: [x0, y0, x1, y1]. No início ele vai por cima da placa do lado, que pode estar na frente dela. */
  function emVolta(g) { const l = [-1, 1].flatMap(i => [-1, 1].flatMap(k => [0, GH].map(y => ver(g.x + g.dx + i * GW / 2, g.y + y, g.z + g.dz + k * GD / 2)))); return l.some(p => p.fora) ? null : [Math.min(...l.map(p => p.x)) - 2, Math.min(...l.map(p => p.y)) - 2, Math.max(...l.map(p => p.x)) + 2, Math.max(...l.map(p => p.y)) + 2]; }

  // ===================== quadro a quadro =====================
  const itens = new Map(); let mexendo = false, parada = 0, ultima = [], firmeAntes = null, inicioAntes = null, mostrou = 0, ligou = -9e9, comNomes = false, listaA = 0, sobe = 0, placaW = 1, mediu = -9e9, encolhe = '';      // itens: gaiola → {txt, estilo, a (0 a 1), l (a luz), …}; ultima: o que está desenhado; ligou: quando as rotas foram pedidas; listaA: a força da lista do início; sobe: o caminho das placas dos lados até o alto dela; placaW: a largura da placa de um lado, medida em mediu; encolhe: o último --k
  /** No passeio e na abertura, a tela é só do galpão. chegando: a abertura já está no fim, com a câmera quase na visão geral. */
  let chegando = false; const deFora = () => { const cena = V3.vistas.atual().tipo === 'cena'; if (!cena) chegando = false; return !V3.noPasseio() && (chegando || !cena); };
  V3.animar((dt, t, agora) => {
    cam.updateMatrixWorld(); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let andou = virada; for (let i = 0; i < 16; i++) if (Math.abs(antes[i] - VP.elements[i]) > 1e-6) { antes[i] = VP.elements[i]; andou = true; } if (andou) parada = agora;
    const vale = deFora(), k = calmo ? 1 : 1 - Math.exp(-dt * 11); let mudou = andou || pedidoNovo, nl = 0, luzMudou = false; virada = false;
    // quem aparece, e com quanta força. Quando as rotas são pedidas, elas entram fileira por fileira, de trás para a frente
    if (P.nomes !== comNomes) { comNomes = P.nomes; ligou = agora; } const desde = calmo ? 9e9 : agora - ligou, entrando = P.nomes && desde < 1100; if (entrando) mexendo = true;
    for (const g of GA.lista) {
      if (!g) continue; const estilo = vale ? estiloDe(g, agora) : '', q = vale ? luzDe(g, agora) : 0; let it = itens.get(g); if (!estilo && !q && !it) continue; if (!it) { itens.set(g, it = {g, a: 0, l: 0, txt: '', estilo: '', q: 0, x: 0, y: 0, fila: null, sobe: 0}); mudou = true; }
      if (estilo) { const txt = escrito(g); if (it.txt !== txt || it.estilo !== estilo) { it.txt = txt; it.estilo = estilo; mudou = true; } } const f = g.solta ? null : filaDa(g), a = estilo && !(entrando && f && !it.a && desde < FILAS[g.rua.lado].indexOf(f) * 30) ? 1 : 0, l = q ? 1 : 0; if (it.fila !== f) { it.fila = f; mudou = true; }
      if (it.a !== a) { it.a += (a - it.a) * k; if (Math.abs(a - it.a) < 0.02) it.a = a; mudou = true; } if (q) it.q = q; if (it.l !== l) { it.l += (l - it.l) * k; if (Math.abs(l - it.l) < 0.02) it.l = l; if (it.q === 3) mudou = true; }
      const wx = g.x + g.dx, wz = g.z + g.dz + GD / 2; if (wx !== it.wx || wz !== it.wz) { it.wx = wx; it.wz = wz; mudou = true; }
      const quem = g.solta && g.quem; if (quem) { const alto = !quem.some && quem.vulto > 0.5 ? 1 : 0; if (it.sobe !== alto) { it.sobe += (alto - it.sobe) * k; if (Math.abs(alto - it.sobe) < 0.02) it.sobe = alto; mudou = true; } if (quem.x !== it.qx || quem.z !== it.qz) { it.qx = quem.x; it.qz = quem.z; mudou = true; } }      // sobe: da gaiola até em cima da cabeça de quem a leva
    }
    for (const [g, it] of itens) if (GA.lista[g.i] !== g || (!it.a && !it.l)) { itens.delete(g); mudou = true; }
    // a luz em volta das gaiolas
    for (const it of itens.values()) {
      if (!it.l || nl >= NL) continue; const g = it.g, cor = CORLUZ[it.q], f = it.q === 1 || it.q === 5 ? 2 + it.l : it.q === 4 ? 1 + it.l * 0.999 : it.q === 6 ? 3 + it.l : it.l * (it.q === 3 ? 0.85 : 1), i = nl++; const m = luzes.instanceMatrix.array, o = i * 16, v = luz.array, w = i * 4, s = g.s;
      if (m[o + 12] !== it.wx || m[o + 14] !== g.z + g.dz || m[o + 13] !== g.y + 0.02 || m[o] !== (GW + 0.2) * s) { m.fill(0, o, o + 16); m[o] = (GW + 0.2) * s; m[o + 5] = (GH + 0.1) * s; m[o + 10] = (GD + 0.05) * s; m[o + 15] = 1; m[o + 12] = it.wx; m[o + 13] = g.y + 0.02; m[o + 14] = g.z + g.dz; luzMudou = true; }
      if (v[w] !== Math.fround(cor[0]) || v[w + 1] !== Math.fround(cor[1]) || v[w + 2] !== Math.fround(cor[2]) || v[w + 3] !== Math.fround(f)) { v[w] = cor[0]; v[w + 1] = cor[1]; v[w + 2] = cor[2]; v[w + 3] = f; luzMudou = true; }
    }
    luzes.count = nl; luzes.visible = nl > 0; if (luzMudou) { luzes.instanceMatrix.needsUpdate = true; luz.needsUpdate = true; } matL.uniforms.pulso.value = calmo ? 1 : 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(agora / 1000 / PISCA * Math.PI * 2));
    // o véu e a área acesa
    const mira = aceso && aceso.lado ? aceso : naMira, inicio = vale && !P.lado && !P.ids && P.rua === null, comLista = inicio && !P.falta && P.nomes, naZona = inicio && !P.falta && !P.nomes && mira && mira.lado ? (mira.tipo === 'xpt' || mira.rua === 0 ? 'x' : '') + mira.lado : '';
    focar(!vale ? [] : P.ids ? [area(P.lado, P.rua || 0, false), ...[...itens.values()].filter(it => it.l && P.ids.has(it.g.id)).slice(0, 14).map(({g}) => [g.x - 1.3, g.z - 1.1, g.x + 1.3, g.z + 1.1])] : P.rua !== null ? areasDaRua(P.lado, P.rua) : P.lado ? [area(P.lado), ...(P.falta ? [area(P.lado, 0)] : [])] : naZona ? [area(naZona.slice(-1), naZona.length > 1 ? 0 : undefined)] : comLista ? ['B', 'A'].flatMap(l => [area(l), ...(daRuaAgora.has(l + 0) ? [area(l, 0)] : [])]) : []);
    const forte = comLista ? VEU_LISTA : VEU; if (uV.forca.value !== forte) { uV.forca.value += (forte - uV.forca.value) * k; if (Math.abs(forte - uV.forca.value) < 0.01) uV.forca.value = forte; }
    const temParada = sombrear(calmo ? 1 : 1 - Math.exp(-dt * 7), vale), passando = passar(agora, vale); let na = 0;
    for (const it of itens.values()) { if (na >= NA || !it.a || !it.g.solta) continue; const g = it.g, q = g.quem && !g.quem.some ? g.quem : g; uV.andam.value[na++].set((it.wx + q.x) / 2, (g.z + q.z) / 2, Math.hypot(it.wx - q.x, g.z - q.z) / 2 + 2.5, it.a); }      // uma poça de luz: o centro (x e z), o raio e a força
    uV.indo.value = na;
    if (uV.troca.value < 1) { uV.troca.value = Math.min(1, uV.troca.value + dt / 0.45); if (uV.troca.value === 1) { [...areasAgora].forEach((r, i) => uV.areas.value[i].set(...r)); uV.velhas.value = 0; uV.todas.value = areasAgora.length; } } veu.visible = uV.troca.value < 1 || areasAgora.length > 0 || temParada || passando; if (veu.visible) uV.volta.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    if (passando) acenderAreas(feixe.ha < 0.7 ? feixe.areas : [], 0); else acenderAreas(vale && mira && mira.lado && !naZona && !(P.rua !== null && daRua({lado: mira.lado, n: mira.rua || 0}, P.lado, P.rua)) ? areasDaRua(mira.lado, mira.rua || 0) : vale && mira && mira.tipo === 'area' ? [mira.nome === 'big' ? BIG : TINT] : []);
    for (const m of [piso, piso2]) { const f = m.material.uniforms.forca, q = m.userData.quer ? 1 : 0; if (f.value !== q) { f.value += (q - f.value) * k; if (Math.abs(q - f.value) < 0.02) f.value = q; } m.visible = f.value > 0; }
    // as placas do início
    const mostra = inicio && !P.falta && !!P.contas; if (mostra !== inicioAntes) { inicioAntes = mostra; camada.classList.toggle('inicio', mostra); if (mostra) { mostrou = agora; for (const m of marcos) { m.de = 0; m.n = 0; m.t0 = agora + (calmo ? 0 : 350); } } }
    const alto = comLista && mostra ? 1 : 0, subindo = sobe !== alto; if (subindo) sobe = calmo ? alto : alto ? Math.min(1, sobe + dt / 0.5) : Math.max(0, sobe - dt / 0.4); camada.classList.toggle('lista', !!alto);
    if (mostra) {
      if (andou || pedidoNovo || subindo || mostrou === agora) {
        const p = {}, q = {}, e = sobe * sobe * (3 - 2 * sobe); for (const m of marcos) { ver(m.onde[0], 1.2, m.onde[1], p); m.x = p.x; m.y = p.y; }
        if (agora - mediu > 500) { mediu = agora; placaW = marcos[0].e.firstChild.offsetWidth || 1; }      // medir obriga o navegador a refazer a página: nunca a cada quadro
        const k = prender((marcos[1].x - marcos[0].x - 8) / placaW, 0.3, 1); if (encolhe !== k.toFixed(3)) camada.style.setProperty('--k', encolhe = k.toFixed(3));      // --k: na tela estreita as duas placas encolhem até caber lado a lado
        for (const m of marcos) { let {x, y} = m; if (m.cima) { ver(m.cima[0], GH, m.cima[1], q); x += (q.x - x) * e; y += (q.y - 10 * k - y) * e; m.e.style.setProperty('--s', (1 - 0.46 * e).toFixed(3)); } m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      }
      for (const m of marcos) { m.e.classList.toggle('sobre', naZona === m.k); const v = P.contas[m.k] || 0; if (v !== m.vai) { m.de = m.n; m.vai = v; m.t0 = Math.max(agora, m.t0); } if (m.n !== v) { const q = calmo ? 1 : prender((agora - m.t0) / 700, 0, 1); m.n = q >= 1 ? v : m.de + (v - m.de) * (1 - (1 - q) ** 3); } escreverConta(m, m.n); }
    }
    const querLista = comLista ? 1 : 0; if (listaA !== querLista) { listaA = calmo || querLista ? querLista : Math.max(0, listaA - dt * 6); mudou = true; }
    // os rótulos
    arquear(agora, vale, andou);
    const firme = !andou && agora - parada > 90; if (!mudou && !mexendo && firme === firmeAntes) return; const seguia = mexendo; mexendo = entrando; firmeAntes = firme; ultima = [];
    if (vale) {
      if (listaA) for (const lado of ['B', 'A']) ultima.push(...lista(lado, desde, !P.nomes));
      const extras = P.sobras.filter(s => (P.rua !== null ? daRua({lado: s.lado, n: s.rua}, P.lado, P.rua) && (!P.ids || naSombra()) : P.lado ? P.lado === s.lado : P.falta)).map(aSobra).filter(Boolean);
      const vivos = [...itens.values()].filter(it => it.a > 0 && it.txt); for (const it of vivos) { ver(it.wx, GH + it.g.y, it.wz, it); it.some = it.fora; } const parados = vivos.filter(it => it.fila && !it.some), andando = vivos.filter(it => !it.fila && !it.some), livre = [];
      for (const lado of ['B', 'A']) { const m = parados.filter(it => it.g.rua.lado === lado), e = extras.filter(s => s.lado === lado); if (!m.length && !e.length) continue; const l = porFileira(lado, m, e, dt, andou || !seguia && pedidoNovo); if (l) ultima.push(...l); else livre.push([m, e]); }
      if (livre.length) ultima.push(...soltos(livre.flatMap(x => x[0]), livre.flatMap(x => x[1])));
      for (const it of andando) { const f = prender(it.g.s * 13, MENOR, 15), q = it.g.quem, s = it.sobe; if (s) ver(it.wx + (q.x - it.wx) * s, GH + it.g.y + (q.piso + 4.4 * q.alt - GH - it.g.y) * s, it.wz + (q.z - it.wz) * s, it); ultima.push({txt: it.txt, estilo: it.estilo, a: it.a, x: it.x, y: it.y - f * LINHA * 0.75, w: f * (largo(it.txt) + 0.34) + 2, h: f * LINHA, f, tipo: 'andando', id: it.g.id}); }
    }
    pedidoNovo = false; const contornos = inicio && !P.falta ? [...itens.values()].filter(it => it.q === 3 && it.l > 0).map(it => [emVolta(it.g), it.l]).filter(q => q[0]) : []; if (!ultima.length && !contornos.length) { mostrarFolha(folha, false); return; }
    const exato = firme && !mexendo; let seg = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [b] of contornos) { x0 = Math.min(x0, b[0] - 3); y0 = Math.min(y0, b[1] - 3); x1 = Math.max(x1, b[2] + 3); y1 = Math.max(y1, b[3] + 3); }
    for (const r of ultima) { const w = r.w / 2 + (r.tipo === 'mais' ? 12 : 6) + (r.tipo === 'gaiola' ? r.w * 0.05 : 0), h = r.h / 2 + 6 + (r.tipo === 'gaiola' ? r.w * 0.17 : 0); if (r.x - w < x0) x0 = r.x - w; if (r.x + w > x1) x1 = r.x + w; if (r.y - h < y0) y0 = r.y - h; if (r.y + h > y1) y1 = r.y + h; }      // a folga: o contorno, a sombra e a inclinação da faixa
    if (!caber(folha, x0, y0, x1, y1, firme)) return;
    for (const r of ultima) {
      if (r.tipo === 'gaiola') { seg.push(r); if (r.fim) { if (seg.some(r => r.x > -60 && r.x < W + 60 && r.y > -30 && r.y < H + 30)) regua(seg, exato); seg = []; } continue; }
      if (r.x < -120 || r.y < -30 || r.x > W + 120 || r.y > H + 30) continue; c.globalAlpha = r.tipo === 'lista' ? r.a * listaA * (r.parada ? 0.5 : 1) : r.a; if (r.tipo === 'lista') { pintarLista(r); continue; } if (r.tipo === 'mais') { pintarMais(r); continue; }
      const [fundo, cor] = CORES[r.estilo]; vidro(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, fundo || VIDRO); letra(r.txt, r.x, r.y, r.f, cor, r.w - 3, exato);
    }
    for (const [b, q] of contornos) { c.globalAlpha = q; c.lineWidth = 3; c.strokeStyle = '#FF7A00'; V3.caixaR(c, b[0], b[1], b[2] - b[0], b[3] - b[1], 5); c.stroke(); } c.globalAlpha = 1;
  }, true);
  const deArea = r => [V3.X(r[0]), V3.Z(r[1]), V3.X(r[2]), V3.Z(r[3])], BIG = deArea(V3.G.big), TINT = deArea(V3.G.tint);

  // ===================== o que os outros chamam =====================
  Object.assign(V3.rotulos, {
    /** Esta rua é a que está aberta no painel? Com uma rota aberta, só valem as gaiolas (g) dela. */
    aberta: (rua, g) => P.rua !== null && daRua(rua, P.lado, P.rua) && !(g && P.rota && !g.rotas.includes(P.rota)),
    /** O painel manda a cada mudança de lugar. expede: já saiu gaiola dali, e as da sombra que faltam piscam; procura: a pessoa veio da janela Vagas atrás das que faltam da rota, e todas elas piscam; contas: {B, A, xB, xA}, quantas gaiolas; sobras: [{lado, rua, n}], as da sombra além do desenho; paradas: [{lado, rua}], as ruas fora de uso. */
    mostrar(o) {
      const de = P; P = Object.assign({}, NADA, o, {rua: o.rua === undefined ? null : o.rua, ids: o.ids ? new Set(o.ids) : null, sobras: o.sobras || [], paradas: o.paradas || []}); pedidoNovo = true; ordem = new Map((o.ids || []).map((id, i) => [id, i + 1])); if (de.rota !== P.rota) comTrilha = false; if (de.lado !== P.lado || de.rua !== P.rua || de.rota !== P.rota || de.falta !== P.falta) lugarNovo = V3.agora();
      if (acabouDeAbrir(de, P)) pedirFeixe(P.rua === null ? [area(P.lado)] : areasDaRua(P.lado, P.rua)); else if (de.lado !== P.lado || de.rua !== P.rua || de.rota !== P.rota || de.falta !== P.falta) feixe = null;      // o feixe de antes não fica sobre o lugar novo
      if (V3.dia.pedir) V3.dia.pedir(o.ids, o.escolhida); if (V3.dia.cenario) V3.dia.cenario(!P.falta); },
    /** O que está debaixo da seta do mouse, como vai para V3.ponte.tocou (nada: null). */
    sobre(o) { const g = o && o.tipo === 'gaiola' ? GA.lista.find(g => g && g.id === o.id) : null; daMao = g && P.rua !== null ? g.id : 0; naMira = g && g.rua ? {tipo: g.rua.n ? 'rua' : 'xpt', lado: g.rua.lado, rua: g.rua.n} : o && o.tipo !== 'nada' ? o : null; },
    /** O painel aponta uma rua ({lado, rua}, 0 = XPT), uma gaiola ({id}) ou nada (null). */
    acender(o) { aceso = o || null; },
    /** A abertura está acabando: as placas entram com a câmera ainda chegando, junto com as barras do painel. */
    chegar() { chegando = true; },
    /** O que está escrito na tela: [{txt, estilo, x, y, w, h, f, tipo: 'gaiola' | 'rua' | 'lista' | 'mais' | 'andando', id}], x e y no meio. */
    caixas: () => ultima.filter(r => r.a > 0.5).map(({txt, estilo, x, y, w, h, f, tipo, id}) => ({txt, estilo, x, y, w, h, f, tipo, id})),
    /** A gaiola id não coube na rua e foi para a sombra: de onde (a da mesma rota que já estava na rua) e para onde, em [x, z]. */
    arco(a, b, id) { if (!calmo && arcos.length < 6) arcos.push({a, b, id, pediu: V3.agora(), voou: false, t0: 0}); },
    arcos: () => arcos.filter(r => r.t0).length,
    /** As gaiolas da rota aberta que o painel mandou enquadrar. Da rua e da sombra juntas: é o "Ver sombra". */
    olhar(ids) { comTrilha = !!V3.dia.ateASombra(ids); pedidoNovo = true; },
    /** O caminho da rua até a sombra que está desenhado: {a, b} ou null. */
    trilha: () => (trilha && trilha.t0 ? {a: trilha.a, b: trilha.b} : null),
    /** O feixe que está passando agora: quanto dele já foi, de 0 a 1 (0: nenhum). */
    feixe: () => (feixe && feixe.t0 ? feixe.ha || 0.001 : 0),
    /** As gaiolas com luz em volta: [[id, 'pisca' | 'amarela' | 'laranja' | 'forte' | 'laranja, piscando' | 'forte, piscando']]. */
    luzes: () => [...itens.values()].filter(it => it.l > 0.5).map(it => [it.g.id, ['', 'pisca', 'amarela', 'laranja', 'forte', 'laranja, piscando', 'forte, piscando'][it.q]]),
  });
  lerRuas();
}, 90);
