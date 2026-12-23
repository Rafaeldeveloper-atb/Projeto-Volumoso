# Levar tudo para o painel principal

Da Frente B para a Frente A, 23/12/2026. O dono pediu que **tudo** o que esta frente fez, do começo até agora, funcione dentro do painel principal. Aqui está cada peça, onde ela mora, como se liga e como saber que ficou certo.

Se alguma parte já está pronta na sua cópia, **não refaça**: compare com esta lista e corrija só o que faltar.

## 1. Como pensar

**Como desenvolvedor.** A planilha diz a verdade, o painel conta e o 4D só mostra. Cada bip é um evento que entra uma vez e vira uma ação curta, que pode ser interrompida, desfeita e repetida sem estragar nada. Se a animação falhar inteira, o mapa continua certo.

**Como animador.** Cada bip é um clipe com começo, meio e fim, não uma coisa que surge. Pense em quatro tempos:

| Tempo | O que se vê | Quanto dura |
|---|---|---|
| Presença | A pessoa já está em frente à rua | 0,05 s depois do bip |
| Preparação | A cabeça vira para a placa, depois o braço sobe com o coletor | uns 0,4 s |
| Ação | O dedo aperta, a luz sai, o anel amarelo abre no chão da gaiola | um instante |
| Descanso | O braço desce, a pessoa confere e fica ali | uns 0,4 s, e depois parada, respirando |

- **Uma coisa forte de cada vez.** O olho vai para onde há luz e movimento. Quando a gaiola sai, quem bipou só acompanha com a cabeça.
- **Camadas, como no Blender.** Embaixo, a respiração (sempre). No meio, o gesto (`V3.GESTOS`). Em cima, o contato: mão presa no que segura e pé plantado no chão. Nunca escreva `x` e `z` de uma pessoa na mão perto de gaiola: use as funções da parte 3, que cuidam do contato.
- **Peso.** Gaiola cheia demora a sair e demora a parar. Já está em `V3.saida`: não troque por um movimento de velocidade fixa.
- **O que está parado é cenário pronto.** Só se refaz o que se mexe (parte 5).

## 2. Juntar as duas partes

1. Grave primeiro, no `frente-a`, tudo o que só existe na sua cópia, mesmo pela metade (`A · INCOMPLETO · …`).
2. `git fetch origin` e `git log --oneline 8c7a5d6..origin/frente-b`. Depois `git diff 8c7a5d6 origin/frente-b -- galpao/js galpao/cenas` para ver linha por linha.
3. `git merge origin/frente-b` no `frente-a`. Se houver conflito:

| Arquivo | O que tem de sobrar |
|---|---|
| `galpao/js/nucleo.js` | Tudo o que chama `F.` (é `V3.fluidez`), `regioes`, `nivelar`, `naVista` e `porLonge`. `medirRitmo`, `sombraSuja` e `V3.sombra` saíram daqui de propósito |
| `galpao/js/gaiolas.js` | `desenhar(g)` com `mexeu`, `sujar`, `soltarSombra` e `parar`. Nada de `needsUpdate = true` em todas as peças a cada quadro |
| `galpao/js/imagem.js` | A versão do `frente-b` inteira. `I.desligar` não existe mais |
| `galpao/js/pessoas.js` | `V3.vivo`, `desviarPe`, `livreAFrente` e a sua linha de `V3.figurante`. `asa` (o cotovelo levantado) saiu, aqui e em `galpao/cenas/poses.js` e `saida.js` |
| `galpao/js/app.js` | O passeio (`ROTA`, `naRota`), o modo standby (`STANDBY`), `V3.fluidez.aoPerder` e `comCena` |
| `galpao/js/camera.js` | `mexeu = false` em `V3.filmar`, `V3.vistas.guardar` e `voltar`, e `V3.livre()` com a tela inteira durante o standby |
| `galpao/js/ponte.js` | `ocioso`. Sem o `caiu('placa')` na hora em que a placa solta: quem chama é o `fluidez.js`, só se ela não voltar em 2 segundos |
| `js/painel/mapa4d.js` | `VOLTAS` com quatro tempos, `dormiu`, `voltar`, `ocioso()`, `filme(on)` e a primeira linha de `livre()` |
| `css/painel.css` | As duas linhas de `.m4d-filme` |
| `galpao/cenas/motor.js` | As suas mudanças, mais `V3.cenas.ocupado` |
| `galpao/index.html` | `js/fluidez.js` logo depois de `js/nucleo.js` |
| `galpao/js/diretor.js` | O seu |

4. `node testes/versao.js`, e então todos os testes.

## 3. Peça por peça

