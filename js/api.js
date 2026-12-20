// A ÚNICA parte do site que conversa com o script da planilha (Google Apps Script).
// Consulta por GET; grava por POST com o corpo em texto (pedido "simples": o navegador não faz pré-consulta).
// Cada pedido leva a chave do aparelho. A chave chega pelo link do painel ou pelo QR "Conectar coletor"
// (?k=...), fica guardada no aparelho e sai da barra de endereço.
// Escrito para navegadores antigos (Chrome 55): sem módulos, sem sintaxe nova.
(function () {
  'use strict';
  var TEMPO = 10000;                 // sem resposta em 10 s: conta como sem conexão (o coletor guarda na fila)
  var LS_CHAVE = 'vol-chave';
  var MSG = {
    config: 'Falta o endereço do script em js/config.js.',
    navegador: 'Este navegador é antigo demais para falar com a planilha.',
    rede: 'Sem conexão com a planilha.',
    tempo: 'A planilha demorou para responder.',
    fora: 'O script da planilha não respondeu direito.',
    chave: 'Chave inválida. Conecte este aparelho pelo QR do painel.'
  };
  var memoria = {};

  function guardado(k) { try { return localStorage.getItem(k); } catch (e) { return memoria[k] || null; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) { memoria[k] = v; } }

  function url() { return String((window.CONFIG && window.CONFIG.URL_SCRIPT) || '').trim(); }

  /** Chave dentro de um texto (o link do painel ou o QR "Conectar coletor"). */
  function chaveDoTexto(texto) {
    var m = /[?&]k=([0-9A-Za-z]{8,64})(?:[&#]|$)/.exec(String(texto || ''));
    return m ? m[1] : null;
  }

  /** Chave que veio na barra de endereço: guarda e tira do endereço (para não ir parar em favoritos). */
  (function chaveDaBarra() {
    var k = chaveDoTexto(location.search);
    if (!k) return;
    guardar(LS_CHAVE, k);
    try {
      var resto = location.search.replace(/([?&])k=[^&#]*&?/, '$1').replace(/[?&]$/, '');
      history.replaceState(null, '', location.pathname + resto + location.hash);
    } catch (e) { /* navegador sem history: a chave continua guardada */ }
  })();

  function chave() { return guardado(LS_CHAVE) || ''; }
  function definirChave(k) { guardar(LS_CHAVE, String(k || '')); }

  function falha(tipo, msg) { var e = new Error(msg || MSG[tipo]); e.tipo = tipo; return e; }
  function enc(v) { return encodeURIComponent(String(v)); }

  function chamar(metodo, acao, dados, uid) {
    if (!url()) return Promise.reject(falha('config'));
    if (typeof fetch !== 'function') return Promise.reject(falha('navegador'));
    var pedido, d = dados || {};
    if (metodo === 'GET') {
      var q = ['a=' + enc(acao), 'k=' + enc(chave())];
      for (var n in d) if (d.hasOwnProperty(n) && d[n] !== undefined && d[n] !== null) q.push(enc(n) + '=' + enc(d[n]));
      q.push('_t=' + Date.now());                                    // nada de resposta guardada pelo navegador
      pedido = fetch(url() + (url().indexOf('?') < 0 ? '?' : '&') + q.join('&'), {method: 'GET', credentials: 'omit', redirect: 'follow'});
    } else {
      pedido = fetch(url(), {method: 'POST', credentials: 'omit', redirect: 'follow',
                             body: JSON.stringify({a: acao, k: chave(), uid: uid || null, dados: d})});
    }
    var resposta = pedido.then(function (res) {
      if (!res.ok) throw falha('fora', MSG.fora + ' (erro ' + res.status + ')');
      return res.text();
    }, function () {
      throw falha('rede');
    }).then(function (texto) {
      var r = null;
      try { r = JSON.parse(texto); } catch (e) { throw falha('fora'); }
      if (!r || typeof r !== 'object') throw falha('fora');
      if (r.status === 'erro') throw falha(r.motivo === 'chave' || r.motivo === 'limite' || r.motivo === 'desligado' ? r.motivo : 'servidor', r.msg);   // limite: já tem 10 aparelhos · desligado: o painel desconectou este aparelho
      return r;
    });
    var limite = new Promise(function (ok, nao) { setTimeout(function () { nao(falha('tempo')); }, TEMPO); });
    return Promise.race([resposta, limite]);
  }

  /** Identificador de um bip: o mesmo bip reenviado (fila, rede instável) é reconhecido e não grava duas vezes. */
  function novoUid() {
    var a = '';
    try {
      var b = new Uint8Array(6);
      window.crypto.getRandomValues(b);
      for (var i = 0; i < b.length; i++) a += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    } catch (e) { a = Math.random().toString(36).slice(2, 14); }
    return Date.now().toString(36) + a;
  }

  /** Aviso sem esperar resposta, que sai mesmo com a página fechando: saiu da tela, fechou, desconectou. */
  function avisar(acao, dados) {
    if (!url() || !chave()) return;
    var corpo = JSON.stringify({a: acao, k: chave(), uid: null, dados: dados || {}});
    try {
      if (window.Request && 'keepalive' in Request.prototype) {
        fetch(url(), {method: 'POST', body: corpo, credentials: 'omit', keepalive: true}).then(null, function () { /* sem rede: o script tira o aparelho da lista sozinho */ });
      } else if (navigator.sendBeacon) navigator.sendBeacon(url(), corpo);            // navegador antigo (coletor)
    } catch (e) { /* página fechando: o script tira o aparelho da lista sozinho */ }
  }

  window.API = {
    TEMPO: TEMPO,
    MSG: MSG,
    url: url,
    configurado: function () { return !!url(); },
    chave: chave,
    definirChave: definirChave,
    chaveDoTexto: chaveDoTexto,
    novoUid: novoUid,
    /** Consulta (GET): estado, rota, ping. */
    consultar: function (acao, dados) { return chamar('GET', acao, dados); },
    /** Gravação (POST): stage, saida, chegada, desfazer, novoDia, trocarChave, renomear, desligar. */
    gravar: function (acao, dados, uid) { return chamar('POST', acao, dados, uid || novoUid()); },
    /** Aviso de presença (POST, sem resposta): saiu da tela, fechou a página, desconectou. */
    avisar: avisar
  };
})();
