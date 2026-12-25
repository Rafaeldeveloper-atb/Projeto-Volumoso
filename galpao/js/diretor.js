// Galpão 4D do volumoso · DIRETOR: recebe cada bip de verdade e decide se ele anima, quem anima e com que limite. Quem conta gaiola e escolhe
// lugar é o painel: aqui só entra o movimento. Se nada disto rodar, o mapa continua certo.
//   Quando      só na rua que está aberta no painel (ou na rota aberta), no instante do bip. Nas outras, o mapa se atualiza sem animação; de vez
//               em quando, por sorteio, um desses bips aparece animado: 1 em cada 12, e nunca dois em menos de 3 minutos. No passeio e no modo
//               standby nenhuma rua está aberta: vale só o sorteio. Sem bip, nenhuma gaiola se mexe.
//   Quem bipa   uma pessoa por rua, parada em frente a ela, com a prancheta e o coletor. Aparece no bip e não some enquanto a rua está aberta.
//   Stage       ela faz o gesto do bip, e a gaiola que entrou acende.
//   Saída       ela bipa a gaiola e o QR atrás da prancheta. Aí outra pessoa aparece junto da gaiola e a leva do lugar dela até a expedição.
// A saída dada no próprio painel é igual. E como foi a pessoa que está olhando quem deu, a câmera mostra a gaiola, quem bipa e a boca da rua até ela ir embora.
// Muitos bips juntos: ela faz os primeiros gestos, e as outras gaiolas só acendem. Com V3.saida.maximo gaiolas andando, a que sai some do
// lugar na hora, e quem bipou só faz o gesto. Quem pede pouco movimento no aparelho vê a pessoa parada e as gaiolas já no lugar certo.
'use strict';
V3.modulo('diretor', V3 => {
  const GA = V3.gaiolas, SORTE = 1 / 12, FOLGA = 180000, FILA = 3, PACIENCIA = 2800, FECHADA = 12000, OCIOSA = 900000;      // em ms. FILA: quantos gestos a pessoa deve, no máximo; PACIENCIA: quanto a gaiola espera pelo gesto antes de sair assim mesmo; FECHADA e OCIOSA: quanto a pessoa fica sem bipar, com a rua fechada e aberta
  const postos = new Map(), esperando = []; let sorteado = -1e9, olhou = 0;      // postos: 'B3' → {c, a, rua, fila, bip, vista, sai}; esperando: as gaiolas bipadas na saída que ainda não têm quem leve
  const naTela = g => GA.lista[g.i] === g;

  // ===================== quando animar =====================
  /** Esta rua (e, com uma rota aberta, a rota desta gaiola) está aberta no painel, com o gestor olhando para ela? */
  const aberta = (rua, g) => !V3.noPasseio() && V3.rotulos.aberta(rua, g);
  function vale(g) { if (aberta(g.rua, g)) return true; const t = V3.agora(); if (t - sorteado < FOLGA || Math.random() >= SORTE) return false; sorteado = t; return true; }

  // ===================== quem bipa =====================
  /** Quem está em frente a esta rua ({lado, n}; no XPT, n é 0). Se não há ninguém, aparece agora. null: o galpão já está cheio de gente. */
  function posto(rua) {
    const k = rua.lado + rua.n, t = V3.agora(); let q = postos.get(k); if (q) { q.bip = t; q.sai = false; return q; }
    const c = V3.cenas.abrir('na-rua'); let a; try { a = V3.naRua(c, rua, {vulto: 0}); } catch (e) { c.limpar(); return null; }
    q = {c, a, rua, fila: [], bip: t, vista: t, sai: false}; postos.set(k, q); a.aparece(0.35);
    trabalhar(k, q).catch(e => { if (!e.parou) throw e; }).finally(() => { if (postos.get(k) === q) postos.delete(k); c.limpar(); }); return q;
  }
  async function trabalhar(k, q) {
    const {c, a, fila} = q, f = a.frente, chamou = () => fila.length > 0 || q.sai;
    while (fila.length || !q.sai) {
      const b = fila.shift();
      if (!b) { if (V3.calmo) await c.quando(chamou); else await a.gesto('espera', {rua: f.alvo, ate: chamou}); continue; }
      const g = b.g, onde = {get x() { return g.x; }, y: b.saiu ? 2 : 1.6, get z() { return g.z; }}; if (b.saiu) V3.fluidez.encenar(4.4); else V3.fluidez.agir(1.8);
      if (!b.saiu || !fila.length) await a.gesto('bipar', {alvo: f.alvo, anel: (naTela(g) || g.i < 0) && g}); else if (naTela(g)) GA.onda(g.x, g.z);      // com mais gente esperando, a saída vai direto para a prancheta
      if (b.saiu) await a.gesto('bipar-prancheta', {aoBip: () => levar(b)});
      if (chamou() || !naTela(g)) continue;                            // sem outro bip, acompanha com o olhar a gaiola que entrou, ou a que está indo embora
      a.mira(onde, 0.3); await c.espera(b.saiu ? 7 : 0.5, () => chamou() || !naTela(g) || Math.hypot(g.x - a.x, g.z - a.z) > 16); a.mira(null, 0.4);
    }
    postos.delete(k); await a.desaparece();
  }
  /** Outra pessoa aparece junto da gaiola e a leva. Sem caminho (XPT) ou sem ninguém para levar, ela some do lugar. */
  function levar(s) {
    const i = esperando.indexOf(s); if (i < 0) return; esperando.splice(i, 1); if (!naTela(s.g)) return;
    const quem = V3.saida.caminho(s.g) && V3.figurante({pose: 'leva', luva: true, vulto: 0}); if (quem && V3.saida.levar(s.g, quem)) return; if (quem) quem.some = true; GA.apagar(s.g);
  }
  // ===================== a câmera de uma saída dada no painel =====================
  const LIMITE = 20000; let vendo = null;                              // LIMITE: ninguém fica preso a uma saída que não anda; vendo: {l: [{g, z0: de onde saiu, x, z: onde estava há pouco}], vista, ate}
  /** l: as figuras que vão andando (js/dia.js, saiu). Outra saída dada no meio desta entra no mesmo enquadramento. */
  function acompanhar(l) {
    const antes = vendo && V3.vistas.atual() === vendo.vista ? vendo.l.filter(q => !foiEmbora(q)) : [], todas = antes.concat(l.map(g => ({g, z0: g.z, x: g.x, z: g.z}))), pontos = [];
    for (const {g} of todas) if (g.rua) { const f = V3.frenteDaRua(g.rua), s = g.rua.lado === 'B' ? -1 : 1; pontos.push([g.x, g.z], [f.x, f.z], [f.x + s * 2.6, f.z + 4.4]); }      // a gaiola, quem bipa e o pedaço do corredor por onde ela vai
    vendo = {l: todas, vista: pontos.length ? {tipo: 'pontos', pontos} : V3.vistas.atual(), ate: V3.agora() + LIMITE}; if (pontos.length) V3.vistas.ir(vendo.vista);
  }
  const foiEmbora = ({g, z0}) => !naTela(g) || (!g.rua && Math.abs(g.z - z0) > 7);      // já está longe, no corredor
  function seguir(agora) {
    if (!vendo) return; for (const q of vendo.l) if (Math.hypot(q.g.x - q.x, q.g.z - q.z) > 0.02) { q.x = q.g.x; q.z = q.g.z; vendo.ate = agora + LIMITE; }      // enquanto alguma anda, a câmera espera por ela
    const outra = V3.vistas.atual() !== vendo.vista; if (!outra && agora < vendo.ate && !vendo.l.every(foiEmbora)) return;
    vendo = null; V3.ponte.acabouSaida(!outra && !V3.naMao());        // pediram outra vista, ou arrastaram o mapa: a câmera é de quem pegou
  }

  const chamar = (g, b) => { const q = posto(g.rua); if (V3.calmo) return; if (q && q.fila.length < FILA) q.fila.push(b); else GA.onda(g.x, g.z); };

  V3.diretor = {
    acompanhar,
    /** Um bip de stage: g já está no lugar e já mostra a rota. */
    bipouStage(g) { if (vale(g)) chamar(g, {g}); },
    /** Um bip de saída: g já saiu das contas. true: a gaiola é daqui, que a apaga no fim; false: quem chamou apaga na hora. */
    bipouSaida(g) {
      const cheio = V3.saida.indo().length + esperando.length >= V3.saida.maximo; if ((cheio && !aberta(g.rua, g)) || !vale(g)) return false; if (V3.calmo) { posto(g.rua); return false; }
      if (cheio) { chamar(g, {g, saiu: true}); return false; }         // gaiolas demais andando: esta some do lugar, mas quem bipou aparece e faz o gesto
      const s = {g, saiu: true, ate: V3.agora() + PACIENCIA}; esperando.push(s); chamar(g, s); return true;
    },
    /** O bip foi desfeito: some o gesto que faltava e a gaiola que estava saindo. */
    desfez(id) {
      for (const q of postos.values()) for (let i = q.fila.length - 1; i >= 0; i--) if (q.fila[i].g.id === id) q.fila.splice(i, 1);
      const i = esperando.findIndex(s => s.g.id === id); if (i >= 0) GA.apagar(esperando.splice(i, 1)[0].g); V3.saida.parar(id);
    },
    /** Aba escondida ou janela cheia por cima: nenhuma gaiola fica no meio do caminho. novoDia: quem estava bipando também vai embora. */
    limpar(novoDia) { for (const q of postos.values()) { q.fila.length = 0; if (novoDia) q.sai = true; } for (const s of esperando.splice(0)) GA.apagar(s.g); V3.saida.parar(); },
    andando: () => V3.saida.indo().length + esperando.length,          // quantas gaiolas estão em movimento
    indo: () => V3.saida.indo(),                                       // [{x, z, lado}] de cada uma
    naRua: () => [...postos.keys()].sort(),                            // onde há alguém bipando: ['B3', 'A0'] (0: o XPT)
  };
  V3.animar((dt, t, agora) => {
    if (esperando.length && agora > esperando[0].ate) levar(esperando[0]);      // a pessoa está ocupada com outro bip: a gaiola não fica esperando
    if (agora - olhou < 500) return; olhou = agora; seguir(agora);
    for (const q of postos.values()) { if (V3.rotulos.aberta(q.rua)) q.vista = agora; if (agora - Math.max(q.bip, q.vista) > FECHADA || agora - q.bip > OCIOSA) q.sai = true; }      // o gestor saiu dali, ou ninguém bipa há muito tempo: a pessoa vai embora
  });
}, 74);