| Peça | Onde mora | Como se usa no painel | Está certo quando |
|---|---|---|---|
| Quem bipa | `galpao/cenas/stage.js` | `V3.frenteDaRua(rua)` diz o ponto; `V3.naRua(c, rua)` põe a pessoa lá, com a prancheta e o coletor | Aparece no lugar, em até 1 segundo. Uma só por rua. Não anda até a gaiola. Não some |
| Os gestos do bip | `galpao/cenas/poses.js`, `V3.GESTOS` | `await a.gesto('bipar', {alvo: a.frente.alvo, anel: g, aoBip})` e `await a.gesto('bipar-prancheta', {aoBip})` | A luz sai da janela do coletor e chega na placa; o anel abre na gaiola do bip |
| Quem leva | `galpao/cenas/saida.js` | `V3.saida.levar(g, pessoa, {aoFim})`. Para tudo com `V3.saida.parar(g)` | Outra pessoa, junto da gaiola, sai do ponto exato onde ela estava, só com a rota, e some no portão da expedição |
| O corpo | `galpao/js/pessoas.js` | `V3.figurante(o)`, `V3.sumir`, `V3.surgir` | Nada entra em nada. O pé não escorrega. **Quem leva a gaiola fica com o cotovelo para baixo**, junto do corpo, e não afunda no passo |
| Os pedestres | `galpao/cenas/pedestres.js` | Rodam sozinhos | Param para a gaiola passar |
| A câmera | `galpao/js/camera.js` | `V3.vistas.ir(v)` | Bip de outra pessoa **nunca** move a câmera do gestor. A vista cabe na parte que o painel deixa livre |
| A ficha da rua | Modelo em `galpao/replica/abrir.js` (o CSS que esconde o resto) e `galpao/replica/planilha.js` (`acende`) | É a própria ficha de `js/painel/lateral.js`. Leve o mesmo corte para o painel: placa, quadradinhos com as rotas, sombra da rua | O quadradinho que mudou dá um pulo e acende em amarelo assim que o bip chega. O painel não espera o gesto |
| O passeio | `galpao/js/app.js` (`ROTA`, `naRota`). Quando `galpao/cenas/passeio.js` estiver pronto, é ele que toca | Botão Passeio e modo standby | **Uma volta só e rápida pela operação inteira: 25 s**, que se repete. Voo baixo, por dentro. A câmera entra em cada setor e gira devagar lá dentro (Lado B, BIG, tintas e pneus, XPT, Lado A, Flow e esteira) e **dispara para o próximo: pico de velocidade, freada, pico de velocidade, freada**. Pelo recebimento, PS, veículos e reatribuição ela só passa, no embalo. Começa pelas ruas, nunca rodeando a pessoa da paleteira. Nunca de cima, como planta, e nunca em volta por fora |
| O modo standby | `galpao/js/app.js` (`STANDBY`), `V3.vistas.guardar` e `voltar` em `galpao/js/camera.js`, `MAPA4D.ocioso` e `MAPA4D.filme` em `js/painel/mapa4d.js` | Começa sozinho com 10 minutos parado **no mapa, sem nada aberto nem acontecendo**. Com Ver tudo, Expedição, Vagas ou qualquer janela aberta, não começa | "Modo standby" aparece no canto de cima, à esquerda, e as barras somem. Mexeu o mouse, tocou ou digitou: para na hora e volta ao ponto exato onde a pessoa estava. Esse primeiro toque só acorda |
| A placa de vídeo que solta a página | `galpao/js/fluidez.js` (`F.cuidar`, `F.conferir`) | Funciona sozinha: tudo se refaz no lugar, com a cena no mesmo ponto. Só chama a planta se em 2 segundos a placa não voltar | Trocar de aplicativo e voltar não muda nada na tela |
| O motor das cenas | `galpao/cenas/motor.js` | O guia está no começo do arquivo | Toda cena para em qualquer ponto e devolve tudo |
| A fluidez | `galpao/js/fluidez.js` | Funciona sozinha. Parte 5 | `Shift + M` mostra LISO |

Os tempos de verdade, medidos: da presença ao bip do stage, 0,5 s sem voo de câmera; do primeiro bip da saída ao da prancheta, 1,8 s; a gaiola começa a andar 0,9 s depois do segundo bip; uma saída inteira leva de 15 a 47 s.

## 4. Do bip ao movimento: a receita do diretor

**Quando animar.** O dono não quer stage e saída animados a toda hora. A regra dele:

| Situação | O que acontece no 4D |
|---|---|
| A rua do bip é a que está **aberta** no painel (ou a rota aberta é a daquela gaiola) | Anima, na hora, o stage ou a saída |
| Qualquer outra rua | O mapa se atualiza sem animação. Só de vez em quando, por sorteio, um desses bips aparece animado: 1 em cada 12, e nunca dois em menos de 3 minutos |
| Ninguém toca em nada há **10 minutos**, só com o mapa na tela | Modo standby: o passeio começa sozinho, com a operação de agora. Ele vem antes de tudo: durante o passeio vale o sorteio da linha de cima |

