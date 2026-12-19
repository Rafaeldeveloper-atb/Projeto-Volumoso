// Painel · navegação: onde o gestor está (início, lado, rua, XPT, rota, sombra), a câmera de cada lugar, o caminho no topo e o endereço (#lado-b...).
'use strict';
// ================= navegação =================
let st = {v: 'home'}, firstHome = true, camT = 0;
const curSide = () => st.side || (st.code && (routes().get(st.code) || {}).side) || '';
const viewList = R => st.v === 'som' ? R.som : (R.inRua.length ? R.inRua : R.som);
function camRect() {
  if (st.v === 'side') return [G.focus[st.side], 6];
  if (st.v === 'rua') { const g = G[st.side][st.r - 1]; return [union([g.head, g.block, g.sarea]), 4.2]; }
  if (st.v === 'route' || st.v === 'som') {
    const R = routes().get(st.code); if (!R) return null;
    if (R.rua === 0) return [union(R.N ? [...viewList(R).map(slotOf), G.xpt[R.side].head] : [G.xpt[R.side].area]), 2.6];
    const g = G[R.side][R.rua - 1];
    if (!R.N) return [union([g.head, g.block]), 4.2];
    const bs = viewList(R).map(slotOf);
    return [union(st.v === 'som' ? [...bs, ...R.inRua.map(slotOf), g.head] : [...bs, g.head]), 2.5];
  }
  return null;
}
function camera() {
  clearTimeout(camT);
  if (st.v === 'xpt') {                // animação própria: abre a faixa de baixo inteira e depois isola o XPT do lado
    const own = pad(G.xpt[st.side].area, .004);
    if (st.intro && !RM) { st.intro = false; enquadrar(union([G.xpt.B.area, G.xpt.A.area]), 3, .04, 'glide');
      camT = setTimeout(() => { enquadrar(own, 3.2, .05, 'fly'); setTimeout(() => { sweep(own); xwave(st.side); }, 700); }, 760); }
    else enquadrar(own, 3.2, .05);
    return;
  }
  const c = camRect(); if (c) { enquadrar(c[0], c[1]); return; }
  if (map.clientWidth / map.clientHeight < 1.15) enquadrar(G.ruas, 8, .02); else enquadrar([0, 0, 1, 1], 8, .015);
}
const hashOf = () => !$('#tudo').hidden ? 'ver-tudo' : st.v === 'home' ? '' : st.v === 'xpt' || (st.code && (routes().get(st.code) || {}).rua === 0) ? (curSide() === 'A' ? 'xpt-a' : 'xpt-b') : curSide() === 'A' ? 'lado-a' : 'lado-b';
function syncHash() { const want = hashOf(); if (location.hash.slice(1) !== want) history.replaceState(null, '', want ? '#' + want : location.pathname + location.search); }
function go(ns) {
  if ((ns.v === 'route' || ns.v === 'som') && !routes().get(ns.code)) return;
  const from = curSide(), wasHome = st.v === 'home';
  if (ns.v === 'xpt' && st.v !== 'xpt') ns.intro = true;
  st = ns; setLit(); render(); syncHash();
  requestAnimationFrame(() => requestAnimationFrame(camera));
  if (st.v === 'side' && (wasHome || from !== st.side) && !RM) wave(st.side);
}
function back() {
  if (st.v === 'som') go({v: 'route', code: st.code});
  else if (st.v === 'route') { const R = routes().get(st.code); go(!R ? {v: 'home'} : R.rua === 0 ? {v: 'xpt', side: R.side} : {v: 'rua', side: R.side, r: R.rua}); }
  else if (st.v === 'rua') go({v: 'side', side: st.side}); else go({v: 'home'});
}
function render() {
  const R = (st.v === 'route' || st.v === 'som') && routes().get(st.code);
  if ((st.v === 'route' || st.v === 'som') && !R) st = {v: 'home'};
  else if (st.v === 'som' && !R.som.length) st = {v: 'route', code: st.code};     // a última gaiola da sombra saiu: volta para a rota
  renderCrumbs(); renderPanel(); renderMap();
}
function renderCrumbs() {
  const c = [], side = curSide(), R = st.code && routes().get(st.code), isX = st.v === 'xpt' || (R && R.rua === 0);
  if (isX) c.push([`XPT · ${SIDE[side]}`, {v: 'xpt', side}]);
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
function fromHash(h) { return h === 'lado-b' ? {v: 'side', side: 'B'} : h === 'lado-a' ? {v: 'side', side: 'A'} : h === 'xpt-b' ? {v: 'xpt', side: 'B'} : h === 'xpt-a' ? {v: 'xpt', side: 'A'} : null; }
addEventListener('hashchange', () => { const h = location.hash.slice(1);
  if (h === 'ver-tudo') { if ($('#tudo').hidden) openTudo(); return; }
  const n = fromHash(h); if (!$('#tudo').hidden) closeTudo();
  if (n && !(st.v === n.v && st.side === n.side)) go(n); else if (!h && st.v !== 'home') go({v: 'home'}); });
