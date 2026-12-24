// Painel · base: geometria da planta (planta/geo.js), ícones e funções pequenas usadas por todas as partes.
// Os arquivos de js/painel/ são carregados em ordem pelo index.html e dividem o mesmo escopo.
'use strict';
if (!window.GEO) { document.getElementById('boott').textContent = 'Falta a planta (planta/geo.js).'; throw new Error('sem planta'); }
// ================= planta: geometria (frações da imagem) e peças de gaiola do atlas =================
const G = window.GEO;
const SIDE = {B: 'Lado B', A: 'Lado A'};
const PAL = ['#2D3277', '#0F7F8C', '#7446C2', '#C2541A', '#21824C', '#B02F78', '#3D62D4', '#86670F'];
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byCode = new Intl.Collator('pt', {numeric: true}).compare;      // um comparador só, pronto: criar um a cada conta custava 17 ms com o mapa cheio
const union = bs => [Math.min(...bs.map(b => b[0])), Math.min(...bs.map(b => b[1])), Math.max(...bs.map(b => b[2])), Math.max(...bs.map(b => b[3]))];
const pad = (b, k) => [b[0] - k, b[1] - k * G.aspect, b[2] + k, b[3] + k * G.aspect];
const pct = v => (v * 100).toFixed(4) + '%';
const rect = b => `left:${pct(b[0])};top:${pct(b[1])};width:${pct(b[2] - b[0])};height:${pct(b[3] - b[1])}`;
const ctr = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const CAGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2.5" width="16" height="15.5" rx="1.5"/><path d="M8.5 2.5V18M12 2.5V18M15.5 2.5V18M4 8.5h16" stroke-width="1.3"/><circle cx="7.5" cy="20.6" r="1.6" fill="currentColor" stroke="none"/><circle cx="16.5" cy="20.6" r="1.6" fill="currentColor" stroke="none"/></svg>';
const QR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z"/><path d="M6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6zM14 14h2v2h-2zM18.5 14H21v2h-2.5zM14 18.5h3V21h-3zM19 18.5h2V21h-2z" fill="currentColor" stroke="none"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const CURVE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18c2-8 8-12 15-12"/><path d="m14.5 2.5 4.5 3.5-3.5 4.5"/></svg>';
const VAGAS_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M8.5 5v14M15.5 5v14"/><path d="M4.6 15.5h1.8M11.1 15.5h1.8M17.6 15.5h1.8" stroke-linecap="round" stroke-width="2.6"/></svg>';
const ICO_PC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M9 20h6M12 16v4" stroke-linecap="round"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" width="22" height="22"><path d="M12 5v14M5 12h14"/></svg>';
G.big[2] = Math.min(G.big[2], G.zone.B[0]); G.tint[2] = Math.min(G.tint[2], G.zone.B[0]);
// No Lado A a parede da doca encosta na sombra das ruas 1 e 2, e a planta saiu sem as vagas de sombra ali (nenhuma na rua 1,
// só a de baixo na rua 2). Completa com a coluna de sombra de uma rua cheia do mesmo lado, descida até a rua, com as mesmas
// peças de gaiola: assim a gaiola cai na sombra e o foco abre ali como nas outras ruas.
for (const sd of ['B', 'A']) {
  const ruas = G[sd], cheia = Math.max(...ruas.map(g => g.sslots.length)), mi = ruas.findIndex(g => g.sslots.length === cheia), mod = ruas[mi];
  const pecas = G.spr.filter(p => p[0] === sd && p[1] === mi + 1 && p[2] === 's');
  ruas.forEach((g, i) => {
    if (g.sslots.length === cheia) return;
    const dy = g.block[1] - mod.block[1];
    g.sslots = mod.sslots.map(b => [b[0], b[1] + dy, b[2], b[3] + dy]);
    G.spr = G.spr.filter(p => !(p[0] === sd && p[1] === i + 1 && p[2] === 's')).concat(pecas.map(p => [sd, i + 1, 's', p[3], p[4], p[5] + dy].concat(p.slice(6))));
  });
}
G.spr.sort((a, b) => (a[5] + a[7]) - (b[5] + b[7]));                // as peças copiadas entram na ordem do desenho (de cima para baixo)

// vagas do XPT na ordem de preenchimento (a partir da esteira): servem para contar as vagas livres
const XPOS = {};
for (const s of ['B', 'A']) { XPOS[s] = []; for (let row = 0; row < 4; row++) for (let i = 8; i >= 0; i--) if (G.xpt[s].slots[row * 10 + i]) XPOS[s].push(row * 10 + i); }
