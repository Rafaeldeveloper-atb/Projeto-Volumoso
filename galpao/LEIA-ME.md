# Galpão 4D do volumoso

O galpão inteiro em 3D, na hora do turno que a linha do tempo mostrar. Nada se mexe sozinho: gaiola só entra ou sai com os botões Simular stage e Simular saída. A única que anda sem botão é a do reprocesso, que é do cenário, a pedido do dono. Sozinho, ele tem dados de exemplo: nada aqui fala com a planilha.

- **Endereço:** `https://project-rafael-antonio.github.io/ProjetovolumososSSP025/galpao/`
- **Dentro do painel:** esta mesma pasta é o mapa do painel e mostra o dia de verdade. Com `?mapa=2d` no endereço do painel, entra a planta de antes, que ficou de reserva. Aí não há turno de exemplo nem botões de simular: gaiola só se mexe com bip. O coletor e a página de teste não usam nada daqui.

Este guia tem duas partes: **como o galpão funciona** e **o escopo do que falta fazer**, cena por cena.

---

# Parte 1 · Como funciona

## Arquivos

| Pasta ou arquivo | O que é |
|---|---|
| `index.html`, `css/galpao.css` | A página, os botões e a linha do tempo. |
| `js/falta.js` | O primeiro arquivo da página: se um dos outros não chega, o galpão não abre pela metade. |
| `js/nucleo.js` | Medidas, luz, materiais, câmera, relógio e as passagens (`V3.PASSAGENS`). |
| `js/planta.js`, `js/modelos.js` | A geometria da planta e as malhas prontas (pessoa, sacos, cabine do caminhão, carro e furgão). Não editar à mão. |
| `js/predio.js`, `js/chao.js`, `js/letreiros.js`, `js/caixas.js` | Paredes e portões, pintura do piso, placas e volumes. |
| `js/esteira.js`, `js/gaiolas.js` | A esteira com os pacotes andando e as gaiolas. Só vai para a placa de vídeo a gaiola que a câmera vê, com mais ou menos detalhe conforme a distância (`JOGOS`). |
| `js/areas-topo.js`, `js/areas-esquerda.js`, `js/areas-baixo.js` | Cada área com os objetos dela. |
| `js/pessoas.js` | As pessoas: corpo, passos, poses, o que vai na mão e quem mora no galpão. |
| `js/tempo.js` | O turno: que gaiolas estão no galpão em cada hora. A hora só muda pela linha do tempo. |
| `js/app.js` | Câmera, botões, toque e passeio. |
| `cenas/motor.js` | O motor das cenas. **A lista do que uma cena sabe fazer está no começo dele.** |
| `cenas/poses.js` | Os gestos usados nas cenas. |
| `cenas/replica.js` e `replica/` | O painel e o coletor de verdade, abertos dentro do galpão com um dia de exemplo. Do painel aparece só a ficha da rua. |
| `cenas/pedestres.js` | A cena que já está no ar. **É o exemplo a seguir.** |
| `cenas/*.js` (as outras) | O esqueleto das cenas que faltam: cada uma já roda do começo ao fim, em marcação. |

## Como uma cena funciona

Uma cena é uma função, um passo depois do outro:

```js
V3.novaCena('stage', {titulo: 'Simular stage', pronta: false, async roda(c) {
  const a = c.entra({x: 12, z: -5, pose: 'coletor'});
  await a.anda([[8, -5], [4, -5]]);
  c.passo('chegou na gaiola');
}});
```

- **`pronta: false`**: não aparece para ninguém. Só roda no ensaio. Os botões continuam fazendo o que já faziam.
- **`pronta: true`**: entra no ar. O botão passa a tocar a cena.
- **`sempre: true`**: roda sozinha, de novo e de novo.
- **Acabou, foi interrompida ou deu erro:** gente, objetos e câmera voltam sozinhos ao que eram.

## Ensaiar

- **No navegador:** `galpao/?cena=stage`. O caminho aparece em rosa no chão e o passo, na legenda.
- **Em fotos:** `node testes/foto-galpao.js --cena stage --de 1 --ate 17 --cada 2 --com-tela` monta uma tira com a cena quadro a quadro. É assim que se confere movimento. O começo do arquivo explica as outras opções.

