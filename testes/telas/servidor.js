// Servidores locais para os testes de tela:
//  - o site (a pasta do projeto, como o GitHub Pages serve), com js/config.js apontando para o Google simulado;
//  - o "script.google.com" simulado: roda o servidor/Codigo.gs de verdade e responde como o Apps Script responde
//    (302 para o endereço de conteúdo, que devolve o JSON; CORS liberado só para pedidos simples, sem pré-consulta).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const {criarGoogle, scriptLocal, resposta} = require('../gas/google');

const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
               '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8'};

function acaoDoCorpo(corpo) { try { return JSON.parse(corpo).a || ''; } catch (e) { return '?'; } }
function ouvir(srv) { return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv.address().port))); }

/** opcoes.atraso: tempo de resposta do Google simulado (ms).
 *  estado.modo: 'normal' | 'fora' (o script devolve uma página de erro do Google) |
 *  'perder1' (a próxima gravação é feita, mas a resposta só sai depois de 11 s: o aparelho desiste e reenvia). */
async function iniciar(opcoes = {}) {
  const estado = {google: criarGoogle(), modo: 'normal', atraso: opcoes.atraso == null ? 250 : opcoes.atraso, pedidos: [], preconsultas: 0};
  const guardadas = new Map();
  let n = 0;

  // ---------- conteúdo (script.googleusercontent.com) ----------
  const conteudo = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const r = guardadas.get(u.searchParams.get('user_content_key'));
    guardadas.delete(u.searchParams.get('user_content_key'));
    if (!r) { res.writeHead(404, {'Access-Control-Allow-Origin': '*'}); return res.end(); }
    res.writeHead(200, {'Content-Type': r.tipo, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache, no-store, max-age=0, must-revalidate'});
    res.end(r.corpo);
  });
  const portaConteudo = await ouvir(conteudo);

  // ---------- script.google.com/macros/s/.../exec ----------
  const script = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (req.method === 'OPTIONS') { estado.preconsultas++; res.writeHead(405); return res.end(); }   // o Apps Script não atende pré-consulta
    if (u.pathname !== '/macros/s/TESTE/exec') { res.writeHead(404); return res.end(); }
    let corpo = '';
    req.on('data', c => (corpo += c));
    req.on('end', () => {
      const perder = estado.modo === 'perder1' && req.method === 'POST';
      if (perder) estado.modo = 'normal';
      const responder = () => {
        let saida;
        if (estado.modo === 'fora') saida = {tipo: 'text/html; charset=utf-8', corpo: '<!DOCTYPE html><html><body>Não foi possível abrir o arquivo no momento.</body></html>'};
        else {
          const p = Object.fromEntries(u.searchParams);
          const e = req.method === 'POST'
            ? {parameter: p, postData: {contents: corpo, length: corpo.length, type: req.headers['content-type'] || '', name: 'postData'}}
            : {parameter: p};
          estado.pedidos.push({metodo: req.method, tipo: req.headers['content-type'] || '', a: req.method === 'POST' ? acaoDoCorpo(corpo) : p.a, origem: req.headers.origin || ''});
          const ctx = scriptLocal(estado.google);                     // cada pedido é uma execução nova, como no Apps Script
          const r = resposta(req.method === 'POST' ? ctx.doPost(e) : ctx.doGet(e));
          saida = {tipo: 'application/json; charset=utf-8', corpo: JSON.stringify(r)};
        }
        const k = 'k' + (++n);
        guardadas.set(k, saida);
        const redirecionar = () => {
          res.writeHead(302, {Location: `http://127.0.0.1:${portaConteudo}/macros/echo?user_content_key=${k}`, 'Access-Control-Allow-Origin': '*'});
          res.end();
        };
        if (perder) setTimeout(redirecionar, 11000); else redirecionar();
      };
      setTimeout(responder, perder ? 0 : estado.atraso);
    });
  });
  const portaScript = await ouvir(script);
  const URL_SCRIPT = `http://127.0.0.1:${portaScript}/macros/s/TESTE/exec`;

  // ---------- o site ----------
  const site = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    let rel = decodeURIComponent(u.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    if (rel === '/js/config.js') {
      res.writeHead(200, {'Content-Type': TIPOS['.js']});
      return res.end(`window.CONFIG = { URL_SCRIPT: ${JSON.stringify(estado.semEndereco ? '' : URL_SCRIPT)} };\n`);
    }
    const arq = path.join(RAIZ, path.normalize(rel));
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end('não encontrado'); }
    res.writeHead(200, {'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream'});
    fs.createReadStream(arq).pipe(res);
  });
  const portaSite = await ouvir(site);

  const criarChave = () => scriptLocal(estado.google).doGet({parameter: {}});   // o primeiro acesso cria a chave e a aba Painel
  criarChave();
  return {
    estado,
    SITE: `http://127.0.0.1:${portaSite}/`,
    URL_SCRIPT,
    chave: () => estado.google.props.get('CHAVE'),
    zerar: () => { estado.google = criarGoogle(); criarChave(); },
    fechar: () => Promise.all([site, script, conteudo].map(s => new Promise(ok => { s.closeAllConnections && s.closeAllConnections(); s.close(ok); }))),
  };
}

module.exports = {iniciar};

if (require.main === module) {          // node testes/telas/servidor.js → para abrir no navegador e olhar
  iniciar().then(s => console.log(`site: ${s.SITE}\npainel: ${s.SITE}?k=${s.chave()}\ncoletor: ${s.SITE}coletor/?k=${s.chave()}`));
}
