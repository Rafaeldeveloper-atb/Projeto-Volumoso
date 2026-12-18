// Gera os QR das gaiolas e o QR da expedição. Os códigos saem do próprio servidor/Codigo.gs (gaiolaDoNumero),
// então o script, o site e estes arquivos nunca discordam.
// Uso, na pasta do projeto: node qr/gerar.js
// Gera:
//   - qr/gaiolas.csv: a lista, para abrir no Excel;
//   - qr/gaiolas/<código>.svg: um QR por gaiola;
//   - qr/expedicao.svg: o QR da expedição.
// São só os QR, sem layout de impressão: o layout (folha A4, A3 ou adesivo) fica para a próxima etapa.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const qrcode = require('../lib/qrcode.js');

function script() {
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'servidor', 'Codigo.gs'), 'utf8'), ctx);
  return ctx;
}

/** O QR em SVG: módulos pretos em fundo branco, com a margem de 4 módulos que o leitor precisa. Correção Q (aguenta risco). */
function svg(texto, titulo) {
  const q = qrcode(0, 'Q');
  q.addData(texto); q.make();
  const n = q.getModuleCount(), m = 4, t = n + 2 * m;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n;) {
      if (!q.isDark(r, c)) { c++; continue; }
      let k = c;
      while (k < n && q.isDark(r, k)) k++;
      d += `M${c + m} ${r + m}h${k - c}v1h-${k - c}z`;
      c = k;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${t * 8}" height="${t * 8}" shape-rendering="crispEdges">` +
    `<title>${titulo}</title><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>\n`;
}

/** Tudo o que vai para a pasta qr: {caminho dentro de qr/: conteúdo}. */
function gerar() {
  const S = script(), arquivos = {}, linhas = ['Código;ID;Conteúdo do QR'];
  for (let n = 1; n <= S.GAIOLAS; n++) {
    const g = S.gaiolaDoNumero(n), conteudo = JSON.stringify({id: g.id, name: g.name});
    arquivos[`gaiolas/${g.name}.svg`] = svg(conteudo, g.name);
    linhas.push(`${g.name};${g.id};"${conteudo.replace(/"/g, '""')}"`);
  }
  arquivos['gaiolas.csv'] = '\uFEFF' + linhas.join('\r\n') + '\r\n';
  arquivos['expedicao.svg'] = svg(JSON.stringify(S.EXPEDICAO), 'Expedição');
  return arquivos;
}

if (require.main === module) {
  const arquivos = gerar(), pasta = path.join(__dirname, 'gaiolas');
  fs.rmSync(pasta, {recursive: true, force: true});
  fs.mkdirSync(pasta);
  for (const [rel, conteudo] of Object.entries(arquivos)) fs.writeFileSync(path.join(__dirname, rel), conteudo);
  console.log(`qr: ${Object.keys(arquivos).length - 2} QR de gaiola em qr/gaiolas, a lista qr/gaiolas.csv e qr/expedicao.svg`);
}

module.exports = {gerar};
