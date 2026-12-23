// Fotógrafo do Galpão 4D: tira foto de qualquer vista, hora ou momento de uma cena, sem precisar de placa de vídeo.
//   node testes/foto-galpao.js --vista flow --hora 22.5                    uma foto (vistas: geral, planta, B, A, esteira, flow, big, dentro)
//   node testes/foto-galpao.js --cena stage --em 6                         a cena no segundo 6
//   node testes/foto-galpao.js --cena stage --de 0 --ate 20 --cada 2       uma tira com várias fotos: é assim que se confere movimento
//   --perto x,y,z,ax,ay,az,abertura   câmera em (x, y, z) olhando para (ax, ay, az), em unidades do galpão (1 = 40 cm)
//   --gaiola B3r7   com --cena stage ou saida: a gaiola por onde a cena começa (Lado B, rua 3; r fileira, i ilhota, s sombra; lugar 7)
//   --js "código"   roda na página antes da foto (V3 está à mão)     --cel   tela de celular     --com-tela   mostra botões e linha do tempo
//   --tam 1280x720  --rapido (sombra simples, bem mais veloz)  --saida arquivo.png  (padrão: testes/telas/prints/galpao.png)
// Mostra também os erros da página; sai com erro se houver algum.
'use strict';
const fs = require('fs'), path = require('path');
const {abrirGalpao} = require('./telas/galpao');
const op = {}, a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) op[a[i].slice(2)] = a[i + 1] !== undefined && !/^--[a-z]/.test(a[i + 1]) ? a[++i] : true;
const [W, H] = String(op.tam || (op.ate ? '640x360' : '1280x720')).split('x').map(Number), SAIDA = path.resolve(op.saida || path.join(__dirname, 'telas', 'prints', 'galpao.png'));

(async () => {
  const g = await abrirGalpao(), busca = {}; for (const k of ['vista', 'hora', 'cena']) if (op[k]) busca[k] = op[k]; if (op.gaiola) busca.de = op.gaiola; if (op.rapido || op.ate) busca.rapido = 1; if (!op['com-tela']) busca.semui = 1; if (!op.vista && !op.cena) busca.vista = 'geral';
  const pg = await g.pagina({tam: {width: W, height: H}, celular: !!op.cel, passo: true, busca});
  const camera = () => op.perto && pg.evaluate(v => { V3.travado = true; const [x, y, z, ax, ay, az, f] = v; V3.cam.position.set(x, y, z); V3.ctl.target.set(ax, ay, az); V3.cam.fov = f || 40; V3.cam.updateProjectionMatrix(); V3.cam.lookAt(V3.ctl.target); }, op.perto.split(',').map(Number));
  await camera(); if (op.js) await pg.evaluate(op.js);
  const de = Number(op.ate ? op.de || 0 : op.em || 0.5), ate = Number(op.ate || de), cada = Number(op.cada || 1), fotos = []; let t = 0;
  fs.mkdirSync(path.dirname(SAIDA), {recursive: true});
  for (let s = de; s <= ate + 1e-6; s += cada) { if (s > t) { await pg.evaluate(x => V3.adiantar(x), s - t); t = s; } if (op.perto) { await camera(); await pg.evaluate(() => V3.adiantar(0.034)); } if (await pg.$('.replica.on')) await pg.waitForTimeout(700); fotos.push({s, b: await pg.screenshot()}); }      // a réplica do sistema anda no tempo de verdade
  if (fotos.length === 1) fs.writeFileSync(SAIDA, fotos[0].b);
  else {                                                              // a tira: as fotos lado a lado, cada uma com o segundo dela
    const col = Math.ceil(Math.sqrt(fotos.length * (H / W) * 1.6)), tira = await (await g.br.newContext({viewport: {width: col * W, height: Math.ceil(fotos.length / col) * H}})).newPage();
    await tira.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;font:700 22px sans-serif">' + fotos.map(f => `<div style="position:relative;width:${W}px;height:${H}px"><img src="data:image/png;base64,${f.b.toString('base64')}" style="width:100%"><b style="position:absolute;left:8px;top:6px;padding:2px 8px;background:#ffe600">${f.s.toFixed(1)} s</b></div>`).join('')); await tira.screenshot({path: SAIDA});
  }
  const ruins = g.sujeira.concat((await g.naoMontou(pg)).map(e => 'não montou: ' + e)), passos = await pg.evaluate(() => V3.cenas.diario.map(d => `${d.cena} ${d.n}: ${d.texto}`));
  console.log(`foto: ${SAIDA}`); if (passos.length) console.log('passos:\n  ' + passos.join('\n  ')); console.log(ruins.length ? 'PROBLEMAS:\n  ' + ruins.join('\n  ') : 'console limpo'); await g.fechar(); process.exit(ruins.length ? 1 : 0);
})().catch(e => { console.error('falhou:', e.message); process.exit(2); });
