// Galpão 4D do volumoso · PONTE: a conversa com o painel do sistema, que abre o galpão num quadro do mesmo endereço (galpao/?painel). O painel
// deixa um objeto na janela dele (MAPA4D, em js/painel/mapa4d.js) e chama as funções daqui. Página de outro endereço não alcança nada disto, e
// a chave da planilha nunca passa por aqui. Na página do galpão, sem painel, as chamadas não fazem nada.
'use strict';
V3.ponte = (() => {
  let painel = null; if (V3.cfg.painel) try { painel = parent !== window && parent.MAPA4D || null; } catch (e) { painel = null; }      // dentro de outro site: sem painel
  const avisar = f => o => { if (painel && painel[f]) painel[f](o); };
  return {
    versao: 2,                                                         // o painel confere: muda quando a conversa muda
    // ---------- daqui para o painel ----------
    tocou: avisar('tocou'),                                            // {tipo: 'gaiola', id} | {tipo: 'rua', lado, rua} | {tipo: 'xpt', lado} | {tipo: 'area', nome: 'big' | 'tint'} | {tipo: 'nada'}
    tecla: avisar('tecla'),                                            // 'Escape': o painel decide o que fechar
    filme: avisar('filme'),                                            // quem tomou a tela inteira: 'abertura', true (modo standby) ou 'passeio'; false: acabou
    saiu: avisar('saiu'),                                              // quem está olhando mexeu na câmera
    caiu: avisar('caiu'),                                              // o galpão não montou ou parou: o motivo
    montou: avisar('montou'),                                          // tudo no lugar: o painel manda o dia, que já entra no primeiro quadro
    acabouSaida: avisar('acabouSaida'),                                // a gaiola da saída dada no painel já foi embora da rua. true: o painel leva a câmera para onde ele está; false: alguém já pegou a câmera
    // ---------- do painel para cá ----------
    estado(d) { if (V3.dia && V3.dia.receber) V3.dia.receber(d); },    // {ini, agora, cages, ev}, no formato da planilha. Pode chegar com os arquivos do galpão ainda carregando: em montou o painel manda de novo
    /** O próprio painel stageou: a gaiola c acende já, com o arco de onde ela veio (de), sem esperar a planilha responder. c e de: {side, rua, area, pos}. */
    entrou(c, de) { if (V3.dia.entrou) V3.dia.entrou(c, de); },
    /** O próprio painel deu a saída destas gaiolas (ids): quem bipa aparece com a prancheta, outra pessoa empurra a gaiola, e a câmera fica ali, sem esperar a planilha
     *  responder. Quando elas vão embora da rua, acabouSaida. false: nada se anima (outra rua, janela por cima, pouco movimento), e o painel segue como sempre. */
    darSaida(ids) { const l = V3.dia.darSaida ? V3.dia.darSaida(ids) : []; if (l.length) V3.diretor.acompanhar(l); return l.length > 0; },
    retrato: () => (V3.dia.retrato ? V3.dia.retrato() : []),           // o que está na tela, gaiola por gaiola
    cobrir(on) { if (V3.dia.cobrir) V3.dia.cobrir(on); },              // uma janela cheia do painel abriu ou fechou por cima
    /** Para onde olhar: uma vista de V3.vistas ou {tipo: 'gaiolas', ids}. */
    ver(v, o) { const p = v.tipo === 'gaiolas' && V3.dia.onde(v.ids); if (p) V3.rotulos.olhar(v.ids); return V3.vistas.ir(!p ? v : p.length ? {tipo: 'pontos', pontos: p} : {tipo: 'geral'}, o); },
    /** O que se lê em cima do mapa, e o que fica em foco: ver o começo de js/rotulos.js. */
    mostrar(o) { V3.rotulos.mostrar(o); },
    /** O painel aponta uma rua ({lado, rua}), uma gaiola ({id}) ou nada (null). */
    acender(o) { V3.rotulos.acender(o); },
    livre: () => (painel ? painel.livre() : null),                     // a parte da tela que o painel não cobre
    ocioso: () => !(painel && painel.ocioso) || painel.ocioso(),       // só o mapa na tela, sem nenhuma janela aberta: o modo standby pode começar
  };
})();
if (V3.cfg.painel) V3.modulo('ponte', V3 => {
  const inteira = V3.areaLivre; V3.areaLivre = () => V3.ponte.livre() || inteira();
  // a placa de vídeo soltou o galpão: ele se refaz sozinho e só chama a planta, com V3.ponte.caiu('placa'), se em 2 segundos ela não voltar (js/fluidez.js)
  if (V3.gaiolas && V3.dia && V3.dia.receber && V3.vistas && V3.diretor && V3.cenas) V3.ponte.montou(); else V3.ponte.caiu('montagem');
}, 99);
