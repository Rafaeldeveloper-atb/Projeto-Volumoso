# Estado da Frente B

**Sessão 1 pronta.** 23/12/2026. Começou no commit `d48d9cb` e já tem a fundação da Frente A (`75ad4e9`).

## Onde está

- Ramo: `frente-b`.
- No `main`: tudo o que está descrito aqui.
- Para ver: `galpao/`, botões **Simular stage** e **Simular saída**.

## O dono mudou o escopo em 23/12/2026

1. **Stage:** quem bipou aparece **parado em frente à rua**, com a prancheta numa mão e o coletor na outra. Uma pessoa só, que faz o gesto no lugar. Ninguém anda de gaiola em gaiola.
2. **Saída:** a mesma pessoa aparece em frente à rua da gaiola, na hora do bip. A gaiola continua saindo do lugar dela, empurrada por outra pessoa até a expedição, só com a rota.
3. **Chegada na vaga:** sem animação. Só se atualiza no sistema. A cena `chegada` saiu do projeto.
4. **Bancada e Flow:** aprovados como estão.
5. **Área BIG e Tintas e Pneus:** só um movimento simples, em volta sem fim, porque o sistema ainda não usa essas áreas. **É da Frente A** (A9).
6. **Capricho no lugar certo:** nas gaiolas do Lado A e do Lado B, animações muito bem elaboradas e muito bem arquitetadas. Nas áreas que ainda não são usadas, simples e bem-feitas. Em nenhuma área, nada mais complicado do que precisa. **Vale para as duas frentes.**
7. **Simples de entender, regra fixa das duas frentes:** quem trabalha no volumoso bate o olho e entende, sem treinamento e sem lógica para decorar.
8. **Painel da direita:** muito simplificado. Mostra o mapa, o que falta, o que está na sombra, o que já foi expedido e o que falta expedir da sombra. O desenho novo das gaiolas segue a mesma regra. **O painel lateral inteiro é a ficha da rua:** a placa com o número, o desenho das vagas com cada rota no seu quadradinho e, embaixo, a sombra da rua. Dentro dele não entram o mapinha, a barra de cima, os botões de zoom nem o aviso amarelo. **É da Frente A** (A5, com A2 e A3).
9. **O que a Frente B faz com capricho:** as animações, e o encaixe delas no painel e no sistema.
10. **Coletor e celular:** perfeitos como estão. **Nada muda neles, em nenhuma das duas frentes.** O 4D e a simplificação são só do painel, no computador.
11. **Nada se mexe sozinho nas gaiolas:** na página do galpão, gaiola só entra ou sai quando alguém aperta Simular stage ou Simular saída.
12. **Quem bipa não some:** aparece na hora do clique e fica em frente à rua até fecharem a cena.
13. **Fluidez antes de tudo:** abrir rápido, sem engasgo, em qualquer computador. Movimento mais rápido e mais solto. Nada entra em nada. **Vale para as duas frentes.**

Já está escrito em `equipe/PLANO-B.md` (seção 3). Os itens 1 a 5 também estão em `galpao/LEIA-ME.md` (parte 2).

## Módulos

| Módulo | Situação |
|---|---|
| B1 · Gestos e corpo | Pronto. Mais rápido e mais solto |
| B2 · Diretor | Sessão 2 |
| B3 · Câmera e vistas | As vistas do contrato estão prontas e cabem na parte livre da tela. Falta conferir dentro do painel, na sessão 2 |
| B4 · Abertura | Sessão 2 |
| B5 · Stage | Cena de demonstração no ar, nas 14 ruas. Com o bip de verdade, na sessão 2 |
| B6 · Saída | Caminho de qualquer gaiola e cena de demonstração no ar, nas 14 ruas. Com o bip de verdade, na sessão 2 |
| B7 · Passeio e recebimento para | Sessão 3 |
| B8 · A parte de cima | Sessão 3 |
| B9 · Testes e guia do galpão | Sessão 3 |

## O que esta frente criou ou mudou: leia por aqui

