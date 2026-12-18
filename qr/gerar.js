// Gera os QR das gaiolas e o QR da expedição. Os códigos saem do próprio servidor/Codigo.gs (gaiolaDoNumero),
// então o script, o site e estes arquivos nunca discordam.
// Uso, na pasta do projeto: node qr/gerar.js
// Gera:
//   - qr/gaiolas.pdf: para imprimir; 2 QR por folha A4 (300 folhas), cada um com o código grande, corte no meio;
//   - qr/expedicao.pdf: o QR da expedição, 2 cópias numa folha;
//   - qr/gaiolas.csv: a lista, para abrir no Excel;
//   - qr/gaiolas/<código>.svg e qr/expedicao.svg: cada QR sozinho, para outro layout (adesivo, por exemplo).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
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

// ---------- PDF para imprimir: folha A4 em pé, uma etiqueta em cima e outra embaixo (corte na linha do meio) ----------
// Escrito à mão (o PDF é texto simples): sem biblioteca e sempre igual byte a byte, para o teste conferir.
const A4 = [595.28, 841.89], MEIO = A4[1] / 2, LADO = 250;          // em pontos (1 cm = 28,35 pontos); o QR tem 8,8 cm
// largura de cada letra nas fontes padrão do PDF (milésimos do tamanho), para centralizar o texto
const NEGRITO = {'-': 333, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556, '8': 556, '9': 556, A: 722, B: 722, C: 722, D: 722, E: 667,
  F: 611, G: 778, H: 722, I: 278, J: 556, K: 722, L: 611, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667,
  W: 944, X: 667, Y: 667, Z: 611, 'Ç': 722, 'Ã': 722};
const NORMAL = {' ': 278, '/': 278, '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556, '8': 556, '9': 556};
const largura = (t, letras, tam) => [...t].reduce((s, ch) => s + letras[ch], 0) * tam / 1000;
const num = v => (Math.round(v * 100) / 100).toString();
// texto de PDF em WinAnsi: Ç e Ã viram os bytes 307 e 303 (octal)
const textoPDF = t => t.replace(/[\\()]/g, ch => '\\' + ch).replace(/Ç/g, '\\307').replace(/Ã/g, '\\303');

/** Uma etiqueta: o código em letras grandes e o QR embaixo, centralizados na metade da folha que começa em "topo". */
function etiqueta(conteudo, rotulo, topo) {
  const q = qrcode(0, 'Q');
  q.addData(conteudo); q.make();
  const n = q.getModuleCount(), m = LADO / n, x0 = (A4[0] - LADO) / 2, y0 = topo - 125;
  let s = `BT /F1 56 Tf ${num((A4[0] - largura(rotulo, NEGRITO, 56)) / 2)} ${num(topo - 80)} Td (${textoPDF(rotulo)}) Tj ET\n`;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n;) {
      if (!q.isDark(r, c)) { c++; continue; }
      let k = c;
      while (k < n && q.isDark(r, k)) k++;
      s += `${num(x0 + c * m)} ${num(y0 - (r + 1) * m)} ${num((k - c) * m)} ${num(m + 0.05)} re\n`;   // um fio a mais: sem risco branco entre linhas
      c = k;
    }
  }
  return s + 'f\n';
}

/** O PDF: cada folha leva duas etiquetas [conteúdo do QR, texto] e o número da folha no canto. */
function pdf(etiquetas, titulo) {
  const folhas = [];
  for (let i = 0; i < etiquetas.length; i += 2) folhas.push(etiquetas.slice(i, i + 2));
  const partes = [], offsets = [];
  let tam = 0;
  const por = b => { partes.push(b); tam += b.length; };
  const obj = (id, corpo) => { offsets[id] = tam; por(Buffer.from(`${id} 0 obj\n`)); por(Buffer.isBuffer(corpo) ? corpo : Buffer.from(corpo)); por(Buffer.from('\nendobj\n')); };
  por(Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1'));
  const total = 6 + folhas.length * 2;                        // objetos 0 a 5, e mais dois por folha
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${folhas.length} /Kids [${folhas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(5, `<< /Title (${textoPDF(titulo)}) /Producer (Volumoso qr/gerar.js) >>`);
  folhas.forEach((par, i) => {
    const pagina = `${i + 1} / ${folhas.length}`;
    let s = par.map(([conteudo, rotulo], k) => etiqueta(conteudo, rotulo, k ? MEIO : A4[1])).join('');
    s += `0.6 G 0.8 w [6 4] 0 d 28 ${num(MEIO)} m ${num(A4[0] - 28)} ${num(MEIO)} l S\n`;             // linha de corte
    s += `0.45 g BT /F2 9 Tf ${num(A4[0] - 28 - largura(pagina, NORMAL, 9))} 18 Td (${pagina}) Tj ET\n`;
    const z = zlib.deflateSync(Buffer.from(s, 'latin1'), {level: 9});
    obj(6 + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`);
    obj(7 + i * 2, Buffer.concat([Buffer.from(`<< /Length ${z.length} /Filter /FlateDecode >>\nstream\n`), z, Buffer.from('\nendstream')]));
  });
  const xref = tam;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let id = 1; id < total; id++) x += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  por(Buffer.from(`${x}trailer\n<< /Size ${total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  return Buffer.concat(partes);
}

/** Tudo o que vai para a pasta qr: {caminho dentro de qr/: conteúdo}. */
function gerar() {
  const S = script(), arquivos = {}, linhas = ['Código;ID;Conteúdo do QR'], etiquetas = [];
  for (let n = 1; n <= S.GAIOLAS; n++) {
    const g = S.gaiolaDoNumero(n), conteudo = JSON.stringify({id: g.id, name: g.name});
    arquivos[`gaiolas/${g.name}.svg`] = svg(conteudo, g.name);
    linhas.push(`${g.name};${g.id};"${conteudo.replace(/"/g, '""')}"`);
    etiquetas.push([conteudo, g.name]);
  }
  const exp = JSON.stringify(S.EXPEDICAO);
  arquivos['gaiolas.csv'] = '\uFEFF' + linhas.join('\r\n') + '\r\n';
  arquivos['gaiolas.pdf'] = pdf(etiquetas, 'Volumoso - QR das gaiolas');
  arquivos['expedicao.svg'] = svg(exp, 'Expedição');
  arquivos['expedicao.pdf'] = pdf([[exp, 'EXPEDIÇÃO'], [exp, 'EXPEDIÇÃO']], 'Volumoso - QR da expedição');
  return arquivos;
}

if (require.main === module) {
  const arquivos = gerar(), pasta = path.join(__dirname, 'gaiolas');
  fs.rmSync(pasta, {recursive: true, force: true});
  fs.mkdirSync(pasta);
  for (const [rel, conteudo] of Object.entries(arquivos)) fs.writeFileSync(path.join(__dirname, rel), conteudo);
  console.log('qr: qr/gaiolas.pdf (2 por folha), qr/expedicao.pdf, qr/gaiolas.csv e um SVG por QR em qr/gaiolas');
}

module.exports = {gerar, A4, MEIO};
