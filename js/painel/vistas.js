// Painel · as vistas do mapa 4D: o último botão da coluna do zoom abre visão geral, planta de cima, por dentro e passeio. No passeio e no "por
// dentro" as barras do painel somem e, no canto de cima, fica só o Sair. Com a planta de sempre (?mapa=2d) o botão não aparece.
'use strict';
const zVer = $('#zVer'), vst = $('#vst'), sair4d = $('#sair4d');
function abrirVistas(on) { vst.hidden = !on; zVer.setAttribute('aria-expanded', String(on)); }
zVer.onclick = () => abrirVistas(vst.hidden);
vst.onclick = e => {
  const b = e.target.closest('[data-vista]'), v = b && b.dataset.vista; if (!v) return;
  abrirVistas(false); if (v === 'geral' && st.v !== 'home') go({v: 'home'}); else MAPA4D.vista(v);
};
addEventListener('pointerdown', e => { if (!vst.hidden && !e.target.closest('.zoom')) abrirVistas(false); });
addEventListener('blur', () => abrirVistas(false));                    // tocar no mapa 4D (outra página, dentro desta) também fecha a lista

let sumir = 0;
/** O passeio ou o "por dentro" tomou a tela inteira ('': acabou). Quem avisa é o galpão, por MAPA4D.filme. */
function tomouTela(quem) {
  sair4d.hidden = !quem; if (!quem) return; const dedo = matchMedia('(pointer: coarse)').matches;
  $('#sair4d b').textContent = quem === 'dentro' ? 'Por dentro' : 'Passeio'; sair4d.dataset.quem = quem;
  $('#sair4d span').textContent = quem !== 'dentro' ? '' : dedo ? 'Arraste para olhar. Toque no chão para andar.' : 'Arraste para olhar. Clique no chão ou use W A S D para andar.'; mostrarSair();
}
/** No passeio o Sair aparece quando o mouse se mexe e some em seguida: a tela fica só do galpão. */
function mostrarSair() {
  if (sair4d.hidden) return; sair4d.classList.remove('some'); clearTimeout(sumir);
  if (sair4d.dataset.quem === 'passeio') sumir = setTimeout(() => sair4d.classList.add('some'), 2600);
}
$('#sair4d button').onclick = () => MAPA4D.sair();
