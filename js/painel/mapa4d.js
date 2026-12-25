// Painel · o mapa 4D, o padrão do painel: o galpão (pasta galpao/) aberto num quadro, no lugar da planta. O painel diz a verdade e o galpão mostra: daqui vai o dia
// da planilha (nunca a chave), e de lá voltam os toques. Se o galpão não abrir, travar ou perder a placa de vídeo, a planta de sempre entra
// sozinha, como reserva, em até 3 segundos. Entra também se o aparelho passar meio minuto sem dar conta dele (galpao/js/fluidez.js).
// No endereço: ?mapa=2d abre com a planta de antes, que ficou de reserva; ?mapa=4d ou nada, com o galpão (o MAPA_PADRAO).
'use strict';
const MAPA_PADRAO = '4d';
const MAPA4D = window.MAPA4D = (() => {
  const GALPAO = 'galpao/index.html?v=08366a4f&painel', VERSAO = 2;      // VERSAO: a da conversa, igual à de galpao/js/ponte.js
  const PASSO = 500, PARADO = 4;                                       // olha se o galpão está vivo a cada PASSO ms; PARADO olhadas sem um quadro novo: travou
  const SEM_ANDAR = 15000, NO_MAXIMO = 45000;                          // a paciência com a carga: sem nenhum avanço, e no máximo
  const ERROS = 3, JANELA = 5000;                                      // três erros em 5 s: alguma coisa quebrou de vez
  const ESPERA = 12000;                                                // carga mais comprida que isto: as barras do painel entram, e não há voo de abertura (galpao/js/app.js conta o mesmo tempo)
  const RESERVA = 3000;                                                // a planta de reserva (600 KB) só vem com o galpão já quieto: nada baixa nem se abre enquanto a câmera voa e as barras entram
  const VOLTAS = [5000, 60000, 300000, 600000], FIRME = 600000;        // depois de cair ele tenta voltar, por trás da planta: em 5 s, 1 min, 5 min e, daí em diante, a cada 10 min. Dez minutos firme zeram a conta
  const DA_REDE = /^(página|versão|demora|parou|erro|montagem)$/, TENTATIVAS = 3;      // não abriu nem uma vez por um destes: pode ter sido a rede ou um susto do aparelho, e ele tenta mais três vezes. Sem placa de vídeo ou sem 3D, não adianta
  const PESADO = 'galpao4d.pesado', hoje = () => new Date().toDateString(), pesadoHoje = () => { try { const v = JSON.parse(localStorage.getItem(PESADO)); return v && v.dia === hoje() ? +v.vezes || 0 : 0; } catch (e) { return 0; } };      // quantas vezes, hoje, o galpão ficou pesado neste aparelho
  const url = new URLSearchParams(location.search), pedido = url.get('mapa');
  const quer = !window.REPLICA && (pedido === '4d' || pedido === '2d' ? pedido : pesadoHoje() > 1 ? '2d' : MAPA_PADRAO) === '4d';      // REPLICA: é o galpão que está mostrando o painel, numa cena
  const deTeste = ['rapido', 'semao'].filter(k => url.has(k)).map(k => '&' + k).join('');                      // imagem simples, para os testes sem placa de vídeo
  let quadro = null, fase = 'fora', relogio = 0, vigia = null, voltas = 0, volta = 0, pesou = pesadoHoje(), abriuUmaVez = false, reserva = 0;      // fase: 'fora' | 'montando' | 'vivo'; pesou: quantas vezes o aparelho não deu conta; volta: o relógio da próxima tentativa
  let desde = 0, andou = 0, olhou = 0, ultimo = -1, parado = 0, janelaAnda = false, erros = [], nasceu = 0, mostrado = '', aceso = 'null', coberto = false, cheio = false, abre = false;      // cheio: o passeio está com a tela inteira; abre: o galpão que vai nascer começa com o voo da abertura
  const la = () => { try { return quadro && quadro.contentWindow.V3 || null; } catch (e) { return null; } };      // página de erro do navegador: não dá para olhar dentro
  /** Chama o galpão sem deixar um erro de lá atrapalhar o painel. false: deu erro. */
  const pedir = f => { const V = la(); if (!V || !V.ponte) return true; try { f(V); return true; } catch (e) { console.error(e); return false; } };
  const vivo = () => fase === 'vivo', naTela = () => document.body.classList.contains('m4d'), abrindo = () => document.body.classList.contains('m4d-abre');
  const cheia = () => $$('.sheet').some(e => !e.hidden);               // Ver tudo, Expedição ou Vagas por cima do mapa

  /** A planta fica pronta para entrar, se o galpão cair. */
  const guardarReserva = () => { clearTimeout(reserva); reserva = setTimeout(carregarPlanta, RESERVA); };

  function criar() {
    quadro = document.createElement('iframe'); quadro.title = 'Galpão 4D do volumoso'; quadro.src = GALPAO + deTeste + (abre ? '&abertura' : ''); abre = false;
    fase = 'montando'; desde = andou = olhou = performance.now(); ultimo = -1; parado = 0; erros = [];
    quadro.addEventListener('load', chegou); map.append(quadro); clearInterval(relogio); relogio = setInterval(olhar, PASSO);
  }
  function chegou() {
    const V = la(); if (!V || !V.ponte || quadro.contentWindow.FALTOU) { cair('página'); return; } if (V.ponte.versao !== VERSAO) { cair('versão'); return; }
    quadro.contentWindow.addEventListener('error', () => { const agora = performance.now(); erros = erros.filter(t => agora - t < JANELA).concat(agora); if (erros.length >= ERROS) cair('erro'); });
    quadro.contentWindow.addEventListener('pointermove', mostrarSair, {passive: true});
  }
  /** O galpão está vivo enquanto desenha. Aba escondida, ou a janela inteira parada, não é defeito dele. */
  function olhar() {
    const V = la(), agora = performance.now(), dormiu = agora - olhou > 5000; olhou = agora;      // dormiu: o aparelho parou a página inteira por um tempo (outro aplicativo na frente)
    if (document.hidden || dormiu) { desde += agora - andou; andou = agora; parado = 0; janelaAnda = false; return; }
    if (fase === 'montando') {
      if (V && V.quadros > 0) { nascer(); return; }
      let sinal = ''; try { sinal = `${V ? V.andamento : ''} ${quadro.contentWindow.performance.getEntriesByType('resource').length}`; } catch (e) { /* a página dele ainda não chegou */ }      // cada arquivo que chega é um avanço: rede lenta não é galpão parado
      if (sinal !== ultimo) { ultimo = sinal; andou = agora; }
      if (agora - andou > SEM_ANDAR || agora - desde > NO_MAXIMO) cair('demora');
      return;
    }
    if (!V) { cair('página'); return; }
    parado = V.quadros === ultimo && janelaAnda ? parado + 1 : 0; ultimo = V.quadros; andou = agora;
    janelaAnda = false; requestAnimationFrame(() => { janelaAnda = true; }); if (parado >= PARADO) cair('parou');
  }
  function nascer() {
    fase = 'vivo'; abriuUmaVez = true; nasceu = performance.now(); ultimo = -1; document.body.classList.add('m4d', 'm4d-vivo'); document.body.classList.toggle('m4d-leve', !!la().fraco); figurasProntas = false;
    if (!vigia) { vigia = new MutationObserver(() => { if (vivo()) cobrir(); }); vigia.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['hidden']}); }
    mostrado = ''; aceso = 'null'; coberto = false; mostrar(); cobrir(); peloTeclado(); if (st.v !== 'home') ver();
    if (!abrindo()) guardarReserva();                                  // com o voo da abertura, só depois dele
  }
  /** O galpão sai e a planta de sempre entra. motivo: 'placa' (de vídeo) | 'página' | 'versão' | 'demora' | 'parou' | 'pesado' | 'erro' | 'montagem' ou o texto da tela dele. */
  function cair(motivo) {
    if (fase === 'fora') return;
    const V = la(), abriu = vivo(), aVista = naTela(); fase = 'fora'; ficou = -1; clearInterval(relogio); MAPA4D.motivo = motivo; document.body.classList.remove('m4d-vivo', 'm4d-leve'); abrirVistas(false);
    if (V && V.ren && motivo !== 'placa') try { V.ren.forceContextLoss(); } catch (e) { /* a placa de vídeo já tinha soltado */ }
    quadro.remove(); quadro = null;
    MAPA4D.filme(false); if (aVista) { document.body.classList.remove('m4d'); usarPlanta(); toast(`O mapa 4D ${motivo === 'pesado' ? 'ficou pesado neste aparelho' : abriu ? 'parou' : 'não abriu neste aparelho'}. Mostrando o mapa simples.`); }
    if (motivo === 'pesado') try { localStorage.setItem(PESADO, JSON.stringify({dia: hoje(), vezes: pesadoHoje() + 1})); } catch (e) { /* navegador sem memória: conta só até a página fechar */ }
    if ((!abriuUmaVez && !(DA_REDE.test(motivo) && voltas < TENTATIVAS)) || (motivo === 'pesado' && pesou++)) return;      // não abre neste aparelho, ou já pesou duas vezes hoje: fica a planta
    if (abriu && performance.now() - nasceu > FIRME) voltas = 0;
    volta = setTimeout(voltar, VOLTAS[motivo === 'pesado' ? VOLTAS.length - 1 : Math.min(document.hidden ? voltas : voltas++, VOLTAS.length - 1)]);      // cair com a página escondida não conta; pesado, só vale tentar bem depois
  }

  /** Tenta de novo, só com a página na tela. O galpão só aparece quando já estiver desenhando. */
  function voltar() { clearTimeout(volta); volta = 0; if (fase !== 'fora') return; if (document.hidden) volta = setTimeout(voltar, 2000); else criar(); }
  addEventListener('online', () => { if (volta && fase === 'fora' && !abriuUmaVez) { clearTimeout(volta); volta = setTimeout(voltar, 1500); } });      // a rede voltou: não espera o relógio

  /** O dia de agora vai para o galpão. Enquanto a planilha não responde, ele fica no começo do dia, com as gaiolas sem rota. */
  function mandar() {
    if (fase === 'fora' || !S.ev) return; const fora = foraDoLugar(), cages = S.cages.map(c => ({id: c.id, r: c.r, side: c.side, rua: c.rua, area: c.area, pos: c.pos, st: c.st, seq: c.seq, fora: fora.has(c.id)}));
    if (!pedir(V => V.ponte.estado({ini: S.ini, agora: Date.now() + DRIFT, ev: S.ev, cages}))) MAPA4D.caiu('erro');      // sem o dia certo, melhor a planta
  }
  /** O stage feito aqui acende no galpão na hora, com o arco até a sombra, sem esperar a planilha responder. c: a gaiola; de: a da mesma rota que já estava na rua. */
  const entrou = (c, de) => { const onde = p => p && {side: p.side, rua: p.rua, area: p.area, pos: p.pos}; if (vivo()) pedir(V => V.ponte.entrou(onde(c), onde(de))); };
  /** A saída dada aqui se anima no galpão na hora: quem bipa, com a prancheta, e quem empurra a gaiola. true: a câmera fica com ela (comSaida), e só vai para onde o gestor está
   *  quando a gaiola for embora da rua (acabouSaida). false: nada se anima. Chamar antes de redesenhar: o que vale é a rua, ou a rota, que estava aberta. */
  let ficou = -1;                                                      // o lugar (nav) em que o gestor estava quando deu a saída; -1: a câmera não está com saída nenhuma
  const darSaida = ids => { let anima = false; if (vivo() && !cheia()) pedir(V => { anima = V.ponte.darSaida(ids); }); ficou = anima ? nav : -1; return anima; };
  /** A câmera do galpão vai para onde o gestor está. */
  function ver(ja) {
    if (!vivo()) return; const rua = (lado, n) => (n ? {tipo: 'rua', lado, rua: n} : {tipo: 'xpt', lado}), R = (st.v === 'route' || st.v === 'som') && routes().get(st.code);
    const v = R ? (R.N ? {tipo: 'gaiolas', ids: (st.v === 'som' ? [...R.som, ...R.inRua] : st.todas ? R.arm : viewList(R)).map(c => c.id)} : rua(R.side, R.rua)) : st.v === 'side' ? {tipo: 'lado', lado: st.side} : st.v === 'xpt' ? rua(st.side, 0) : st.v === 'rua' ? rua(st.side, st.r)
      : st.v === 'falta' ? Object.assign(st.side ? {tipo: 'lado', lado: st.side} : {tipo: 'ruas'}, {xpt: temNoXpt(st.side)}) : {tipo: 'geral'};
    pedir(V => V.ponte.ver(v, {ja}));
  }
  /** O que o galpão põe em foco e o que ele escreve em cima das gaiolas (galpao/js/rotulos.js). */
  function mostrar() {
    if (!vivo()) return; const R = (st.v === 'route' || st.v === 'som') && routes().get(st.code), lados = ['B', 'A'], contas = {}, sobras = [];
    for (const l of lados) { contas[l] = sideStats(l).arm; contas['x' + l] = xptInfo(l).all.length; for (let r = 1; r <= 7; r++) { const n = alemDoDesenho(l, r); if (n) sobras.push({lado: l, rua: r, n}); } }
    const o = {lado: R ? R.side : st.side || '', rua: R ? R.rua : st.v === 'xpt' ? 0 : st.v === 'rua' ? st.r : null, rota: R ? st.code : '', ids: R && R.N ? R.arm.map(c => c.id) : null, escolhida: R && R.N > 1 ? selId : 0, nomes: verRotas && st.v !== 'falta', falta: st.v === 'falta', expede: emExpedicao(R), procura: !!(R && st.todas), contas, sobras, paradas: [...foraDeUso].sort().map(k => ({lado: k[0], rua: +k[1]}))}, k = JSON.stringify(o);
    if (k !== mostrado) { mostrado = k; pedir(V => V.ponte.mostrar(o)); }
  }
  /** A rua ({lado, rua}, 0 = XPT) ou a gaiola ({id}) apontada na lista do painel acende no mapa. */
  function acender(o) { const k = JSON.stringify(o || null); if (vivo() && k !== aceso) { aceso = k; pedir(V => V.ponte.acender(o || null)); } }
  /** Avisa o galpão só quando uma janela cheia abre ou fecha: cada aviso conta como um toque da pessoa, e um bip não pode acordar o modo standby. */
  const cobrir = () => { const c = cheia(); if (c !== coberto) { coberto = c; pedir(V => V.ponte.cobrir(c)); } };

  return {
    motivo: '', vivo, naTela, mandar, mostrar, acender, entrou, darSaida, comSaida: () => ficou === nav, ver,                             // naTela: no lugar da planta, já pronto ou ainda abrindo
    /** Abre o galpão no lugar da planta. false: aqui vale a planta. */
    abrir() {
      if (!quer) { if (!window.REPLICA && !pedido && MAPA_PADRAO === '4d') setTimeout(() => toast('Mapa simples por hoje: o 4D ficou pesado neste aparelho.'), 2500); return false; } document.body.classList.add('m4d'); abre = !RM && !location.hash.slice(1) && (!deTeste || url.has('abertura'));      // quem volta para um lado, pelo endereço, vai direto para ele
      if (abre) { MAPA4D.filme('abertura'); if (!deTeste) setTimeout(() => { if (fase === 'montando') MAPA4D.filme(false); }, ESPERA); setTimeout(() => { if (abrindo()) MAPA4D.filme(false); }, ESPERA + 9000); } criar(); return true;
    },
    /** Um toque ou uma tecla no meio da abertura: ela vai depressa para o fim. */
    pular() { if (vivo()) pedir(V => V.vistas.parar()); },
    aproximar(passo) { if (vivo()) pedir(V => V.vistas.aproximar(passo)); },
    /** Uma vista do botão (vistas.js): 'geral' | 'planta' | 'passeio'. No passeio o teclado vai junto, para o Esc. */
    vista(v) { if (!vivo()) return; pedir(V => V.ponte.ver({tipo: v})); if (v === 'passeio') quadro.contentWindow.focus(); },
    /** Sai do passeio: a câmera volta para onde estava. false: não estava nele. */
    sair() { if (cheio) pedir(V => V.vistas.sair()); return cheio; },
    // ---------- o que o galpão chama (galpao/js/ponte.js) ----------
    montou: mandar,
    caiu(m) { setTimeout(() => cair(m || 'montagem')); },              // depois: quem chamou ainda está no meio de uma conta, dentro do quadro
    tecla(k) { if (k === 'Escape') escapar(); },
    acabouSaida(leva) { const era = ficou; ficou = -1; if (leva && era === nav) ver(cheia()); },      // leva: ninguém pegou a câmera nesse meio tempo. O gestor não saiu dali; com uma janela por cima, ela vai direto, sem voo
    /** Só o mapa na tela: nem Ver tudo, Expedição ou Vagas, nem janela nenhuma, nem busca pela metade. Só assim o modo standby começa. */
    ocioso() { const e = document.activeElement; return !$$('.sheet,.dlg').some(j => !j.hidden) && !(e && e.tagName === 'INPUT' && e.value); },
    /** Alguém tomou a tela, e as barras do painel somem enquanto durar: 'abertura', true (modo standby) ou 'passeio'. false: acabou. */
    filme(quem) { const voo = quem === 'abertura', acabou = !voo && abrindo(), c = document.body.classList; cheio = !voo && typeof quem === 'string'; c.toggle('m4d-abre', voo); c.toggle('m4d-filme', !voo && !!quem); tomouTela(cheio ? quem : ''); if (acabou && vivo()) guardarReserva(); },
    livre() { if (document.body.classList.contains('m4d-filme')) return {x0: 0, y0: 0, x1: innerWidth, y1: innerHeight}; const I = insets(); return {x0: innerWidth < 900 && st.v !== 'home' ? 74 : I.l, y0: I.t, x1: innerWidth - I.r, y1: innerHeight - I.b}; },      // 74, na tela estreita: a coluna de botões do zoom. O que abre não pode ficar atrás dela
    tocou(o) {
      const c = o.tipo === 'gaiola' && S.cages.find(c => c.id === o.id), lado = c ? c.side : o.lado;
      if (o.tipo === 'area') openCons(o.nome); else if (o.tipo === 'xpt') abrirDoMapa({v: 'xpt', side: lado});
      else if (st.v === 'home') { const r = c ? c.rua : o.rua; if (lado) go(!r ? {v: 'xpt', side: lado} : verRotas ? {v: 'rua', side: lado, r} : {v: 'side', side: lado}); }      // no início, tocar numa rua abre o lado; com as rotas à vista, a própria rua
      else if (c) abrirGaiola(c, abrirDoMapa);
      else if (o.tipo === 'rua') abrirDoMapa({v: 'rua', side: lado, r: o.rua});
    },
  };
})();
addEventListener('keydown', e => { if (document.body.classList.contains('m4d-abre')) { e.stopImmediatePropagation(); MAPA4D.pular(); } }, true);      // uma tecla no meio da abertura só leva para o fim dela
