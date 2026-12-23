// Câmera falsa para os testes de tela. O vídeo mostra o QR de uma gaiola e depois o QR de uma rua, em laço: o Chromium
// usa esse arquivo no lugar da câmera (--use-file-for-fake-video-capture), em formato Y4M (sem compressão).
// A foto é o que a câmera do aparelho entrega ao modo Foto do coletor (BMP, também sem compressão).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const qrcode = require('../../lib/qrcode.js');

const L = 480, A = 360, FPS = 10;

/** Imagem em tons de cinza (um byte por ponto): fundo branco e, se houver texto, o QR dele no meio. */
function luma(texto) {
  const y = Buffer.alloc(L * A, 255);
  if (texto) {
    const q = qrcode(0, 'M'); q.addData(texto); q.make();
    const n = q.getModuleCount(), m = Math.floor(Math.min(L, A) * 0.8 / (n + 8)), x0 = Math.floor((L - n * m) / 2), y0 = Math.floor((A - n * m) / 2);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c))
      for (let dy = 0; dy < m; dy++) y.fill(0, (y0 + r * m + dy) * L + x0 + c * m, (y0 + r * m + dy) * L + x0 + (c + 1) * m);
  }
  return y;
}
const quadro = texto => Buffer.concat([Buffer.from('FRAME\n'), luma(texto), Buffer.alloc(L * A / 2, 128)]);   // Y, depois U e V neutros

/** Foto com o QR do texto (sem texto: uma foto sem QR nenhum). Grava em arq e devolve o caminho. */
function criarFoto(texto, arq) {
  const y = luma(texto), linha = L * 3, cab = Buffer.alloc(54), px = Buffer.alloc(linha * A);
  cab.write('BM', 0); cab.writeUInt32LE(54 + px.length, 2); cab.writeUInt32LE(54, 10); cab.writeUInt32LE(40, 14);
  cab.writeInt32LE(L, 18); cab.writeInt32LE(-A, 22); cab.writeUInt16LE(1, 26); cab.writeUInt16LE(24, 28); cab.writeUInt32LE(px.length, 34);
  for (let i = 0; i < L * A; i++) px.fill(y[i], i * 3, i * 3 + 3);   // 24 bits por ponto, linhas de cima para baixo (altura negativa)
  fs.writeFileSync(arq, Buffer.concat([cab, px]));
  return arq;
}

/** Cria o vídeo: [texto, segundos] em sequência, com fps imagens por segundo. Devolve o caminho do arquivo. */
function criarVideo(cenas, fps = FPS) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'volumoso-camera-')), arq = path.join(pasta, 'camera.y4m');
  const partes = [Buffer.from(`YUV4MPEG2 W${L} H${A} F${fps}:1 Ip A1:1 C420jpeg\n`)];
  for (const [texto, s] of cenas) { const f = quadro(texto); for (let i = 0; i < Math.round(s * fps); i++) partes.push(f); }
  fs.writeFileSync(arq, Buffer.concat(partes));
  return arq;
}

/** Opções do Chromium para ele usar o vídeo no lugar da câmera, sem perguntar. */
const cameraFalsa = video => ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`];

module.exports = {criarVideo, criarFoto, cameraFalsa};
