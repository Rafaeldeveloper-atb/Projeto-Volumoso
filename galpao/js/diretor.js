// Galpão 4D do volumoso · DIRETOR: recebe cada bip de verdade e decide quem anima, em que ordem e com que limite. Quem conta gaiola e escolhe
// lugar é o painel: aqui só entra o movimento. Se nada disto rodar, o mapa continua certo.
//   Quem bipa   uma pessoa por rua, parada em frente a ela, com a prancheta e o coletor. Está onde o dia diz (V3.dia.postos): aparece no
//               primeiro bip, fica enquanto o aparelho trabalha ali e só some quando ele muda de rua, desconecta ou o dia acaba.
//   Stage       ela faz o gesto do bip, e a gaiola que entrou acende.
//   Saída       ela bipa o QR atrás da prancheta. Aí outra pessoa aparece junto da gaiola e a leva do lugar dela até a expedição.
// Muitos bips juntos: ela faz os primeiros gestos, e as outras gaiolas só acendem. Com V3.saida.maximo gaiolas andando, a que sai some do
// lugar na hora. Quem pede pouco movimento no aparelho vê as pessoas paradas e as gaiolas já no lugar certo.
'use strict';
V3.modulo('diretor', V3 => {
  const GA = V3.gaiolas, FILA = 3, PACIENCIA = 1300;                   // FILA: quantos gestos uma pessoa deve, no máximo; PACIENCIA: quanto a gaiola espera pelo gesto antes de sair assim mesmo (ms)
  const postos = new Map(), esperando = [];                            // postos: 'B3' → {c, a, fila, sai}; esperando: as gaiolas bipadas na saída que ainda não têm quem leve
  const naTela = g => GA.lista[g.i] === g;

  /** Quem está em frente a esta rua ({lado, n}; no XPT, n é 0). Se não há ninguém, aparece agora. null: o galpão já está cheio de gente. */
  function posto(rua) {
    const k = rua.lado + rua.n; let q = postos.get(k); if (q) { q.sai = false; return q; }
    const c = V3.cenas.abrir('na-rua'); let a; try { a = V3.naRua(c, rua, {vulto: 0}); } catch (e) { c.limpar(); return null; }
    q = {c, a, fila: [], sai: false}; postos.set(k, q); a.aparece(0.35);
    trabalhar(k, q).catch(e => { if (!e.parou) throw e; }).finally(() => { if (postos.get(k) === q) postos.delete(k); c.limpar(); }); return q;
  }
  async function trabalhar(k, q) {
    const {c, a, fila} = q, f = a.frente, chamou = () => fila.length > 0 || q.sai;
    while (fila.length || !q.sai) {
      const b = fila.shift();
      if (!b) { if (V3.calmo) await c.quando(chamou); else await a.gesto('espera', {rua: f.alvo, ry: f.ry, ate: chamou}); continue; }
      const g = b.g, onde = {get x() { return g.x; }, y: b.saiu ? 2 : 1.6, get z() { return g.z; }};
      if (b.saiu) await a.gesto('bipar-prancheta', {aoBip: () => levar(b)}); else await a.gesto('bipar', {alvo: f.alvo, anel: naTela(g) && g});
      if (chamou() || !naTela(g)) continue;                            // sem outro bip, acompanha com o olhar a gaiola que entrou, ou a que está indo embora
      a.mira(onde, 0.3); await c.espera(b.saiu ? 7 : 0.5, () => chamou() || !naTela(g) || Math.hypot(g.x - a.x, g.z - a.z) > 16); a.mira(null, 0.4);
    }
    postos.delete(k); await a.desaparece();
  }
  /** Outra pessoa aparece junto da gaiola e a leva. Sem ninguém para levar, ela some do lugar. */
  function levar(s) {
    const i = esperando.indexOf(s); if (i < 0) return; esperando.splice(i, 1); if (!naTela(s.g)) return;
    const quem = V3.figurante({pose: 'leva', luva: true, vulto: 0}); if (quem && V3.saida.levar(s.g, quem)) return; if (quem) quem.some = true; GA.apagar(s.g);
  }
  const chamar = (g, b) => { const q = posto(g.rua); if (q && q.fila.length < FILA) q.fila.push(b); else if (!b.saiu) GA.onda(g.x, g.z); };

  V3.diretor = {
    /** Um bip de stage: g já está no lugar e já mostra a rota. */
    bipouStage(g) { if (!V3.calmo) chamar(g, {g}); },
    /** Um bip de saída: g já saiu das contas. true: a gaiola é daqui, que a apaga no fim; false: quem chamou apaga na hora. */
    bipouSaida(g) {
      if (V3.calmo || V3.saida.indo().length + esperando.length >= V3.saida.maximo || !V3.saida.caminho(g)) return false;
      const s = {g, saiu: true, ate: V3.agora() + PACIENCIA}; esperando.push(s); GA.onda(g.x, g.z); chamar(g, s); return true;
    },
    /** O bip foi desfeito: some o gesto que faltava e a gaiola que estava saindo. */
    desfez(id) {
      for (const q of postos.values()) for (let i = q.fila.length - 1; i >= 0; i--) if (q.fila[i].g.id === id) q.fila.splice(i, 1);
      const i = esperando.findIndex(s => s.g.id === id); if (i >= 0) GA.apagar(esperando.splice(i, 1)[0].g); V3.saida.parar(id);
    },
    /** Novo dia, aba escondida ou janela cheia por cima: nenhuma gaiola fica no meio do caminho. As pessoas seguem o dia. */
    limpar() { for (const q of postos.values()) q.fila.length = 0; for (const s of esperando.splice(0)) GA.apagar(s.g); V3.saida.parar(); },
    andando: () => V3.saida.indo().length + esperando.length,          // quantas gaiolas estão em movimento
    indo: () => V3.saida.indo(),                                       // [{x, z, lado}] de cada uma
    naRua: () => [...postos.keys()].sort(),                            // onde há alguém bipando: ['B3', 'A0'] (0: o XPT)
  };
  V3.dia.aoMudar(() => { const l = V3.dia.postos(); for (const r of l) posto(r); for (const [k, q] of postos) if (!l.some(r => r.lado + r.n === k)) q.sai = true; });
  V3.animar((dt, t, agora) => { if (esperando.length && agora > esperando[0].ate) levar(esperando[0]); });      // a pessoa está ocupada com outro bip: a gaiola não fica esperando
}, 74);