## Medidas

- 1 unidade = 40 cm. `V3.px(x)` e `V3.pz(y)` levam um ponto do desenho da planta (2324 × 1584) para o galpão.
- Uma pessoa tem 4,4 de altura. Uma gaiola tem 2,12 × 1,72 × 2,9.
- **Ruas:** `V3.RUAS`. Cada uma tem duas fileiras de 9 gaiolas: 0 a 8 em cima, 9 a 17 embaixo. O 0 e o 9 ficam no corredor; o 8 e o 17, na esteira.
- **Vão entre uma rua e outra:** 1,3 de largura.
- **Corredores de expedição:** `V3.gaiolas.corredor.B` e `.A`. As gaiolas de saída descem por `corredor - 1,15`; o outro lado fica livre.
- **Passagens:** `V3.PASSAGENS.veiculos`, `.expedicao`, `.recebimento` e `.corredor`.
- **Esteira:** `V3.esteiraCentral.ritmo` vai de 0 (parada) a 1. Os volumes andam em fila, e nenhum entra em outro.
- **Quem mora no galpão:** `V3.quem('nome')`, com `area-ps`, `flow-1`, `flow-2`, `bancada-1`, `bancada-2`, `goleiro`, `ps`, `recebimento`, `area-big`, `tintas`, `lider-b` e `lider-topo`. Cabem 46 pessoas ao mesmo tempo.

---

# Parte 2 · Escopo

## Regra geral

**Ninguém fica imóvel, e tudo o que cruza uma passagem some.** As funções `entraPor`, `saiPor` e o material `V3.queSome` já cuidam do sumiço.

## 1. Simular stage · `cenas/stage.js`

**O que tem de acontecer**
1. Aparece uma pessoa, e só uma, **parada em frente à rua** que está sendo bipada, com a prancheta numa mão e o coletor na outra. Ela não anda de gaiola em gaiola.
2. A cada bip, ela faz o gesto no lugar: o coletor aponta para a placa da rua, a luz acende e a gaiola bipada passa a mostrar a rota.
3. Do lado, a réplica exata do painel mostra a mesma rua. A cada bip, o quadradinho daquela gaiola acende.

**Pronto:** o lugar dela em cada rua e no XPT (`V3.frenteDaRua`), o gesto, a luz, o clarão na gaiola e a réplica.

**No painel:** ligada aos bips de verdade por `js/diretor.js`. Só se anima na rua que está aberta na tela.

## 2. Simular saída · `cenas/saida.js`

**O que tem de acontecer**
1. A mesma pessoa aparece em frente à rua da gaiola que está saindo.
2. Ela bipa a gaiola e, depois, o QR que fica **atrás da prancheta**.
3. **Só então** aparece **outra** pessoa, junto da gaiola.
4. A outra leva a gaiola do lugar exato dela até a expedição, só com a rota escrita, e as duas coisas somem no fim. Esse sumiço já existe e deve continuar como está.

**Pronto:** o gesto de virar a prancheta, o QR igual ao de `qr/expedicao.svg`, e o caminho de qualquer gaiola (fileira, ilhota e sombra), com as mãos no tubo e sem encostar em nada (`V3.saida`).

**No painel:** ligada aos bips de verdade por `js/diretor.js`. Só se anima na rua que está aberta na tela.

## 3. O recebimento para · `cenas/parada.js`

**Pronta.** É o sinal de que o stage terminou e a saída vai começar. Só na página do galpão: a planilha não avisa quando o recebimento para, e o painel só mostra o que é de verdade.

1. O stage de exemplo terminou, e a pessoa aperta Fechar. A câmera vai até a bancada do Flow.
2. Quem abastece põe a última caixa nos roletes, e os volumes da mesa descem pela esteira, um atrás do outro. A mesa fica vazia.
3. Alguém da bancada avisa com a mão. Outra pessoa concorda e aperta o botão do sinaleiro.
4. A luz passa de verde para vermelha, a esteira freia até parar, e aparece "Recebimento parado".
5. Cada um dos quatro descansa do seu jeito, e a câmera volta para a visão geral. O recebimento continua parado durante a saída.
6. Fechada a saída, a luz fica verde, a esteira anda e todos voltam ao posto.

