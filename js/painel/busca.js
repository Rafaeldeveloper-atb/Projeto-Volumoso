// Painel · busca de rota no rodapé.
'use strict';
const q = $('#q'), sug = $('#sug'); let sIdx = -1, sList = [];
function drawSug() {
  const v = q.value.trim().toUpperCase(), all = [...routes().values()].filter(x => x.N);
  sList = (v ? all.filter(x => x.code.includes(v)) : all).sort((a, b) => (v ? b.code.startsWith(v) - a.code.startsWith(v) : 0) || byCode(a.code, b.code)).slice(0, 7);
  sIdx = Math.min(sIdx, sList.length - 1);
  sug.innerHTML = `<p>${v ? 'Rotas' : 'No stage agora'}</p>` + (sList.map((x, i) => `<button type="button" data-code="${esc(x.code)}" class="${i === sIdx ? 'on' : ''}"><b>${esc(x.code)}</b><span>${x.rua ? 'Rua ' + x.rua : 'XPT'} · ${SIDE[x.side]}${x.N > 1 ? ` · ${x.N} gaiolas` : ''}</span>${x.som.length ? '<span class="sb">SOMBRA</span>' : ''}</button>`).join('') || '<p>Nenhuma rota com esse nome no stage.</p>');
  sug.hidden = false; caberLista();
}
/** Com o teclado do aparelho aberto, só um pedaço da tela fica à vista: a lista tem o tamanho dele, e a primeira rota não sai pelo alto. */
const aVista = window.visualViewport;
function caberLista() { if (aVista && !sug.hidden) sug.style.maxHeight = Math.round(Math.max(116, Math.min(innerHeight * 0.46, $('#search').getBoundingClientRect().bottom - 68 - 10 - aVista.offsetTop))) + 'px'; }
if (aVista) for (const e of ['resize', 'scroll']) aVista.addEventListener(e, caberLista);
q.addEventListener('focus', () => { sIdx = -1; drawSug(); });
q.addEventListener('input', () => { sIdx = 0; drawSug(); });
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sIdx = Math.max(0, Math.min(sList.length - 1, sIdx + (e.key === 'ArrowDown' ? 1 : -1))); drawSug(); }
  if (e.key === 'Enter') { e.preventDefault(); const x = sList[Math.max(0, sIdx)]; if (x) pick(x.code); }
  if (e.key === 'Escape') { e.stopPropagation(); sug.hidden = true; q.blur(); }      // só fecha a busca: não volta uma tela
});
sug.addEventListener('pointerdown', e => e.preventDefault());
sug.addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (b) pick(b.dataset.code); });
q.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 120));
function pick(code) { sug.hidden = true; q.value = ''; q.blur(); if (!$('#tudo').hidden) closeTudo(); selId = 0; if (veioDaFalta(st)) abrirLugar({v: 'route', code}); else go({v: 'route', code}); }
/** Na tela pequena o botão das rotas divide a barra com a busca: a dica fica curta, para caber inteira. */
const dica = () => { q.placeholder = innerWidth < 480 ? 'Buscar rota' : 'Buscar rota — ex.: VS13'; }; dica(); addEventListener('resize', dica);
