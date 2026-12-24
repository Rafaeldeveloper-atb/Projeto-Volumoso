// Um turno inteiro com o mapa 4D, em poucos minutos: milhares de bips, telas que abrem e fecham, a planilha fora do ar, a aba escondida por horas, a
// placa de vídeo que solta, o galpão que cai e volta. No fim, cada gaiola no lugar dela e a mesma memória do começo.
//   node telas/turno.test.js [galpao painel quedas escondida]
'use strict';
const {montar, criarVigia, esperar, qrDe, QRG, EXPED} = require('./comum'), {abrirGalpao} = require('./galpao');
const EM_3D = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], PARTES = {}, so = process.argv.slice(2);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };

/** O que a página guarda, depois de o navegador jogar fora o que ninguém usa. */
async function balanca(pg) {
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable');
  return async () => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return {mb: +(m.JSHeapUsedSize / 1048576).toFixed(2), nos: m.Nodes, ouvintes: m.JSEventListeners, paginas: m.Documents}; };
}
/** Vai para dentro da página: um turno de bips, com a planilha inteira a cada um, como ela responde. */
function roteiro() {
  const LETRA = {B: ['VF', 'VG', 'VS', 'VU', 'VW', 'VD', 'VT'], A: ['VC', 'VJ', 'VK', 'VL', 'VM', 'VN', 'VP']};
  window.turno = (ini, seq) => {
    const t = {ini, seq, cages: [], ev: [], bips: 0}; t.estado = () => ({seq: t.seq, dia: '2026-12-24', ini, agora: Date.now(), versao: 1, devs: 2, pcs: 1, aps: [], cages: t.cages.map(c => Object.assign({}, c)), ev: t.ev.slice()});
    t.bip = (tipo, c) => { t.seq++; t.bips++; c.seq = t.seq; t.ev.push({seq: t.seq, t: Date.now(), tipo, msg: `${c.r[0]} ${tipo}`, detalhe: '', regra: '', nome: 'Coletor', dev: 'coletor-1', origem: 'coletor', ids: [c.id], rotas: c.r, desfeito: false, cage: tipo === 'stage' ? {id: c.id, side: c.side, rua: c.rua, area: c.area, pos: c.pos} : null}); if (t.ev.length > 30) t.ev.shift(); };
    /** Todas as ruas e sombras cheias, uma gaiola de cada vez; depois todas saem, e todas chegam. aCada(gaiola, tipo): depois de cada bip. */
    t.roda = async aCada => {
      for (let rua = 1; rua <= 7; rua++) for (const side of ['B', 'A']) for (let k = 0; k < (side === 'B' ? 22 : 20); k++) { const c = {id: t.cages.length + 1, r: [LETRA[side][rua - 1] + (k % 9 + 1)], side, rua, area: k < 18 ? 'r' : 's', pos: k < 18 ? k : k - 18, st: 'arm', t: Date.now(), ts: 0, tc: 0, seq: 0, g: 'G-' + (t.cages.length + 1), vg: 0}; t.cages.push(c); t.bip('stage', c); await aCada(c, 'stage'); }
      await aCada(null, 'cheio'); for (const c of t.cages) { c.st = 'cam'; c.ts = Date.now(); t.bip('saida', c); await aCada(c, 'saida'); } for (const c of t.cages) { c.st = 'ok'; c.tc = Date.now(); c.vg = c.id % 64 + 1; t.bip('chegada', c); await aCada(c, 'chegada'); }
    }; return t;
  };
  /** O que está na tela do galpão, comparado com a planilha: quantas gaiolas, as que não batem e as da sombra além do desenho, que só entram na conta. */
  window.confere = (V, cages) => { const tela = new Map(V.ponte.retrato().map(c => [c.id, c])), arm = cages.filter(c => c.st === 'arm'); return {tela: tela.size, planilha: arm.length, alem: arm.filter(c => tela.has(c.id) && !tela.get(c.id).desenhada).length, erradas: arm.filter(c => { const t = tela.get(c.id); return !t || (!t.desenhada && c.area !== 's') || t.side !== c.side || t.rua !== c.rua || t.area !== c.area || t.pos !== c.pos || t.r.join() !== c.r.join(); }).length}; };
}
const cresceu = (de, para) => ({mb: +(para.mb - de.mb).toFixed(2), nos: para.nos - de.nos, ouvintes: para.ouvintes - de.ouvintes, paginas: para.paginas - de.paginas});
const igual = (d, mb = 1.2, nos = 60) => d.mb < mb && d.nos < nos && d.ouvintes <= 0 && d.paginas <= 0;