**Como mexer**
- O que acontece na bancada mora em `V3.recebimento` (`parar`, `voltar`, `parado`) e continua depois que a câmera vai embora. A cena é só a câmera e a legenda.
- Sem ninguém pedir a saída, o recebimento volta sozinho em 2 minutos (`DURA`). Também volta com outro stage ou com o passeio.
- Fechar no meio devolve tudo na hora. Fechar o stage antes de ele terminar não chama esta cena. Quem decide é `fecharCena`, em `js/app.js`.
- Os volumes da mesa e os que estão nas mãos de quem abastece são soltos: `V3.esteiraCentral.solto`, em `js/esteira.js`, com `desce()` e `volta()`.
- `node telas/entorno.test.js parada`, na pasta `testes`, mede as folgas, os volumes e o caminho pelos botões.

## 4. A chegada na vaga

**Não tem animação.** Decisão do dono, em 23/12/2026: a chegada só se atualiza no sistema.

## 5. Goleiro, PS e reprocesso · `cenas/goleiro.js`

**Pronta.** As duas cenas rodam sozinhas, em volta sem fim, no galpão e no mapa do painel.

1. O PS sai do posto e vai até o goleiro. Os dois se viram de frente, falam um de cada vez, com gestos, apontam o volume da mesa e o reprocesso, concordam com a cabeça e voltam.
2. Enquanto isso, outra pessoa entra pela passagem, pega a gaiola do REPROCESSO e a leva pelo corredor da expedição, pelo do Lado B e pelo CAMINHO DO FLOW até a bancada do Flow.
3. Na bancada, ela confere volume por volume com o coletor, e a gaiola se esvazia. Depois traz a gaiola vazia de volta e vai embora. A gaiola enche de novo aos poucos.

**Como mexer**
- Essa gaiola é do cenário (`V3.reprocesso`): não tem rota, não entra em conta nenhuma e não fala com o sistema.
- **Ela dá a vez.** Onde o caminho dela cruza o de uma gaiola que sai, só entra uma. O reprocesso espera quem já está ali e quem vai chegar antes de ele sair. Quem aparece depois é que espera. Depois de 30 segundos parado, ele pede passagem. É a função `podeIr`; a espera das que saem entra por `V3.saida.freios`.
- **Os volumes só saem e só voltam quando ninguém está olhando a gaiola de perto.** Com a câmera perto, a pessoa fica conferindo.
- Mudou o caminho, a velocidade ou um objeto do chão? `node telas/entorno.test.js goleiro reprocesso vez`, na pasta `testes`, mede tudo de novo.
- Mudou quem entra ou sai por uma passagem? `node telas/entorno.test.js horas` deixa o galpão andando três horas e acusa quem ficar preso esperando a vez.

## 6. Bancada do Flow

**Pronta.** O dono aprovou a bancada e o Flow como estão, em 23/12/2026: gente viva, em volta sem fim, e só. Não tem cena própria: quem trabalha ali se mexe por `js/pessoas.js`.

## 7. As outras áreas · `cenas/areas.js`

**Prontas,** em volta sem fim:

- **Área BIG e Tintas e Pneus:** a pessoa anda pela fila de volumes, mira o coletor em três deles, olha a tela e volta para o lugar. É de propósito que seja simples: o sistema ainda não usa essas áreas. Não mexer em mais nada nelas.
- **Líderes:** cada um faz a ronda dele com a prancheta, para, olha os volumes e anota.

`node telas/entorno.test.js areas`, na pasta `testes`, confere que ninguém atravessa mesa, palete ou volume.

### A parte de cima · `cenas/topo.js`

**Pronta,** em volta sem fim, no galpão e no mapa do painel:

