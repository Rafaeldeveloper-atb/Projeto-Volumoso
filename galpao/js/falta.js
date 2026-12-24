// Galpão 4D do volumoso · FALTA: o primeiro arquivo da página. Se um dos outros não chega (a rede que pisca no meio da carga), o endereço dele fica em
// window.FALTOU e o galpão não abre pela metade: o painel mostra o mapa simples e tenta de novo por trás (js/app.js e, no painel, js/painel/mapa4d.js).
'use strict';
window.FALTOU = '';
addEventListener('error', e => { const q = e.target, u = String((q && (q.src || q.href)) || ''); if (!window.FALTOU && u.startsWith(location.origin + '/')) window.FALTOU = u; }, true);
