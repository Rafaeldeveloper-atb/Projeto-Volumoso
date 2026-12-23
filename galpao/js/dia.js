// Galpão 4D do volumoso · DIA: a operação de agora, vista daqui. Só no modo painel (galpao/?painel); na página do galpão, o dia é sempre o começo.
'use strict';
V3.dia = {
  fase: () => 'inicio',                                                // 'inicio' | 'stage' | 'expedicao' | 'fim'
  ruas: () => [],                                                      // [{lado, rua, letras: ['VF'], gaiolas: 12}]
  faltam: () => [],                                                    // [{rota: 'VF4', n: 3, pontos: [[x, z], …]}]
  ultimo: () => null,                                                  // o último bip: {tipo: 'stage' | 'saida', lado, rua, x, z, ha: segundos}
  agora: () => Date.now(),                                             // a hora certa, em milissegundos
  aoMudar() {},                                                        // chama a função quando algo muda
};
