// Réplica do sistema · abre a página REAL do painel (ou do coletor, com ?tela=coletor) dentro do galpão, com duas trocas: a conversa
// com a planilha vira o dia de exemplo de planilha.js, e nada fica guardado no navegador. Por ser a própria página, a réplica é sempre
// igual ao sistema, inclusive quando ele mudar. O painel e o coletor de verdade não sabem que ela existe.
'use strict';
(function () {
  const gaveta = (...l) => { const m = new Map(l); return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { m.clear(); }}; };
  const trocar = (o, nome, v) => Object.defineProperty(o, nome, {configurable: true, value: v});
  trocar(window, 'localStorage', gaveta(['vol-modo', '"leitor"'], ['vol-nome', '"Coletor GQ2M"'])); trocar(window, 'sessionStorage', gaveta());      // o que ela lembrar some junto com ela
  trocar(window, 'AudioContext', undefined); trocar(window, 'webkitAudioContext', undefined); trocar(navigator, 'vibrate', undefined);      // muda: quem apita é a cena
  HTMLElement.prototype.focus = () => {};                              // e não tira o teclado de quem está no galpão

  const coletor = new URLSearchParams(location.search).get('tela') === 'coletor', raiz = new URL('../../', location.href).href, casa = raiz + (coletor ? 'coletor/' : '');
  // Do painel, só a ficha: o quadro inteiro é a folha da rua (ou da rota). O mapinha, a barra de cima, os avisos e os botões não aparecem.
  const FICHA = '<style>.map,.bar,.zoom,.search,#toast{visibility:hidden!important}.panel,.panel.on{inset:0;width:auto;height:auto;padding:0;border-radius:0;box-shadow:none;transform:none;overflow:hidden}.panel::before,.panel .mais,.panel .mm{display:none}</style>';
  const script = (nome, fim) => new RegExp(`<script src="(?:\\.\\./)?js/${nome}\\.js[^>]*></script>${fim || ''}`);
  fetch(casa + 'index.html').then(r => { if (!r.ok) throw new Error('a página do sistema não abriu'); return r.text(); }).then(html => {
    const pagina = html.replace('<head>', `<head>\n<base href="${casa}">`).replace('</head>', (coletor ? '' : FICHA) + '</head>').replace(script('aparelho', '\\s*'), '').replace(script('config', '\\s*'), '').replace(script('api'), `<script src="${raiz}galpao/replica/planilha.js?v=fcdfc4d1"></script>`);
    window.REPLICA = {};                                               // antes de tudo: se planilha.js não chegar, o painel daqui de dentro ainda sabe que é uma réplica, e não abre outro galpão
    document.open(); document.write(pagina); document.close();
  }).catch(() => { window.REPLICA = {falhou: true}; });               // sem a página, a cena segue sem a tela ao lado
})();
