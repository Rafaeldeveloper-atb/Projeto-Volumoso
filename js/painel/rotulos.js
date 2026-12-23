// Painel · as rotas escritas em cima do mapa.
//   O mapa abre limpo: só a gaiola que acabou de entrar mostra a rota, por uns segundos.
//   "Ver rotas no mapa", ao lado da busca: no início, as letras de cada rua; num lado, numa rua ou no XPT, a rota de cada gaiola. O mesmo botão
//   vira "Esconder rotas".
//   "Ver no mapa", no Ver tudo e na Expedição: só as gaiolas que faltam expedir, dos dois lados, piscando. A que sai some na hora.
// No mapa 4D quem escreve é o galpão (o mapa4d.js diz a ele o quê). Aqui ficam os botões, a faixa com quantas faltam e, na planta, os rótulos.
'use strict';
let verRotas = false;                          // começa sempre escondido; ligado, vale em qualquer lugar do mapa, até tocar de novo
const NOVA = 6000, novas = new Map();          // gaiola que acabou de entrar → até quando a rota dela aparece
const NO_MAPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.2s7-6.1 7-11.6A7 7 0 0 0 5 9.6c0 5.5 7 11.6 7 11.6z"/><circle cx="12" cy="9.6" r="2.5"/></svg>';
const OLHO = $('#bRotas svg').outerHTML;
const estreita = () => innerWidth < 900, noStage = () => S.cages.filter(c => c.st === 'arm');
/** Quantas gaiolas da sombra de uma rua não cabem no desenho: no mapa elas são o "+N". */
const alemDoDesenho = (sd, r) => ruaInfo(sd, r).som.filter(c => !G[sd][r - 1].sslots[c.pos]).length;

// ================= os botões e a faixa =================
/** "Ver no mapa": o mapa inteiro só com o que falta expedir. de: a janela de onde veio, para o Voltar ('tudo' ou 'exped'). */
function verNoMapa(de) { $('#tudo').hidden = $('#exped').hidden = true; go({v: 'falta', side: '', de, ja: true}); }
/** Voltar: do lado para o mapa inteiro, e dele para a janela de onde veio. */
function voltarDaFalta() {
  if (st.side) { go({v: 'falta', side: '', de: st.de}); return; }
  const de = st.de; go({v: 'home'}); if (de === 'exped') abrirExped(); else if (de === 'tudo') openTudo();
}
function renderRotulos() {
  const falta = st.v === 'falta', b = $('#bRotas'); b.hidden = falta; b.setAttribute('aria-pressed', verRotas);
  $('#falta').hidden = !falta; document.body.classList.toggle('faltando', falta);
  if (falta) {
    const l = noStage(), n = l.length, p = piscar(n);
    $('#faltaT').innerHTML = n ? `${n === 1 ? 'Falta' : 'Faltam'} <b class="${p.c.trim()}" style="${p.s}">${n}</b> ${n === 1 ? 'gaiola' : 'gaiolas'} para expedir` : S.cages.length ? `${CHECK}Todas as gaiolas foram expedidas` : 'Nenhuma gaiola no stage ainda';
    for (const e of $$('#falta [data-lado]')) { e.setAttribute('aria-pressed', e.dataset.lado === st.side); e.querySelector('b').textContent = l.filter(c => c.side === e.dataset.lado).length; }
  }
  rotular();
}
/** Liga e desliga as rotas no mapa. Na tela estreita, num lado, o painel de baixo dá lugar ao mapa. */
function trocarRotas() { verRotas = !verRotas; render(); if (st.v === 'side' && estreita()) requestAnimationFrame(camera); }
$('#bRotas').addEventListener('click', e => { e.preventDefault(); trocarRotas(); });
$('#falta').addEventListener('click', e => {
  const b = e.target.closest('[data-lado]'); if (b) { go({v: 'falta', side: b.dataset.lado === st.side ? '' : b.dataset.lado, de: st.de}); return; }
  if (e.target.closest('.xb')) go({v: 'home'});
});