| Arquivo | O que tem agora |
|---|---|
| `galpao/cenas/stage.js` | `V3.frenteDaRua`, `V3.naRua`, `V3.vistaDaRua` e a cena do stage |
| `galpao/cenas/saida.js` | `V3.saida`: por onde sai qualquer gaiola, quem passa primeiro, e a cena da saída |
| `galpao/cenas/poses.js` | As poses e os gestos do bip (`V3.GESTOS`) e a pose de quem leva (`leva`) |
| `galpao/cenas/motor.js` | O motor das cenas: limite de tempo, `ficar`, luz do leitor |
| `galpao/cenas/replica.js` e `galpao/replica/` | A tela do sistema ao lado: só a ficha da rua. Fica aberta de antemão, escondida |
| `galpao/cenas/pedestres.js` | Uma mão para cada sentido, em fila, e a gaiola passa primeiro |
| `galpao/js/pessoas.js` | O corpo: pés plantados, mãos que seguram, passada de quem empurra |
| `galpao/js/camera.js` | `V3.vistas`, `V3.livre`, `V3.filmar`, `V3.naMao` |
| `galpao/js/tempo.js`, `galpao/js/app.js`, `galpao/index.html`, `galpao/css/galpao.css` | O turno parado, a página limpa durante a cena e a abertura atrás da tela de carregamento |
| `testes/telas/galpao.js` e `testes/telas/galpao.test.js` | As medidas e as verificações |

## Mexi num arquivo da Frente A: `galpao/js/nucleo.js`

O dono pediu fluidez na hora, com a outra sessão fechada. São cinco trechos, e juntam com o `frente-a` sem conflito:

1. **`V3.fraco`** também vale para computador sem placa de vídeo dedicada.
2. **`medirRitmo`** reage em menos de meio segundo: baixa a nitidez, tira o sombreado fino e baixa mais, nessa ordem. Sobrando folga, volta.
3. **`quadro`** divide um quadro demorado em passos de até 0,05 s. Antes, em aparelho lento, todo mundo andava em câmera lenta.
4. **`desenhar`** refaz a sombra no máximo a cada 45 ms (90 ou 170 ms em aparelho lento). Antes era em todo quadro, e o galpão era desenhado duas vezes.
5. **`checkShaderErrors`** só liga nos testes: abre mais rápido.

Isso já é uma parte da A6. O arquivo continua sendo da Frente A.

## Para a Frente A: o que já dá para usar

- `V3.vistas.ir`, `aproximar`, `parar` e `atual`, com o que o contrato pede. A câmera usa `V3.areaLivre()` e se encaixa de novo sozinha quando o painel da direita abre ou fecha.
- `V3.saida.levar(g, pessoa)`: tira qualquer gaiola do lugar e leva até a expedição, sem encostar em nada.
- `V3.frenteDaRua(rua)`: onde fica quem bipou. Não ponha rótulo nem aviso em cima desse ponto.

## Preciso do A

1. **Registrar no `PROTOCOLO.md`** as decisões de cima: na seção 2, e tirar `chegada` das seções 3 (B7) e 4.
2. **Painel da direita (A5):** o item 8 de cima. O modelo aprovado pelo dono já aparece nas cenas de demonstração, ao lado do galpão. É a própria ficha de `js/painel/lateral.js`, sem o resto da página. O quadradinho que mudou dá um pulo e acende em amarelo (`galpao/replica/planilha.js`, `acende`): vale fazer igual no painel. Se a ficha ficar mais alta, avise: o quadro das cenas tem 440 por 440, e o teste do galpão acusa.
3. **Área BIG e Tintas e Pneus (A9):** o item 5 de cima.
4. **A ponte e as gaiolas de verdade no `main`** (os dois commits do `frente-a`): a sessão 2 desta frente depende delas.

## Achei no trabalho do A

1. **O teste da câmera do celular falha às vezes** em máquina de dois núcleos: `telas.test.js` (parte `aparelhos`) e `imprevistos.test.js` (parte `camera`). O sistema está certo. O vídeo da câmera falsa roda em volta e mostra a mesma gaiola de novo antes de o teste ler o resultado, e o aviso "Essa gaiola já está com VT1" cobre a tela. Não mexi: os arquivos são do A.
2. **XPT:** nas duas fileiras de baixo, as gaiolas entram 3 cm uma na outra (`galpao/js/gaiolas.js`).
3. **Aviso amarelo do painel:** ainda diz "a caminho da vaga". Conferir com a R7.

## Testes

- `telas/galpao.test.js`: 55 verificações, cerca de 1 minuto. Entraram o corpo inteiro nas duas cenas, a saída de cada tipo de lugar com o mapa cheio, as duas cenas e a ficha nas 14 ruas e cada vista em quatro telas, com e sem o painel cobrindo.
- Fora do teste, uma vez: 616 saídas, uma de cada lugar, e turmas de 40 gaiolas saindo juntas, com alguém bipando em cada rua. Nenhuma encostou em nada.
