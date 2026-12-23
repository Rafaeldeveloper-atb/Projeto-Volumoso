// Coletor · base: utilidades, ícones, ilustrações, preferências do aparelho, som e aviso rápido.
// Os arquivos do coletor são scripts comuns (sem módulos) e dividem os mesmos nomes, nesta ordem:
// base → rede → fila → fluxo → gaiola → lista → entradas → ajustes. Feito para Chrome 55 (coletores Zebra e Honeywell antigos).
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const UA = navigator.userAgent;
const IS_COLETOR = /zebra|honeywell|\b(TC2\d|TC5\d|TC7\d|TC8\d|MC2\d|MC3\d|MC9\d|EC3\d|EC5\d|ET4\d|ET5\d|WT6\d|CT3\d|CT4\d|CT6\d|EDA\d\d|CK6\d|CN80)\b/i.test(UA);
const PODE_CAM = !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const ls = {get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }};
const ICON = {
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 8v5M12 16.5v.5"/><path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z" stroke-width="2"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  gun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 6h14l3 4-3 2H9l-2 7H4l1-7H3z"/></svg>',
  kb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10"/></svg>',
  pic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 8"/></svg>'
};

// ---------- ilustrações: a etiqueta na gaiola, a placa real da rua e a placa da expedição ----------
function fakeQR(x, y, s, seed) {
  let h = '', r = seed;
  const n = 21, c = s / n;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const fp = (fx, fy) => `<rect x="${x + fx * c}" y="${y + fy * c}" width="${7 * c}" height="${7 * c}" fill="#17191E"/><rect x="${x + (fx + 1) * c}" y="${y + (fy + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${x + (fx + 2) * c}" y="${y + (fy + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#17191E"/>`;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const f = (i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12); if (!f && rnd() > .52) h += `<rect x="${x + i * c}" y="${y + j * c}" width="${c}" height="${c}" fill="#17191E"/>`; }
  return h + fp(0, 0) + fp(14, 0) + fp(0, 14);
}
const ART = {
  gaiola: () => `<svg viewBox="0 0 240 200" aria-hidden="true"><rect x="22" y="18" width="196" height="150" rx="8" fill="#DADFE8" stroke="#8C95A8" stroke-width="4"/>${[50, 78, 106, 134, 162, 190].map(x => `<path d="M${x} 20v146" stroke="#A5ADBE" stroke-width="3"/>`).join('')}<path d="M24 64h192M24 116h192" stroke="#A5ADBE" stroke-width="3"/><path d="M40 168h160l-6 10H46z" fill="#2B2F3A"/><circle cx="56" cy="186" r="9" fill="#17191E"/><circle cx="184" cy="186" r="9" fill="#17191E"/><g><rect x="64" y="56" width="112" height="88" rx="6" fill="#fff" stroke="#17191E" stroke-width="2"/>${fakeQR(74, 64, 58, 7)}<rect x="138" y="66" width="30" height="10" rx="2" fill="#17191E"/><rect x="138" y="82" width="22" height="6" rx="2" fill="#9AA0B4"/><rect x="138" y="94" width="26" height="6" rx="2" fill="#9AA0B4"/><rect x="74" y="128" width="92" height="8" rx="2" fill="#2D3277"/></g></svg>`,
  expedicao: () => `<svg viewBox="0 0 240 230" aria-hidden="true"><rect x="40" y="6" width="160" height="214" rx="12" fill="#fff"/><rect x="40" y="6" width="160" height="48" rx="12" fill="#2D3277"/><rect x="40" y="40" width="160" height="14" fill="#2D3277"/><rect x="40" y="54" width="160" height="6" fill="#FFE600"/><text x="120" y="39" fill="#fff" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="21" letter-spacing="2" text-anchor="middle">EXPEDIÇÃO</text>${fakeQR(66, 76, 108, 41)}<text x="120" y="206" fill="#2D3277" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" text-anchor="middle">G-EXPEDICAO</text></svg>`,
  rua: () => `<svg viewBox="0 0 240 230" aria-hidden="true"><rect x="40" y="6" width="160" height="214" rx="12" fill="#fff"/><rect x="40" y="6" width="160" height="48" rx="12" fill="#2D3277"/><rect x="40" y="40" width="160" height="14" fill="#2D3277"/><rect x="40" y="54" width="160" height="6" fill="#FFE600"/><text x="62" y="40" fill="#fff" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="18" letter-spacing="2">RUA</text><text x="168" y="44" fill="#fff" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="34" text-anchor="middle">?</text>${fakeQR(66, 76, 108, 23)}<text x="120" y="206" fill="#2D3277" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" text-anchor="middle">SR1-3-1-…</text></svg>`
};

