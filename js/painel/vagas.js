// Painel · as vagas da expedição (1 a 64, em quatro corredores: 1–15, 16–44, 45–54 e 55–64).
// Chegou: em qual vaga? Toca o corredor, abre a fileira de quadradinhos das vagas dele, toca a vaga e confirma. Se a rota
// já chegou numa vaga hoje, a janela abre com ela marcada: é só confirmar. Vaga que parece engano pede confirmação.
// Vagas: a planilha ao vivo das 64 vagas, com as rotas que chegaram em cada uma e as que ainda estão a caminho. O cartão da vaga com gaiola faltando
// leva ao mapa: a câmera vai até a gaiola que ainda está no stage, e ela pisca.
'use strict';
let CH = null, chBuf = '', chBufT = 0, chDesde = 0, vagCorr = -1;
const todasGaiolas = () => S.cages.concat(SEM);
const camPorId = id => todasGaiolas().find(c => c.id === id && c.st === 'cam');
const lerLocal = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } };
const gravarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* navegador sem armazenamento: só não lembra */ } };
/** O corredor da última chegada dada neste computador: a janela Chegou já abre nele. Vale só no dia em que foi usado. */
const lembrarCorredor = i => gravarLocal('vol-corredor-painel', {i, ini: S.ini});
const corredorLembrado = () => { const u = lerLocal('vol-corredor-painel', null); return u && u.ini === S.ini && CORREDORES[u.i] ? u.i : -1; };
function esquecerCorredor() { try { localStorage.removeItem('vol-corredor-painel'); } catch (_) { /* navegador sem armazenamento */ } }
/** vaga → as rotas que chegaram nela hoje */
function rotasPorVaga() {
  const m = new Map();
  for (const c of todasGaiolas()) if (c.st === 'ok' && c.vg) { if (!m.has(c.vg)) m.set(c.vg, new Set()); for (const r of c.r) m.get(c.vg).add(r); }
  return m;
}

