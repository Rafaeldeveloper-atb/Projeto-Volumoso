// Galpão 3D do volumoso · TEMPO (a quarta dimensão): um turno inteiro, das 18:00 às 06:00. Cada gaiola tem a hora em que
// entra no stage e a hora em que sai para a vaga; a linha do tempo anda, para, acelera e pode ser puxada para qualquer
// hora. As ruas enchem da esteira para o corredor e esvaziam do corredor para a esteira; quem sai vai empurrado por uma
// pessoa. Também o caminhão da entrada e a luz do dia, da tarde e da madrugada. Dados de exemplo: nada fala com a planilha.
// Aberto pelo painel (?painel), não há turno de exemplo: as gaiolas vêm da planilha e a luz segue a hora de verdade.
'use strict';
V3.modulo('tempo', V3 => {
  const {RUAS, FILL_R, semente} = V3, GA = V3.gaiolas; if (!GA) return;
  const INI = 18 * 60, DUR = 720, r = semente(2024), plano = [];
  const LETRA = {B: ['VF', 'VG', 'VS', 'VU', 'VW', 'VD', 'VT'], A: ['VC', 'VJ', 'VK', 'VL', 'VM', 'VN', 'VP']};
  // ---------- o plano do turno ----------
  if (!V3.cfg.painel) RUAS.forEach((rua, n) => {
    rua.letra = LETRA[rua.lado][rua.n - 1];
    let t = 8 + r() * 62; const ent = {}, rotas = {};
    FILL_R.forEach((k, i) => { t += 7 + r() * 19; ent[k] = Math.min(t, 384 - (17 - i) * 0.4); rotas[k] = rua.letra + (i + 1); });
    let s = 376 + (n * 53 % 14) * 7.4 + r() * 12; for (let i = 0; i < 9; i++) for (const k of [i, i + 9]) { s += 6 + r() * 15; plano.push({rua, area: 'r', k, rota: rotas[k], ini: ent[k], fim: Math.min(s, 700 + r() * 14)}); }
    rua.u.sslots.forEach((v, k) => { if (r() < (rua.lado === 'B' ? 0.42 : 0.3)) return; const i0 = 150 + r() * 215; plano.push({rua, area: 's', k, rota: rua.letra + (1 + Math.floor(r() * 9)), ini: i0, fim: Math.max(i0 + 70, 372 + r() * 260)}); });
  });
  const vagas = new Map(); plano.forEach((p, i) => { if (!vagas.has(p.rota)) vagas.set(p.rota, 1 + (i * 37 + 11) % 64); p.vaga = vagas.get(p.rota); p.semente = i * 6151 + 29; p.nivel = 0.64 + ((i * 53) % 40) / 100; });
  { const p = plano.find(p => p.rua.letra === 'VL' && p.area === 'r' && p.k === 4); if (p) { p.rota = 'VS7'; p.fora = true; } }     // uma gaiola fora do lugar, como no painel
  plano.sort((a, b) => a.ini - b.ini);

  // ---------- gaiolas a caminho da expedição, cada uma com quem empurra (o caminho e o movimento ficam em cenas/saida.js) ----------
  const MAXA = V3.fraco ? 5 : 9, indo = [];
  function sair(p, dela) {                                             // dela: a pessoa de uma cena que vai levar; sem isso, alguém emprestado
    const g = p.g; if (!g) return; const quem = dela || (indo.length < MAXA && !V3.calmo ? V3.figurante({pose: 'parado', luva: true, vulto: 0}) : null), a = {g}; p.g = null; g.a = p;
    if (quem && V3.saida.levar(g, quem, {aoFim() { indo.splice(indo.indexOf(a), 1); T.mudou = true; }})) { g.indo = true; indo.push(a); return; }
    if (quem) quem.some = true; if (V3.aoSumir) V3.aoSumir(g); GA.apagar(g);      // pouco movimento ou gente demais andando: vai direto
  }

  // ---------- estado numa hora ----------
  const T = V3.tempo = {INI, DUR, t: 390, tocando: true, ritmo: 1, RITMOS: [1, 10, 40], plano, indo, mudou: true};   // 390 = 00:30, o galpão cheio como na planta
  const horaDeVerdade = () => { const d = new Date(V3.dia.agora()); return Math.min(DUR, (d.getHours() * 60 + d.getMinutes() - INI + 1440) % 1440); };      // de dia, fora do turno, fica a luz do amanhecer
  if (V3.cfg.hora !== null) T.t = ((V3.cfg.hora * 60 - INI) % 1440 + 1440) % 1440; else if (V3.cfg.painel) T.t = horaDeVerdade();
  const por = (p, cai) => { p.g = GA.nova(Object.assign({rota: p.rota, rua: p.rua, area: p.area, k: p.k, nivel: p.nivel, semente: p.semente, fora: p.fora, p}, GA.lugar(p.rua, p.area, p.k))); if (p.g && cai) GA.cair(p.g); };
  T.ir = (t, animado) => {
    const volta = t < T.t; T.t = Math.max(0, Math.min(DUR, t));
    if (!animado && indo.length) V3.saida.parar();
    for (const p of plano) {
      const deve = p.ini <= T.t && (T.t < p.fim || p.presa);
      if (deve && !p.g) por(p, animado && !volta); else if (!deve && p.g) { if (animado && !volta && T.t >= p.fim) sair(p); else { if (V3.aoSumir) V3.aoSumir(p.g); GA.apagar(p.g); p.g = null; } }
    }
    T.mudou = true;
  };
  T.hora = (t = T.t) => { const m = Math.floor(INI + t) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  T.conta = () => { let stage = 0, foi = 0; for (const p of plano) { if (p.g) stage++; else if (p.fim <= T.t) foi++; } return {stage, indo: indo.length, foi: Math.max(0, foi - indo.length)}; };
  T.stagear = () => {                                                  // "Simular stage": mais uma gaiola, na vaga que o sistema escolheria
    const l = RUAS.filter(u => GA.vagaLivre(u)); if (!l.length) return null; const rua = l[Math.floor(Math.random() * l.length)], [area, k] = GA.vagaLivre(rua), n = 19 + Math.floor(Math.random() * 60);
    const p = {rua, area, k, rota: rua.letra + n, ini: T.t, fim: Math.max(T.t + 90, 560 + Math.random() * 140), vaga: 1 + Math.floor(Math.random() * 64), semente: Math.floor(Math.random() * 1e6) + 7, nivel: 0.7 + Math.random() * 0.3}; plano.push(p); por(p, !V3.calmo); T.mudou = true; return p;
  };
  const parada = p => p.g && !p.g.y && !p.presa;
  T.despachar = q => {                                                 // "Simular saída": a gaiola escolhida ou uma qualquer
    const l = q ? (parada(q) ? [q] : []) : plano.filter(parada); if (!l.length || indo.length >= MAXA) return null; const p = l[Math.floor(Math.random() * l.length)]; p.fim = T.t; sair(p); T.mudou = true; return p;
  };
  T.levar = (p, quem) => { p.fim = T.t; p.presa = false; sair(p, quem); T.mudou = true; };      // empurrada pela pessoa de uma cena
  T.saindo = p => indo.some(a => a.g.a === p);                         // ainda a caminho do fim do corredor

  // ---------- luz conforme a hora: fim de tarde, noite, madrugada e o dia nascendo ----------
  const LUZ = [[0, '#3a2f55', '#ffe3bd', 0.8], [75, '#1c1a45', '#fff1dc', 0.77], [150, '#0e1132', '#fff9f0', 0.76], [560, '#0e1132', '#fff9f0', 0.76], [655, '#233a63', '#f6f6ff', 0.77], [720, '#4d7399', '#fff0da', 0.82]].map(l => [l[0], new THREE.Color(l[1]), new THREE.Color(l[2]), l[3]]);
  const luz = () => { let i = 0; while (i < LUZ.length - 2 && T.t > LUZ[i + 1][0]) i++; const a = LUZ[i], b = LUZ[i + 1], k = Math.max(0, Math.min(1, (T.t - a[0]) / (b[0] - a[0]))); V3.FUNDO.copy(a[1]).lerp(b[1], k); if (V3.fora) V3.fora.color.copy(V3.FUNDO); V3.sol.color.copy(a[2]).lerp(b[2], k); V3.sol.intensity = a[3] + (b[3] - a[3]) * k; };
  const CAMINHAO = [[14, 150], [318, 482], [598, 690]]; let kc = null;
  T.ir(T.t, false); luz();

  // ---------- quadro a quadro ----------
  let resto = 0, vista = 0;
  V3.animar((dt, tt, agora) => {
    if (V3.cfg.painel) { if (V3.cfg.hora === null && agora - vista > 5000) { vista = agora; const t = horaDeVerdade(); if (t !== T.t) { T.t = t; luz(); } } }
    else if (T.tocando && !V3.calmo) { const passo = dt * 0.2 * T.ritmo; resto += passo; if (resto > 0.12) { const n = T.t + resto; resto = 0; if (n >= DUR) { T.ir(0, false); } else T.ir(n, true); luz(); } } else if (T.mudou) luz();
    V3.ritmo = T.tocando ? (T.ritmo > 20 ? 2.4 : T.ritmo > 5 ? 1.7 : 1) : 1;
    if (V3.caminhao && !V3.caminhao.folga) { const tem = CAMINHAO.some(([a, b]) => T.t >= a && T.t < b) ? 1 : 0; if (kc === null || V3.calmo) kc = tem; kc += Math.sign(tem - kc) * Math.min(Math.abs(tem - kc), dt * 0.22 * (T.ritmo > 5 ? 2 : 1)); V3.caminhao.em(kc * kc * (3 - 2 * kc)); }
  });
}, 70);