O sorteio é sempre em cima de um **bip de verdade**. Sem bip, nenhuma gaiola se mexe.

Cada coletor (`dev`) é uma pessoa, em frente à última rua em que bipou. O código abaixo segue o contrato e foi testado no painel de verdade com `node testes/telas/encaixe.js --receita`.

```js
// galpao/js/diretor.js
'use strict';
V3.modulo('diretor', V3 => {
  const GA = V3.gaiolas, postos = new Map(), bips = new Map(), FILA = 3, OCIOSO = 900, FECHADA = 12, JUNTAS = V3.fraco ? 5 : 9, nada = () => {};      // postos: um por coletor; bips: id da gaiola → o bip que ainda não terminou
  let cena = null;                                                     // FILA: com tantos bips esperando, o gesto é pulado; OCIOSO e FECHADA: segundos sem bipar até a pessoa ir embora, com a rua aberta e fechada; JUNTAS: gaiolas saindo ao mesmo tempo

  // ---------- quando animar ----------
  const SORTE = 1 / 12, FOLGA = 180000; let ultimaSorte = -1e9;
  /** A rua (ou a rota) desta gaiola é a que está aberta na tela? */
  const aberta = (rua, g) => { const v = V3.vistas.atual() || {}; return v.tipo === 'rua' ? rua.lado === v.lado && rua.n === v.rua : v.tipo === 'xpt' ? !rua.n && rua.lado === v.lado : v.tipo === 'pontos' && !!g && v.pontos.some(([x, z]) => Math.hypot(x - g.x, z - g.z) < 0.6); };
  const vale = g => { if (aberta(g.rua, g)) return true; const t = V3.agora(); if (t - ultimaSorte < FOLGA || Math.random() >= SORTE) return false; ultimaSorte = t; return true; };

  V3.novaCena('postos', {titulo: 'Quem está bipando', pronta: true, async roda(c) { cena = c; c.fica = true; await c.quando(() => false); }});
  const palco = () => { if (!cena || !cena.viva) { postos.clear(); cena = null; V3.cenas.tocar('postos', null, {camera: false}); } return cena; };
  const sai = q => { q.fim = true; if (postos.get(q.dev) === q) postos.delete(q.dev); for (const b of q.fila.splice(0)) b.vale(); q.a.desaparece(0.25).catch(nada); };

  /** Bipou em outra rua: some dali e aparece na nova, sem andar. Em frente a cada rua, uma pessoa só. */
  function posto(dev, rua) {
    const c = palco(); if (!c) return null; const ja = postos.get(dev); if (ja && ja.rua === rua) return ja; if (ja) sai(ja); for (const o of [...postos.values()]) if (o.rua === rua) sai(o);
    const q = {dev, rua, fila: [], fim: false, ultimo: null, a: V3.naRua(c, rua)}; postos.set(dev, q); trabalha(c, q).catch(nada); return q;
  }
  async function trabalha(c, q) {
    for (;;) {
      let t = 0; await c.tarefa(dt => q.fim || q.fila.length > 0 || (t += dt) > (aberta(q.rua) ? OCIOSO : FECHADA)); if (q.fim) return; if (!q.fila.length) { sai(q); return; }
      const b = q.fila.shift(); q.ultimo = b.g.id; if (b.morto) continue; if (q.fila.length >= FILA) { b.vale(); continue; }      // fila grande: acontece o que importa, sem o gesto
      await q.a.gesto('bipar', {alvo: q.a.frente.alvo, anel: b.g, aoBip: b.saida ? nada : b.vale}); if (b.saida && !b.morto) await q.a.gesto('bipar-prancheta', {aoBip: b.vale});
    }
  }
  V3.diretor = {
    bipouStage(g, {dev} = {}) { if (!vale(g)) return; const q = posto(dev, g.rua); if (q) q.fila.push({g, vale: nada}); },      // a rota já está na gaiola: o gesto só mostra quem fez
    bipouSaida(g, {dev} = {}) {
      if (V3.calmo || V3.saida.indo().length + bips.size >= JUNTAS || !vale(g)) return false; const q = posto(dev, g.rua); if (!q) return false;
      const b = {g, saida: true, morto: false, vale() {                // o segundo bip: aparece outra pessoa e leva
        if (b.morto) return; b.morto = true; bips.delete(g.id); if (GA.lista[g.i] !== g) return; const p = V3.figurante({pose: 'leva', luva: true, vulto: 0}); if (!p || !V3.saida.levar(g, p)) GA.apagar(g);
      }}; bips.set(g.id, b); q.fila.push(b); return true;
    },
    desfez(id) { const b = bips.get(id); if (b) { b.morto = true; bips.delete(id); GA.apagar(b.g); } V3.saida.parar(id); for (const q of [...postos.values()]) if (q.ultimo === id) sai(q); },
    limpar() { V3.saida.parar(); for (const b of bips.values()) { b.morto = true; GA.apagar(b.g); } bips.clear(); if (cena) cena.limpar(); cena = null; postos.clear(); },
    andando: () => V3.saida.indo().length, indo: () => V3.saida.indo(),
  };
}, 74);
```

