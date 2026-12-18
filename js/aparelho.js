// Endereço principal do site: celular e coletor abrem direto o coletor (levando a chave, se veio no link);
// computador e tablet ficam no painel. Para ver o painel num celular: endereço com ?painel no fim.
// Roda antes de tudo, também nos coletores antigos (Chrome 55): escrito do jeito mais antigo (ES5).
(function () {
  'use strict';
  if (/Mobi|iPhone|iPod/i.test(navigator.userAgent) && !/[?&]painel(?:[=&#]|$)/.test(location.search)) {
    location.replace('coletor/' + location.search + location.hash);
  }
})();
