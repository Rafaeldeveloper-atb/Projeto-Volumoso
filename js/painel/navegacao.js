// Painel · navegação: onde o gestor está (início, lado, rua, XPT, rota, sombra, falta expedir), a câmera de cada lugar, o caminho no topo e o endereço (#lado-b...).
'use strict';
// ================= navegação =================
let st = {v: 'home'}, camT = 0, nav = 0;                    // nav: conta as mudanças de lugar (um efeito atrasado não toca no lugar errado). st.todas: a pessoa veio de Vagas atrás do que falta da rota: a câmera mostra as da rua e as da sombra, e elas piscam
const curSide = () => st.side || (st.code && (routes().get(st.code) || {}).side) || '';
const viewList = R => st.v === 'som' ? R.som : (R.inRua.length ? R.inRua : R.som);
const temNoXpt = sd => S.cages.some(c => c.st === 'arm' && !c.rua && (!sd || c.side === sd));
function camRect() {
  if (st.v === 'side') return [G.focus[st.side], 6];
  if (st.v === 'falta') { if (st.side) return [union([G.focus[st.side], ...(temNoXpt(st.side) ? [G.xpt[st.side].area] : [])]), 6]; const [x0, y0, x1, y1] = G.ruas; return [[x0, y0, x1, temNoXpt() ? y1 : G.zone.B[3]], 8]; }
  if (st.v === 'rua') { const g = G[st.side][st.r - 1]; return [union([g.head, g.block, g.sarea]), 4.2]; }
  if (st.v === 'route' || st.v === 'som') {
    const R = routes().get(st.code); if (!R) return null;
    if (R.rua === 0) return [union(R.N ? [...viewList(R).map(slotOf), G.xpt[R.side].head] : [G.xpt[R.side].area]), 2.6];
    const g = G[R.side][R.rua - 1];
    if (!R.N) return [union([g.head, g.block]), 4.2];
    const bs = (st.todas ? R.arm : viewList(R)).map(slotOf);
    return [union(st.v === 'som' ? [...bs, ...R.inRua.map(slotOf), g.head] : [...bs, g.head]), 2.5];
  }
  return null;
}
function camera() {
  clearTimeout(camT); const ja = !!st.ja; st.ja = false;                        // ja: sem o voo da câmera (o mapa abre por baixo de uma janela que fecha)
  if (MAPA4D.naTela()) { MAPA4D.ver(ja); return; }
  if (st.v === 'xpt') {                // animação própria: abre a faixa de baixo inteira, isola o XPT do lado e passa o feixe de luz
    const own = pad(G.xpt[st.side].area, .004), n = nav;
    if (st.intro && !RM) { st.intro = false; enquadrar(union([G.xpt.B.area, G.xpt.A.area]), 3, .04, 'glide');
      camT = setTimeout(() => { enquadrar(own, 3.2, .05, 'fly'); aposCamera(() => { if (n === nav) feixe([own], 6, gaiolasDaRua(st.side, 0)); }, 900); }, 760); }
    else enquadrar(own, 3.2, .05);
    return;
  }
  const c = camRect(); if (c) { enquadrar(c[0], c[1], st.v === 'falta' ? .012 : undefined); return; }
  if (map.clientWidth / map.clientHeight < 1.15) enquadrar(G.ruas, 8, .02); else enquadrar([0, 0, 1, 1], 8, .015);
}
const hashOf = () => !$('#tudo').hidden ? 'ver-tudo' : st.v === 'home' ? '' : st.v === 'falta' ? 'falta-expedir' : st.v === 'xpt' || (st.code && (routes().get(st.code) || {}).rua === 0) ? (curSide() === 'A' ? 'xpt-a' : 'xpt-b') : curSide() === 'A' ? 'lado-a' : 'lado-b';
function syncHash() { const want = hashOf(); if (location.hash.slice(1) !== want) history.replaceState(null, '', want ? '#' + want : location.pathname + location.search); }
/** O lugar da tela mudou sem ninguém tocar: o endereço e a câmera acompanham. Com a câmera do 4D numa saída dada aqui, ela vai quando a gaiola for embora. */
function irJunto() { syncHash(); if (!MAPA4D.comSaida()) requestAnimationFrame(() => requestAnimationFrame(camera)); }
const ruaAberta = () => { const R = ehRota(st) && routes().get(st.code); return R ? R.side + R.rua : ''; };
function go(ns) {
  if ((ns.v === 'route' || ns.v === 'som') && !routes().get(ns.code)) return;
  const antes = st, n = ++nav;
  if (ns.v === 'xpt' && st.v !== 'xpt') ns.intro = true;
  st = ns; setLit(); render(); syncHash(); feixe([]);           // o feixe de antes não fica sobre o lugar novo
  requestAnimationFrame(() => requestAnimationFrame(() => { camera(); if (n === nav) passarFeixe(antes, n); }));
}
// O feixe de luz passa quando a câmera chega num lado ou numa rua que acabou de abrir (no XPT ele faz parte da câmera).
// Voltar de uma rua para o lado dela, ou de uma rota para a rua dela, não repete o feixe.
const ladoDaVista = v => v.v === 'side' || v.v === 'rua' ? v.side : (v.v === 'route' || v.v === 'som') ? (R => R && R.rua ? R.side : '')(routes().get(v.code)) : '';
const ruaDaVista = v => v.v === 'rua' ? v.side + v.r : (v.v === 'route' || v.v === 'som') ? (R => R && R.rua ? R.side + R.rua : '')(routes().get(v.code)) : '';
function passarFeixe(antes, n) {
  if (RM || MAPA4D.naTela()) return;
  let areas = null, rx = 6, quais = null;
  if (st.v === 'side' && ladoDaVista(antes) !== st.side) { areas = [G.zone[st.side]]; rx = 12; quais = gaiolasDoLado(st.side); }
  else if (st.v === 'rua' && ruaDaVista(antes) !== ruaDaVista(st)) { const g = G[st.side][st.r - 1];
    areas = [pad(union([g.head, g.block]), .004), pad(g.sarea, .004)]; quais = gaiolasDaRua(st.side, st.r); }
  if (areas) aposCamera(() => { if (n === nav) feixe(areas, rx, quais); }, 900);
}
/** Abertura: a planta surge um pouco maior, no mesmo ponto, e assenta devagar no enquadramento da primeira vista.
 *  Só a opacidade e a posição animam (sem desfoque), para ficar suave até em computador fraco. */
