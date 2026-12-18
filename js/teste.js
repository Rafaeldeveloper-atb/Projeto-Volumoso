// Página de teste do aparelho e da rede (teste/index.html).
// Abre em qualquer navegador, até nos antigos, para mostrar o problema: por isso é escrita do jeito mais antigo (ES5).
// Mostra se o navegador serve, se a rede chega ao Google, se o script da planilha responde (e em quanto tempo),
// se a chave do aparelho vale e se o leitor manda Enter. "Copiar resultado" monta um texto para mandar à TI ou ao gestor.
(function () {
  'use strict';
  var DOMINIOS = [
    {d: 'script.google.com', para: 'script da planilha'},
    {d: 'script.googleusercontent.com', para: 'resposta do script'},
    {d: 'docs.google.com', para: 'a planilha (só o computador do gestor)'}
  ];
  var ESPERA = 8000;                       // sem resposta em 8 s: conta como bloqueado
  var R = {};                              // resultados, para o resumo e para o texto copiado

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function item(cor, titulo, detalhe) {
    return '<li><i class="' + cor + '"></i><span><b>' + esc(titulo) + '</b>' + (detalhe ? '<small>' + esc(detalhe) + '</small>' : '') + '</span></li>';
  }
  function agora() { return new Date().getTime(); }

  // ---------- aparelho e navegador ----------
  function navegador(ua) {
    var m;
    if ((m = /SamsungBrowser\/(\d+)/.exec(ua))) return 'Samsung Internet ' + m[1];
    if ((m = /EdgA?\/(\d+)/.exec(ua))) return 'Edge ' + m[1];
    if ((m = /Firefox\/(\d+)/.exec(ua))) return 'Firefox ' + m[1];
    if ((m = /Chrome\/(\d+)/.exec(ua))) return (/; wv\)/.test(ua) ? 'WebView do Android (Chrome ' : 'Chrome (') + m[1] + ')';
    if ((m = /Version\/(\d+)[\d.]* .*Safari/.exec(ua))) return 'Safari ' + m[1];
    return 'navegador desconhecido';
  }
  function limpo(t) { return String(t || '').replace(/^\s+|\s+$/g, ''); }
  function aparelho(ua) {
    var m = /\(([^)]*)\)/.exec(ua), partes = m ? m[1].split(';') : [];
    for (var i = 0; i < partes.length; i++) {
      if (!/^Android/.test(limpo(partes[i]))) continue;
      var modelo = limpo(partes[i + 1]).replace(/ Build\/.*$/, '');        // "TC52 Build/11-49..." vira "TC52"
      return limpo(partes[i]) + (modelo && modelo !== 'K' && modelo !== 'wv' ? ' · ' + modelo : '');
    }
    if ((m = /(iPhone|iPad).*? OS (\d+)/.exec(ua))) return m[1] + ' · iOS ' + m[2];
    if (/Windows/.test(ua)) return 'Windows';
    if (/Mac OS X/.test(ua)) return 'Mac';
    return 'aparelho desconhecido';
  }
  function temAsync() { try { new Function('return async function () {}'); return true; } catch (e) { return false; } }
  function temLocalStorage() { try { localStorage.setItem('vol-teste', '1'); localStorage.removeItem('vol-teste'); return true; } catch (e) { return false; } }
  function testarAparelho() {
    var ua = navigator.userAgent || '';
    var m = /Chrome\/(\d+)/.exec(ua);
    R.nav = navegador(ua);
    R.disp = aparelho(ua);
    R.chrome = m ? +m[1] : 0;
    R.rec = {
      fetch: typeof window.fetch === 'function',
      promise: typeof window.Promise === 'function',
      async: temAsync(),
      local: temLocalStorage(),
      camera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false,
      barcode: 'BarcodeDetector' in window
    };
    R.navOk = R.rec.fetch && R.rec.promise && R.rec.async && R.rec.local;
    var tela = (screen.width || 0) + '×' + (screen.height || 0) + (window.devicePixelRatio > 1 ? ' (x' + Math.round(window.devicePixelRatio * 10) / 10 + ')' : '');
    var h = item(R.navOk ? 'ok' : 'ruim', R.nav, R.navOk ? 'serve para o coletor' : 'antigo demais: use o Chrome atualizado do aparelho (no coletor, a TI atualiza o Chrome e o "Android System WebView" pelo gerenciador de aparelhos)');
    h += item('', R.disp, 'tela ' + tela);
    h += item(R.rec.fetch && R.rec.promise ? 'ok' : 'ruim', 'Conversa com a planilha (fetch e Promise)', R.rec.fetch && R.rec.promise ? 'tem' : 'não tem');
    h += item(R.rec.async ? 'ok' : 'ruim', 'JavaScript moderno (funções async)', R.rec.async ? 'tem' : 'não tem');
    h += item(R.rec.local ? 'ok' : 'ruim', 'Memória do aparelho (localStorage)', R.rec.local ? 'tem: a fila sem internet e a chave ficam guardadas' : 'não tem: a fila sem internet se perde ao fechar');
    h += item(R.rec.camera ? 'ok' : 'aviso', 'Câmera', R.rec.camera ? 'disponível' : 'não disponível: use o leitor do coletor ou digite');
    h += item(R.rec.barcode ? 'ok' : 'aviso', 'Leitor de QR do navegador', R.rec.barcode ? 'tem (mais rápido)' : 'não tem: a câmera usa o leitor de reserva');
    $('aparelho').innerHTML = h;
  }

  // ---------- rede: cada domínio do Google (só testado à parte quando a planilha não responde: se ela responde, os dois do script estão liberados) ----------
  function comLimite(promessa, ms) {
    return new Promise(function (ok, nao) {
      var t = setTimeout(function () { nao(new Error('tempo')); }, ms);
      promessa.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); nao(e); });
    });
  }
  function testarDominio(x) {
    var t0 = agora();
    return comLimite(fetch('https://' + x.d + '/', {mode: 'no-cors', cache: 'no-store', credentials: 'omit'}), ESPERA)
      .then(function () { x.st = 'ok'; x.ms = agora() - t0; }, function () { x.st = 'bloq'; });
  }
  function desenharRede() {
    var h = item('ok', location.host, 'este site (as telas)'), bloq = [];
    for (var i = 0; i < DOMINIOS.length; i++) {
      var x = DOMINIOS[i];
      if (x.st === 'ok') h += item('ok', x.d, (x.ms == null ? 'liberado (a planilha respondeu)' : 'chegou em ' + x.ms + ' ms') + ' · ' + x.para);
      else if (x.st === 'bloq') { h += item('ruim', x.d, 'bloqueado ou sem resposta · ' + x.para); bloq.push(x.d); }
      else if (x.st === 'nt') h += item('aviso', x.d, 'não testado: navegador antigo');
      else h += item('', x.d, 'testando…');
    }
    $('rede').innerHTML = h;
    R.bloqueados = bloq;
    $('ti').hidden = !bloq.length;
    $('tiT').textContent = 'Liberar o acesso HTTPS (porta 443) da rede Wi-Fi da operação para: script.google.com, script.googleusercontent.com, docs.google.com e ' +
      location.host + '. Enquanto isso, os celulares podem usar os dados móveis.';
  }

  // ---------- planilha: o script responde? em quanto tempo? a chave vale? grava? ----------
  function falhaTexto(e) { return (e && e.message) || 'Sem conexão com a planilha.'; }
  function pingar(lista, n) {
    if (n === 0) return Promise.resolve(lista);
    var t0 = agora();
    return window.API.consultar('ping', {}).then(function (r) {
      lista.push({ms: agora() - t0, r: r});
      return pingar(lista, n - 1);
    });
  }
  function testarPlanilha() {                    // só põe o resultado em R.plan no fim (antes disso: "testando…")
    var P = {};
    if (!window.API.configurado()) { R.plan = {erro: window.API.MSG.config}; return Promise.resolve(); }
    return pingar([], 3).then(function (lista) {
      var r = lista[0].r, depois = lista.slice(1).map(function (p) { return p.ms; }).sort(function (a, b) { return a - b; });
      P.ok = !!(r && r.sistema === 'Volumoso');
      P.versao = r && r.versao;
      P.chave = !!(r && r.chave);
      P.primeiro = lista[0].ms;
      P.depois = depois.length ? depois[Math.floor(depois.length / 2)] : lista[0].ms;
      var t0 = agora();
      return window.API.gravar('ping', {}).then(function () { P.post = agora() - t0; }, function (e) { P.postErro = falhaTexto(e); });
    }, function (e) { P.erro = falhaTexto(e); }).then(function () { R.plan = P; });
  }
  function desenharPlanilha() {
    var P = R.plan || {}, h;
    if (!R.plan) h = item('', 'Script da planilha', 'testando…');
    else if (P.erro) h = item('ruim', 'Script da planilha', P.erro);
    else if (!P.ok) h = item('ruim', 'Script da planilha', 'O endereço em js/config.js não é o script do Volumoso.');
    else {
      h = item('ok', 'Script da planilha respondeu', 'versão ' + P.versao + ' · 1ª resposta ' + P.primeiro + ' ms · depois ' + P.depois + ' ms');
      h += item(P.post ? 'ok' : 'ruim', 'Gravação (bipe)', P.post ? 'funcionou em ' + P.post + ' ms' : P.postErro);
      var temChave = !!window.API.chave();
      h += item(P.chave ? 'ok' : 'aviso', 'Chave deste aparelho',
        P.chave ? 'válida: este aparelho está conectado' : temChave ? 'inválida (a chave foi trocada): bipe o QR novo em "Conectar coletor" no painel' : 'ainda não conectado: bipe o QR de "Conectar coletor" no painel');
    }
    $('planilha').innerHTML = h;
  }

  // ---------- leitor (o coletor "digita" o bipe e manda Enter) ----------
  var leitor = $('leitor'), pausa = 0;
  R.bipe = null;
  function desenharBipe() {
    var B = R.bipe;
    if (!B) { $('bipe').innerHTML = item('', 'Ainda não bipou', 'toque no campo e aperte o gatilho do coletor'); return; }
    var h = item(B.texto ? 'ok' : 'aviso', 'Texto lido', B.texto || '(vazio)');
    h += item(B.fim === 'Enter' ? 'ok' : B.fim === 'Tab' ? 'aviso' : 'ruim', B.fim === 'Enter' ? 'Enter chegou' : B.fim === 'Tab' ? 'Chegou Tab, não Enter' : 'Enter não chegou',
      B.fim === 'Enter' ? 'o leitor está certo para o coletor' : 'configure o leitor para mandar Enter no fim (ver COMO-ATIVAR: DataWedge na Zebra, sufixo na Honeywell)');
    $('bipe').innerHTML = h;
  }
  function fimDoBipe(fim) {
    clearTimeout(pausa);
    R.bipe = {texto: leitor.value.replace(/[\r\n\t]+$/, ''), fim: fim};
    leitor.value = '';
    desenharBipe(); resumir();
  }
  leitor.addEventListener('keydown', function (e) {
    var k = e.key || '', c = e.keyCode || e.which;
    if (k === 'Enter' || c === 13) { e.preventDefault(); fimDoBipe('Enter'); }
    else if (k === 'Tab' || c === 9) { e.preventDefault(); fimDoBipe('Tab'); }
  });
  leitor.addEventListener('input', function () {           // sem Enter: depois de uma pausa conta como bipe sem Enter
    clearTimeout(pausa);
    if (leitor.value) pausa = setTimeout(function () { fimDoBipe(''); }, 900);
  });

  // ---------- resumo, texto para copiar ----------
  function resumir() {
    var P = R.plan || {}, cor, titulo, texto;
    if (!R.navOk) { cor = 'ruim'; titulo = 'Navegador antigo'; texto = 'Este navegador não roda o coletor. Use o Chrome atualizado do aparelho.'; }
    else if (!R.plan) { cor = ''; titulo = 'Testando…'; texto = 'Leva poucos segundos.'; }
    else if (R.bloqueados && R.bloqueados.length && !P.ok) { cor = 'ruim'; titulo = 'A rede bloqueia o Google'; texto = 'Mostre o texto "Para a TI" abaixo. Enquanto isso, use os dados móveis.'; }
    else if (P.erro || !P.ok) { cor = 'ruim'; titulo = 'A planilha não respondeu'; texto = P.erro || 'Confira o endereço do script em js/config.js.'; }
    else if (!P.post) { cor = 'ruim'; titulo = 'A planilha não grava'; texto = P.postErro || 'A gravação falhou.'; }
    else if (!P.chave) { cor = 'aviso'; titulo = 'Falta conectar este aparelho'; texto = 'Bipe o QR de "Conectar coletor" no painel.'; }
    else if (R.bipe && R.bipe.fim !== 'Enter') { cor = 'aviso'; titulo = 'Falta ajustar o leitor'; texto = 'O leitor não manda Enter no fim do bipe.'; }
    else { cor = 'ok'; titulo = 'Pronto para usar'; texto = R.bipe ? 'Rede, planilha, chave e leitor certos.' : 'Rede, planilha e chave certos. Bipe um QR para testar o leitor.'; }
    $('verI').className = cor; $('verT').textContent = titulo; $('verP').textContent = texto;
    R.resumo = titulo + ': ' + texto;
  }
  function relatorio() {
    var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }, P = R.plan || {}, l = [];
    l.push('Volumoso · teste do aparelho · ' + z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()));
    l.push('Resultado: ' + (R.resumo || ''));
    l.push('Aparelho: ' + R.disp + ' · ' + R.nav + (R.navOk ? ' (serve)' : ' (antigo)'));
    l.push('Recursos: fetch ' + (R.rec.fetch ? 'sim' : 'não') + ' · Promise ' + (R.rec.promise ? 'sim' : 'não') + ' · async ' + (R.rec.async ? 'sim' : 'não') +
      ' · localStorage ' + (R.rec.local ? 'sim' : 'não') + ' · câmera ' + (R.rec.camera ? 'sim' : 'não') + ' · BarcodeDetector ' + (R.rec.barcode ? 'sim' : 'não'));
    for (var i = 0; i < DOMINIOS.length; i++) {
      var x = DOMINIOS[i];
      l.push(x.d + ': ' + (x.st === 'ok' ? 'chegou (' + x.ms + ' ms)' : x.st === 'bloq' ? 'BLOQUEADO' : 'não testado'));
    }
    l.push('Planilha: ' + (P.erro ? P.erro : P.ok ? 'respondeu (versão ' + P.versao + ', 1ª ' + P.primeiro + ' ms, depois ' + P.depois + ' ms) · gravação ' +
      (P.post ? 'ok (' + P.post + ' ms)' : 'falhou') + ' · chave ' + (P.chave ? 'válida' : 'não conectada') : 'não respondeu'));
    l.push('Leitor: ' + (R.bipe ? '"' + R.bipe.texto + '" · ' + (R.bipe.fim === 'Enter' ? 'Enter chegou' : R.bipe.fim === 'Tab' ? 'chegou Tab, não Enter' : 'Enter não chegou') : 'não testado'));
    l.push('Navegador completo: ' + navigator.userAgent);
    return l.join('\n');
  }
  var tt = 0;
  function toast(m) { var t = $('toast'); t.textContent = m; t.className = 'toast on'; clearTimeout(tt); tt = setTimeout(function () { t.className = 'toast'; }, 2600); }
  function copiarAntigo(texto) {
    var a = document.createElement('textarea');
    a.value = texto; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.top = '-1000px';
    document.body.appendChild(a); a.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(a);
    return ok;
  }
  $('bCopiar').addEventListener('click', function () {
    var texto = relatorio();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () { toast('Resultado copiado'); }, function () { toast(copiarAntigo(texto) ? 'Resultado copiado' : 'Não deu para copiar'); });
    } else toast(copiarAntigo(texto) ? 'Resultado copiado' : 'Não deu para copiar');
  });

  // ---------- testar ----------
  function testar() {
    R.plan = null;
    for (var i = 0; i < DOMINIOS.length; i++) DOMINIOS[i].st = '';
    testarAparelho(); desenharRede(); desenharPlanilha(); desenharBipe(); resumir();
    if (!R.rec.fetch || !R.rec.promise || !window.API) {        // navegador antigo: não dá para testar a rede daqui
      for (var j = 0; j < DOMINIOS.length; j++) DOMINIOS[j].st = 'nt';
      R.plan = {erro: 'Este navegador é antigo demais para falar com a planilha.'};
      desenharRede(); desenharPlanilha(); resumir(); return;
    }
    testarPlanilha().then(function () {
      desenharPlanilha();
      var faltam = [];
      for (var k = 0; k < DOMINIOS.length; k++) {
        if (R.plan.ok && DOMINIOS[k].d.indexOf('script.') === 0) { DOMINIOS[k].st = 'ok'; DOMINIOS[k].ms = null; }
        else faltam.push(DOMINIOS[k]);
      }
      desenharRede();
      return Promise.all(faltam.map(function (x) { return testarDominio(x).then(desenharRede); }));
    }).then(resumir);
  }
  $('bDeNovo').addEventListener('click', testar);
  testar();
})();
