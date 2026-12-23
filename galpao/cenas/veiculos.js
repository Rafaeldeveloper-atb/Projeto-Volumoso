// Galpão 4D do volumoso · CENA: a chegada dos veículos. Um por vez, cada um de um tipo: entra pela ENTRADA DE VEÍCULOS, dobra à direita de
// quem dirige (a esquerda da imagem, como a seta pintada no chão) e segue direto para a expedição: some na passagem ao lado do portão.
'use strict';
V3.modulo('cena-veiculos', V3 => {
  const {px, pz, CASA} = V3, q = V3.PASSAGENS.veiculos, LONGE = CASA.Z0 - 26, tinta = V3.queSome(V3.mat('#ffffff', {vertexColors: true, roughness: 0.4}), CASA.Z0 - 14);
  // A origem de cada veículo é o meio do eixo de trás, no chão, com a frente para +z: é esse ponto que anda pelo caminho, e a curva sai certa.
  // Em unidades de 40 cm: larg e alt; tras e frente = quanto o corpo passa do eixo de trás para cada lado; entre = distância entre os eixos.
  const TIPOS = [
    {nome: 'caminhão', larg: 5.3, alt: 7, tras: 3.2, frente: 9.8, entre: 8, cor: '#eef0f3', vel: 5},
    {nome: 'carro', larg: 4.3, alt: 3.6, tras: 2, frente: 8.4, entre: 6.4, cor: '#3b5f9a', vel: 7},
    {nome: 'Fiorino', larg: 4.1, alt: 4.7, tras: 2.2, frente: 8.8, entre: 6.8, cor: '#f3f4f6', vel: 6.4},
  ];
  /** O corpo de um tipo, montado na primeira vez que ele aparece. Este é o bloco de marcação, do tamanho certo, usado no ensaio. */
  const corpo = t => t.malha || (t.malha = V3.avulsa(tinta, b => { const c = t.frente + t.tras, z = (t.frente - t.tras) / 2; b.cubo(t.cor, 0, t.alt / 2 + 0.5, z, t.larg, t.alt - 1, c, {b: 0.35}); for (const e of [0, t.entre]) for (const s of [-1, 1]) b.cil('#1a1c21', s * (t.larg / 2 - 0.35), 0.8, e, 0.8, 0.6, {eixo: 'x', seg: 24}); }));
  let vez = 0;
  V3.novaCena('veiculos', {titulo: 'Chegada de veículos', pronta: false, sempre: true, pausa: [5, 12], async roda(c) {
    const t = TIPOS[vez++ % TIPOS.length], v = c.traz(corpo(t)), o = {x: px(241), z: LONGE, ry: 0}; V3.caminhao.folga = true; V3.caminhao.g.visible = false;
    const passo = () => { v.position.set(o.x, 0, o.z); v.rotation.y = o.ry; v.castShadow = o.x - 3 > CASA.X0; V3.sombra(); }; passo();
    c.passo(`um ${t.nome} chega, dobra à direita e some na passagem`); await c.percorre(o, [[px(241), q.z], [q.x - t.frente - 6, q.z]], {vel: t.vel, raio: 6.5, acel: 3, gira: 1.6, passo});
  }});
}, 80);
