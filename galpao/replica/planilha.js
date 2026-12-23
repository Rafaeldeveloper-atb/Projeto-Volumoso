// Réplica do sistema · faz o papel da planilha: a mesma conversa de js/api.js, com um dia de exemplo que só existe na memória. Sem
// endereço, sem chave, sem rede. As regras e os textos são os de js/previsao.js, os mesmos do script. O painel e o coletor abertos
// ao mesmo tempo veem o mesmo dia. window.REPLICA é o que a cena usa (ver galpao/cenas/replica.js).
'use strict';
(function () {
  const casa = window.parent, agora = () => Date.now(), QUEM = {dev: 'coletor-do-galpao', nome: 'Coletor GQ2M', origem: 'coletor'};
  const dia = casa.diaDeExemplo = casa.diaDeExemplo || {seq: 1, id: 0, dia: new Date().toLocaleDateString('sv-SE'), ini: agora() - 3 * 36e5, cages: [], ev: [], telas: new Set()};
  const comum = () => ({seq: dia.seq, dia: dia.dia, ini: dia.ini, agora: agora(), devs: 1, pcs: 1, aps: []});
  const estado = desde => Object.assign(comum(), Number(desde) === dia.seq ? {igual: true} : {cages: dia.cages.map(c => Object.assign({}, c)), ev: dia.ev.slice(-30)});
  const codigo = g => (window.gaiolaDe(g) || {}).codigo || '', emUso = g => dia.cages.find(c => c.g === g && (c.st === 'arm' || c.st === 'cam'));
  const nova = o => { const c = Object.assign({id: ++dia.id, side: 'B', rua: 1, area: 'r', pos: 0, st: 'arm', t: agora(), ts: 0, tc: 0, seq: dia.seq + 1, conf: 'ok', ns: QUEM.nome, nsa: '', nc: '', g: '', vg: 0}, o); dia.cages.push(c); return c; };
  const troca = r => { const i = dia.cages.findIndex(c => c.id === r.cage.id); dia.cages[i] = r.cage; return r; };

  const ACOES = {                                                      // o que muda no dia a cada bip
    stage(d) {
      const r = window.lerEtiqueta(d.raw), p = Object.assign(window.preverStage(dia.cages, r, window.zonaDe(d.rua ? window.qrDaRua(d.rua[0], d.rua[1]) : d.zona), true), d.lugar), c = nova({r, side: p.side, rua: p.rua, area: p.area, pos: p.pos, g: codigo(d.gaiola)});
      return {msg: `${window.rotulo(r)} → ${window.ondeEsta(c)}`, detalhe: p.detalhe, cage: c, prev: p.prev ? {side: p.prev.side, rua: p.prev.rua, area: p.prev.area, pos: p.prev.pos} : null};
    },
    saida: d => troca(window.preverSaida(dia.cages, emUso(codigo(d.gaiola)), agora())),
    chegada: d => troca(window.preverChegada(dia.cages, emUso(codigo(d.gaiola)), Number(d.vaga), agora())),
  };
  // Na ficha da rua, o quadradinho que mudou dá um pulo e acende: a gaiola que entrou, ou a vaga que ficou no lugar da que saiu.
  const quadradinhos = () => [...document.querySelectorAll('.panel .tl')], PULO = [{transform: 'scale(.7)', boxShadow: '0 0 0 0 #FFD200', zIndex: 2}, {transform: 'scale(1.22)', boxShadow: '0 0 0 5px #FFD200', zIndex: 2, offset: 0.25}, {transform: 'none', boxShadow: '0 0 0 4px #FFD200', zIndex: 2, offset: 0.45}, {transform: 'none', boxShadow: '0 0 0 4px #FFD200', zIndex: 2, offset: 0.85}, {transform: 'none', boxShadow: '0 0 0 0 rgba(255,210,0,0)', zIndex: 2}];
  const chaveDe = c => (typeof keyOf === 'function' ? keyOf(c) : ''), acende = (c, era) => setTimeout(() => { const l = quadradinhos(), e = l.find(x => x.dataset.k === chaveDe(c)) || (l[era] && l[era].classList.contains('e') ? l[era] : null); if (e && e.animate) e.animate(PULO, {duration: 2200, easing: 'ease-out'}); }, 60);
  function gravar(acao, d) {
    if (!ACOES[acao]) return Object.assign({status: 'ok'}, comum());
    const antes = quadradinhos().map(x => x.dataset.k), r = ACOES[acao](d); acende(r.cage, antes.indexOf(chaveDe(r.cage))); dia.seq++; dia.ev.push(Object.assign({seq: dia.seq, t: agora(), tipo: acao, ids: [r.cage.id], rotas: r.cage.r, onde: window.ondeEsta(r.cage), prev: null}, QUEM, {msg: r.msg, detalhe: r.detalhe, cage: r.cage, prev: r.prev || null}));
    dia.telas.forEach(t => t.atualizar()); return Object.assign({status: 'ok'}, r, comum());
  }

  window.CONFIG = {URL_SCRIPT: ''};
  window.API = {
    TEMPO: 10000, MSG: {config: '', navegador: '', rede: '', tempo: '', fora: '', chave: ''}, url: () => '', configurado: () => true, chave: () => 'exemplo', definirChave() {}, chaveDoTexto: () => null,
    novoUid: () => 'exemplo-' + agora() + '-' + Math.random().toString(36).slice(2, 8), avisar() {},
    consultar: (acao, d) => Promise.resolve(estado(d && d.desde)), gravar: (acao, d) => Promise.resolve().then(() => gravar(acao, d)),
  };
  const tela = window.REPLICA = {
    aberta: () => (typeof booted === 'undefined' ? document.readyState === 'complete' : booted),      // o painel avisa quando o mapa abriu
    gravar, atualizar() { const f = window.consultar || window.atualizar; if (f) f(); },
    /** O dia começa com estas gaiolas, sem animação: [{r: ['VS1'], side, rua, area, pos, g, st, vg}]. */
    comecar(gaiolas) { dia.cages.length = dia.ev.length = 0; gaiolas.forEach(nova); dia.seq++; tela.atualizar(); },
    /** Painel: vai para um lugar, como quem clica: {v: 'home'}, {v: 'side', side: 'B'}, {v: 'rua', side: 'B', r: 3}, {v: 'route', code: 'VS1'}; ou a tela Vagas, no corredor de uma vaga: {v: 'vagas', vaga: 45}. */
    ver(v) { if (v.v !== 'vagas') { window.go(v); return; } window.abrirVagas(); if (v.vaga) document.querySelector(`#vagB [data-corr="${window.corredorDa(v.vaga)}"]`).click(); },
    /** Coletor: o texto de um QR, como se o gatilho tivesse sido apertado; a rota, como se tivesse sido digitada; e o modo. */
    bipar(texto) { window.aoBipar(texto, 'leitor'); }, rota(texto) { document.querySelector('#rotaV').value = texto; window.confirmarRota(); }, modo(m) { document.querySelector(`[data-mode="${m}"]`).click(); },
  };
  dia.telas.add(tela); addEventListener('pagehide', () => dia.telas.delete(tela));
})();
