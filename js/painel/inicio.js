// Painel · abertura: avisos (toast), teclado, tamanho da tela e a carga da planta em qualidade cheia (planta/*.webp).
'use strict';
let tt = 0, tfn = null;
function toast(m, act = '', fn = null, err = false) {
  const t = $('#toast'), b = $('#tact'); $('#tmsg').textContent = m; t.classList.toggle('err', !!err);
  b.hidden = !act; b.textContent = act; tfn = fn; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('on'); tfn = null; }, act ? 6500 : 3800);
}
$('#tact').onclick = () => { const f = tfn; tfn = null; $('#toast').classList.remove('on'); if (f) f(); };
addEventListener('keydown', e => { if (e.key !== 'Escape') return;
  if (!$('#con').hidden) $('#con').hidden = true; else if (!$('#exped').hidden) $('#exped').hidden = true; else if (!$('#stg').hidden) closeStage(); else if (!$('#cons').hidden) $('#cons').hidden = true;
  else if (!$('#tudo').hidden) closeTudo(); else if (document.activeElement !== q && st.v !== 'home') back(); });
let rz = 0, booted = false;
new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layout(); if (booted) camera(); }); }).observe(map);
async function fetchAll(urls, onp) {
  const got = urls.map(() => 0), tot = urls.map(() => 0);
  return Promise.all(urls.map(async (u, i) => {
    try { const res = await fetch(u); if (!res.ok || !res.body) throw 0; tot[i] = +res.headers.get('content-length') || 0; const rd = res.body.getReader(), parts = [];
      for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got[i] += value.length; onp(got.reduce((a, b) => a + b, 0), tot.every(Boolean) ? tot.reduce((a, b) => a + b, 0) : 0); }
      return URL.createObjectURL(new Blob(parts, {type: 'image/webp'})); } catch (e) { return u; }
  }));
}
// Abre o mapa assim que a planta (a base) chega. As figuras das gaiolas e a planilha chegam por trás, ao mesmo tempo,
// e as gaiolas caem no mapa quando as duas estiverem prontas: ninguém fica olhando a tela de carregamento.
async function boot() {
  const pedido = api('estado', {});                     // a planilha responde enquanto a planta carrega
  aplicarEstado({cages: [], seq: -1, dia: ''});           // o mapa abre vazio até a planilha responder
  buildSprites(); drawLines(); layout();
  const P = $('#bootp'), T = $('#boott');
  const [b] = await fetchAll(['planta/base.webp'], (g2, t) => { const k = Math.min(.99, t ? g2 / t : g2 / 6e5); P.style.width = (3 + k * 97).toFixed(1) + '%'; T.textContent = `Carregando a planta… ${Math.round(k * 100)}%`; });
  const figuras = fetchAll(['planta/gaiolas.webp'], () => {}).then(async ([a]) => {        // depois da base: o mapa abre antes
    cg.style.setProperty('--atlas', `url("${a}")`);
    const pre = new Image(); pre.src = a; try { await pre.decode(); } catch (_) {}
  });
  const img = $('#base'); img.src = b; try { await img.decode(); } catch (_) {}
  P.style.width = '100%'; T.textContent = 'Pronto';
  const h = location.hash.slice(1);
  st = fromHash(h) || {v: 'home'}; if (st.v === 'xpt') st.intro = true;
  layout(); s = 1.18; tx = (map.clientWidth - fitW * s) / 2; ty = (map.clientHeight - fitH * s) / 2; apply();
  $('#boot').classList.add('off'); document.body.classList.add('ready'); booted = true;
  if (!RM) { stage.classList.add('intro'); stage.addEventListener('animationend', function f(e) { if (e.target === stage) { stage.classList.remove('intro'); stage.removeEventListener('animationend', f); } }); }
  render(); requestAnimationFrame(() => requestAnimationFrame(camera));
  const [est] = await Promise.all([pedido, figuras]);
  if (est && Array.isArray(est.cages)) aplicarEstado(est);
  render(); syncSprites(RM ? '' : 'intro');
  if (h === 'ver-tudo') openTudo();
  iniciarAoVivo(est);
}
boot();
