// Roda todos os testes e mostra a saída de cada um. Termina com erro se algum falhar.
// Os testes não dependem um do outro: os rápidos rodam juntos; depois os de tela, dois por vez (um por vez em máquina de poucos
// núcleos, senão o relógio deles acusa demora); por último, sozinhos, os do 3D (uns 20 minutos).
// Na pasta testes: npm install (uma vez), npx playwright install chromium (uma vez) e depois npm test.
'use strict';
const {spawn} = require('child_process');
const os = require('os'), path = require('path');

const RAPIDOS = ['motor', 'previsao', 'chave', 'dados', 'concorrencia', 'etiqueta', 'gaiolas', 'compat', 'versao', 'ritmo'], TELAS = ['telas/telas', 'telas/fluxo', 'telas/imprevistos', 'telas/ficha', 'telas/caminho'], EM_3D = ['telas/galpao', 'telas/dia', 'telas/sombra-cheia', 'telas/ponte', 'telas/rotulos', 'telas/luzes', 'telas/diretor', 'telas/vistas', 'telas/abertura', 'telas/peso', 'telas/entorno', 'telas/painel4d', 'telas/tablet', 'telas/dia-inteiro', 'telas/turno'];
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
  await rodar(TELAS, os.cpus().length < 4 ? 1 : 2);
  await rodar(EM_3D, 1);
  console.log(falharam.length ? `\nFALHARAM: ${falharam.join(', ')}` : `\ntodos os ${RAPIDOS.length + TELAS.length + EM_3D.length} testes: tudo certo`);
  process.exit(falharam.length ? 1 : 0);
})();