// ================= na planta: as mesmas faixas do mapa 4D =================
let rotDe = '', rotSai = 0; const rot = $('#rot'), SOBE = {r: -1.5, i: 1.3}, DO_XPT = [0, 0, -1.3, 1.3];      // a ilhota fica quase colada na fileira de cima: as duas faixas se afastam um pouco
/** Uma gaiola acabou de entrar: a rota dela aparece por uns segundos. */
function mostrarNova(id) { novas.set(id, performance.now() + NOVA); setTimeout(rotular, NOVA + 60); }
const ehNova = c => novas.get(c.id) > performance.now(), mostraNova = c => ehNova(c) && (st.v === 'home' || (st.v === 'side' && c.side === st.side) || ((st.v === 'rua' || st.v === 'xpt') && c.side === st.side && c.rua === (st.r || 0)));
/** As letras que estão numa rua (0: o XPT): [letra, só tem gaiola fora do lugar]. */
function letrasDa(sd, r, fora) {
  const m = new Map(); for (const c of noStage()) if (c.side === sd && c.rua === r) for (const x of c.r.map(familia)) m.set(x, (m.has(x) ? m.get(x) : true) && fora.has(c.id));
  return [...m].sort((a, b) => a[1] - b[1] || byCode(a[0], b[0]));
}
/** No início: uma faixa por rua, com o número e as letras que estão nela. */
function listaDoLado(sd, fora) {
  const b0 = G[sd][0].block, b6 = G[sd][6].block, linha = (n, r, i) => { const l = letrasDa(sd, r, fora); return `<b class="gl${l.length ? '' : ' z'}${ruaParada(sd, r) ? ' pf' : ''}" data-lado="${sd}" data-r="${r}" style="--i:${i}"><em>${n}</em>${l.length ? l.map(([x, f]) => `<span${f ? ' class="f"' : ''}>${esc(x)}</span>`).join('') : '<span>–</span>'}</b>`; };
  return `<div class="lst" style="left:${pct((b0[0] + b0[2]) / 2)};top:${pct(b0[1])};height:${pct(b6[3] - b0[1])}">${G[sd].map((_, i) => linha(i + 1, i + 1, i)).join('')}</div>`;
}
/** Uma faixa por fileira: as gaiolas vizinhas dividem a mesma, cada uma com a rota dela. */
function faixasDasGaiolas(l, fora) {
  const filas = new Map(); for (const c of l) { const b = slotOf(c), k = [c.side, c.rua, c.area, Math.round(b[1] * 300)].join(); if (!filas.has(k)) filas.set(k, []); filas.get(k).push([(b[0] + b[2]) / 2, b, c]); }
  let h = ''; for (const f of filas.values()) {
    f.sort((a, b) => a[0] - b[0]); f.forEach(([x, b, c], i) => {
      const t = lbl(c), dy = c.rua ? (c.area === 'r' && c.pos > 8 ? 0 : SOBE[c.area] || 0) : DO_XPT[c.pos / 10 | 0], perto = v => v && Math.abs(v[0] - x) < PASSO_DA_GAIOLA * 1.4;
      h += `<button type="button" tabindex="-1" class="gr${perto(f[i - 1]) ? '' : ' p'}${perto(f[i + 1]) ? '' : ' u'}${fora.has(c.id) ? ' fo' : ehNova(c) ? ' nv' : ''}" data-id="${c.id}" style="left:${pct(x)};top:calc(${pct(b[1] + (b[3] - b[1]) * .56)} + ${dy}px/var(--u));--k:${Math.min(1, 3.35 / t.length).toFixed(2)}">${esc(t)}</button>`;
    });
  } return h;
}
/** Na tela pequena não cabe um rótulo por gaiola: cada rua mostra as letras e quantas são. */
function umPorRua(l) {
  const ruas = new Map(); for (const c of l) { const k = c.side + c.rua; if (!ruas.has(k)) ruas.set(k, []); ruas.get(k).push(c); }
  return [...ruas].map(([k, cs]) => { const n = new Map(); for (const c of cs) for (const f of new Set(c.r.map(familia))) n.set(f, (n.get(f) || 0) + 1); const fs = [...n].sort((a, b) => b[1] - a[1] || byCode(a[0], b[0])).map(x => x[0]), b = +k[1] ? G[k[0]][k[1] - 1].block : G.xpt[k[0]].block;
    return `<b class="gj" style="left:${pct((b[0] + b[2]) / 2)};top:${pct((b[1] + b[3]) / 2)}">${esc(fs.slice(0, 2).join(', '))}${fs.length > 2 ? '…' : ''} ×${cs.length}</b>`; }).join('');
}
function rotular() {
  for (const [id, ate] of novas) if (ate <= performance.now()) novas.delete(id);
  const plana = !MAPA4D.naTela(), falta = st.v === 'falta', lista = plana && verRotas && st.v === 'home', todos = falta || (verRotas && /^(side|rua|xpt)$/.test(st.v)), daqui = c => !st.side || (c.side === st.side && (falta || (st.v === 'side' ? c.rua > 0 : c.rua === (st.r || 0))));
  const l = plana ? noStage().filter(c => (todos ? daqui(c) : mostraNova(c)) && !(c.area === 's' && !G[c.side][c.rua - 1].sslots[c.pos])) : [], fora = plana && !falta && (l.length || lista) ? foraDoLugar() : new Map();
  document.body.classList.toggle('lista', lista); rot.classList.toggle('falta', falta); const [luz, gs] = rot.children, hl = falta ? l.map(c => `<i style="${rect(slotOf(c))}"></i>`).join('') : '', hg = faixasDasGaiolas(l, fora) + (todos ? umPorRua(l) : '') + (lista ? listaDoLado('B', fora) + listaDoLado('A', fora) : '');
  if (rotDe === hl + hg) return; const vazio = !(hl + hg), por = () => { rotSai = 0; rot.classList.remove('sai'); luz.innerHTML = hl; gs.innerHTML = hg; }; clearTimeout(rotSai); rot.classList.toggle('quieto', !!rotDe && !vazio); rotDe = hl + hg;      // quieto: um bip muda uma faixa e as outras não entram de novo
  if (vazio && !RM) { rot.classList.add('sai'); rotSai = setTimeout(por, 190); } else por();
}
rot.addEventListener('click', e => { const g = e.target.closest('.gl'); if (g) { go({v: 'rua', side: g.dataset.lado, r: +g.dataset.r}); return; } const b = e.target.closest('.gr'), c = b && S.cages.find(c => c.id === +b.dataset.id); if (c) { selId = c.id; abrirDoMapa({v: 'route', code: c.r[0]}); } });
