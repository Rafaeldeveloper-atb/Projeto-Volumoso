// Painel · camadas do mapa: névoa com recortes, gaiolas acesas, pinos, caminho até a sombra e as áreas de toque.
'use strict';
let hoverZone = '', mapaDe = '', zpT0 = 0, zpDl = [];        // zpT0 e zpDl: quando as placas do início entraram e o atraso de cada uma (s)
const holeSVG = (b, rx = 6) => `<rect x="${b[0] * VB[0]}" y="${b[1] * VB[1]}" width="${(b[2] - b[0]) * VB[0]}" height="${(b[3] - b[1]) * VB[1]}" rx="${rx}" fill="#000"/>`;
const zoneRect = k => k === 'B' || k === 'A' ? G.zone[k] : k === 'xB' ? G.xzone.B : G.xzone.A;
function renderMap() {
  MAPA4D.mandar(); MAPA4D.mostrar(); if (MAPA4D.naTela()) return;                // com o mapa 4D, quem desenha é o galpão
  const vk = JSON.stringify([st.v, st.side, st.r, st.code]), mesmo = vk === mapaDe; mapaDe = vk;   // mesmo lugar: sem repetir as entradas
  const holes = [], hot = new Set(); let pins = '', hs = '', path = '', ficam = false;
  hs += `<button type="button" class="zone c" data-cons="big" style="${rect(G.big)}" aria-label="Área Big"></button><button type="button" class="zone c" data-cons="tint" style="${rect(G.tint)}" aria-label="Tintas e pneus"></button>`;
  for (const sd of ['B', 'A']) G[sd].forEach((g, i) => {        // sombra com mais gaiolas do que o desenho: "+N" embaixo dela
    const n = alemDoDesenho(sd, i + 1);
    if (n > 0 && (!(st.v === 'side' || st.v === 'falta') || !st.side || st.side === sd)) pins += `<span class="ovf" style="left:${pct(g.sarea[2])};top:${pct(g.sarea[3])}" title="Sombra acima do desenho">+${n}</span>`;
  });
  if (st.v === 'home') {
    if (hoverZone) holes.push(zoneRect(hoverZone));
    const conta = k => k.length === 1 ? sideStats(k).arm : xptInfo(k[1]).all.length;
    // Mesmo lugar (a consulta ao vivo): as placas ficam na página, com a animação delas no ponto em que está; mudam só os
    // números e os avisos por cima (sombra acima do desenho e gaiola fora do lugar).
    ficam = mesmo && !!ov.querySelector('.zp');
    if (ficam) { for (const b of ov.querySelectorAll('.zp [data-n]')) b.dataset.n = conta(b.dataset.k); }
    else {
      // As placas entram uma depois da outra (na abertura, enquanto a planta assenta) e depois piscam em amarelo, sem parar.
      zpT0 = performance.now(); zpDl = zpT0 - abertura < 1200 ? [.75, .87, 1.05, 1.15] : [.4, .48, .6, .66];
      const placa = (k, x, y, nome, i, alto = y) => `<div class="zp${k.length > 1 ? ' x' : ''}" style="left:${pct(x)};top:${pct(y)};--alto:${pct(alto)};animation-delay:${zpDl[i]}s;--hd:${(zpDl[i] + .85).toFixed(2)}s">`
        + `<span class="pw"><i></i><span class="plate">${nome}</span></span><small><b data-n="${conta(k)}" data-k="${k}" data-i="${i}">0</b> <span>gaiolas</span></small></div>`;
      ['B', 'A'].forEach((sd, i) => { const b0 = G[sd][0].block, b6 = G[sd][6].block;
        hs += `<button type="button" class="zone" data-zone="${sd}" style="${rect(G.zone[sd])}" aria-label="Abrir o ${SIDE[sd]}"></button>` + placa(sd, (b0[0] + b0[2]) / 2, (b0[1] + b6[3]) / 2, SIDE[sd], i, b0[1]); });
      ['B', 'A'].forEach((sd, i) => { const b = G.xpt[sd].block;
        hs += `<button type="button" class="zone" data-zone="x${sd}" style="${rect(G.xzone[sd])}" aria-label="Abrir o XPT do ${SIDE[sd]}"></button>` + placa('x' + sd, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, `XPT ${sd}`, i + 2); });
    }
  } else {
    if (st.v === 'side') holes.push(G.zone[st.side]);
    if (st.v === 'falta' && st.side) holes.push(G.zone[st.side], G.xzone[st.side]);
    for (const sd of ['B', 'A']) {
      G[sd].forEach((g, i) => {
        hs += `<button type="button" class="hs rua" data-side="${sd}" data-r="${i + 1}" style="${rect(union([g.head, g.block]))}" aria-label="Rua ${i + 1}, ${SIDE[sd]}"></button>`;
        if (g.sslots.length) hs += `<button type="button" class="hs rua" data-side="${sd}" data-r="${i + 1}" style="${rect(g.sarea)}" tabindex="-1" aria-hidden="true"></button>`;
      });
      const X = G.xpt[sd]; hs += `<button type="button" class="hs xp" data-side="${sd}" data-r="0" style="${rect(X.area)}" aria-label="XPT do ${SIDE[sd]}"></button>`;
    }
    if (st.v === 'xpt') { const X = xptInfo(st.side), XA = G.xpt[st.side];
      holes.push(pad(XA.area, .004));
      X.cells.forEach((cs, p) => { if (cs.length) hs += `<button type="button" class="hs cage" data-code="${esc(cs[0].r[0])}" style="${rect(XA.slots[p])}" aria-label="${esc(lbl(cs[0]))}"></button>`; });
    }
    if (st.v === 'rua') { const I = ruaInfo(st.side, st.r), g = I.g;
      holes.push(pad(union([g.head, g.block]), .004)); if (g.sslots.length) holes.push(pad(g.sarea, .004));
      I.cells.forEach((cs, k) => { if (cs.length) hs += `<button type="button" class="hs cage" data-code="${esc(cs[0].r[0])}" style="${rect(g.slots[k])}" aria-label="${esc(lbl(cs[0]))}"></button>`; });
      I.ilh.forEach((cs, k) => { if (cs.length) hs += `<button type="button" class="hs cage" data-code="${esc(cs[0].r[0])}" style="${rect(g.islots[k])}" aria-label="${esc(lbl(cs[0]))} na ilhota"></button>`; });
      I.som.forEach(c => { if (g.sslots[c.pos]) hs += `<button type="button" class="hs cage" data-code="${esc(c.r[0])}" style="${rect(g.sslots[c.pos])}" aria-label="${esc(lbl(c))} na sombra"></button>`; });
    }
    if (st.v === 'route' || st.v === 'som') {
      const R = routes().get(st.code), list = R.N ? viewList(R) : [];
      holes.push(pad(R.rua === 0 ? G.xpt[R.side].head : G[R.side][R.rua - 1].head, .004));
      for (const c of R.arm) { holes.push(pad(slotOf(c), .006)); hot.add(keyOf(c)); }
      const rows = new Map();
      for (const c of list) { const b = slotOf(c), k = st.v === 'som' && c.area === 's' ? 'som' : b[1].toFixed(3) + (c.area === 's' && !G[c.side][c.rua - 1].sslots[c.pos] ? 'o' : ''); if (!rows.has(k)) rows.set(k, []); rows.get(k).push([b, nOf(R, c)]); }
      let j = 0;
      for (const gr of rows.values()) { const x = gr.reduce((a, [b]) => a + (b[0] + b[2]) / 2, 0) / gr.length, y = Math.min(...gr.map(([b]) => b[1]));
        const nums = [...new Set(gr.map(v => v[1]))].sort((a, b) => a - b);
        const txt = R.N > 1 ? nums.join(' · ') + ' de ' + R.N : R.code;
        pins += `<span class="pin${st.v === 'som' ? ' s' : ''}" style="left:${pct(x)};top:${pct(y)};animation-delay:${.35 + j++ * .08}s"><b>${esc(txt)}</b></span>`; }
      if (st.v === 'som' && R.som.length && R.rua) {
        const from = R.inRua.length ? slotOf(R.inRua[0]) : G[R.side][R.rua - 1].head, to = union(R.som.map(slotOf));
        const a = [ctr(from)[0] * VB[0], from[1] * VB[1] + 4], b = [ctr(to)[0] * VB[0], to[1] * VB[1] + 4], my = Math.min(a[1], b[1]) - 34;
        path = `<path class="${mesmo ? '' : 'draw'}" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} C${a[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}"/>`;
      }
      list.forEach(c => { hs += `<button type="button" class="hs cage" data-code="${esc(R.code)}" data-id="${c.id}" style="${rect(slotOf(c))}" aria-label="${esc(lbl(c))}"></button>`; });
    }
  }
  // gaiola fora do lugar (stage confirmado num alerta): contorno laranja no início, no lado, na rua e na rota dela
  const fora = foraDoLugar();
  for (const c of S.cages) { const f = fora.get(c.id); if (!f) continue;
    const ve = st.v === 'home' || (st.v === 'side' && c.side === st.side) || (st.v === 'rua' && c.side === st.side && c.rua === st.r) || ((st.v === 'route' || st.v === 'som') && c.r.includes(st.code));
    if (ve) pins += `<span class="anel" style="${rect(pad(slotOf(c), .002))}" title="${esc(lbl(c) + ' fora do lugar: ' + f.texto)}"></span>`; }
  $('#holes').innerHTML = holes.map(b => holeSVG(b, st.v === 'home' || st.v === 'side' || st.v === 'falta' ? 12 : 6)).join('');
  $('#fog').classList.toggle('on', holes.length > 0); sombrearRuas();
  for (const [k, e] of SPR) e.classList.toggle('hot', hot.has(k));
  $('#path').innerHTML = path;
  const pp = $('#path path'); if (pp) pp.style.setProperty('--len', Math.ceil(pp.getTotalLength()) + 2);
  ov.classList.toggle('quieto', mesmo);
  if (ficam) { for (const e of ov.querySelectorAll('.ovf,.anel')) e.remove(); ov.insertAdjacentHTML('beforeend', pins); }
  else ov.innerHTML = hs + pins;
  contarPlacas(ficam);
}
// Números das placas: na entrada, sobem de 0 junto com a placa; depois, quando um bip muda a conta, rolam do número que
// está na tela até o novo, sem pular nem recomeçar.
const contas = new Map();                // placa → {de, para, t0, ms}
let contaPasso = 0, numeros = [];        // numeros: os números das placas que estão no mapa agora
const valorEm = (c, t) => { const k = c.ms ? Math.max(0, Math.min(1, (t - c.t0) / c.ms)) : 1; return c.de + (c.para - c.de) * (1 - Math.pow(1 - k, 3)); };
function mostrarNumero(b, v) {           // o número e a palavra juntos ("1 gaiola", "0 gaiolas"), também enquanto rola
  const n = String(Math.round(v)), w = n === '1' ? 'gaiola' : 'gaiolas', p = b.nextElementSibling;
  if (b.textContent !== n) b.textContent = n;
  if (p && p.textContent !== w) p.textContent = w;
}
function contarPlacas(ficam) {
  const ag = performance.now();
  numeros = [...ov.querySelectorAll('.zp [data-n]')];
  for (const b of numeros) {
    const k = b.dataset.k, n = +b.dataset.n, c = contas.get(k);
    if (RM) contas.set(k, {de: n, para: n, t0: 0, ms: 0});
    else if (!ficam || !c) contas.set(k, {de: 0, para: n, t0: zpT0 + zpDl[+b.dataset.i] * 1000, ms: 900});
    else if (c.para !== n) contas.set(k, ag < c.t0 ? {de: c.de, para: n, t0: c.t0, ms: c.ms} : {de: valorEm(c, ag), para: n, t0: ag, ms: Math.max(550, c.t0 + c.ms - ag)});
    mostrarNumero(b, valorEm(contas.get(k), ag));
  }
  if (numeros.length && !contaPasso) contaPasso = requestAnimationFrame(passoConta);
}
function passoConta(t) {
  contaPasso = 0; let falta = false;
  for (const b of numeros) {
    const c = contas.get(b.dataset.k); if (!c) continue;
    mostrarNumero(b, valorEm(c, t));
    if (t < c.t0 + c.ms) falta = true;
  }
  if (falta) contaPasso = requestAnimationFrame(passoConta);
}
ov.addEventListener('click', e => {
  const cz = e.target.closest('[data-cons]'); if (cz) { openCons(cz.dataset.cons); return; }
  const z = e.target.closest('.zone[data-zone]'); if (z) { hoverZone = ''; const k = z.dataset.zone; go(k.length === 1 ? {v: 'side', side: k} : {v: 'xpt', side: k.slice(1)}); return; }
  const c = e.target.closest('.hs.cage'); if (c) { if (st.v === 'route' && c.dataset.id) { selId = +c.dataset.id; renderPanel(); } else go({v: 'route', code: c.dataset.code}); return; }
  const x = e.target.closest('.hs.xp'); if (x) { abrirDoMapa({v: 'xpt', side: x.dataset.side}); return; }
  const r = e.target.closest('.hs.rua'); if (r) abrirDoMapa({v: 'rua', side: r.dataset.side, r: +r.dataset.r});
});
ov.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const z = e.target.closest('.zone[data-zone]'); if (z && hoverZone !== z.dataset.zone) { hoverZone = z.dataset.zone; $('#holes').innerHTML = holeSVG(zoneRect(hoverZone), 12); $('#fog').classList.add('on'); }
  const r = e.target.closest('.hs.rua,.hs.xp'); if (r && !(st.v === 'rua' && st.side === r.dataset.side && st.r === +r.dataset.r) && !(st.v === 'xpt' && r.dataset.r === '0' && st.side === r.dataset.side)) setLit(r.dataset.side, r.dataset.r);
});
ov.addEventListener('pointerout', e => {
  if (e.pointerType !== 'mouse') return; const to = e.relatedTarget;
  if (e.target.closest('.zone[data-zone]') && hoverZone && !(to && to.closest && to.closest('.zone[data-zone]'))) { hoverZone = ''; if (st.v === 'home') { $('#holes').innerHTML = ''; $('#fog').classList.remove('on'); } }
  if (e.target.closest('.hs.rua,.hs.xp') && !(to && to.closest && to.closest('.hs.rua,.hs.xp'))) setLit();
});
function countUp(root) {
  for (const b of root.querySelectorAll('[data-n]')) { const n = +b.dataset.n; if (RM || n < 2) { b.textContent = n; continue; }
    const delay = (parseFloat((b.closest('[style*="animation-delay"]') || {style: {}}).style.animationDelay) || 0) * 1000;
    const t0 = performance.now() + delay, D = 700;
    const f = t => { const k = Math.max(0, Math.min(1, (t - t0) / D)); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f); }
}
