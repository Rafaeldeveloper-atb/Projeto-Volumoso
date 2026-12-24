// Os imprevistos do dia: o que tem de continuar certo quando algo sai do normal.
//  - toques:  toque duplo, toque rápido numa pergunta, bip com uma janela aberta, resultado com a página rolada;
//  - camera:  Desfazer com a gaiola ainda na frente da câmera;
//  - semrede: saída e chegada da mesma gaiola sem rede, "Outra vaga" sem rede, bipar de novo depois do "Não" e de uma recusa;
//  - recarga: a página recarregada com a pergunta aberta e no meio da conferência;
//  - dia:     novo dia com o relógio do aparelho errado, com bips na fila, com janelas abertas e com o painel ainda gravando;
//  - painel:  a lista e o menu ficam no mesmo ponto quando chega um bip, e o clique vale mesmo com um bip no meio dele;
//  - planta:  a rede falha bem na hora de baixar a planta e as figuras das gaiolas.
// As partes rodam ao mesmo tempo. Uma só: node telas/imprevistos.test.js dia. Falha com qualquer erro ou aviso no console.
'use strict';
const path = require('path'), fs = require('fs');
const {criarVideo, cameraFalsa} = require('./camera');
const {qrDe, QRG, nomeG, EXPED, texto, esperar, conectado, criarVigia, montar, bipe, stage, tocar, tela, naTela, filaVazia, semConsulta} = require('./comum');

const RUA3B = qrDe('rua', 'B', 3), RUA4B = qrDe('rua', 'B', 4), RUA5B = qrDe('rua', 'B', 5), RUA6B = qrDe('rua', 'B', 6);
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => {
  if (cond) ok++;
  else { falhas++; console.log('FALHA', nome, got === undefined ? '' : (typeof got === 'string' ? got : JSON.stringify(got)).slice(0, 500)); }
};
const {sujeira, aceitar, vigiar} = criarVigia();
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
/** O leitor "digita" onde o foco estiver: aqui o teste não espera o campo dele. */
const teclas = async (co, t) => { await co.keyboard.type(t, {delay: 1}); await co.keyboard.press('Enter'); await co.waitForTimeout(200); };
const resumo = cs => cs.map(c => `${c.r.join('+')} ${c.st}${c.vg || ''}`).sort().join(', ');
const ligarRede = async (co, sim) => { if (!sim) aceitar.set(co, /net::ERR_INTERNET_DISCONNECTED/); await co.context().setOffline(!sim); if (sim) { await conectado(co); aceitar.delete(co); } };