// ===================== o galpão sozinho: três dias seguidos, com as cenas de verdade =====================
PARTES.galpao = async () => {
  const g = await abrirGalpao(), pg = await g.pagina({passo: true, tam: {width: 320, height: 200}, busca: {painel: 1, rapido: 1, semao: 1}}), pesar = await balanca(pg); chk('galpão: tudo montou', (await g.naoMontou(pg)).length === 0, await g.naoMontou(pg));
  await pg.evaluate(roteiro); await pg.evaluate(() => {
    const desenha = V3.ren.render.bind(V3.ren); let vez = 0; window.TUDO = false; V3.ren.render = (cena, olho) => { if (window.TUDO || cena !== V3.cena || ++vez % 40 === 0) desenha(cena, olho); };      // o que se mede aqui não é o desenho
    window.abre = (lado, n) => { V3.ponte.mostrar({lado: lado || '', rua: lado ? n : null, nomes: !lado}); V3.ponte.ver(lado ? {tipo: 'rua', lado, rua: n} : {tipo: 'geral'}, {ja: true}); };
    // o que está na mão de alguém muda a cada instante, e fica fora da conta; um objeto esquecido, sem dono, entra nela
    window.conta = async () => { window.TUDO = true; await V3.adiantar(0.2, 0.1); window.TUDO = false; const naMao = new Set(V3.pessoas.flatMap(p => Object.values(p.mao).map(m => m.malha))); let n = 0; V3.cena.traverse(o => { if (!naMao.has(o)) n++; }); const i = V3.ren.info; return {objetos: n, geometrias: i.memory.geometries, texturas: i.memory.textures, programas: i.programs.length, elenco: V3.pessoas.length, naTela: V3.pessoas.filter(p => !p.some).length, gaiolas: V3.gaiolas.lista.filter(Boolean).length, andando: V3.diretor.andando(), cena: V3.cenas.ocupado(), soltas: V3.gaiolas.lista.filter(g => g && (g.solta || g.dx || g.dz)).length, erros: V3.erros.slice(0, 3)}; };
  });
  const dias = []; let seq = 1, novo = null;
  for (let dia = 1; dia <= 3; dia++) {
    const r = await pg.evaluate(async ([dia, seq]) => {
      const t = turno(1798040000000 + dia * 864e5, seq), manda = () => V3.ponte.estado(t.estado()), r = {animou: 0}; manda(); await V3.adiantar(1.5, 0.25); r.comeco = await conta();
      await t.roda(async (c, tipo) => {
        if (tipo === 'cheio') { await V3.adiantar(1, 0.25); r.cheio = confere(V3, t.cages); if (dia === 2) { V3.vistas.ir({tipo: 'passeio'}); await V3.adiantar(20, 0.25); V3.vistas.sair(); await V3.adiantar(3, 0.25); } return; }
        if (c.rua % 2 && c.area === 'r' && c.pos === 0) abre(c.side, c.rua); else if (c.rua % 2 === 0 && c.pos === 0) abre(); manda(); if (tipo === 'chegada') { if (c.id % 20 === 0) await V3.adiantar(0.5, 0.25); return; }
        await V3.adiantar(tipo === 'saida' ? 2 : 0.75, 0.25); if (V3.diretor.andando()) r.animou++;
      });
      abre(); await V3.adiantar(70, 0.25); r.fim = await conta(); r.sobrou = confere(V3, t.cages); r.bips = t.bips; r.seq = t.seq + 1; return r;
    }, [dia, seq]);
    seq = r.seq; r.peso = await pesar(); dias.push(r);
    chk(`galpão, dia ${dia}: com tudo cheio, cada gaiola no lugar da planilha`, r.cheio.erradas === 0 && !r.cheio.alem && r.cheio.tela === 294 && r.cheio.planilha === 294, r.cheio); chk(`galpão, dia ${dia}: as saídas da rua aberta foram animadas`, r.animou > 100, r.animou);
    chk(`galpão, dia ${dia}: no fim, nenhuma gaiola, ninguém andando e nada fora do lugar`, r.sobrou.tela === 0 && !r.fim.andando && !r.fim.cena && !r.fim.soltas && !r.fim.erros.length, [r.sobrou, r.fim]);
  }
  const [um, , tres] = dias, fixo = r => [r.fim.objetos, r.fim.texturas, r.fim.programas, r.fim.elenco, r.fim.gaiolas]; chk('galpão: o dia novo começa igual ao primeiro, com o mapa cheio', tres.comeco.gaiolas === um.comeco.gaiolas && um.comeco.gaiolas > 380 && tres.comeco.objetos <= um.fim.objetos, [um.comeco, tres.comeco]);
  chk('galpão: depois de 2.646 bips, as mesmas peças, pinturas e pessoas', String(fixo(um)) === String(fixo(tres)) && tres.fim.geometrias - um.fim.geometrias < 8 && tres.fim.elenco <= 46, [um.fim, tres.fim]); chk('galpão: e a mesma memória', igual(cresceu(um.peso, tres.peso)), [um.peso, tres.peso]);

  // meia hora de modo standby, com bips entrando
  const antes = await pesar(); novo = await pg.evaluate(async seq => {
    const t = turno(1798040000000 + 9 * 864e5, seq), r = {}; V3.ponte.estado(t.estado()); abre('B', 3); await V3.adiantar(2, 0.25); const camera = () => [...V3.cam.position.toArray(), ...V3.ctl.target.toArray(), V3.cam.fov], de = camera(); let voltas = 0, antes = -1, n = 0;
    for (let i = 0; i < 360; i++) { V3.fluidez.semToque(600001); await V3.adiantar(5, 0.25); const k = V3.rotaDoPasseio && V3.cenas.tocando('passeio'); r.standby = V3.descansando(); if (i % 12 === 0) { const c = {id: ++n, r: ['VF' + (n % 9 + 1)], side: 'B', rua: 1 + n % 7, area: 'r', pos: n % 18, st: 'arm', seq: 0}; t.cages.push(c); t.bip('stage', c); V3.ponte.estado(t.estado()); } voltas += k !== antes ? 1 : 0; antes = k; }
    V3.fluidez.semToque(0); await V3.adiantar(3, 0.05); r.acordou = !V3.descansando(); r.volta = Math.max(...camera().map((v, i) => Math.abs(v - de[i]))); r.dia = confere(V3, t.cages); r.fim = await conta(); return r;
  }, seq); const depois = await pesar();
  chk('galpão: meia hora de modo standby, e os bips entraram', novo.standby && novo.dia.erradas === 0 && novo.dia.planilha === 30 && novo.dia.tela === 30, novo); chk('galpão: acordou no ponto exato onde estava', novo.acordou && novo.volta < 0.05, novo); chk('galpão: o standby não deixou nada para trás', igual(cresceu(antes, depois)) && novo.fim.objetos <= tres.fim.objetos && !novo.fim.cena, [antes, depois, novo.fim, tres.fim]);
  chk('galpão: nenhum erro nem aviso no console', g.sujeira.length === 0, g.sujeira); await g.fechar();
};