// ---------- Chegou: em qual vaga? ----------
function abrirChegada(c, vaga = 0) {
  const sug = vaga || vagaSugerida(todasGaiolas(), c.r);
  CH = {id: c.id, r: c.r.slice(), corredor: sug ? corredorDa(sug) : corredorLembrado(), vaga: sug, sugerida: !vaga && !!sug};
  $('#cheg').hidden = false; chDesde = Date.now(); $('#chegB').classList.remove('quieto'); drawChegada();
  setTimeout(() => focarCh(CH && CH.vaga ? '[data-confirmar]' : CH && CH.corredor >= 0 ? '[data-vaga]' : '[data-corredor]'), 60);
}
function fecharChegada() { $('#cheg').hidden = true; CH = null; }
const focarCh = sel => { const b = $('#chegB ' + sel); if (b) b.focus(); };
function drawChegada() {
  const c = todasGaiolas().find(x => x.id === CH.id), pv = rotasPorVaga();
  const minha = v => [...(pv.get(v) || [])].some(r => CH.r.includes(r));
  const corr = CORREDORES.map((k, i) => {
    const aqui = [...pv.keys()].filter(v => v >= k.de && v <= k.ate && minha(v)).sort((a, b) => a - b);
    return `<button type="button" data-corredor="${i}" aria-pressed="${CH.corredor === i}"${aqui.length ? ' class="sua"' : ''}><b>${k.de} a ${k.ate}</b><small>${aqui.length ? esc(`${CH.r.filter(r => aqui.some(v => pv.get(v).has(r))).join('·')} na ${aqui.join(', ')}`) : `${k.ate - k.de + 1} vagas`}</small></button>`;
  }).join('');
  let quadros = '';
  if (CH.corredor >= 0) {
    const k = CORREDORES[CH.corredor], q = [];
    for (let v = k.de; v <= k.ate; v++) {
      const rs = [...(pv.get(v) || [])].sort(byCode), cls = [CH.vaga === v ? 'on' : '', minha(v) ? 'sua' : rs.length ? 'tem' : ''].filter(Boolean).join(' ');
      q.push(`<button type="button" data-vaga="${v}"${cls ? ` class="${cls}"` : ''} aria-pressed="${CH.vaga === v}" aria-label="Vaga ${v}${rs.length ? ', com ' + esc(rs.join(', ')) : ''}"><b>${v}</b>${rs.length ? `<small>${esc(rs.join('·'))}</small>` : ''}</button>`);
    }
    quadros = `<div class="vgs" role="group" aria-label="Vagas ${k.de} a ${k.ate}">${q.join('')}</div>`;
  }
  const aviso = CH.vaga ? avisoVaga(todasGaiolas(), CH.r, CH.vaga) : '', rot = c ? lbl(c) : CH.r.join(' · ');
  $('#chegB').innerHTML = `<div class="hd"><span class="plate">Chegou</span><span><b>${esc(rot)}</b>${c && c.g ? ` · ${esc(c.g)}` : ''}</span><button type="button" class="xb" data-close aria-label="Fechar">×</button></div>
    <p class="pq">${c && c.side ? `<small>Saiu ${esc(daOnde(c))} · ${ha(c.ts)}</small>` : ''}Em qual vaga?</p>
    <div class="corr" role="group" aria-label="Corredor">${corr}</div>${quadros}
    ${CH.sugerida ? `<p class="dica">${CHECK}A ${esc(CH.r.filter(r => (pv.get(CH.vaga) || new Set()).has(r)).join(' · ') || CH.r[0])} já chegou na vaga ${CH.vaga} hoje: é só confirmar.</p>` : ''}
    ${aviso ? `<p class="warn">${esc(aviso)}</p>` : ''}
    <button type="button" class="cta ${CH.vaga ? 'ok' : 'n'}" data-confirmar${CH.vaga ? '' : ' disabled'}>${CH.vaga ? `${aviso ? 'Confirmar mesmo assim' : 'Confirmar'} · vaga ${CH.vaga}` : 'Escolha o corredor e a vaga'}</button>`;
}
// Um bip de outro aparelho com a janela aberta: redesenha no lugar, e o foco fica onde estava.
function redesenharChegada() {
  if (!camPorId(CH.id)) { fecharChegada(); toast('Essa gaiola já foi dada como chegada em outro aparelho.'); return; }
  const f = document.activeElement, sel = f && f.closest && f.closest('#chegB')
    ? ['data-vaga', 'data-corredor', 'data-confirmar', 'data-close'].filter(a => f.hasAttribute(a)).map(a => f.getAttribute(a) ? `[${a}="${f.getAttribute(a)}"]` : `[${a}]`)[0] : '';
  $('#chegB').classList.add('quieto'); drawChegada(); if (sel) focarCh(sel);
}
function escolherVaga(v) { CH.vaga = v; CH.corredor = corredorDa(v); CH.sugerida = false; drawChegada(); focarCh('[data-confirmar]'); }
function confirmarChegada() {
  if (!CH || !CH.vaga) return;
  const c = camPorId(CH.id), vaga = CH.vaga;
  lembrarCorredor(corredorDa(vaga));
  fecharChegada();
  if (!c) { toast('Essa gaiola já chegou.', '', null, true); return; }
  chegadaAoVivo(c, vaga);
}
$('#cheg').addEventListener('click', e => {
  if (e.detail > 1) return;                                      // o 2º clique de um duplo clique (no Chegou ou no Confirmar) não age
  if (e.target === $('#cheg')) { if (Date.now() - chDesde > 400) fecharChegada(); return; }   // o 2º clique de um duplo clique não fecha a janela que acabou de abrir
  if (e.target.closest('[data-close]')) { fecharChegada(); return; }
  const k = e.target.closest('[data-corredor]');
  if (k) { CH.corredor = +k.dataset.corredor; if (CH.vaga && corredorDa(CH.vaga) !== CH.corredor) CH.vaga = 0; CH.sugerida = false; drawChegada(); focarCh(`[data-corredor="${CH.corredor}"]`); return; }
  const v = e.target.closest('[data-vaga]'); if (v) { escolherVaga(+v.dataset.vaga); return; }
  if (e.target.closest('[data-confirmar]')) confirmarChegada();
});
document.addEventListener('keydown', e => {            // no computador, dá para digitar o número da vaga (ex.: 3 e 4 → vaga 34)
  if (!/^\d$/.test(e.key) || !CH || $('#cheg').hidden) return;
  e.preventDefault(); clearTimeout(chBufT);
  chBuf = (chBuf + e.key).slice(-2); chBufT = setTimeout(() => { chBuf = ''; }, 1200);
  const v = +chBuf; if (v >= 1 && v <= 64) escolherVaga(v); else if (+e.key >= 1) escolherVaga(+e.key);
});

