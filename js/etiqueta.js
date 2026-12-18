// Leitura da etiqueta da gaiola: espelho EXATO de lerEtiqueta() do script (servidor/Codigo.gs), que é quem decide.
// Aqui serve só para o coletor mostrar a rota na hora do bip, antes da resposta da planilha.
// Mudou lá, mude aqui: o teste testes/etiqueta.test.js compara os dois com dezenas de etiquetas.
// Escrito para navegadores antigos (Chrome 55): sem módulos, sem sintaxe nova.
(function () {
  'use strict';
  var ROTA_RE = /^[A-Z]{1,4}\d{1,4}$/;            // uma rota: 1 a 4 letras e 1 a 4 números (VC5, VS13, XPT30)
  var CHAVES = ['rota', 'route', 'routeid', 'route_id', 'routename', 'name', 'nome', 'codigo', 'code', 'label', 'id'];

  function rotaEm(o) {
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) { var r = rotaEm(o[i]); if (r) return r; } return null; }
    if (!o || typeof o !== 'object') return null;
    var ks = Object.keys(o).sort(function (a, b) {
      var ia = CHAVES.indexOf(a.toLowerCase()), ib = CHAVES.indexOf(b.toLowerCase());
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    for (var j = 0; j < ks.length; j++) { var v = o[ks[j]]; if (typeof v === 'string' && ROTA_RE.test(v.trim().toUpperCase())) return v.trim().toUpperCase(); }
    for (var k = 0; k < ks.length; k++) { var r2 = rotaEm(o[ks[k]]); if (r2) return r2; }
    return null;
  }

  /** Lê a etiqueta crua e devolve as rotas dela (até 4 numa gaiola mista). */
  function lerEtiqueta(raw) {
    var s = String(raw == null ? '' : raw).trim();
    var toks = s.toUpperCase().split(/[\s,;·|]+/).filter(function (t) { return t; });
    if (toks.length && toks.length <= 4 && toks.every(function (t) { return ROTA_RE.test(t); })) {
      return toks.filter(function (t, i) { return toks.indexOf(t) === i; });
    }
    try { var r = rotaEm(JSON.parse(s)); if (r) return [r]; } catch (e) {}
    var m = s.toUpperCase().match(/(?:^|[^A-Z0-9])([A-Z]{1,4}\d{1,4})(?![A-Z0-9])/);
    if (m) return [m[1]];
    return s ? [s.slice(0, 40)] : [];
  }

  function letraDe(rota) { var m = /^([A-Z]+)\d+$/.exec(rota || ''); return m ? m[1] : null; }

  /** Nome curto de uma gaiola mista: VX6·7·8. */
  function rotulo(rs) {
    if (!rs || rs.length < 2) return (rs && rs[0]) || '?';
    var p = letraDe(rs[0]);
    if (p && rs.every(function (x) { return letraDe(x) === p; })) return p + rs.map(function (x) { return x.slice(p.length); }).join('·');
    return rs.join('·');
  }

  window.lerEtiqueta = lerEtiqueta;
  window.letraDe = letraDe;
  window.rotulo = rotulo;
})();
