// Galpão 4D do volumoso · RÉPLICA: a tela de verdade do sistema ao lado do 3D, mostrando cada bip da cena. É a própria página do
// painel (ou do coletor) aberta num quadro, com um dia de exemplo no lugar da planilha: ver galpao/replica/. Dentro de uma cena:
//   const painel = await c.tela('painel', {sem: [as que ainda não foram bipadas], caminho: [as que estão indo], ver: {v: 'rua', side: 'B', r: 3}});
//   painel.stage(p)   painel.saida(p)   painel.chegada(p)   painel.ver({v: 'route', code: 'VS1'})   painel.ver({v: 'vagas', vaga: 45})
//   const coletor = await c.tela('coletor');   coletor.modo('saida')   coletor.bipar(V3.qrDaGaiola(p))   coletor.rota('VS1')
// p é uma gaiola do plano do turno (V3.tempo.plano). Cada uma tem o seu código, como as de verdade: V3.codigoDe(p) → 'G-2Z76X'.
'use strict';
V3.modulo('replica', V3 => {
  const TAM = {painel: [560, 760], coletor: [360, 640]}, ALF = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', EXPEDICAO = '{"id":3000000,"name":"G-EXPEDICAO"}'; let n = 0;
  /** O código e o texto do QR da gaiola número n (1 a 600): a mesma conta do script (servidor/Codigo.gs, gaiolaDoNumero). */
  V3.gaiolaDoNumero = n => { const b = (n * 120243 + 173809) % 262144, v = [b >> 15, (b >> 10) & 31, (b >> 5) & 31, b & 31]; return {id: 1000000 + b, name: 'G-' + v.map(x => ALF[x]).join('') + ALF[(v[0] + 3 * v[1] + 5 * v[2] + 7 * v[3] + 11) % 32]}; };
  V3.codigoDe = p => { p.qr = p.qr || V3.gaiolaDoNumero(n++ % 600 + 1); return p.qr.name; };
  V3.qrDaGaiola = p => { V3.codigoDe(p); return JSON.stringify(p.qr); }; V3.QR_EXPEDICAO = EXPEDICAO;

  /** Onde fica, na gaiola, o adesivo do QR dela: é para lá que o coletor aponta. */
  V3.pontoDoQr = g => ({x: g.x + 0.55, y: 2.5, z: g.z + 0.88});

  // o dia da réplica é o do galpão nesta hora: as que estão nas ruas, as que estão a caminho e as que já chegaram, cada uma na sua vaga
  const abertas = new Set(), T = V3.tempo, hora = t => Date.now() - (T.t - t) * 6e4, onde = p => (p.g ? 'arm' : T.saindo(p) ? 'cam' : p.fim <= T.t ? 'ok' : '');
  const publica = (p, st) => ({r: [p.rota], side: p.rua.lado, rua: p.rua.n, area: p.area, pos: p.k, g: V3.codigoDe(p), st, t: hora(p.ini), ts: st === 'arm' ? 0 : hora(p.fim), tc: st === 'ok' ? hora(p.fim) + 3e5 : 0, vg: st === 'ok' ? p.vaga : 0});
  function arrumar() {                                                 // computador: à direita, na altura toda; celular: embaixo
    const W = innerWidth, H = innerHeight, deitada = W >= H, soma = [...abertas].reduce((s, t) => s + TAM[t.nome][0] + 14, 0); let x = 0;
    if (!abertas.size) return V3.espaco(); const alto = Math.max(...[...abertas].map(t => TAM[t.nome][1])), k = deitada ? Math.min(1, (H - 40) / alto, W * 0.44 / soma) : Math.min(1, (W - 16) / soma, H * 0.6 / alto);
    for (const t of abertas) { const [w, h] = TAM[t.nome], s = t.quadro.style; s.width = w * k + 'px'; s.height = h * k + 'px'; s.right = (deitada ? 20 : (W - soma * k) / 2) + x + 'px'; s.bottom = (deitada ? (H - h * k) / 2 : 10) + 'px'; t.pagina.style.width = w + 'px'; t.pagina.style.height = h + 'px'; t.pagina.style.transform = `scale(${k})`; x += (w + 14) * k; }
    if (deitada) V3.espaco((soma * k + 20) / W, 0); else V3.espaco(0, (alto * k + 10) / H);
  }
  addEventListener('resize', arrumar);

  V3.replica = {
    abrir(nome, {sem = [], caminho = [], ver} = {}) {
      const desde = performance.now(), quadro = document.createElement('div'), pagina = document.createElement('iframe'), dentro = () => (pagina.contentWindow && pagina.contentWindow.REPLICA) || {}, faz = (f, ...a) => { const r = dentro(); if (r[f]) r[f](...a); };
      quadro.className = 'replica'; quadro.dataset.tela = nome; pagina.title = 'Réplica do sistema'; pagina.tabIndex = -1; pagina.src = 'replica/' + (nome === 'coletor' ? '?tela=coletor' : ''); quadro.append(pagina); document.body.append(quadro);
      const t = {nome, quadro, pagina, pronta: () => !!dentro().aberta && dentro().aberta(), falhou: () => !abertas.has(t) || !!dentro().falhou || performance.now() - desde > 12000,
        /** O dia começa como o galpão está agora, menos as gaiolas de `sem` e com as de `caminho` ainda indo. A primeira tela aberta decide; a segunda vê o mesmo dia. */
        comecar() { if (abertas.size === 1) faz('comecar', T.plano.filter(p => !sem.includes(p)).map(p => publica(p, caminho.includes(p) ? 'cam' : onde(p))).filter(g => g.st)); if (ver) faz('ver', ver); quadro.classList.add('on'); },
        stage(p) { faz('gravar', 'stage', {raw: p.rota, rua: [p.rua.lado, p.rua.n], gaiola: V3.codigoDe(p), lugar: {area: p.area, pos: p.k}}); },
        saida(p) { faz('gravar', 'saida', {gaiola: V3.codigoDe(p)}); }, chegada(p, vaga = p.vaga) { faz('gravar', 'chegada', {gaiola: V3.codigoDe(p), vaga}); },
        ver(v) { faz('ver', v); }, modo(m) { faz('modo', m); }, bipar(texto) { faz('bipar', texto); }, rota(texto) { faz('rota', texto); },
        fechar() { if (!abertas.delete(t)) return; quadro.remove(); if (!abertas.size) delete window.diaDeExemplo; arrumar(); }};
      abertas.add(t); arrumar(); const abriu = new Promise(ok => { const ver = () => { if (t.pronta() || t.falhou()) { V3.carregando.delete(abriu); ok(); } else setTimeout(ver, 60); }; setTimeout(ver, 60); }); V3.carregando.add(abriu); return t;
    },
  };
}, 71);
