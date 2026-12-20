// Leitura da etiqueta e dos QR das gaiolas e da expedição: espelho EXATO de lerEtiqueta(), gaiolaDe() e expedicaoDe()
// do script (servidor/Codigo.gs), que é quem decide. Aqui serve para o coletor reagir na hora do bip, antes da resposta
// da planilha (e sem internet). Mudou lá, mude aqui: testes/etiqueta.test.js e testes/gaiolas.test.js comparam os dois.
// Escrito para navegadores antigos (Chrome 55): sem módulos, sem sintaxe nova.
(function () {
  'use strict';
  var ROTA_RE = /^[A-Z]{1,4}\d{1,4}$/;            // uma rota: 1 a 4 letras e 1 a 4 números (VC5, VS13, XPT30)
  var CHAVES = ['rota', 'route', 'routeid', 'route_id', 'routename', 'name', 'nome', 'codigo', 'code', 'label', 'id'];

  function rotaEm(o) {
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) { var r = rotaEm(o[i]); if (r) return r; } return null; }
    if (!o || typeof o !== 'object') return null;
    var ks = Object.keys(o).sort(function (a, b) {
      var pa = CHAVES.indexOf(a.toLowerCase()), pb = CHAVES.indexOf(b.toLowerCase());
      return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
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

  // ---------- QR das gaiolas e da expedição (veja a explicação no script) ----------
  var GAIOLAS = 600;
  var G_ALF = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', G_MOD = 262144, G_KINV = 57723, G_C = 173809, G_ID = 1000000;

  function gConfere(v) { return (v[0] + 3 * v[1] + 5 * v[2] + 7 * v[3] + 11) % 32; }

  /** O QR (ou o código digitado à mão) é de uma das nossas gaiolas? Devolve {codigo, id} ou null. */
  function gaiolaDe(raw) {
    var s = String(raw == null ? '' : raw).toUpperCase().replace(/\s+/g, '');
    var m = /(?:^|[^A-Z0-9])G-?([2-9][2-9A-HJ-NP-Z]{4})(?![A-Z0-9])/.exec(s);
    if (!m) return null;
    var v = m[1].split('').map(function (ch) { return G_ALF.indexOf(ch); });
    if (gConfere(v) !== v[4]) return null;
    var b = v[0] * 32768 + v[1] * 1024 + v[2] * 32 + v[3], n = (b - G_C + G_MOD) % G_MOD * G_KINV % G_MOD;
    if (n < 1 || n > GAIOLAS) return null;
    var id = /"?ID"?:"?(\d+)/.exec(s);
    if (id && Number(id[1]) !== G_ID + b) return null;
    return {codigo: 'G-' + m[1], id: G_ID + b};
  }

  /** O QR da expedição (bipado na saída, depois do QR da gaiola). Digitado à mão também vale: "EXPEDICAO". */
  function expedicaoDe(raw) {
    var s = String(raw == null ? '' : raw).toUpperCase().replace(/\s+/g, '').replace(/Ç/g, 'C').replace(/[ÃÂÁ]/g, 'A');
    return s === 'EXPEDICAO' || /(?:^|[^A-Z0-9])G-?EXPEDICAO(?![A-Z0-9])/.test(s);
  }

  window.ROTA_RE = ROTA_RE;
  window.lerEtiqueta = lerEtiqueta;
  window.letraDe = letraDe;
  window.rotulo = rotulo;
  window.gaiolaDe = gaiolaDe;
  window.expedicaoDe = expedicaoDe;
})();
