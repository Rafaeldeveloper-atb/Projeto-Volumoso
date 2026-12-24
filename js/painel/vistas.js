// Painel · as vistas do mapa 4D: o último botão da coluna do zoom abre visão geral, planta de cima e passeio. No passeio as barras do painel
// somem e, no canto de cima, fica só o Sair. Com a planta de sempre (?mapa=2d) o botão não aparece.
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

// Só com o teclado: no início do mapa 4D, o Tab passa por quatro botões, que abrem um lado ou o XPT dele. Quem usa o mouse não os vê.
const tec = $('#tec'); tec.onclick = e => { const b = e.target.closest('[data-abre]'), q = b && b.dataset.abre; if (q) go(q[0] === 'x' ? {v: 'xpt', side: q[1]} : {v: 'side', side: q}); };
function peloTeclado() { tec.hidden = !(st.v === 'home' && MAPA4D.naTela()); }

let sumir = 0;
/** O passeio tomou a tela inteira ('': acabou). Quem avisa é o galpão, por MAPA4D.filme. */
function tomouTela(quem) { sair4d.hidden = !quem; mostrarSair(); }
/** O Sair aparece quando o mouse se mexe e some em seguida: a tela fica só do galpão. */
function mostrarSair() { if (sair4d.hidden) return; sair4d.classList.remove('some'); clearTimeout(sumir); sumir = setTimeout(() => sair4d.classList.add('some'), 2600); }
$('#sair4d button').onclick = () => MAPA4D.sair();