/** O painel de verdade com o galpão dentro, sem gastar tempo com o desenho. */
async function painel(o = {}) {
  const {sujeira, aceitar, vigiar} = criarVigia(), d = await montar(vigiar, {atraso: 30, args: EM_3D}), pg = await d.abrir('painel', 'computador', 'about:blank', {viewport: {width: 1100, height: 700}}); aceitar.set(pg, /GPU stall|GL Driver Message|CONTEXT_LOST|Context (Lost|Restored)|net::ERR_/i); pg.setDefaultTimeout(60000);
  const vivo = (ms = 60000) => esperar(pg, () => MAPA4D.vivo(), null, ms), semDesenho = () => pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3, R = V.ren.render.bind(V.ren); let k = 0; V.ren.render = (cena, olho) => { if (cena !== V.cena || ++k % 60 === 0) R(cena, olho); }; });
  await pg.goto(`${d.PAINEL}&mapa=4d&rapido&semao`); chk('o painel abriu com o galpão', await vivo(), await pg.evaluate(() => MAPA4D.motivo)); if (!o.desenha) await semDesenho(); await pg.evaluate(roteiro); await pg.waitForTimeout(1200); return {d, pg, sujeira, vivo, semDesenho, pesar: await balanca(pg)};
}

// ===================== o painel: dois dias de bips, com o gestor andando por todas as telas =====================
PARTES.painel = async () => {
  const {d, pg, sujeira, pesar} = await painel(), pesos = [];
  for (let dia = 1; dia <= 2; dia++) {
    const r = await pg.evaluate(async dia => {
      const dorme = ms => new Promise(ok => setTimeout(ok, ms)), fecha = () => { for (const j of ['#tudo', '#exped', '#vagas']) $(j).hidden = true; }, V = () => document.querySelector('iframe').contentWindow.V3, t = turno(Date.now() + dia * 9e6, S.seq + 10), r = {vistas: {}}; let n = 0, vez = 0; clearTimeout(pollT); fecha(); aoMudar(t.estado()); await dorme(60);
      const TELAS = [() => go({v: 'home'}), l => go({v: 'side', side: l}), (l, n) => go({v: 'rua', side: l, r: n}), () => { const c = t.cages.find(c => c.st === 'arm'); if (c) go({v: 'route', code: c.r[0]}); }, l => go({v: 'xpt', side: l}), () => $('#bTudo').click(), () => $('#bExp').click(), () => $('#bVag').click(), fecha, () => trocarRotas(), () => { $('#bExp').click(); const b = $('#exped [data-mapa]'); if (b && !b.disabled) b.click(); fecha(); }, () => { q.value = 'VF'; q.dispatchEvent(new Event('input')); }, () => { q.value = ''; q.dispatchEvent(new Event('input')); q.blur(); }];
      await t.roda(async (c, tipo) => { if (tipo === 'cheio') { fecha(); await dorme(120); r.cheio = confere(V(), S.cages); return; } aoMudar(t.estado()); if (++n % 6 === 0) { vez++; TELAS[vez % TELAS.length]('BA'[vez % 2], vez % 7 + 1); r.vistas[st.v] = 1; await dorme(12); } });
      fecha(); q.value = ''; if (verRotas) trocarRotas(); go({v: 'home'}); await dorme(6600); r.sobrou = confere(V(), S.cages); r.vivo = MAPA4D.vivo(); r.exp = S.expLog.length; r.bips = t.bips; r.erros = V().erros.slice(0, 3); return r;
    }, dia); pesos.push(await pesar());
    chk(`painel, dia ${dia}: ${r.bips} bips com todas as telas abrindo e fechando, e o mapa certo`, r.vivo && r.cheio.erradas === 0 && !r.cheio.alem && r.cheio.tela === 294 && r.sobrou.tela === 0 && r.exp === 294 && !r.erros.length && ['home', 'side', 'rua', 'route', 'xpt', 'falta'].every(v => r.vistas[v]), r);
  }
  chk('painel: a mesma memória e os mesmos elementos, de um dia para o outro', igual(cresceu(pesos[0], pesos[1])), pesos);
  // a planilha fora do ar por um bom tempo: o painel insiste sem se encher, e volta sozinho
  await pg.context().setOffline(true); const fora = await pg.evaluate(async () => { for (let i = 0; i < 250; i++) await consultar(); return {selo: $('#liveT').textContent, vivo: MAPA4D.vivo()}; }), depois = await pesar(); await pg.context().setOffline(false); await pg.evaluate(() => { S.seq = -1; agendar(0); });      // -1: a planilha simulada não viu os bips que o teste inventou
  chk('painel: 250 consultas sem rede não pesam nada, e o galpão continua', fora.vivo && fora.selo === 'Reconectando…' && igual(cresceu(pesos[1], depois)), [fora, pesos[1], depois]); chk('painel: a rede voltou, e ele também', await esperar(pg, () => $('#liveT').textContent.startsWith('Ao vivo'), null, 12000), await pg.evaluate(() => $('#liveT').textContent));
  chk('painel: nenhum erro nem aviso no console', sujeira.length === 0, sujeira); await d.fechar();
};