// ---------- Vagas: a planilha ao vivo ----------
/** Onde estão as gaiolas da rota que ainda não saíram: "Sombra da rua 3, Lado A"; em mais de um lugar, "Rua 3 e sombra da rua 3, Lado A". */
function ondeEstao(R) {
  const lados = new Map(); for (const c of R.arm) { const [onde, lado] = whereOf(c).split(' · '), l = lados.get(lado) || []; if (!l.includes(onde)) l.push(onde); lados.set(lado, l); }
  return [...lados].map(([lado, l]) => { const t = l.map((x, i) => (i && x !== 'XPT' ? x[0].toLowerCase() + x.slice(1) : x)); return `${t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0]}, ${lado.replace(' ', '\u00a0')}`; }).join(' / ');
}
/** Da janela para o mapa: a câmera vai até as gaiolas da rota que ainda estão no stage, na rua e na sombra, e elas piscam. O Voltar devolve à janela. */
function verAsQueFaltam(code) { const R = routes().get(code); if (!R || !R.N) return; fecharJanelas(); selId = 0; go({v: 'route', code, todas: true, volta: {v: 'home', abre: 'vagas'}}); }
function abrirVagas() { $('#vagas').hidden = false; $('#vagB').classList.remove('quieto'); drawVagas(); setTimeout(() => { const x = $('#vagas .xb'); if (x) x.focus(); }, 30); }
function drawVagas() {
  const cs = todasGaiolas(), chegaram = cs.filter(c => c.st === 'ok'), cam = cs.filter(c => c.st === 'cam'), porVaga = new Map();
  for (const c of chegaram) if (c.vg) { if (!porVaga.has(c.vg)) porVaga.set(c.vg, []); porVaga.get(c.vg).push(c); }
  const primeiroDe = r => cam.filter(c => c.r.includes(r)).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const RMp = routes();
  // A vaga de destino pisca em amarelo enquanto faltam gaiolas da rota (mais devagar quando falta pouco); com todas, fica verde.
  const cartao = (v, i) => {
    const g = porVaga.get(v);
    if (!g) return `<div class="vc livre" style="--d:${Math.min(i, 30) * 8}ms"><b>${v}</b><span>livre</span></div>`;
    const rs = new Map();
    for (const c of g) for (const r of c.r) { const x = rs.get(r) || {n: 0, t: 0}; x.n++; x.t = Math.max(x.t, c.tc || 0); rs.set(r, x); }
    let falta = 0, leva = '';                                    // leva: a primeira rota desta vaga com gaiola ainda no stage. Um toque no cartão a mostra no mapa
    const linhas = [...rs].sort((a, b) => byCode(a[0], b[0])).map(([r, x]) => {
      const R = RMp.get(r), p = R ? progressoDe(R) : {total: x.n, chegaram: x.n, faltam: 0}, pi = piscar(p.faltam), vindo = primeiroDe(r), feita = !p.faltam, noStage = R ? R.N : 0;
      falta = Math.max(falta, p.faltam); if (noStage && !leva) leva = r;
      const nota = feita ? gaiolasProntas(r, p.total, R ? R.vagas : [v])
        : p.faltam === 1 ? 'Falta 1 gaiola' : `Faltam ${p.faltam} gaiolas`;
      return `<div class="vr"${noStage ? ` data-rota="${esc(r)}"` : ''}><span class="vrc${pi.c}${feita ? ' ok' : ''}" style="${pi.s}">${feita ? CHECK : ''}${esc(r)}</span><span>${p.chegaram} de ${p.total} ${p.chegaram === 1 ? 'chegou' : 'chegaram'} · ${ha(x.t)}</span><p class="vn${feita ? ' ok' : ''}">${esc(nota)}</p>${noStage ? `<button type="button" class="ver" data-ver="${esc(r)}">${NO_MAPA}<span><b>Ver no mapa</b>${noStage < p.faltam ? `${noStage} no stage: ` : ''}${esc(ondeEstao(R))}</span></button>` : ''}${vindo.length ? `<button type="button" data-chegou="${vindo[0].id}" data-vaga="${v}">${vindo.length} a caminho · Chegou</button>` : ''}</div>`;
    }).join('');
    const pc = piscar(falta);
    return `<div class="vc${falta ? ' falta' + pc.c : ' feita'}"${leva ? ` data-cartao="${esc(leva)}"` : ''} style="--d:${Math.min(i, 30) * 8}ms;${pc.s}"><b>${v}</b>${linhas}</div>`;
  };
  const corrs = CORREDORES.map((k, i) => { let oc = 0; for (let v = k.de; v <= k.ate; v++) if (porVaga.has(v)) oc++; return {k, i, oc}; });
  if (vagCorr >= CORREDORES.length) vagCorr = -1;
  const semVaga = chegaram.filter(c => !c.vg).sort((a, b) => byCode(a.r[0], b.r[0]));
  const faltando = [...RMp.values()].filter(R => R.exp && progressoDe(R).faltam).length;
  let h = `<div class="shd"><span class="plate">Vagas</span><span class="sum">${chegaram.length} ${chegaram.length === 1 ? 'gaiola chegou' : 'gaiolas chegaram'} · ${porVaga.size} de 64 vagas ocupadas · ${cam.length} a caminho${faltando ? ` · <b class="sf">${faltando} ${faltando === 1 ? 'rota faltando gaiola' : 'rotas faltando gaiola'}</b>` : ''} · ao vivo · dia ${fmtDia(S.dia)}</span><button type="button" class="csv" data-planilha>${BAIXAR}<span>Baixar planilha</span></button><button type="button" class="xb" aria-label="Fechar">×</button></div>`;
  h += `<div class="tabs" role="group" aria-label="Corredor">${[{i: -1, t: 'Todos os corredores', n: porVaga.size}].concat(corrs.map(x => ({i: x.i, t: `Vagas ${x.k.de} a ${x.k.ate}`, n: x.oc}))).map(x => `<button type="button" data-corr="${x.i}" aria-pressed="${vagCorr === x.i}">${x.t}<small>${x.n} ${x.n === 1 ? 'ocupada' : 'ocupadas'}</small></button>`).join('')}</div>`;
  for (const x of corrs) {
    if (vagCorr >= 0 && vagCorr !== x.i) continue;
    const vs = []; for (let v = x.k.de; v <= x.k.ate; v++) vs.push(v);
    h += `<h3 class="grp">Vagas ${x.k.de} a ${x.k.ate} · ${x.oc} ${x.oc === 1 ? 'ocupada' : 'ocupadas'}</h3><div class="vgrid">${vs.map(cartao).join('')}</div>`;
  }
  if (semVaga.length && vagCorr < 0) h += `<h3 class="grp">Chegaram sem vaga informada · ${semVaga.length}</h3><div class="semv">${semVaga.map(c => `<span>${esc(lbl(c))} · ${ha(c.tc)}</span>`).join('')}</div>`;
  $('#vagB').innerHTML = h;
}
$('#vagas').addEventListener('click', e => {
  if (e.detail > 1) return;
  if (e.target === $('#vagas') || e.target.closest('.xb')) { $('#vagas').hidden = true; return; }
  if (e.target.closest('[data-planilha]')) { baixarPlanilha(); return; }
  const t = e.target.closest('[data-corr]'); if (t) { vagCorr = +t.dataset.corr; drawVagas(); const b = $(`#vagB [data-corr="${vagCorr}"]`); if (b) b.focus(); return; }
  const ch = e.target.closest('[data-chegou]'); if (ch) { if (e.detail > 1) return; const c = camPorId(+ch.dataset.chegou); if (c) abrirChegada(c, +ch.dataset.vaga); return; }
  const cv = e.target.closest('[data-cartao]'), l = cv && e.target.closest('.vr'), r = cv && (l ? l.dataset.rota : cv.dataset.cartao); if (r) verAsQueFaltam(r);      // com mais de uma rota na vaga, vale a da linha tocada
});
$('#bVag').onclick = abrirVagas;
