// Coletor · entradas do bip: leitor do coletor (chega como teclado), câmera ao vivo, foto e digitar.
'use strict';

// ---------- entrada 1: leitor do coletor (Zebra, Honeywell) — chega como teclado ----------
// O leitor "digita" o QR e manda Enter (ou Tab). Sem Enter, uma pausa curta encerra a leitura.
const wedge = $('#wedge');
let wT = 0, keyTs = [];
const algumaFolha = () => $('#tarde').hidden && (!$('#cfg').hidden || !$('#dig').hidden || !$('#rota').hidden);      // com o aviso da planilha por cima, o leitor volta para o coletor
function focusWedge() { if (MODO !== 'leitor' || algumaFolha()) return; if (document.activeElement !== wedge) try { wedge.focus({preventScroll: true}); } catch (_) {} }
function flushWedge() { clearTimeout(wT); const v = wedge.value; wedge.value = ''; const fast = keyTs.length >= 4 && (keyTs[keyTs.length - 1] - keyTs[0]) / (keyTs.length - 1) < 40; keyTs = []; if (v.trim().length >= 2) aoBipar(v, fast ? 'leitor-rapido' : 'leitor'); }
wedge.addEventListener('keydown', e => { keyTs.push(performance.now()); if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); flushWedge(); } });
wedge.addEventListener('input', () => { clearTimeout(wT); wT = setTimeout(flushWedge, 140); });
let kbuf = '', kT = 0, kts = [];
document.addEventListener('keydown', e => {                // foco fora do campo do leitor: as teclas do bip são juntadas aqui
  if (e.target === wedge || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const folha = algumaFolha();
  const fim = min => { const v = kbuf; kbuf = ''; kts = []; if (v.length >= min && !folha) aoBipar(v, v.length >= 4 ? 'leitor-rapido' : 'leitor'); };
  if (e.key === 'Enter' || e.key === 'Tab') { if (kbuf.length >= 2) e.preventDefault(); return fim(2); }      // o Enter do leitor nunca aperta um botão
  if (!e.key || e.key.length !== 1 || e.ctrlKey || e.metaKey) return;
  const n = performance.now();
  if (kts.length && n - kts[kts.length - 1] > 80) { kbuf = ''; kts = []; }
  kbuf += e.key; kts.push(n); clearTimeout(kT); kT = setTimeout(() => fim(4), 160);
});
document.addEventListener('pointerup', () => setTimeout(focusWedge, 30));
// se outro app ou aviso do aparelho tirar o foco da página, o leitor só volta a escrever aqui depois de um toque na tela
setInterval(() => { const precisa = MODO === 'leitor' && !document.hasFocus() && !algumaFolha(); $('#tap').hidden = !precisa; }, 1000);

// ---------- entrada 2: câmera ao vivo (quando o navegador deixa) ----------
const video = $('#video'), cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently: true});
let stream = null, det = null, raf = 0, lastTry = 0, decoding = false, camFail = false;
function carregarJsQR() { return window.jsQR ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = '../lib/jsQR.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function detectorPronto() {
  if (det || window.jsQR) return;
  if ('BarcodeDetector' in window) { try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('qr_code')) { det = new BarcodeDetector({formats: ['qr_code']}); return; } } catch (_) {} }
  await carregarJsQR();
}
async function decodificar(src, w, h, max = 720, inv = 'dontInvert') {
  if (det) { const r = await det.detect(src); return r.length ? r[0].rawValue : null; }
  const k = Math.min(1, max / Math.max(w, h)); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cx.drawImage(src, 0, 0, cv.width, cv.height); const d = cx.getImageData(0, 0, cv.width, cv.height);
  const q = window.jsQR(d.data, cv.width, cv.height, {inversionAttempts: inv}); return q ? q.data : null;
}
function imagemDe(f) {
  if (window.createImageBitmap) return createImageBitmap(f).then(b => ({src: b, w: b.width, h: b.height}));
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res({src: i, w: i.naturalWidth, h: i.naturalHeight}); i.onerror = rej; i.src = URL.createObjectURL(f); });
}
let abrindo = false;
async function camStart() {
  if (stream || camFail || abrindo) return;
  abrindo = true; let st;
  try { st = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}, audio: false}); }
  catch (e) { abrindo = false; camFail = true; stream = null; toast(e && e.name === 'NotAllowedError' ? 'A câmera ao vivo não foi liberada aqui. Use Foto: abre a câmera e lê o QR.' : 'Câmera ao vivo indisponível. Use Foto.'); MODO = 'foto'; ls.set('vol-modo', MODO); return render(); }
  abrindo = false;
  if (MODO !== 'camera' || document.hidden) { st.getTracks().forEach(t => t.stop()); return; }
  stream = st;
  video.srcObject = stream; try { await video.play(); } catch (_) {}
  try { await detectorPronto(); } catch (_) {}
  const tr = stream.getVideoTracks()[0], caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
  $('#torch').hidden = !caps.torch;
  $('#view').classList.toggle('cam', true);
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function camStop() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; $('#view').classList.remove('cam'); $('#torch').hidden = true; }
const lendo = () => (M.view === 'scan' || M.view === 'ok') && $('#rota').hidden && $('#tarde').hidden && !document.hidden;      // no resultado também: a próxima gaiola não espera
async function loop(t) {
  raf = requestAnimationFrame(loop);
  if (!stream || decoding || !lendo() || video.readyState < 2 || t - lastTry < 120) return;
  lastTry = t; decoding = true;
  try { const raw = await decodificar(video, video.videoWidth, video.videoHeight); if (raw) aoBipar(raw, 'camera'); } catch (_) {} finally { decoding = false; }
}
function camSync() { if (MODO === 'camera' && PODE_CAM && M.view === 'scan' && !document.hidden) camStart(); else if (MODO !== 'camera' || document.hidden) camStop(); }
$('#torch').onclick = async () => { const tr = stream && stream.getVideoTracks()[0]; if (!tr) return; const on = $('#torch').getAttribute('aria-pressed') !== 'true'; try { await tr.applyConstraints({advanced: [{torch: on}]}); $('#torch').setAttribute('aria-pressed', on); } catch (_) {} };
let wake = null;
async function manterTela() { try { if ('wakeLock' in navigator && !wake && !document.hidden) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (_) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) camStop(); else { render(); manterTela(); atualizar(); } agendar(); });   // voltou: o painel vê na hora
addEventListener('pointerdown', manterTela, {once: true});

// ---------- entrada 3: foto (abre a câmera do aparelho e lê o QR da foto) ----------
$('#foto').addEventListener('change', async () => {
  const f = $('#foto').files[0]; $('#foto').value = ''; if (!f) return;
  try { await detectorPronto(); const im = await imagemDe(f); let raw = await decodificar(im.src, im.w, im.h, 1280, 'attemptBoth'); if (!raw && !det) raw = await decodificar(im.src, im.w, im.h, 2400, 'attemptBoth');
    if (raw) aoBipar(raw, 'foto'); else erro('Não achei QR na foto. Chegue mais perto e tente de novo.'); }
  catch (_) { erro('Não consegui ler a foto. Tente de novo.'); }
});

// ---------- entrada 4: digitar ----------
function abrirDig() { $('#dig').hidden = false; const i = $('#digV'); i.value = ''; setTimeout(() => i.focus(), 60); }
function fecharDig() { $('#dig').hidden = true; focusWedge(); }
$('#dig').addEventListener('click', e => { if (e.target === $('#dig') || e.target.closest('[data-close]')) fecharDig(); });
$('#digOk').onclick = () => { const v = $('#digV').value; fecharDig(); aoBipar(v, 'digitado'); };
$('#digV').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#digOk').click(); } });