function abrirMapa() {
  camera(); if (RM) return;                                     // o enquadramento da primeira vista (s, tx, ty)
  stage.classList.add('intro');
  const fim = [s, tx, ty], cx = map.clientWidth / 2, cy = map.clientHeight / 2, px = (cx - tx) / s, py = (cy - ty) / s;
  s *= 1.22; tx = cx - px * s; ty = cy - py * s; apply();       // começa maior, centrado no mesmo ponto
  void stage.offsetWidth;                                       // fixa o começo antes de pedir a transição
  [s, tx, ty] = fim; apply(true, 'abre');
  const n = nav;
  aposCamera(() => { stage.classList.remove('intro'); if (n === nav && st.v === 'side') feixe([G.zone[st.side]], 12, gaiolasDoLado(st.side)); }, 2200);
}
// O caminho de volta. Um lugar lembra de onde foi aberto (volta) quando veio de dentro do "Ver no mapa" ou da janela Vagas, ou quando é uma rota
// aberta numa rua: a gaiola pode estar fora do lugar, e o Voltar tem de devolver à rua em que a pessoa estava.
const mesmoLugar = (a, b) => a.v === b.v && a.side === b.side && a.r === b.r && a.code === b.code, ehRota = v => v.v === 'route' || v.v === 'som';
const veioDaFalta = v => !!v && (v.v === 'falta' || veioDaFalta(v.volta));
function caminho(ns) {
  for (let v = st; v; v = v.volta) if (mesmoLugar(v, ns)) return v.volta;      // já passou por lá: continua com o caminho que tinha
  if (!veioDaFalta(st) && !(ehRota(ns) && (st.volta || st.v === 'rua' || st.v === 'xpt'))) return undefined;
  return st.v === ns.v ? st.volta : st;
}
/** O último lugar do caminho que ainda existe: uma rota, ou a sombra dela, pode ter acabado no meio. */
const existe = v => { const R = !ehRota(v) || routes().get(v.code); return R && (v.v !== 'som' || R.som.length > 0); };
const ondeVoltar = v => { while (v && !existe(v)) v = v.volta; return v; };
function abrirLugar(ns) { go(Object.assign(ns, {volta: caminho(ns)})); }
/** Abre o que foi tocado no mapa. Na tela estreita, o primeiro toque do "Ver no mapa" só aproxima o lado. */
function abrirDoMapa(ns, lado = ns.side) { if (st.v === 'falta' && !st.side && estreita()) go({v: 'falta', side: lado, de: st.de}); else abrirLugar(ns); }
/** Abre a rota com esta gaiola escolhida. A da sombra abre em "Ver sombra" quando a rota também tem gaiola na rua: a ficha da rota só mostra as da rua. */
function abrirGaiola(c, abre = abrirLugar, code = st.code && c.r.includes(st.code) ? st.code : c.r[0]) {
  const R = routes().get(code); if (!R) return; const ns = {v: c.area === 's' && R.inRua.length ? 'som' : 'route', code};
  selId = c.id; if (mesmoLugar(st, ns)) renderPanel(); else abre(ns, c.side);
}
function back() {
  const v = ondeVoltar(st.volta); if (st.v === 'falta') voltarDaFalta(); else if (v) { go(v); if (v.abre === 'vagas') abrirVagas(); }      // abre: a janela de onde a pessoa veio
  else if (st.v === 'som') go({v: 'route', code: st.code});
  else if (st.v === 'route') { const R = routes().get(st.code); go(!R ? {v: 'home'} : R.rua === 0 ? {v: 'xpt', side: R.side} : {v: 'rua', side: R.side, r: R.rua}); }
  else if (st.v === 'rua') go({v: 'side', side: st.side}); else go({v: 'home'});
}
function render() {
  if (!existe(st)) {                                            // o lugar aberto acabou: o mapa e o endereço vão junto com a ficha
    const v = st.volta, code = st.code; if (st.v === 'som' && routes().get(code)) st = {v: 'route', code, volta: v && v.v === 'route' && v.code === code ? v.volta : v};      // a última da sombra saiu: fica a rota
    else st = ondeVoltar(v) || {v: 'home'};                     // desfizeram o stage da rota: volta para onde ela foi aberta
    irJunto();
  }
  renderCrumbs(); renderPanel(); renderMap(); renderRotulos();
}
function renderCrumbs() {
  const c = [], side = curSide(), R = st.code && routes().get(st.code), isX = st.v === 'xpt' || (R && R.rua === 0);
  if (isX) c.push([`XPT · ${SIDE[side]}`, {v: 'xpt', side}]);
  else if (st.v === 'falta') { c.push(['Falta expedir', {v: 'falta', side: '', de: st.de}]); if (side) c.push([SIDE[side], {v: 'falta', side, de: st.de}]); }
  else if (st.v !== 'home') c.push([SIDE[side], {v: 'side', side}]);
  if (!isX && (st.v === 'rua' || st.v === 'route' || st.v === 'som')) { const r = st.r || R.rua; c.push(['Rua ' + r, {v: 'rua', side, r}]); }
  if (st.v === 'route' || st.v === 'som') c.push([st.code, {v: 'route', code: st.code}]);
  if (st.v === 'som') c.push(['Sombra', {v: 'som', code: st.code}]);
  $('#crumbs').innerHTML = c.map((x, i) => `${i ? '<span class="sep">›</span>' : ''}<button type="button" class="crumb" data-i="${i}" style="animation-delay:${i * 60}ms">${esc(x[0])}</button>`).join('');
  $$('#crumbs .crumb').forEach(b => { b.onclick = () => go(c[+b.dataset.i][1]); });
  $('#bBack').hidden = st.v === 'home';
}
$('#bHome').onclick = () => go({v: 'home'});
$('#bBack').onclick = back;
function fromHash(h) { return h === 'lado-b' ? {v: 'side', side: 'B'} : h === 'lado-a' ? {v: 'side', side: 'A'} : h === 'xpt-b' ? {v: 'xpt', side: 'B'} : h === 'xpt-a' ? {v: 'xpt', side: 'A'} : h === 'falta-expedir' ? {v: 'falta', side: '', de: ''} : null; }
addEventListener('hashchange', () => { const h = location.hash.slice(1);
  if (h === 'ver-tudo') { if ($('#tudo').hidden) openTudo(); return; }
  const n = fromHash(h); if (!$('#tudo').hidden) closeTudo();
  if (n && !(st.v === n.v && st.side === n.side)) go(n); else if (!h && st.v !== 'home') go({v: 'home'}); });
