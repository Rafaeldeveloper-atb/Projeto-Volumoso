// Roda todos os testes, um depois do outro, com a saída de cada um. Termina com erro se algum falhar.
// Na pasta testes: npm install (uma vez), npx playwright install chromium (uma vez) e depois npm test.
'use strict';
const {spawnSync} = require('child_process');
const path = require('path');

const TESTES = ['motor', 'chave', 'dados', 'concorrencia', 'etiqueta', 'gaiolas', 'compat', 'versao', 'telas/telas'];
const falharam = [];
for (const t of TESTES) {
  console.log(`\n===== ${t}.test.js =====`);
  const r = spawnSync(process.execPath, [path.join(__dirname, t + '.test.js')], {stdio: 'inherit'});
  if (r.status !== 0) falharam.push(t);
}
console.log(falharam.length ? `\nFALHARAM: ${falharam.join(', ')}` : `\ntodos os ${TESTES.length} testes: tudo certo`);
process.exit(falharam.length ? 1 : 0);
