// O que o teste e o fotógrafo do Galpão 4D têm em comum: um servidor com a pasta do projeto, o navegador com 3D por software e a
// página aberta num tamanho. Com passo: true, o tempo do galpão só anda quando se pede (pg.evaluate(s => V3.adiantar(s), 5)).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const {navegador} = require('./comum');
const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png'};
const CELULAR = {viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true};

async function abrirGalpao() {
  const srv = http.createServer((q, r) => {
    let rel = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (rel.endsWith('/')) rel += 'index.html';
    const f = path.join(RAIZ, rel); if (!f.startsWith(RAIZ + path.sep)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*'}); r.end(b); });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const br = await navegador().launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), sujeira = [];
  /** o: {tam: {width, height}, celular, passo, calmo, busca: {vista, hora, cena...}} */
  async function pagina(o = {}) {
    const ctx = await br.newContext(Object.assign({viewport: o.tam || {width: 1280, height: 720}}, o.celular ? CELULAR : {}, o.calmo ? {reducedMotion: 'reduce'} : {})), pg = await ctx.newPage(), qs = new URLSearchParams(o.busca || {});
    // os avisos do próprio 3D por software (sem placa de vídeo) não são da página
    pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) sujeira.push(m.type() + ': ' + m.text()); });
    pg.on('pageerror', e => sujeira.push('erro: ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' ')));
    if (o.passo) { qs.set('passo', '1'); await pg.addInitScript(() => { let s = 20261223; Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }); }      // sempre o mesmo sorteio: a foto de hoje compara com a de amanhã
    await pg.goto(`http://127.0.0.1:${srv.address().port}/galpao/?${qs}`); await pg.waitForSelector('#carga.fora, #carga.erro', {timeout: 120000, state: 'attached'}); return pg;
  }
  const naoMontou = pg => pg.evaluate(() => (window.V3 ? V3.erros : ['o 3D não abriu']).concat(document.querySelector('#carga').classList.contains('erro') ? [document.querySelector('#cargaT').textContent] : []));
  return {pagina, naoMontou, sujeira, br, fechar: async () => { await br.close(); srv.close(); }};
}
module.exports = {abrirGalpao, RAIZ};