- **Recebimento:** alguém entra pela passagem, ao lado dos quatro portões vermelhos, puxando um palete cheio. Confere três volumes com o coletor, puxa o palete pelo CAMINHO DO FLOW, deixa na fila ao lado da doca e sai com a transpaleteira vazia para buscar outro.
- **Área PS:** a pessoa tira um volume da caixa e procura a etiqueta. Quando ela falta, deixa o volume na mesa, busca uma na impressora, cola e devolve o volume para a caixa.
- **Quem abastece a esteira e quem está nas bancadas:** ficam como estão, por decisão do dono.

**Como mexer**
- A transpaleteira segue quem a puxa como um reboque: o eixo vai atrás da alça, e os garfos vão atrás do eixo. O corpo e o cabo dela vêm de `V3.transpaleteira`, em `js/areas-topo.js`.
- O lugar do palete que espera é `FILA`. Mudou? Os pontos do caminho mudam junto: ele tem de parar reto, na linha dos outros.
- Só dois paletes andam. Os outros, encostados na parede, são fixos.
- **Os volumes da fila só vão embora quando ninguém está olhando de perto.** Com a câmera perto, o palete fica ali e a pessoa continua conferindo.
- Com o recebimento parado (parte 3), quem recebe termina o que está fazendo e espera.
- O volume, a etiqueta e a boca da impressora da Área PS vêm de `V3.naPS`, em `js/areas-topo.js`.
- `node telas/entorno.test.js palete etiqueta`, na pasta `testes`, mede as folgas, as mãos, os trancos e a parada em qualquer momento.

### A área segura dos pedestres · `cenas/pedestres.js`

- A faixa verde sai reta pelos dois lados do galpão, sem parede no fim dela. Três pessoas andam por ela de ponta a ponta, seguem até o lado de fora e só ali somem; pouco depois, alguém entra por uma das pontas.
- Cada sentido tem a sua mão (`MAO`), e quem anda mais depressa segura o passo atrás de quem vai na frente.
- As passagens estão em `V3.PASSAGENS`, e as paredes dos lados, em `lateral()`, de `js/predio.js`. Mexeu em alguma? `node telas/entorno.test.js pedestres`, na pasta `testes`: nada pode ficar atravessado na faixa, e ninguém pode sumir aqui dentro.

## 8. Chegada de veículos · `cenas/veiculos.js`

**Pronta.** Roda sozinha, em volta sem fim, no galpão e no mapa do painel.

1. Um por vez, com uma pausa de 6 a 14 segundos: um caminhão, um carro, um furgão, e de novo. O carro volta de outra cor.
2. Cada um sai do escuro lá de fora, com os faróis acesos, e entra pela ENTRADA DE VEÍCULOS.
3. Freia, liga a seta e dobra à direita de quem dirige, que é a **esquerda da imagem**, como a seta pintada no chão.
4. Segue para a expedição e some na passagem.

**Como mexer**
- Medidas, cores, velocidade e caminho de cada um ficam na tabela `TIPOS`. Veículo novo: mais uma linha nela.
- Quem segue o caminho são as rodas da frente; as de trás vão atrás delas. Por isso o caminhão abre a curva antes de dobrar.
- O caminho de cada um foi achado com as peças de verdade em volta. Mudou alguma medida? `node telas/entorno.test.js veiculos`, na pasta `testes`, mede a folga de novo: nada pode encostar em poste, parede, baliza ou defensa.
- Quem pede pouco movimento no aparelho não vê os veículos: fica o caminhão parado, como antes.

## 9. O Passeio · `ROTA`, em `js/app.js`

**Pronto.** Uma volta só e rápida, de 25 segundos, por dentro de cada setor: pico de velocidade, freada, pico de velocidade, freada. O dono trocou por ela o vídeo comprido, em 23/12/2026. No modo standby, ela se repete.

