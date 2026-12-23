// Galpão 4D do volumoso · DIRETOR: recebe cada bip de verdade e decide quem anima, em que ordem e com que limite. Quem conta gaiola e escolhe
// lugar é o painel: aqui só entra o movimento. Se nada disto rodar, o mapa continua certo.
'use strict';
V3.modulo('diretor', V3 => {
  V3.diretor = {
    bipouStage() {},                                                   // (g, {dev}): g já está no lugar e já mostra a rota
    bipouSaida: () => false,                                           // (g, {dev}): true = "assumi, e apago no fim"; qualquer outra resposta: quem chamou apaga na hora
    desfez() {},                                                       // (id): a pessoa daquele bip vai embora e a gaiola que estava andando some
    limpar() {},                                                       // novo dia, aba escondida, janela cheia por cima: para tudo
    andando: () => V3.saida.indo().length,                             // quantas gaiolas estão em movimento
    indo: () => V3.saida.indo(),                                       // [{x, z, lado}] de cada uma
  };
}, 74);
