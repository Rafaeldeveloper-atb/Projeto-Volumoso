// Roda todos os testes e mostra a saída de cada um. Termina com erro se algum falhar.
// Os testes não dependem um do outro: os rápidos rodam juntos, e depois os três de tela, dois por vez (uns 2 minutos ao todo).
// Na pasta testes: npm install (uma vez), npx playwright install chromium (uma vez) e depois npm test.
'use strict';
const {spawn} = require('child_process');
const path = require('path');

const RAPIDOS = ['motor', 'previsao', 'chave', 'dados', 'concorrencia', 'etiqueta', 'gaiolas', 'compat', 'versao'], TELAS = ['telas/telas', 'telas/fluxo', 'telas/imprevistos'];
const falharam = [];
/** Roda até n testes ao mesmo tempo; a saída de cada um sai inteira, quando ele termina. */
async function rodar(testes, n) {
  const fila = testes.slice();
  await Promise.all(Array.from({length: n}, async () => {
    for (let t = fila.shift(); t; t = fila.shift()) {
      const texto = [], p = spawn(process.execPath, [path.join(__dirname, t + '.test.js')]);
      p.stdout.on('data', d => texto.push(d)); p.stderr.on('data', d => texto.push(d));
      const saiu = await new Promise(fim => p.on('close', fim));
      console.log(`\n===== ${t}.test.js =====\n${Buffer.concat(texto).toString().trimEnd()}`);
      if (saiu !== 0) falharam.push(t);
    }
  }));
}
(async () => {
  await rodar(RAPIDOS, 4);
  await rodar(TELAS, 2);
  console.log(falharam.length ? `\nFALHARAM: ${falharam.join(', ')}` : `\ntodos os ${RAPIDOS.length + TELAS.length} testes: tudo certo`);
  process.exit(falharam.length ? 1 : 0);
})();