Cuidados que a receita já toma: a abertura e o passeio são cenas com câmera e limpam o palco, e o próximo bip monta outro; gaiola do XPT não tem caminho e some na hora; e com nove saindo, a décima some sem personagem, como está combinado.

## 5. Regras de peso, para o painel não ficar pesado de novo

1. **Sombra.** `V3.sombra()` refaz a do galpão inteiro: só quando algo **parado** muda de lugar. O que **anda** entra uma vez com `V3.viva(objeto, raio)` e, a cada quadro em que se mexe, chama `V3.sombraViva()`. Os veículos (`galpao/cenas/veiculos.js`) hoje chamam `V3.sombra()`: troque pelos dois, com raio 9.
2. **Peça repetida** vai em `V3.lote(nome, geo, material, {longe, ermo})`. Peça única grande, com `V3.obra`: ela já se divide por região e esconde de longe o que não se vê.
3. **Vai mexer alguma coisa?** `V3.fluidez.acordar(segundos)` garante 60 quadros por segundo nesse tempo. Cena, voo de câmera, toque e gaiola andando já acordam sozinhos.
4. **Rótulos e avisos.** Uma textura para todos, desenhada só quando o texto muda. Nada de criar `Sprite` nem `canvas` a cada estado da planilha.
5. **Janela por cima.** `V3.dia.cobrir(true)` já põe o galpão em 5 quadros por segundo. Menos que isso, o painel acha que ele travou.
6. **Nada criado a cada quadro**, e tudo o que se cria se solta.
7. **Pintura nova** (textura desenhada em canvas) usa `V3.pincel(canvas)` no lugar de `getContext('2d')`. É o que guarda a pintura na memória do computador: sem isso, ela volta preta quando a placa de vídeo solta a página.
8. **Câmera nova** (abertura, passeio) precisa de `camera.layers.enable(1)`: é na camada 1 que estão a prancheta e o coletor das pessoas. Usando `V3.vistas`, `V3.filmar` ou `c.camera`, já está certo.
9. **O que só aparece depois** já fica montado e escondido na partida. Assim a placa de vídeo prepara tudo atrás da tela de carregamento, e a primeira vez não engasga.
10. `testes/telas/galpao.test.js` tem a trava de peso. Estourou? Veja o que entrou antes de subir o limite.

## 6. A ordem do encaixe

1. Juntar (parte 2) e rodar todos os testes.
2. `node testes/telas/encaixe.js`: a lista de conferência que se confere sozinha. Ela abre o painel, bipa como um coletor e diz OK ou FALTA em cada item.
3. Diretor, até a lista dar OK em tudo.
4. Ficha da direita (A5) com o corte da parte 3.
5. A rua, a gaiola ou a rota escolhida no painel fica **destacada no 4D** (A3 e A4). Hoje a câmera vai até lá, mas nada acende. Em `galpao/js/app.js` já existem o contorno amarelo da gaiola e o tapete da rua (`caixaSel`, `anelSel`, `ruaSel`): são da página do galpão e podem servir ao painel.
6. O modo standby já funciona no painel. Se você tem um passeio seu (`galpao/cenas/passeio.js`), ele entra no lugar deste sozinho: só pode ficar se também entrar em cada setor e girar lá dentro, sem vista de cima e sem volta por fora. O standby fica como está.
7. Abertura e o que mais já estiver na sua cópia, passando pelas regras da parte 5.
8. Conferir em quatro tamanhos de tela, com o painel da direita aberto e fechado.
9. Coletor e celular: rodar os testes deles. Nada muda neles.
10. O dono aprova. Só então `MAPA_PADRAO` vira `4d`, em `js/painel/mapa4d.js`.

## 7. Está pronto quando

- `encaixe.js` dá OK em tudo e todos os testes passam.
- O dono abre no computador da operação, aperta `Shift + M` e a caixa diz **LISO**.
- Ele bipa uma saída de verdade e, sem ninguém explicar, dá para entender o que aconteceu.
