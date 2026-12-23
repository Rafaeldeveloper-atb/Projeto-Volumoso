// Endereço com versão: as páginas pedem cada arquivo como arquivo.js?v=<8 letras tiradas do conteúdo>.
// O GitHub Pages deixa os arquivos guardados no navegador por até 10 min. Com a versão no endereço, logo depois de
// publicar, o navegador nunca junta um arquivo novo com outro velho (um painel meio novo, meio velho, quebra).
// Depois de mudar qualquer arquivo do site: node testes/versao.js   (o versao.test.js avisa se ficou para trás).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
// Quem cita outros arquivos, na ordem: quem é citado vem antes de quem cita. O galpão vem primeiro; depois o mapa4d.js (abre o galpão num
// quadro) e o inicio.js (pede a planta por fetch) e, por último, as páginas.
const CITANTES = ['galpao/replica/abrir.js', 'galpao/replica/index.html', 'galpao/index.html', 'js/painel/mapa4d.js', 'js/painel/inicio.js', 'index.html', 'coletor/index.html', 'teste/index.html'];
const REF = /(["'}])((?:\.\.\/)?(?:js|css|lib|planta|cenas|galpao)\/[\w/.-]+?\.(?:js|css|webp|html)|abrir\.js)(?:\?v=([0-9a-f]{8}))?(?=["'&])/g;
const marca = arq => crypto.createHash('sha1').update(fs.readFileSync(arq)).digest('hex').slice(0, 8);

/** Devolve as citações com versão errada; com gravar, corrige os arquivos. */
function versionar(gravar) {
  const erradas = [];
  for (const rel of CITANTES) {
    const arq = path.join(RAIZ, rel), base = rel.endsWith('.html') ? path.dirname(arq) : RAIZ;   // o js cita a partir da raiz
    const antes = fs.readFileSync(arq, 'utf8');
    const depois = antes.replace(REF, (m, q, p, v) => {
      const alvo = path.join(base, p);
      if (!fs.existsSync(alvo)) { erradas.push(`${rel}: ${p} não existe`); return m; }
      const h = marca(alvo);
      if (v !== h) erradas.push(`${rel}: ${p}`);
      return `${q}${p}?v=${h}`;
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
