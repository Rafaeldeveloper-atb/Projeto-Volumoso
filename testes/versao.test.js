// As páginas pedem cada arquivo com a versão do conteúdo (?v=...): confere que nenhuma ficou para trás.
'use strict';
const fs = require('fs'), path = require('path');
const {versionar, CITANTES} = require('./versao');
const RAIZ = path.join(__dirname, '..');

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 600)); } };

const erradas = versionar(false);
chk('toda citação com a versão do conteúdo (rode: node testes/versao.js)', erradas.length === 0, erradas);
for (const rel of CITANTES) {
  const t = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
  const sem = (t.match(/(?:src|href)="(?!https?:|#|mailto:)[^"]+\.(?:js|css)"/g) || []);
  chk(`${rel}: nenhum script ou estilo sem versão`, sem.length === 0, sem);
}
chk('o painel pede a planta com versão', /'planta\/base\.webp\?v=[0-9a-f]{8}'/.test(fs.readFileSync(path.join(RAIZ, 'js/painel/inicio.js'), 'utf8'))
  && /'planta\/gaiolas\.webp\?v=[0-9a-f]{8}'/.test(fs.readFileSync(path.join(RAIZ, 'js/painel/inicio.js'), 'utf8')), null);
chk('o painel pede o galpão 4D com versão', /'galpao\/index\.html\?v=[0-9a-f]{8}&painel'/.test(fs.readFileSync(path.join(RAIZ, 'js/painel/mapa4d.js'), 'utf8')), null);

console.log(falhas ? `versão: FALHAS: ${falhas}` : 'versão: tudo certo', '· verificações ok:', ok);
process.exit(falhas ? 1 : 0);