// ===================== a placa de vídeo solta e devolve; o galpão cai e volta; o aparelho não dá conta =====================
PARTES.quedas = async () => {
  const {d, pg, sujeira, vivo, semDesenho, pesar} = await painel({desenha: true}); for (let n = 1; n <= 12; n++) d.noStage(n, 'VS' + n % 9, qrDe('rua', 'B', 3)); const chegou = () => esperar(pg, () => confere(document.querySelector('iframe').contentWindow.V3, S.cages).tela === 12 && S.cages.length === 12, null, 12000); chk('quedas: o dia chegou', await chegou(), null);
  await pg.evaluate(() => { go({v: 'rua', side: 'B', r: 3}); }); await pg.waitForTimeout(1500);
  const solta = await pg.evaluate(async () => { const V = document.querySelector('iframe').contentWindow.V3, x = V.ren.getContext().getExtension('WEBGL_lose_context'), dorme = ms => new Promise(ok => setTimeout(ok, ms)); let caiu = false; const olho = setInterval(() => { caiu = caiu || !MAPA4D.vivo(); }, 40); x.loseContext(); await dorme(500); const perdida = V.fluidez.perdida; x.restoreContext(); for (let i = 0; i < 400 && V.fluidez.perdida; i++) await dorme(50); await dorme(1200); clearInterval(olho); return {perdida, voltou: !V.fluidez.perdida && V.fluidez.voltas === 1, caiu, certo: V.fluidez.conferir(), dia: confere(V, S.cages), vista: V.vistas.atual()}; });
  chk('quedas: a placa soltou e devolveu: o mapa continua no 4D, com as gaiolas e a rua aberta', solta.perdida && solta.voltou && !solta.caiu && solta.certo && solta.dia.erradas === 0 && solta.dia.tela === 12 && solta.vista.tipo === 'rua' && solta.vista.rua === 3, solta);
  const pesos = []; for (let i = 0; i < 4; i++) {      // sem esperar o prazo de cada volta
    await pg.evaluate(() => { MAPA4D.caiu('erro'); }); const planta = await esperar(pg, () => !MAPA4D.naTela() && !document.querySelector('iframe'), null, 3000); await pg.evaluate(() => { MAPA4D.abrir(); }); const abriu = await vivo(); await semDesenho(); await pg.waitForTimeout(1300); pesos.push(await pesar());
    const r = await pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3; return {dia: confere(V, S.cages), vista: V.vistas.atual()}; }); chk(`quedas: caiu e voltou ${i + 1}: a planta entra, e o galpão volta com o dia e a rua`, planta && abriu && r.dia.erradas === 0 && r.dia.tela === 12 && r.vista.tipo === 'rua', r);
  }
  chk('quedas: nenhum galpão velho fica guardado na memória', igual(cresceu(pesos[0], pesos[3])) && pesos[3].paginas === 2, pesos);
  await pg.evaluate(() => { MAPA4D.caiu('pesado'); }); const aviso = await esperar(pg, () => !MAPA4D.naTela() && $('#tmsg').textContent === 'O mapa 4D ficou pesado neste aparelho. Mostrando o mapa simples.', null, 3000); await pg.waitForTimeout(6500);
  chk('quedas: o aparelho não deu conta: a planta entra, com o aviso, e o galpão não fica insistindo', aviso && await pg.evaluate(() => !document.querySelector('iframe') && document.querySelector('.stage').offsetWidth > 0), await pg.evaluate(() => [MAPA4D.motivo, $('#tmsg').textContent]));
  chk('quedas: nenhum erro nem aviso no console', sujeira.length === 0, sujeira); await d.fechar();
};

