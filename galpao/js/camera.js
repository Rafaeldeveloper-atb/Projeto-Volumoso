// Galpão 4D do volumoso · VISTAS: de onde se vê o galpão. É por aqui que o painel pede a câmera:
//   await V3.vistas.ir({tipo: 'rua', lado: 'B', rua: 3})      true quando a câmera chegou, false se foi interrompida; {ja: true}: sem voo
// Vistas: {tipo: 'geral' | 'planta' | 'dentro' | 'passeio'} | {tipo: 'lado' | 'xpt', lado: 'A'} | {tipo: 'rua', lado: 'B', rua: 3} | {tipo: 'pontos', pontos: [[x, z], …]}
'use strict';
V3.modulo('vistas', V3 => {
  const {G, RUAS} = V3; let atual = {tipo: 'geral'}, voo = null;
  const fim = ok => { if (voo) { const v = voo; voo = null; v.ok(ok); } };
  /** O retângulo do chão que a vista mostra: [x0, z0, x1, z1]. */
  function area(v) {
    if (v.tipo === 'rua') return RUAS.find(r => r.lado === v.lado && r.n === v.rua).area;
    const l = v.tipo === 'xpt' ? G.xpt[v.lado].slots.filter(Boolean).map(V3.chaoDaVaga).map(c => [c.x, c.z]) : v.pontos, x = l.map(p => p[0]), z = l.map(p => p[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
  }
  V3.vistas = {
    ir(v, {ja} = {}) {
      fim(false); atual = v; const seg = ja ? 0.001 : 1.6, inteira = {geral: 'geral', planta: 'planta', dentro: 'dentro', passeio: 'passeio', lado: v.lado}[v.tipo];
      if (inteira) V3.irPara(inteira, seg * 1000); else { const [x0, z0, x1, z1] = area(v), x = (x0 + x1) / 2, z = (z0 + z1) / 2, k = Math.max(1, (x1 - x0) / 26, (z1 - z0) / 9); V3.irPara({p: [x + (x < V3.px(1496.5) ? -4 : 4), 15 * k, z + 19 * k], a: [x, 0.8, z]}, seg * 1000); }
      return new Promise(ok => { voo = {ok, ate: V3.agora() + seg * 1000}; });
    },
    aproximar(passo) { const a = V3.ctl.target, p = V3.cam.position.clone().sub(a).multiplyScalar(passo > 0 ? 1 / 1.4 : 1.4).add(a); V3.filmar(p.toArray(), a.toArray(), 0.35, V3.lente); },
    abertura() { return V3.cenas.tocar('abertura') || V3.vistas.ir({tipo: 'geral'}, {ja: true}); },
    parar() { V3.pararVoo(); fim(false); },
    atual: () => atual,
  };
  V3.animar((dt, t, agora) => { if (voo && agora >= voo.ate) fim(true); });
}, 74);
