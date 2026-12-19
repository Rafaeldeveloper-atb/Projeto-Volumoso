// Endereço com versão: as páginas pedem cada arquivo como arquivo.js?v=<8 letras tiradas do conteúdo>.
// O GitHub Pages deixa os arquivos guardados no navegador por até 10 min. Com a versão no endereço, logo depois de
// publicar, o navegador nunca junta um arquivo novo com outro velho (um painel meio novo, meio velho, quebra).
// Depois de mudar qualquer arquivo do site: node testes/versao.js   (o versao.test.js avisa se ficou para trás).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
// Quem cita outros arquivos. O inicio.js (pede a planta por fetch) vem antes do index.html, que cita o inicio.js.
const CITANTES = ['js/painel/inicio.js', 'index.html', 'coletor/index.html', 'teste/index.html'];
const REF = /(["'])((?:\.\.\/)?(?:js|css|lib|planta)\/[\w/.-]+?\.(?:js|css|webp))(?:\?v=([0-9a-f]{8}))?\1/g;
const marca = arq => crypto.createHash('sha1').update(fs.readFileSync(arq)).digest('hex').slice(0, 8);

/** Devolve as citações com versão errada; com gravar, corrige os arquivos. */
function versionar(gravar) {
  const erradas = [];
  for (const rel of CITANTES) {
    const arq = path.join(RAIZ, rel), base = rel.endsWith('.html') ? path.dirname(arq) : RAIZ;   // o js roda na página da raiz
    const antes = fs.readFileSync(arq, 'utf8');
    const depois = antes.replace(REF, (m, q, p, v) => {
      const alvo = path.join(base, p);
      if (!fs.existsSync(alvo)) { erradas.push(`${rel}: ${p} não existe`); return m; }
      const h = marca(alvo);
      if (v !== h) erradas.push(`${rel}: ${p}`);
      return `${q}${p}?v=${h}${q}`;
    });
    if (gravar && depois !== antes) fs.writeFileSync(arq, depois);
  }
  return erradas;
}
module.exports = {versionar, CITANTES};

if (require.main === module) {
  const e = versionar(true);
  console.log(e.length ? `versão atualizada em ${e.length} ${e.length === 1 ? 'citação' : 'citações'}` : 'versões já em dia');
}