// ===================== a aba escondida por três horas, com a operação andando =====================
PARTES.escondida = async () => {
  const {d, pg, sujeira, pesar} = await painel(); await pg.evaluate(() => { document.querySelector('iframe').contentWindow.Math.random = () => 0.99; });      // sem o sorteio das ruas fechadas (1 em 12): quem ele chamasse agora ainda estaria na rua depois, e aqui só interessa quem apareceria na volta
  for (let n = 1; n <= 18; n++) d.noStage(n, 'VS' + ((n - 1) % 9 + 1), qrDe('rua', 'B', 3)); chk('escondida: o dia chegou', await esperar(pg, () => S.cages.length === 18, null, 12000), null); await pg.evaluate(() => { go({v: 'rua', side: 'B', r: 3}); }); await pg.waitForTimeout(1200); const antes = await pesar();
  /** Como o navegador faz: escondida, nenhum quadro é desenhado; na volta, o relógio pulou. */
  await pg.evaluate(() => { window.aba = (some, horas = 0) => { for (const w of [window, document.querySelector('iframe').contentWindow]) { const doc = w.document; if (some) { w.quadros = []; w.pedeQuadro = w.requestAnimationFrame; w.requestAnimationFrame = f => { w.quadros.push(f); return 0; }; } else { const era = w.performance.now.bind(w.performance); w.performance.now = () => era() + horas * 36e5; w.requestAnimationFrame = w.pedeQuadro; for (const f of w.quadros.splice(0)) w.requestAnimationFrame(f); } Object.defineProperty(doc, 'hidden', {configurable: true, get: () => some}); Object.defineProperty(doc, 'visibilityState', {configurable: true, get: () => (some ? 'hidden' : 'visible')}); doc.dispatchEvent(new Event('visibilitychange')); } }; aba(true); });
  await pg.waitForTimeout(2500); d.s.estado.pedidos.length = 0; for (let n = 19; n <= 50; n++) d.noStage(n, 'VF' + (n % 9 + 1), qrDe('rua', 'B', n % 2 ? 1 : 2)); for (let n = 1; n <= 9; n++) d.outro('saida', {gaiola: QRG(n), expedicao: EXPED}); await pg.waitForTimeout(7000);
  chk('escondida: o painel não fica perguntando à toa', d.s.estado.pedidos.length === 0 && await pg.evaluate(() => S.cages.length === 18 && MAPA4D.vivo()), [d.s.estado.pedidos.length, await pg.evaluate(() => [S.cages.length, MAPA4D.vivo()])]);
  const t0 = Date.now(); await pg.evaluate(() => { aba(false, 3); }); const chegou = await esperar(pg, () => S.cages.length === 50, null, 6000), ms = Date.now() - t0; await pg.waitForTimeout(1500);
  const volta = await pg.evaluate(() => { const V = document.querySelector('iframe').contentWindow.V3; return {dia: confere(V, S.cages), andando: V.diretor.andando(), naRua: V.diretor.naRua(), cena: V.cenas.ocupado(), standby: V.descansando(), vivo: MAPA4D.vivo(), vista: V.vistas.atual().tipo, erros: V.erros.slice(0, 3)}; });
  chk('escondida: voltou depois de três horas: o dia certo na tela em até 3 s, sem animar bip antigo', chegou && ms < 3000 && volta.dia.erradas === 0 && volta.dia.planilha === 41 && volta.dia.tela === 41 && !volta.andando && !volta.naRua.length && !volta.cena && !volta.standby && volta.vivo && volta.vista === 'rua' && !volta.erros.length, [ms, volta]);
  d.outro('saida', {gaiola: QRG(10), expedicao: EXPED}); chk('escondida: e o bip seguinte já se anima na rua aberta', await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.diretor.andando() === 1, null, 8000), await pg.evaluate(() => document.querySelector('iframe').contentWindow.V3.diretor.andando()));
  await esperar(pg, () => document.querySelector('iframe').contentWindow.V3.diretor.andando() === 0, null, 60000); const depois = await pesar(); chk('escondida: a mesma memória', igual(cresceu(antes, depois), 1.6, 400), [antes, depois]);
  chk('escondida: nenhum erro nem aviso no console', sujeira.length === 0, sujeira); await d.fechar();
};

(async () => {
  for (const p of Object.keys(PARTES)) if (!so.length || so.includes(p)) await PARTES[p]();
  console.log(falhas ? `turno: FALHAS: ${falhas}` : 'turno: tudo certo', '· verificações ok:', ok); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('turno: parou:', e); process.exit(1); });
