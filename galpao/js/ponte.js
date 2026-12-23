// Galpão 4D do volumoso · PONTE: a conversa com o painel do sistema, que abre o galpão num quadro (galpao/?painel). O painel manda o dia da
// planilha; daqui voltam os toques, a tecla Esc e os avisos. Na página do galpão, sem painel, ninguém escuta: as chamadas não fazem nada.
'use strict';
V3.ponte = {
  tocou() {},                                                          // {tipo: 'gaiola', id} | {tipo: 'rua', lado, rua} | {tipo: 'xpt', lado} | {tipo: 'area', nome: 'big' | 'tint'} | {tipo: 'nada'}
  tecla() {},                                                          // 'Escape': o painel decide o que fechar
  filme() {},                                                          // o passeio começou (true) ou terminou (false)
  saiu() {},                                                           // quem está olhando mexeu na câmera
  caiu() {},                                                           // o galpão não montou: o motivo
  estado() {},                                                         // {ini, agora, cages, ev}, no formato da planilha
  retrato: () => [],                                                   // o que está na tela, gaiola por gaiola
};
