// Galpão 4D do volumoso · NA RUA: quem está bipando. Uma pessoa só, parada em frente à rua, com a prancheta numa mão e o coletor na outra.
// Ela não anda de gaiola em gaiola: aparece ali, faz o gesto de cada bip no lugar e some quando o serviço acaba. Serve para o stage e para a
// saída. No fim do arquivo está a CENA de demonstração do stage.
'use strict';
V3.modulo('na-rua', V3 => {
  const {px, pz} = V3;
  /**
   * O lugar de quem bipa numa rua: em frente a ela, do lado da placa do chão, onde nenhuma gaiola que sai passa. r: um de V3.RUAS; no XPT,
   * {lado, n: 0}. Devolve {x, z, ry, alvo}; alvo é o ponto da placa para onde o coletor aponta.
   */
  V3.frenteDaRua = r => { const s = r.lado === 'B' ? -1 : 1, x = px(s < 0 ? 911.5 : 2077) - s * 1.38, z = (r.n ? r.zPlaca : pz(1351)) - 2.28; return {x, z, ry: s * 0.8, alvo: {x: x + s * 1.75, y: 0.13, z: z + 1.65}}; };
  /** Põe alguém da cena em frente à rua, já com a prancheta e o coletor. a.frente guarda o lugar. o: vulto: 0 para ainda não se ver. */
  V3.naRua = (c, r, o) => { const f = V3.frenteDaRua(r), a = c.entra(Object.assign({x: f.x, z: f.z, ry: f.ry, pose: 'saida'}, o)); a.frente = f; return a; };
  /** De onde a câmera vê a pessoa, a placa e o começo da rua. */
  V3.vistaDaRua = r => { const f = V3.frenteDaRua(r), s = r.lado === 'B' ? -1 : 1, l = V3.livre(), k = Math.min(1, (l.x1 - l.x0) / 560); return [[f.x + s * 4.4, 6.3, f.z + 9.2], [f.x - s * 1.9 * k * k, 1.9 + 1.3 * (1 - k), f.z + 0.3]]; };      // tela estreita: a pessoa vem para o meio
}, 74);

V3.modulo('cena-stage', V3 => {
  const T = V3.tempo, GA = V3.gaiolas, DE = /^([AB])([1-7])/.exec(new URLSearchParams(location.search).get('de') || '');      // no ensaio dá para escolher a rua: ?cena=stage&de=B3
  const fila = rua => { const l = []; for (let k = 0; k < 9; k++) { const p = T.plano.find(p => p.rua === rua && p.area === 'r' && p.k === k && p.g && !p.g.y && !p.presa); if (p) l.push(p); else if (l.length) break; } return l; };
  const ruas = () => V3.RUAS.filter(r => fila(r).length > 3);

  V3.novaCena('stage', {titulo: 'Simular stage', pronta: true, pode: () => ruas().length > 0, async roda(c, {quantas = 4, rua: qual, fica} = {}) {      // fica: no fim a pessoa continua ali, até fecharem
    const rua = qual || (DE && c.ensaio && ruas().find(r => r.lado === DE[1] && r.n === +DE[2])) || c.sorteia(ruas()), l = fila(rua).slice(0, quantas), a = V3.naRua(c, rua), f = a.frente;
    for (const p of l) { const g = p.g, rota = g.rota; c.prende(p); g.rota = ''; GA.desenhar(g); p.acende = () => { if (g.rota || GA.lista[g.i] !== g) return; g.rota = rota; GA.desenhar(g); }; c.depois(() => { p.acende(); delete p.acende; }); }      // até o bip, o sistema não sabe que gaiola é
    c.passo(`um colaborador em frente à rua ${rua.n} do Lado ${rua.lado}`);
    const [painel] = await c.junto([c.tela('painel', {sem: l, ver: {v: 'rua', side: rua.lado, r: rua.n}}), c.camera(...V3.vistaDaRua(rua), 1.3)]);
    for (const [i, p] of l.entries()) {
      await a.gesto('bipar', {alvo: f.alvo, anel: p.g, aoBip: () => { p.acende(); painel.stage(p); c.passo(`bip ${i + 1} de ${l.length} · ${V3.codigoDe(p)} · ${p.rota} entra na rua ${rua.n}`); }});
      a.mira({x: p.g.x, y: 1.6, z: p.g.z}, 0.25); await c.espera(c.acaso(0.35, 0.55)); a.mira(null, 0.25);
    }
    c.passo('stage da rua completo'); if (fica) await c.ficar(a); await c.espera(0.8);
  }});
}, 80);
