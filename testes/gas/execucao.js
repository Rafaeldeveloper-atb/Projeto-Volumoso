// Uma "execução do Apps Script" numa thread separada: cada pedido roda num contexto novo e fala com o
// lado do Google (na thread principal) por chamadas síncronas, como o script de verdade fala com a planilha.
'use strict';
const {parentPort, workerData, receiveMessageOnPort} = require('worker_threads');
const {novaExecucao, resposta} = require('./google');

const sinal = new Int32Array(workerData.sinal), porta = workerData.porta;
let atual = '';

function chamar(pedido) {
  Atomics.store(sinal, 0, 0);
  porta.postMessage({quem: atual, pedido});
  let m = null;
  while (!m) { Atomics.wait(sinal, 0, 0, 50); m = receiveMessageOnPort(porta); }
  const res = m.message;
  if (res.erro) throw new Error(res.erro);
  return res.r;
}

parentPort.on('message', job => {
  atual = workerData.nome + ':' + job.id;
  let r;
  try {
    const ctx = novaExecucao(chamar);
    r = resposta(job.metodo === 'GET' ? ctx.doGet(job.pedido) : ctx.doPost(job.pedido));
  } catch (e) {
    r = {status: 'falha-do-teste', msg: e.message};
  }
  parentPort.postMessage({id: job.id, r});
});
