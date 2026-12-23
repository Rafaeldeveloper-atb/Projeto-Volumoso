// Os 41 stage zones fixos: exatamente os registros dos QR das placas ({"id":778744,"name":"SR1-3-1-1"}). NÃO ALTERAR.
// É uma cópia da lista do script (servidor/Codigo.gs), para o coletor reconhecer a placa na hora, mesmo sem rede.
// O teste testes/etiqueta.test.js confere que as duas listas são iguais.
// Escrito para navegadores antigos (Chrome 55): sem módulos, sem sintaxe nova.
(function () {
  'use strict';
  var ZONAS = [
    {id: 778744, name: 'SR1-3-1-1', tipo: 'rua', lado: 'B', rua: 1, label: 'Rua 1 · Lado B'},
    {id: 778751, name: 'SR1-3-1-2', tipo: 'sombra', lado: 'B', rua: 1, label: 'Sombra da rua 1 · Lado B'},
    {id: 778752, name: 'SR1-3-1-3', tipo: 'rua', lado: 'B', rua: 2, label: 'Rua 2 · Lado B'},
    {id: 778753, name: 'SR1-3-1-4', tipo: 'sombra', lado: 'B', rua: 2, label: 'Sombra da rua 2 · Lado B'},
    {id: 778754, name: 'SR1-3-1-5', tipo: 'rua', lado: 'B', rua: 3, label: 'Rua 3 · Lado B'},
    {id: 778755, name: 'SR1-3-1-6', tipo: 'sombra', lado: 'B', rua: 3, label: 'Sombra da rua 3 · Lado B'},
    {id: 778756, name: 'SR1-3-1-7', tipo: 'rua', lado: 'B', rua: 4, label: 'Rua 4 · Lado B'},
    {id: 778757, name: 'SR1-3-1-8', tipo: 'sombra', lado: 'B', rua: 4, label: 'Sombra da rua 4 · Lado B'},
    {id: 778758, name: 'SR1-3-1-9', tipo: 'rua', lado: 'B', rua: 5, label: 'Rua 5 · Lado B'},
    {id: 778759, name: 'SR1-3-1-10', tipo: 'sombra', lado: 'B', rua: 5, label: 'Sombra da rua 5 · Lado B'},
    {id: 778760, name: 'SR1-3-1-11', tipo: 'rua', lado: 'B', rua: 6, label: 'Rua 6 · Lado B'},
    {id: 778761, name: 'SR1-3-1-12', tipo: 'sombra', lado: 'B', rua: 6, label: 'Sombra da rua 6 · Lado B'},
    {id: 778762, name: 'SR1-3-1-13', tipo: 'rua', lado: 'B', rua: 7, label: 'Rua 7 · Lado B'},
    {id: 778763, name: 'SR1-3-1-14', tipo: 'sombra', lado: 'B', rua: 7, label: 'Sombra da rua 7 · Lado B'},
    {id: 778764, name: 'SR1-3-1-15', tipo: 'rua', lado: 'A', rua: 1, label: 'Rua 1 · Lado A'},
    {id: 778766, name: 'SR1-3-1-17', tipo: 'rua', lado: 'A', rua: 2, label: 'Rua 2 · Lado A'},
    {id: 778768, name: 'SR1-3-1-19', tipo: 'rua', lado: 'A', rua: 3, label: 'Rua 3 · Lado A'},
    {id: 778770, name: 'SR1-3-1-21', tipo: 'rua', lado: 'A', rua: 4, label: 'Rua 4 · Lado A'},
    {id: 778772, name: 'SR1-3-1-23', tipo: 'rua', lado: 'A', rua: 5, label: 'Rua 5 · Lado A'},
    {id: 778774, name: 'SR1-3-1-25', tipo: 'rua', lado: 'A', rua: 6, label: 'Rua 6 · Lado A'},
    {id: 778776, name: 'SR1-3-1-27', tipo: 'rua', lado: 'A', rua: 7, label: 'Rua 7 · Lado A'},
    {id: 778765, name: 'SR1-3-1-16', tipo: 'sombra-area', lado: 'A', rua: null, label: 'Área de sombras · Lado A'},
    {id: 778779, name: 'SR1-3-1-30', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A1'},
    {id: 778781, name: 'SR1-3-1-32', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A2'},
    {id: 778783, name: 'SR1-3-1-34', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A3'},
    {id: 778785, name: 'SR1-3-1-36', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A4'},
    {id: 778787, name: 'SR1-3-1-38', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A5'},
    {id: 778789, name: 'SR1-3-1-40', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A6'},
    {id: 778791, name: 'SR1-3-1-42', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A7'},
    {id: 778793, name: 'SR1-3-1-44', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A8'},
    {id: 778795, name: 'SR1-3-1-46', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · A9'},
    {id: 778778, name: 'SR1-3-1-29', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B1'},
    {id: 778780, name: 'SR1-3-1-31', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B2'},
    {id: 778782, name: 'SR1-3-1-33', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B3'},
    {id: 778784, name: 'SR1-3-1-35', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B4'},
    {id: 778786, name: 'SR1-3-1-37', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B5'},
    {id: 778788, name: 'SR1-3-1-39', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B6'},
    {id: 778790, name: 'SR1-3-1-41', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B7'},
    {id: 778792, name: 'SR1-3-1-43', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · B8'},
    {id: 778794, name: 'SR1-3-1-45', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · Revisar caso'},
    {id: 778796, name: 'SR1-3-1-47', tipo: 'tv', lado: null, rua: null, label: 'Área de TVs · Revisar caso'}
  ];
  var porNome = {}, porId = {};
  ZONAS.forEach(function (z) { porNome[z.name] = z; porId[z.id] = z; });

  /** Identifica o stage zone pelo conteúdo do QR (tolerante a teclado do coletor trocando aspas e chaves). Igual ao script. */
  function zonaDe(raw) {
    var s = String(raw == null ? '' : raw).trim(), o = null;
    try { o = JSON.parse(s); } catch (e) { o = null; }
    if (o && typeof o === 'object') {
      if (porNome[o.name]) return porNome[o.name];
      if (typeof o.id === 'number' && porId[o.id]) return porId[o.id];
    }
    var m = s.toUpperCase().match(/SR\d+-\d+-\d+-\d+/);
    if (m && porNome[m[0]]) return porNome[m[0]];
    var re = /(?:^|\D)(77\d{4})(?!\d)/g, k;
    while ((k = re.exec(s))) if (porId[+k[1]]) return porId[+k[1]];
    return null;
  }

  /** Um QR de stage zone, mesmo um que não é do volumoso (ex.: SR1-3-1-26): nunca é rota nem gaiola. */
  function pareceZona(raw) { return !!zonaDe(raw) || /SR\d+-\d+-\d+-\d+/.test(String(raw == null ? '' : raw).toUpperCase()); }

  /** O QR (o texto exato) de uma rua, para o painel guardar uma gaiola numa rua. */
  function qrDaRua(lado, rua) {
    for (var i = 0; i < ZONAS.length; i++) {
      var z = ZONAS[i];
      if (z.tipo === 'rua' && z.lado === lado && z.rua === rua) return JSON.stringify({id: z.id, name: z.name});
    }
    return null;
  }

  // As vagas da expedição (1 a 64) em quatro corredores: a chegada pelo QR pede o corredor e depois a vaga.
  // O script só confere que a vaga vai de 1 a VAGAS (servidor/Codigo.gs); o teste gaiolas.test.js confere que batem.
  var CORREDORES = [{de: 1, ate: 15}, {de: 16, ate: 44}, {de: 45, ate: 54}, {de: 55, ate: 64}];
  function corredorDa(vaga) { for (var i = 0; i < CORREDORES.length; i++) if (vaga >= CORREDORES[i].de && vaga <= CORREDORES[i].ate) return i; return -1; }

  // A vaga de cada rota sai das gaiolas que já chegaram hoje (c.st 'ok', c.vg a vaga, c.tc a hora): o painel e o coletor
  // usam para sugerir a vaga e para avisar antes de confirmar uma vaga que parece engano. O script aceita qualquer vaga.
  function chegadas(cages) { return (cages || []).filter(function (c) { return c.st === 'ok' && c.vg; }).sort(function (a, b) { return (b.tc || 0) - (a.tc || 0); }); }
  function daRota(c, rotas) { return c.r.some(function (x) { return rotas.indexOf(x) >= 0; }); }
  /** A vaga onde a rota (ou uma das rotas da gaiola mista) chegou por último; 0 se ainda não chegou nenhuma. */
  function vagaSugerida(cages, rotas) {
    var cs = chegadas(cages);
    for (var i = 0; i < cs.length; i++) if (daRota(cs[i], rotas)) return cs[i].vg;
    return 0;
  }
  /** As vagas onde as rotas da gaiola já chegaram hoje, da mais recente para a mais antiga: [{vg, r: a rota, n: quantas gaiolas}]. */
  function vagasDaRota(cages, rotas) {
    var vs = [];
    chegadas(cages).forEach(function (c) {
      if (!daRota(c, rotas)) return;
      var v = vs.filter(function (x) { return x.vg === c.vg; })[0];
      if (v) v.n++; else vs.push({vg: c.vg, r: window.rotulo(c.r), n: 1});
    });
    return vs;
  }
  /** A vaga que a gaiola já tem, sem perguntar: outra com as mesmas rotas (ou cada rota dela, sozinha) já chegou, e tudo na mesma
   *  vaga. 0 quando é a primeira da rota, quando a rota está em mais de uma vaga ou quando só uma mista diferente chegou. */
  function vagaCerta(cages, rotas) {
    var cs = chegadas(cages).filter(function (c) { return daRota(c, rotas); }), v = cs.length ? cs[0].vg : 0;
    if (cs.some(function (c) { return c.vg !== v; })) return 0;
    var iguais = cs.some(function (c) { return c.r.length === rotas.length && c.r.every(function (x) { return rotas.indexOf(x) >= 0; }); });
    return iguais || rotas.every(function (x) { return cs.some(function (c) { return c.r.length === 1 && c.r[0] === x; }); }) ? v : 0;
  }
  /** Antes de confirmar: a rota já chegou em outra vaga (e ainda não nesta), ou a vaga já tem outra rota. Texto vazio quando está tudo certo. */
  function avisoVaga(cages, rotas, vaga) {
    var longe = [], outras = [], aqui = false;
    chegadas(cages).forEach(function (c) {
      if (daRota(c, rotas)) { if (c.vg === vaga) aqui = true; else if (longe.indexOf(c.vg) < 0) longe.push(c.vg); }
      else if (c.vg === vaga) c.r.forEach(function (x) { if (outras.indexOf(x) < 0) outras.push(x); });
    });
    var t = [];
    if (longe.length && !aqui) t.push(rotas.join(' · ') + ' já chegou na vaga ' + longe.sort(function (a, b) { return a - b; }).join(', ') + '.');
    if (outras.length) t.push('A vaga ' + vaga + ' já tem ' + outras.join(' · ') + '.');
    return t.join(' ');
  }

  // ---------- Saída: quantas gaiolas da mesma letra ainda estão no stage da rua de onde saiu a última ----------
  // O sistema não sabe onde a pessoa está: a rua é a da última gaiola que ela expediu (o coletor e o painel usam).
  function letraDe(rota) { var m = /^([A-Z]+)\d+$/.exec(String(rota || '')); return m ? m[1] : ''; }   // VG6 → VG, VCJ1 → VCJ (igual ao script)
  /** De onde a gaiola saiu e de que letras ela é: {letras, side, rua}; null se ela não estava no stage. */
  function saidaDe(c) {
    if (!c || !c.side || !c.rua) return null;
    var letras = [];
    (c.r || []).forEach(function (x) { var l = letraDe(x); if (l && letras.indexOf(l) < 0) letras.push(l); });
    return letras.length ? {letras: letras, side: c.side, rua: c.rua} : null;
  }
  /** Quantas gaiolas dessas letras ainda estão no stage dessa rua (fileiras, ilhotas e sombra dela). */
  function faltamNaRua(cages, s) {
    return (cages || []).filter(function (c) {
      return c.st === 'arm' && c.side === s.side && c.rua === s.rua && c.r.some(function (x) { return s.letras.indexOf(letraDe(x)) >= 0; });
    }).length;
  }
  /** Numa linha: "Faltam 3 gaiolas da VG na Rua 2 · Lado B". */
  function faltamTexto(n, s) {
    return (n === 0 ? 'Não faltam gaiolas' : n === 1 ? 'Falta 1 gaiola' : 'Faltam ' + n + ' gaiolas') + ' da ' + s.letras.join('/') + ' na Rua ' + s.rua + ' · Lado ' + s.side;
  }

  window.ZONAS = ZONAS;
  window.zonaDe = zonaDe;
  window.pareceZona = pareceZona;
  window.qrDaRua = qrDaRua;
  window.CORREDORES = CORREDORES;
  window.corredorDa = corredorDa;
  window.vagaSugerida = vagaSugerida;
  window.vagasDaRota = vagasDaRota;
  window.vagaCerta = vagaCerta;
  window.avisoVaga = avisoVaga;
  window.saidaDe = saidaDe;
  window.faltamNaRua = faltamNaRua;
  window.faltamTexto = faltamTexto;
})();
