// O que os testes de tela têm em comum: os aparelhos, os QR das placas e das gaiolas, as esperas, a vigia do console, um dia
// montado do zero (o Google simulado, o navegador e outro aparelho falando com a planilha) e o que se faz com um coletor.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const {iniciar} = require('./servidor');
const {scriptLocal, clienteDe} = require('../gas/google');

const RAIZ = path.join(__dirname, '..', '..');
const ZEBRA = 'Mozilla/5.0 (Linux; Android 11; TC52 Build/11-49-09.00-RG-U00-STD-HEL-04; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.230 Mobile Safari/537.36';
const PIXEL = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const TAM = {
  computador: {viewport: {width: 1440, height: 900}},
  coletor: {userAgent: ZEBRA, viewport: {width: 360, height: 640}, deviceScaleFactor: 2, isMobile: true, hasTouch: true},
  celular: {userAgent: PIXEL, viewport: {width: 412, height: 860}, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true},
};

// Os QR das placas vêm de js/dados.js (a mesma lista do script): nenhum id ou nome escrito à mão nos testes.
const D = {};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'js', 'dados.js'), 'utf8'), {window: D});
const qrDe = (tipo, lado, rua) => { const z = D.ZONAS.find(x => x.tipo === tipo && x.lado === lado && x.rua === rua); return JSON.stringify({id: z.id, name: z.name}); };
// Os QR das gaiolas e o da expedição vêm do próprio script (servidor/Codigo.gs), como os arquivos de qr/.
const SG = {};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'servidor', 'Codigo.gs'), 'utf8'), SG);
const QRG = n => { const g = SG.gaiolaDoNumero(n); return JSON.stringify({id: g.id, name: g.name}); }, nomeG = n => SG.gaiolaDoNumero(n).name;
const EXPED = JSON.stringify(SG.EXPEDICAO);

function navegador() {
  try { return require('playwright').chromium; }
  catch (e) {
    console.log('telas: falta o Playwright. Na pasta testes, rode "npm install" e depois "npx playwright install chromium".');
    process.exit(1);
  }
}

const txt = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.trim() : ''; }, sel);
const texto = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.trim() : ''; }, sel);   // como está escrito (sem as maiúsculas do CSS)
async function esperar(pg, fn, arg, ms = 10000) {
  try { await pg.waitForFunction(fn, arg, {timeout: ms, polling: 50}); return true; } catch (e) { return false; }
}
const conectado = (pg, ms) => esperar(pg, () => document.querySelector('#netT').textContent === 'conectado' && document.querySelector('#aviso').hidden, null, ms);

/** Console: nenhum erro, nenhum aviso. aceitar: página → linhas de rede do navegador enquanto o teste corta a rede. */
function criarVigia() {
  const sujeira = [], aceitar = new Map();
  const vigiar = (nome, pg) => {
    pg.on('console', m => {
      if (m.type() !== 'error' && m.type() !== 'warning') return;
      const re = aceitar.get(pg);
      if (!(re && re.test(m.text()))) sujeira.push(`${nome} · ${m.type()}: ${m.text()}`);
    });
    pg.on('pageerror', e => sujeira.push(`${nome} · erro: ${e.message}`));
    return pg;
  };
  return {sujeira, aceitar, vigiar};
}

/** Um dia do zero. outro: um bip de outro aparelho, direto na planilha. args: opções do navegador (a câmera falsa).
 *  abrir(nome, tamanho, endereço, extra): extra.antes é um código que roda na página antes de tudo. */
async function montar(vigiar, {atraso = 300, args = []} = {}) {
  const s = await iniciar({atraso}), br = await navegador().launch({args}), planilha = clienteDe(scriptLocal(s.estado.google), s.chave());
  let serie = 0;
  const outro = (acao, d) => planilha(acao, Object.assign({dev: 'X1', nome: 'Outro coletor', origem: 'coletor', uid: `outro-${++serie}`}, d));
  const gaiolas = () => planilha('estado').cages, daGaiola = n => gaiolas().filter(c => c.g === nomeG(n)).pop() || {}, vezes = n => gaiolas().filter(c => c.g === nomeG(n)).length;
  const noStage = (n, rota, zona) => outro('stage', {raw: rota, gaiola: QRG(n), zona, confirmar: true});
  const aCaminho = (n, rota, zona) => { noStage(n, rota, zona); return outro('saida', {gaiola: QRG(n), expedicao: EXPED}); };
  const novoDia = () => outro('novoDia', {origem: 'painel', dev: 'OUTRO-PC', nome: 'Painel'});
  const abrir = async (nome, tam, url, extra) => {
    const {antes, ...opcoes} = extra || {}, ctx = await br.newContext(Object.assign({}, TAM[tam], opcoes));
    if (antes) await ctx.addInitScript(antes.f, antes.x);
    const pg = vigiar(nome, await ctx.newPage()); pg.setDefaultTimeout(8000); await pg.goto(url); return pg;
  };
  const fechar = async () => { await br.close(); await s.fechar(); };
  return {s, br, planilha, outro, gaiolas, daGaiola, vezes, noStage, aCaminho, novoDia, abrir, fechar, PAINEL: `${s.SITE}?k=${s.chave()}`, COLETOR: `${s.SITE}coletor/?k=${s.chave()}`};
}

// ---------- o que se faz com um coletor ----------
/** Bipa como o leitor: texto e Enter, sem esperar nada da tela. */
async function bipe(co, t) {
  await co.waitForFunction(() => document.activeElement && document.activeElement.id === 'wedge', null, {timeout: 5000});
  await co.keyboard.type(t, {delay: 1}); await co.keyboard.press('Enter');
}
async function stage(co, n, rota, zona) {
  await bipe(co, QRG(n));
  await co.waitForFunction(() => document.activeElement.id === 'rotaV', null, {timeout: 5000});
  await co.fill('#rotaV', rota); await co.press('#rotaV', 'Enter');
  await bipe(co, zona);
}
const tocar = async (co, sel) => { await co.waitForTimeout(500); await co.click(sel); };       // depois da guarda contra toque duplo
const tela = co => co.evaluate(() => ({view: M.view, passo: M.step, rt: (document.querySelector('#body .rt') || {}).textContent || '', dest: (document.querySelector('#body .dest') || {}).textContent || '',
  det: (document.querySelector('#body .det') || {}).textContent || '', dica: (document.querySelector('#body .dica') || {}).textContent || '', p: (document.querySelector('#body .ask p') || {}).textContent || '',
  tag: (document.querySelector('#body .gchip .tag') || {}).textContent || '', net: document.querySelector('#netT').textContent, tarde: document.querySelector('#tarde').hidden ? '' : document.querySelector('#tarde').textContent,
  toast: document.querySelector('#toast').classList.contains('on') ? document.querySelector('#toast').textContent : ''}));
const naTela = (co, v, rt, ms) => esperar(co, ([v, rt]) => M.view === v && (!rt || (document.querySelector('#body .rt') || {}).textContent === rt), [v, rt || ''], ms || 3000);
const filaVazia = (co, ms) => esperar(co, () => !FILA.length, null, ms || 25000);
/** Este coletor fica sem saber do que os outros fazem: espera a consulta que já saiu e não faz outra. */
const semConsulta = co => co.evaluate(async () => { clearTimeout(pollT); await pollP; await new Promise(ok => setTimeout(ok, 30)); clearTimeout(pollT); });

module.exports = {RAIZ, TAM, D, qrDe, SG, QRG, nomeG, EXPED, navegador, txt, texto, esperar, conectado, criarVigia, montar, bipe, stage, tocar, tela, naTela, filaVazia, semConsulta};