- **Nada estreia no meio da volta.** Atrás da tela de carregamento, `V3.fluidez.subir()` manda para a placa de vídeo tudo o que existe no galpão. Uma peça que só aparece no meio de uma cena, como a prancheta, se declara com `V3.prever(() => [malhas])`.
- **A nitidez se ajusta antes.** Na primeira volta, cada meio segundo aprende quanto a placa aguenta. Nas outras, a imagem já chega ajustada ao pedaço pesado e volta a ser inteira logo depois. Fica lembrado no aparelho (`V3.fluidez.passeio`, em `js/fluidez.js`). Ela só muda na corrida de um setor para o outro: na parte calma fica parada, para a imagem não tremer.
- **Nada pisca.** Na parte calma, a gaiola que está na tela não troca de peça: as trocas acontecem no meio da corrida, umas de cada vez, e cada uma já chega com a peça certa para o lugar por onde a câmera vai passar (`PARTES`, em `js/app.js`; `V3.passaPor` e `V3.podeTrocar`, em `js/nucleo.js`). A sombra não depende do ponto da tela, e por isso não cintila (`sombraMacia`, em `js/nucleo.js`). Quem confere: `node telas/galpao.test.js luz`, na pasta `testes`.
- **Só se desenha o que a câmera vê.** Quem põe muita peça que anda escolhe, em `V3.aoDesenhar`, as que vão para a placa: `V3.naVista(x, y, z, raio, true)`.
- **Sair no meio:** mexeu o mouse, para no mesmo quadro e volta ao ponto exato. Depois de mexer em qualquer uma destas quatro coisas, rode `node telas/galpao.test.js sair`.

## 10. A abertura · `cenas/abertura.js`

**Pronta.** Um voo só, sem corte, de 5 segundos: sai de baixo, do fundo do galpão, onde o Flow etiqueta; recua por cima da esteira, entre as gaiolas; sobe por cima da planta e abre a visão geral.

- As paradas estão em `VOO`. Entre uma e outra, a câmera não para: quem faz a curva é `V3.filmarPor(paradas, espera)`, de `js/camera.js`.
- Nunca menos de 22 graus de inclinação: abaixo disso a câmera rasa por cima das gaiolas, e a noite em volta do galpão entra na tela.
- As barras do painel entram do topo ao rodapé, `BARRAS` segundos antes do fim, com a câmera ainda chegando.
- Um toque, um clique, a roda do mouse ou uma tecla levam depressa para o fim, sem abrir nada.
- **Sem engasgo.** As animações andam pelo instante em que a tela mostra cada quadro, e não pela hora em que a conta começou; e quando um quadro se perde, o seguinte não dá o salto dobrado (`liso`, em `js/nucleo.js`). Quem confere: `node telas/abertura.test.js liso`.
- **O ensaio.** Atrás da tela de carregamento, a câmera percorre o voo inteiro num terço de segundo: a placa mostra quanto aguenta, e a nitidez sai certa e não muda até a câmera chegar (`V3.ensaiarVoo`, em `js/camera.js`; `V3.fluidez.afinar`, em `js/fluidez.js`).
- Nada aparece pela primeira vez no meio do voo: `preparar()`, de `js/nucleo.js`, manda tudo para a placa de vídeo antes de a tela de carregamento sair.
- Sem voo: quem pede pouco movimento no aparelho, carga comprida demais e placa de vídeo que não dá conta. O mapa abre direto na visão geral.
- `?abertura` no endereço pede o voo (é o que o painel faz). `?cena=abertura` ensaia, em volta.

---

# Pronto quando

- A cena foi conferida em fotos, quadro a quadro, no computador e no celular.
- Ninguém atravessa gaiola, parede ou outra pessoa, e ninguém aparece ou some no meio da tela.
- Interromper no meio, em qualquer passo, devolve tudo ao lugar.
- A página não mostra erro nem aviso no console, e continua fluida no celular.
- Quem pede pouco movimento no aparelho continua vendo o galpão parado, como hoje.

# Fechamento

1. Criar `testes/telas/galpao.test.js`, com `testes/telas/galpao.js` como base: a página abre no computador e no celular, os botões funcionam e cada cena vai até o fim e devolve todo mundo.
2. Pôr o teste novo em `testes/todos.js`, e esta pasta em `testes/compat.test.js` e `testes/versao.js`.
3. Rodar todos os testes (`npm test` na pasta `testes`) e publicar no ramo `main`.