// ---------- aparelho, preferências ----------
let DEV = ls.get('vol-dev', null); if (!DEV) { DEV = Math.random().toString(36).slice(2, 8).toUpperCase(); ls.set('vol-dev', DEV); }
let NOME = ls.get('vol-nome', (IS_COLETOR ? 'Coletor ' : 'Celular ') + DEV.slice(0, 4));
let NT = ls.get('vol-nome-t', 0);           // hora do nome: vale o mais recente, dado aqui ou no painel
const PREF = Object.assign({som: true, vib: true, lado: 'B'}, ls.get('vol-pref', {}));
let MODO = ls.get('vol-modo', IS_COLETOR ? 'leitor' : PODE_CAM ? 'camera' : 'foto');
if (MODO === 'camera' && !PODE_CAM) MODO = 'foto';
if (IS_COLETOR && MODO !== 'leitor' && !ls.get('vol-modo-escolhido', false)) MODO = 'leitor';

// ---------- som e vibração ----------
let AC = null;
const unlock = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (_) {} };
addEventListener('pointerdown', unlock, {passive: true}); addEventListener('keydown', unlock);
function beep(kind) {
  try { if (PREF.vib && navigator.vibrate && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) navigator.vibrate(kind === 'ok' ? 40 : kind === 'bad' ? [80, 60, 80] : 25); } catch (_) {}
  if (!PREF.som || !AC) return;
  try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = kind === 'bad' ? 'sawtooth' : 'square';
    o.frequency.setValueAtTime(kind === 'bad' ? 180 : kind === 'ok' ? 2400 : 1700, t); if (kind === 'ok') o.frequency.setValueAtTime(3000, t + .07);
    o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'bad' ? .3 : .14)); o.start(t); o.stop(t + .32); } catch (_) {}
}

// ---------- toque duplo ----------
// A tela responde na hora, e o segundo toque de um toque duplo cairia no botão novo que abriu no mesmo lugar (Desfazer, Outra
// vaga, Cancelar). Ele não conta quando vem logo em seguida, no mesmo ponto, e o botão do primeiro toque já não está mais ali.
// Nenhum outro toque espera.
const TOQUE = {ate: 0, x: 0, y: 0, b: null};
document.addEventListener('click', e => {
  if (!e.detail) return;                                  // pelo teclado ou pelo próprio código: não é toque
  const perto = Math.abs(e.clientX - TOQUE.x) < 36 && Math.abs(e.clientY - TOQUE.y) < 36;
  if (TOQUE.b && perto && e.timeStamp < TOQUE.ate && !TOQUE.b.contains(document.elementFromPoint(TOQUE.x, TOQUE.y))) {
    TOQUE.ate = e.timeStamp + 400; e.preventDefault(); e.stopPropagation(); return;
  }
  TOQUE.x = e.clientX; TOQUE.y = e.clientY; TOQUE.b = e.target.closest('button,input,label,.sheet'); TOQUE.ate = Infinity;
  requestAnimationFrame(() => setTimeout(() => { TOQUE.ate = performance.now() + 400; }));      // conta de quando a tela nova apareceu
}, true);

let tt = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); }