const PARTES = {
  // ===================== toques =====================
  async toques({outro, noStage, aCaminho, daGaiola, gaiolas, abrir, COLETOR}) {
    noStage(90, 'VK1', RUA5B); outro('chegada', {gaiola: QRG(90), vaga: 47});                          // a vaga 47 já tem outra rota
    for (const [n, r] of [[1, 'VF4'], [2, 'VF5'], [3, 'VF6']]) aCaminho(n, r, RUA3B);
    const co = await abrir('coletor', 'coletor', COLETOR); await conectado(co);
    const caixa = async sel => { const b = await co.locator(sel).first().boundingBox(); return b && {x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height}; };
    const duplo = async sel => { await co.waitForTimeout(400); const b = await caixa(sel); await co.touchscreen.tap(b.x, b.y); await co.waitForTimeout(150); await co.touchscreen.tap(b.x, b.y); await co.waitForTimeout(150); };
    await co.click('[data-mode=chegada]'); await esperar(co, () => EST && EST.cages.length === 4);
    await bipe(co, QRG(1)); await naTela(co, 'corredor'); await duplo('#body [data-corredor="2"]');
    chk('toque duplo no corredor: abre as vagas e não escolhe nenhuma', (await tela(co)).view === 'vaga' && await co.evaluate(() => M.corredor === 2), await tela(co));
    await duplo('#body [data-vaga="47"]');
    chk('toque duplo na vaga que já tem outra rota: fica na pergunta, sem gravar', (await tela(co)).view === 'vagaconf' && (await tela(co)).p === 'Vaga 47 para a VF4?' && daGaiola(1).st === 'cam', await tela(co));
    await tocar(co, '#body [data-act=corredores]'); await naTela(co, 'vaga'); await tocar(co, '#body [data-vaga="47"]'); await naTela(co, 'vagaconf');
    await co.waitForTimeout(300); await co.click('#body .big.y');
    chk('um toque rápido na pergunta vale na primeira vez', await naTela(co, 'ok', 'VF4', 1500) && (await tela(co)).dest === 'Na vaga 47 · expedida', await tela(co));
    // na tela verde, um botão abre no mesmo lugar de uma das vagas: o segundo toque não pode cair nele
    await co.waitForTimeout(500);
    const botoes = [await caixa('#body [data-act=desfazer]'), await caixa('#body [data-act=outra]'), await caixa('#body [data-act=prox]')];
    await bipe(co, QRG(2)); await naTela(co, 'vaga'); await tocar(co, '#body [data-corredor="1"]'); await co.waitForTimeout(400);
    let alvo = 0;
    for (let v = 16; v <= 44 && !alvo; v++) { const p = await caixa(`#body [data-vaga="${v}"]`); if (botoes.some(b => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2)) alvo = v; }
    await duplo(`#body [data-vaga="${alvo}"]`);
    chk('toque duplo na vaga: a tela verde fica, nada é desfeito', (await tela(co)).view === 'ok' && (await tela(co)).dest === `Na vaga ${alvo} · expedida` && !(await tela(co)).toast, [alvo, await tela(co)]);
    chk('e a planilha tem as duas nas vagas certas', await filaVazia(co) && daGaiola(1).vg === 47 && daGaiola(2).vg === alvo, resumo(gaiolas()));

    // o leitor com o detalhe de um bip aberto: o Enter dele não aperta o botão que está com o foco
    await naTela(co, 'scan', '', 4000); await co.click('#hist .hi'); await co.waitForTimeout(350); await co.focus('#cfg [data-undo]'); await teclas(co, QRG(3));
    chk('bip com o detalhe aberto: nada é desfeito e a janela continua', await co.evaluate(() => !document.querySelector('#cfg').hidden && !FILA.length && HIST[0].st !== 'w'), await tela(co));
    await co.keyboard.press('Enter');
    chk('o Enter de um teclado continua apertando o botão', await esperar(co, () => document.querySelector('#cfg').hidden && HIST[0].st === 'w') && await filaVazia(co) && daGaiola(2).st === 'cam', resumo(gaiolas()));

    // a página rolada até as listas: o resultado aparece mesmo assim
    await co.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await co.waitForTimeout(100);
    const rolou = await co.evaluate(() => scrollY); await bipe(co, QRG(3)); await naTela(co, 'vaga');
    chk('a página rolada volta para mostrar o bip', rolou > 40 && await co.evaluate(() => { const b = document.querySelector('#card').getBoundingClientRect(); return b.top >= 0 && b.top < innerHeight / 2; }), [rolou, await co.evaluate(() => scrollY)]);
  },

  // ===================== câmera =====================
  async camera({outro, aCaminho, daGaiola, abrir, COLETOR}) {
    for (const n of [10, 11]) aCaminho(n, 'VF1', RUA6B);
    outro('chegada', {gaiola: QRG(10), vaga: 45});
    const cel = await abrir('celular', 'celular', COLETOR, {permissions: ['camera'], antes: {f: () => localStorage.setItem('vol-modo', '"foto"')}});
    await conectado(cel); await cel.click('[data-mode=chegada]'); await cel.click('#body [data-modo=camera]');      // a câmera só liga aqui, com tudo pronto: a gaiola já está na frente dela
    chk('a câmera leu a gaiola: verde sozinha na vaga da rota', await naTela(cel, 'ok', 'VF1', 15000) && (await tela(cel)).dest === 'Na vaga 45 · expedida', await tela(cel));
    await tocar(cel, '#body [data-act=desfazer]'); await cel.waitForTimeout(2500);
    chk('Desfazer com a gaiola ainda na frente da câmera: ela não entra de novo sozinha', (await tela(cel)).view === 'scan' && await filaVazia(cel) && daGaiola(11).st === 'cam', [await tela(cel), daGaiola(11).st]);
  },

  // ===================== sem rede, "Não" e recusa =====================
  async semrede({noStage, outro, vezes, daGaiola, gaiolas, abrir, COLETOR}) {
    noStage(1, 'VF4', RUA3B); noStage(2, 'VF4', RUA3B);
    const co = await abrir('coletor', 'coletor', COLETOR); await conectado(co); await esperar(co, () => EST && EST.cages.length === 2);
    await co.click('[data-mode=saida]'); await ligarRede(co, false);
    for (const n of [1, 2]) { await bipe(co, QRG(n)); await naTela(co, 'scan'); await bipe(co, EXPED); await naTela(co, 'ok', 'VF4 expedida!'); }
    await co.click('[data-mode=chegada]'); await bipe(co, QRG(1));
    chk('sem rede: a gaiola que saiu agora já pode chegar', await naTela(co, 'corredor'), await tela(co));
    await tocar(co, '#body [data-corredor="2"]'); await tocar(co, '#body [data-vaga="45"]'); await naTela(co, 'ok', 'VF4');
    await tocar(co, '#body [data-act=outra]'); await naTela(co, 'vaga'); await tocar(co, '#body [data-vaga="46"]');
    chk('sem rede: "Outra vaga" troca a 45 pela 46', await esperar(co, () => M.view === 'ok' && document.querySelector('#body .dest').textContent === 'Na vaga 46 · expedida'), await tela(co));
    await bipe(co, QRG(2));
    chk('e a próxima VF4 vai sozinha para a 46', await esperar(co, () => HIST[0].g !== HIST[1].g && M.view === 'ok') && (await tela(co)).dest === 'Na vaga 46 · expedida', await tela(co));
    await ligarRede(co, true);
    chk('a rede voltou: as duas na vaga 46, uma vez cada', await filaVazia(co) && [1, 2].every(n => vezes(n) === 1 && daGaiola(n).vg === 46), resumo(gaiolas()));

    // "Não" numa pergunta que chegou depois, e uma recusa: a mesma gaiola pode ser bipada de novo
    await co.click('[data-mode=stage]'); await semConsulta(co);
    outro('stage', {raw: 'VH7', gaiola: QRG(20), zona: RUA3B});
    await stage(co, 21, 'VH7', RUA4B); await esperar(co, () => !document.querySelector('#tarde').hidden); await tocar(co, '#tarde [data-act=nao]');
    await bipe(co, QRG(21));
    chk('depois do "Não", a gaiola abre a rota de novo', await esperar(co, () => document.activeElement.id === 'rotaV'), await tela(co));
    await co.fill('#rotaV', 'VH7'); await co.press('#rotaV', 'Enter'); await bipe(co, RUA3B);
    chk('e entra na rua certa', await naTela(co, 'ok', 'VH7') && await filaVazia(co) && vezes(21) === 1 && daGaiola(21).rua === 3, daGaiola(21));
    await semConsulta(co); const l = outro('stage', {raw: 'VK2', gaiola: QRG(22), zona: RUA5B});
    await stage(co, 22, 'VK2', RUA5B); await esperar(co, () => !document.querySelector('#tarde').hidden); await tocar(co, '#tarde [data-act=ok]');
    outro('desfazer', {evento: l.evento}); await semConsulta(co); await co.evaluate(() => atualizar());
    await bipe(co, QRG(22));
    chk('depois de uma recusa, a gaiola que ficou livre entra', await esperar(co, () => document.activeElement.id === 'rotaV'), await tela(co));
  },

  // ===================== a página recarregada =====================
  async recarga({s, noStage, outro, vezes, daGaiola, gaiolas, abrir, COLETOR}) {
    const co = await abrir('coletor', 'coletor', COLETOR), alerta = () => esperar(co, () => !document.querySelector('#tarde').hidden && document.querySelector('#tarde .at').textContent === 'Essa rota já está em outra rua');
    await conectado(co); await semConsulta(co); outro('stage', {raw: 'VH7', gaiola: QRG(1), zona: RUA3B});
    await stage(co, 2, 'VH7', RUA4B); await alerta(); await co.reload();
    chk('recarregou com a pergunta aberta: ela volta', await alerta(), await tela(co));
    await tocar(co, '#tarde [data-act=sim]');
    chk('e o "Sim" grava uma vez', await filaVazia(co) && vezes(2) === 1 && daGaiola(2).rua === 4, resumo(gaiolas()));
    noStage(3, 'VK2', RUA3B); await esperar(co, () => EST && EST.cages.some(c => c.r[0] === 'VK2')); s.estado.atraso = 2500;
    await stage(co, 4, 'VK2', RUA5B); await esperar(co, () => M.view === 'busy' && FILA.some(x => x.foi)); s.estado.atraso = 200; await co.reload();
    chk('recarregou no meio do "Conferindo…": a pergunta aparece em vez de gravar sem perguntar', await alerta() && vezes(4) === 0, [await tela(co), resumo(gaiolas())]);
    await tocar(co, '#tarde [data-act=nao]');
    chk('e o "Não" deixa a gaiola de fora', await filaVazia(co) && vezes(4) === 0, resumo(gaiolas()));
  },

  // ===================== novo dia =====================
  async dia({s, planilha, noStage, novoDia, gaiolas, abrir, COLETOR, PAINEL}) {
    // relógio do aparelho errado: sem rede, um bip antes e outro depois do novo dia
    const relogio = h => ({x: h * 3600e3, f: O => { const D0 = Date; window.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + O); } static now() { return D0.now() + O; } }; }});
    const cos = [await abrir('coletor adiantado', 'coletor', COLETOR, {antes: relogio(2)}), await abrir('coletor atrasado', 'coletor', COLETOR, {antes: relogio(-2)})];
    await Promise.all(cos.map(co => esperar(co, () => HORA && online)));
    chk('os relógios estão mesmo errados', await cos[0].evaluate(() => Math.round(DRIFT / 60000)) === -120 && await cos[1].evaluate(() => Math.round(DRIFT / 60000)) === 120, await Promise.all(cos.map(co => co.evaluate(() => DRIFT))));
    novoDia(); await Promise.all(cos.map(co => co.evaluate(() => atualizar()))); await Promise.all(cos.map(co => ligarRede(co, false)));
    await stage(cos[0], 1, 'VA1', RUA3B); await stage(cos[1], 2, 'VB1', RUA3B); await pausa(1100); novoDia(); await pausa(1100);
    await stage(cos[0], 3, 'VA2', RUA4B); await stage(cos[1], 4, 'VB2', RUA4B); await Promise.all(cos.map(co => ligarRede(co, true)));
    chk('só entram os bips de depois do novo dia, com o relógio adiantado ou atrasado', (await Promise.all(cos.map(co => filaVazia(co)))).every(Boolean) && resumo(gaiolas()) === 'VA2 arm, VB2 arm', resumo(gaiolas()));
    await cos[1].context().close();

    // o dia vira com bips a caminho da planilha e as janelas do coletor abertas
    const co = cos[0]; s.estado.atraso = 1200;
    for (const [n, r] of [[11, 'VC1'], [12, 'VC2'], [13, 'VC3']]) await stage(co, n, r, RUA5B);
    await co.click('#bCfg'); while (gaiolas().length < 3) await pausa(30);
    novoDia();
    chk('o coletor recomeça: janela fechada, fila e últimas bipagens vazias', await esperar(co, () => !HIST.length && !FILA.length && document.querySelector('#cfg').hidden && M.view === 'scan', null, 12000), await tela(co));
    await co.waitForTimeout(1500); chk('e nenhum bip de antes entra no dia novo', gaiolas().length === 0, resumo(gaiolas()));

    // "Começar novo dia" enquanto a resposta de uma saída ainda não chegou: as gaiolas de ontem não voltam nem por um instante
    s.estado.atraso = 200; for (const n of [21, 22, 23]) noStage(n, 'VF4', RUA3B);
    const pn = await abrir('painel', 'computador', PAINEL + '&mapa=2d'); await esperar(pn, () => S && S.cages.length === 3 && booted);
    await pn.route(u => u.href.startsWith(s.URL_SCRIPT), async r => {                                  // a planilha grava a saída, e a resposta demora a chegar
      if (!/"a":"saida"/.test(r.request().postData() || '')) return r.continue();
      const resposta = await r.fetch(); await pausa(1500); return r.fulfill({response: resposta});
    });
    await pn.fill('#q', 'VF4'); await pn.press('#q', 'Enter'); await tocar(pn, '#panel [data-act=baixa]');
    await pn.click('#bLive'); await pn.click('#con [data-dia=pedir]');
    await pn.evaluate(() => { window.vistas = []; const v = setInterval(() => { if (vistas.length || !S.cages.length) vistas.push(S.cages.length); if (vistas.length > 150) clearInterval(v); }, 20); });
    await pn.click('#con [data-dia=sim]');
    chk('o painel limpa e continua limpo', await esperar(pn, () => window.vistas.length > 100) && await pn.evaluate(() => window.vistas.every(n => n === 0) && gravando === 0) && planilha('estado').cages.length === 0, await pn.evaluate(() => window.vistas.join('')));
  },

  // ===================== painel =====================
  async painel({outro, aCaminho, abrir, PAINEL}) {
    let n = 0; const LETRAS = ['VA', 'VB', 'VC', 'VD', 'VE', 'VF', 'VG', 'VH', 'VJ', 'VK', 'VL', 'VM', 'VN', 'VP'];
    for (const l of LETRAS) for (let k = 1; k <= 2; k++) aCaminho(++n, l + k, k % 2 ? RUA3B : RUA4B);
    for (let k = 11; k <= 24; k++) aCaminho(++n, 'VF' + k, RUA6B);
    const pn = await abrir('painel', 'computador', PAINEL + '&mapa=2d'), chegaBip = async r => { aCaminho(++n, r, RUA5B); await esperar(pn, q => S.cages.length === q, n); await pn.waitForTimeout(200); };
    await esperar(pn, q => S && S.cages.length === q && booted, n);
    const topo = sel => pn.evaluate(q => Math.round(document.querySelector(q).scrollTop), sel), rolar = async (sel, y) => { await pn.evaluate(([q, y]) => { document.querySelector(q).scrollTop = y; }, [sel, y]); await pn.waitForTimeout(100); return topo(sel); };
    await pn.setViewportSize({width: 1440, height: 520});
    await pn.click('#bExp'); await pn.click('#expB [data-menu]');
    let a = await rolar('#expB .om', 200); await chegaBip('VT1');
    chk('menu do Ordenar por: fica no mesmo ponto quando chega um bip', a > 0 && await topo('#expB .om') === a, [a, await topo('#expB .om')]);
    await pn.click('#expB [data-ord="L:VF"]'); a = await rolar('#expB', 300); await chegaBip('VT2');
    chk('lista da Expedição: também', a > 0 && await topo('#expB') === a, [a, await topo('#expB')]);
    chk('com a letra VF escolhida, a VT que chegou não aparece', (await pn.$$eval('#expB .xrr', es => es.map(e => e.textContent))).every(x => /^VF/.test(x)), await pn.$$eval('#expB .xrr', es => es.map(e => e.textContent)));
    await pn.keyboard.press('Escape'); await pn.setViewportSize({width: 1440, height: 900});

    // o botão do mouse aperta, um bip de outro aparelho chega no meio, o botão solta: o clique vale e o bip aparece em seguida
    const clicarComBip = async (sel, r) => {
      const e = pn.locator(sel).first(); await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); await pn.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pn.mouse.down();
      const u = outro('stage', {raw: r, gaiola: QRG(++n), zona: RUA5B, confirmar: true}).evento; await pn.evaluate(() => { consultar(); }); await pn.waitForTimeout(400);
      await pn.mouse.up(); return esperar(pn, q => S.seq >= q, u, 4000);
    };
    await pn.click('#bExp'); await pn.click('#expB [data-menu]'); await pn.waitForTimeout(500);
    let veio = await clicarComBip('#expB [data-ord="L:VG"]', 'VZ1');
    chk('letra: o clique vale com um bip no meio, e o bip aparece', veio && await pn.evaluate(() => expOrd === 'L:VG'), await pn.evaluate(() => expOrd));
    await pn.waitForTimeout(500); veio = await clicarComBip('#expB [data-chegou]', 'VZ2');
    chk('"Chegou": também', veio && await esperar(pn, () => !document.querySelector('#cheg').hidden), await texto(pn, '#expB'));
    await pn.click('#chegB [data-corredor="1"]'); await pn.waitForTimeout(500); veio = await clicarComBip('#chegB [data-vaga="20"]', 'VZ3');
    chk('vaga escolhida: também', veio && await pn.evaluate(() => CH && CH.vaga === 20), await texto(pn, '#chegB'));
  },

  // ===================== planta =====================
  async planta({noStage, abrir, PAINEL}) {
    noStage(1, 'VF1', RUA3B); const pn = await abrir('planta', 'computador', 'about:blank'), chegou = () => pn.evaluate(() => [$('#base').naturalWidth > 0, /blob:/.test(cg.style.getPropertyValue('--atlas'))].join());
    let fora = true; aceitar.set(pn, /net::ERR_FAILED/); await pn.route(/\/planta\/(base|gaiolas)\.webp/, r => (fora ? r.abort() : r.continue())); await pn.goto(PAINEL + '&mapa=2d');
    chk('sem a planta e sem as figuras: o painel abre com o dia', await esperar(pn, () => booted && figurasProntas && S.cages.length === 1, null, 15000) && await chegou() === 'false,false', await chegou());
    await pn.click('#bExp'); chk('e os botões respondem', await esperar(pn, () => !document.querySelector('#exped').hidden), null); await pn.keyboard.press('Escape'); fora = false;
    chk('a rede voltou: as duas entram sozinhas, sem recarregar a página', await esperar(pn, () => $('#base').naturalWidth > 0 && /blob:/.test(cg.style.getPropertyValue('--atlas')), null, 15000), await chegou()); aceitar.delete(pn);
  },
};
const LENTIDAO = {camera: 300, dia: 200, painel: 60, recarga: 300, semrede: 300, toques: 300, planta: 60};         // tempo de cada resposta do Google simulado, em ms

async function rodar(nome, video) {
  const m = await montar(vigiar, {atraso: LENTIDAO[nome], args: nome === 'camera' ? cameraFalsa(video) : []});
  try { await PARTES[nome](m); }
  catch (e) { falhas++; console.log(`FALHA (${nome}: o teste parou)`, e.stack.split('\n').slice(0, 6).join(' | ')); }
  await m.fechar();
}

(async () => {
  const quais = process.argv.slice(2).filter(x => PARTES[x]);
  const video = criarVideo([[QRG(11), 2]], 5);                                                          // o celular filma a mesma gaiola, parada, sem nunca sair da frente
  await Promise.all((quais.length ? quais : Object.keys(PARTES)).map(n => rodar(n, video)));
  chk('console sem erros nem avisos', sujeira.length === 0, sujeira.join('\n  '));
  fs.rmSync(path.dirname(video), {recursive: true, force: true});
  console.log(falhas ? `imprevistos: FALHAS: ${falhas}` : 'imprevistos: tudo certo', '· verificações ok:', ok);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
