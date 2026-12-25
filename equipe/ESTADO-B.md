# Estado da Frente B

**O mapa 4D é o padrão do painel, e tudo o que o dono anotou na imagem e no vídeo de 24/12 à noite está feito.** 25/12/2026, madrugada. Por ordem do dono, desde as 17h22 de 24/12 esta frente responde pelo projeto inteiro e pelos arquivos das duas.

## Onde parou e o que falta

1. **O dono confere no tablet dele e no computador da operação:** o medidor (Shift + M no computador), com o standby dando duas voltas, e um turno inteiro. Nada disto foi visto numa placa de vídeo de verdade: aqui o 3D é feito por software.
2. **O que ele achar.** Defeito, consertar direto. Ideia nova, levar a ele como proposta.
3. **As propostas que esperam a resposta dele** (nenhuma feita): gaiolas de cenário mais claras quando uma rua abre; as placas do início menores; "Sombra da rua 3 · 12 de 2" com um texto mais claro; o farol do veículo só perto do portão; e a visão geral do celular mais de cima.

## Madrugada de 25/12/2026

| Pedido do dono | O que ficou |
|---|---|
| **As duas paredes da frente, e a área segura dos pedestres** | As paredes no fim da faixa verde saíram. Três pessoas andam por ela de ponta a ponta, na linha reta, seguem até o lado de fora e só ali somem |
| **A parede circulada, ao lado da Doca 5** | Saiu inteira. O canto ficou aberto |
| **Ver sombra: a luz do contorno** | A planta tem dois lugares na sombra da rua 3, e ela tinha doze gaiolas: a da rota aberta quase nunca era uma das desenhadas, e nada acendia. Agora a figura da sombra mostra a gaiola que interessa: a da rota aberta e a que acabou de chegar. Ela acende com o contorno grosso, tem número, e o caminho da rua até a sombra acaba nela |
| **O "+10" do corredor** | Virou uma plaquinha com bico, apontando para a sombra: o número e "na sombra". De longe, só o número. Com a câmera andando ela já não perde o texto |
| **A saída dada no painel** | Quem bipa aparece ao lado da rua com a prancheta e o coletor, outra pessoa surge e empurra a gaiola, na hora do toque. A câmera fica com eles até ela ir embora da rua, e só então vai para onde o painel está. Quem pega o mapa no meio fica com ele |
| **Lado A e Lado B mais perto** | A câmera desceu e chegou mais: a gaiola do meio ficou 29% maior na tela do tablet, e as da frente, até 41%. Em tela estreita, continua como era |
| **Nítido de longe** | O mapa era pintado com 1% menos pontos que a tela do tablet, e isso borrava a imagem inteira: agora é um ponto para cada ponto. E com a câmera parada a imagem é sempre inteira: antes, num aparelho simples, ela caía a até 60% e demorava a voltar |
| **Vagas leva ao mapa** | O cartão da vaga com gaiola ainda no stage é clicável, e tem um botão que diz onde ela está. A câmera voa até ela, e ela só pisca: uma placa com "Falta esta" chegou a ser feita e saiu, a pedido dele, antes de ir ao ar. O Voltar reabre a janela Vagas |
| **Rua em expedição** | Desde a primeira saída, as gaiolas da sombra que faltam piscam em amarelo. As da rua não piscam: a primeira versão piscava todas, e ele corrigiu antes de ir ao ar |
| **Área em construção na BIG e em Tintas** | Estava lá, mas na tela de toque abria e fechava no mesmo instante: depois do toque, o navegador solta um clique, e ele caía na janela que tinha acabado de abrir. O mesmo clique podia cair num botão da ficha. Agora um toque faz uma coisa só, e o tremor da mão ou da caneta não vira arrasto |

**O que apareceu no caminho, e já está consertado:**

- O dia da planilha chegando com o galpão ainda montando derrubava o 4D por uns 5 segundos, e a planta aparecia no lugar dele. Já acontecia antes.
- Letras que quase não se liam no tema escuro (Expedição, Vagas, Ver tudo, Conectar e o alerta). Cada texto do painel foi medido nos dois temas.
- Com o teclado do tablet aberto, a primeira rota da busca saía pelo alto da tela.
- Na lista do lado, o "+N" da sombra cobria os quadradinhos vizinhos.
- Dar a saída de uma gaiola antes de a planilha responder ao stage dela era recusado ("Essa gaiola já saiu"), e a saída se perdia. Agora ela espera o stage ser gravado e vai em seguida.
- Um bip de stage do coletor bem na hora em que o galpão estava montando também derrubava o 4D.
- Outro programa pesando no aparelho por alguns segundos deixava a imagem num nível pior, para sempre. Agora ela volta ao de antes em dez minutos.
- Textos: "da Sombra da rua 3" (era "de Sombra"), "do XPT", e "1 das 2 gaiolas" na ficha da rota (era "1 de 2", que se confundia com o número da gaiola no mapa).

**Duas análises do código, uma durante e outra depois:** a primeira achou sete erros no que estava sendo escrito, e a segunda, nove casos raros (duas gaiolas no mesmo ponto quando saíam várias da sombra de uma vez, a câmera largando a segunda de duas saídas seguidas, a janela que muda de tamanho com a imagem a menos de 100%, entre outros). Todos corrigidos antes de ir ao ar, e cada um tem o seu teste.

**A conferência inteira, na versão que está no ar (`98cc403`): 30 testes, todos certos,** numa cópia limpa do repositório. Os 109 arquivos do site foram comparados um a um com os do repositório, e o painel, a planta, o coletor e o galpão abriram no endereço publicado sem nenhum aviso.

**Testes novos:** `telas/tablet.test.js` (toque, teclado, Vagas e letras, na tela do tablet do dono), `telas/sombra-cheia.test.js` (a sombra que passou do desenho e a saída dada no painel), `telas/entorno.test.js pedestres` e, em `ritmo.test.js`, a nitidez com a câmera parada. Os testes que cobravam o contrário do que ele pediu agora mudaram junto: a saída pelo painel era "sem animação", e a rua em expedição, "nenhuma acesa".

**Os arquivos:**

| Arquivo | O que mudou |
|---|---|
| `galpao/js/predio.js`, `galpao/js/chao.js`, `galpao/cenas/pedestres.js` | As paredes que saíram e a volta dos pedestres |
| `galpao/js/dia.js` | `representar()`: que gaiola cada figura da sombra mostra; `darSaida()`; o dia que chega durante a montagem |
| `galpao/js/diretor.js`, `galpao/js/ponte.js`, `js/painel/mapa4d.js`, `js/painel/acoes.js`, `js/painel/navegacao.js` | A saída dada no painel e a câmera que a acompanha |
| `galpao/js/rotulos.js` | As luzes (forte, piscando) e a plaquinha "+N na sombra" |
| `galpao/js/camera.js` | `deLado()`: os lados mais perto |
| `galpao/js/fluidez.js`, `galpao/js/imagem.js`, `galpao/js/nucleo.js` | A nitidez: `PARADAS`, `F.encenar`, um ponto para cada ponto da tela, e a cópia só da parte pintada do quadro |
| `galpao/js/app.js` | O toque que faz uma coisa só, com folga para o tremor |
| `js/painel/vagas.js`, `js/painel/expedicao.js`, `js/painel/busca.js`, `js/painel/lateral.js`, `js/painel/estado.js`, `css/painel.css` | Vagas leva ao mapa, a busca com o teclado aberto, os textos e as cores de letra por tema |

## Tarde e noite de 24/12/2026

| Pedido do dono | O que ficou |
|---|---|
| **A luz e a sombra piscavam nas gaiolas, no passeio** | A gaiola trocava de peça na frente da câmera (46 trocas por volta nas partes calmas), a peça de longe era mais escura e a beira da sombra tinha um chuvisco preso à tela. Agora: nenhuma troca nas partes calmas, a mesma luz de perto e de longe e a sombra lisa. O peso é o mesmo (485 mil triângulos por quadro na volta; antes, 451 mil) |
| **Pequenos engasgos no voo de entrada** | A câmera andava pela hora em que a conta começava, e não pela hora da tela: um passo saía até 1,6 vez maior que o outro. Agora a diferença fica abaixo de 3%, e a nitidez não muda no meio do voo |
| **Tirar a vista "Por dentro"** | Saiu do botão, do código, dos testes e dos documentos. Ficam Visão geral, Planta de cima e Passeio. Endereço antigo com ela abre na visão geral |
| **As letras de cada rua na lista do lado** | Uma célula dividida, ao lado dos quadradinhos: uma letra ocupa tudo, duas dividem, com quatro ficam três à esquerda e uma à direita. Só no computador |
| **A animação da sombra com atraso e trava, e as encaixadas nela** | O stage feito no painel esperava a planilha responder para acender no 4D: agora acende na hora. O arco começa 0,05 s depois da gaiola (antes, 0,25 s) e anda sozinho, numa folha só do tamanho dele. A folha dos rótulos, que era da tela inteira, também tem só o tamanho do que está escrito |
| **O 4D vira o mapa do painel** | `MAPA_PADRAO` é `4d`. A planta de antes ficou de reserva: entra sozinha se o 4D falhar, ou com `?mapa=2d`. Os testes da planta abrem com `?mapa=2d` |

**O trabalho da página em cada quadro, em milissegundos de processador** (tela de 1288 x 676 com o dobro de pontos, imagem de aparelho simples):

| | Antes | Agora |
|---|---|---|
| Abrir um lado | 7,1 | 4,1 |
| Ver rotas no mapa | 6,0 | 3,5 |
| Abrir uma rua | 7,0 | 4,4 |
| Um bip que vai para a sombra | 7,5 | 4,4 |
| Ver sombra | 8,1 | 4,8 |

**A conferência inteira, na versão da noite de 24/12 (`3ecad09`): 28 testes, todos certos.** Os 109 arquivos do site foram comparados um a um com os do repositório, e o painel, a planta, o coletor e o galpão abriram no endereço publicado sem nenhum aviso. Em máquina de dois núcleos, `imprevistos` (partes `camera` e `semrede`) pode falhar só por tempo quando roda junto com outra coisa: sozinho, passa.

**O que a análise de falhas achou, e já está protegido:** um arquivo do galpão que não chega (a planta entra e ele tenta de novo sozinho; antes, abria pela metade); rede muito lenta contada como galpão parado; o dia da planilha chegando no meio do voo (arrumado em partes); o aparelho que leva mais de 3 segundos por quadro, que ficava preso; as barras do painel, que entram mesmo se o voo não acabar; um aviso de erro escondido pelo passeio.

**Um dia inteiro de operação, passo a passo, nos dois mapas** (`testes/telas/dia-inteiro.test.js`): 57 passos no computador e 53 no celular, com as mesmas contas, as mesmas gaiolas e as mesmas telas. O que apareceu no caminho, e já está consertado:

- No início, a gaiola fora do lugar e a rota que acabou de entrar sumiam atrás da placa do lado. Agora aparecem por cima dela, como na planta.
- Com "Ver rotas no mapa" ligado, a gaiola nova cobria as letras da rua.
- A placa do XPT e, no celular, a sombra da rua ficavam atrás dos botões do zoom. Agora a câmera conta com eles. Só no 4D: na planta, no celular, continua como era.
- O mouse em cima de uma gaiola não a acendia, como na planta.
- Só com o teclado não dava para abrir um lado.
- Em janela de 1101 a 1300 de largura, o caminho no alto (lado, rua, rota, sombra) cortava o último pedaço, nos dois mapas.

**Os dois acertos de "Preciso do B"** (dois cliques aproximam no ponto clicado; o Passeio pedido no último segundo da abertura) também estão prontos, cada um com o seu teste.

**Os arquivos:**

| Arquivo | O que mudou |
|---|---|
| `galpao/js/nucleo.js` | `sombraMacia` sem chuvisco; o relógio das animações pela hora da tela (`liso`); `V3.entreQuadros`: o que anda por cima da imagem mesmo quando o galpão descansa |
| `galpao/js/fluidez.js` | O resumo da sombra; a sombra refeita em fatias; `F.passeio` com as partes da volta; `F.afinar`: a nitidez da abertura acertada antes do voo; `F.agir`: um detalhe se mexendo não baixa a nitidez da imagem |
| `galpao/js/gaiolas.js` | A escolha da peça de cada gaiola (`escolher`), a peça de longe com a mesma luz, a rota que não se redesenha à toa |
| `galpao/js/rotulos.js`, `galpao/css/rotulos.css` | As folhas do tamanho do que têm (`caber`), o arco e o caminho (`riscar`, `pintarArco`) |
| `galpao/js/dia.js`, `galpao/js/ponte.js`, `js/painel/mapa4d.js`, `js/painel/acoes.js` | `entrou`: o stage do painel acende na hora |
| `galpao/js/camera.js`, `galpao/js/app.js`, `galpao/cenas/abertura.js` | O voo medido antes, os dois cliques, o Esc no meio do arrasto, a volta do Passeio |
| `galpao/js/falta.js` (novo) | Diz qual arquivo do galpão não chegou |
| `js/painel/lateral.js`, `css/painel.css` | `letrasHTML` e `.lts` |
| `index.html`, `js/painel/vistas.js` | Os botões que só o teclado encontra (`#tec`) |
| `testes/telas/dia-inteiro.test.js` (novo) | O dia de operação nos dois mapas |

## Manhã de 24/12/2026: B-1, B-2 e B-3

| Entrega | O que ficou |
|---|---|
| **B-1 · O botão do aviso** | Com Ver tudo, Expedição, Vagas, Conectar, Stagear, Chegou, o alerta ou o aviso de área em obra abertos, o "Ver" e o "Expedição" do aviso fecham a janela de cima antes de agir. Vale na planta e no 4D |
| **B-1 · A barra de cima no celular** | Todos os botões dentro da tela, de 320 px para cima, com o Voltar e com três dígitos na Expedição |
| **B-2 · Prever** | Tudo o que existe no galpão sobe para a placa de vídeo atrás da tela de carregamento, até o que só aparece no meio de uma cena. Na abertura e no passeio, nenhuma peça, pintura ou programa novo |
| **B-2 · Prevenir** | Na primeira volta, cada meio segundo do passeio aprende quanto a placa aguenta. Nas outras, a nitidez já chega ajustada ao pedaço pesado e volta a ser inteira logo depois. Fica lembrado no aparelho |
| **B-2 · Sair no meio** | O mouse mexe em 20 instantes sorteados da volta: o standby para no mesmo quadro, nada falta em nenhum quadro, a câmera volta ao ponto exato e o console fica limpo |
| **B-2 · O que estava fora da tela** | Os volumes da esteira: só vão para a placa os que a câmera vê. As outras peças que se repetem já seguiam essa regra, e as gaiolas entraram nela com a A-1 |
| **B-3 · Limpeza** | `cenas/passeio.js` e `cenas/bancada.js` saíram: nenhum dos dois entrava no ar. A menção antiga ao `acende` da réplica saiu dos documentos |

**O passeio, medido com `testes/telas/peso.js`, em 1920 x 1080:**

| | Antes | Agora |
|---|---|---|
| Triângulos por quadro | 1.484 mil | 451 mil |
| Fora da tela | 72% | 14% |
| Pico | 2.166 mil | 858 mil |
| Coisas novas subindo no meio da volta | cem, 1,8 MB | nenhuma |
| Conta do computador em cada quadro | 1,8 ms | 1,1 ms |

**Os arquivos:**

| Arquivo | O que mudou |
|---|---|
| `js/painel/aovivo.js`, `js/painel/acoes.js` | `fecharJanelas()`, usada pelos botões do aviso e pelo novo dia |
| `css/painel.css` | A linha da barra de cima no celular |
| `galpao/js/fluidez.js` | `V3.fluidez.subir()` e `V3.prever(f)`: o que sobe antes. `V3.fluidez.passeio(t, dura)`: a nitidez de cada pedaço da volta |
| `galpao/js/nucleo.js` (emprestado da Frente A nesta etapa) | A preparação da partida chama a `subir()`: era a mesma ideia escrita duas vezes, e ficou uma só. Ela leva também a sombra e o que a tela acrescenta no fim |
| `galpao/js/app.js` | O passeio diz em que segundo está |
| `galpao/js/esteira.js` | `V3.aoDesenhar`: só os volumes à vista, um atrás do outro na lista |
| `galpao/js/pessoas.js` | A prancheta, o coletor e o resto que vai na mão são montados na partida |
| `galpao/index.html`, `testes/telas/galpao.test.js`, `equipe/PLANO-B.md`, `galpao/LEIA-ME.md` | Sem as duas cenas que saíram; o guia do passeio |

**Testes novos:** `telas/caminho.test.js`, partes `avisos` (oito janelas) e `telaPequena` (15 larguras em 4 vistas); `telas/galpao.test.js`, parte `sair`; `ritmo.test.js`, o passeio com e sem o relógio da placa, em placa folgada, pesada e pesada demais. **A conferência inteira: 26 testes, todos certos.**

**A última olhada, já com a A-1:** trinta telas em 1366 x 768 e em 390 x 844, com dados: início, lado, rua, rota, sombra, XPT, as janelas, as rotas no mapa, a busca, as quatro vistas, o bip e a saída na rua aberta. Um reparo só, pequeno: o item 3 de "Achei no trabalho do A".

## O que já estava pronto

A sessão 1, a fluidez e os consertos de 23/12/2026.

**Para levar tudo isto ao painel principal, leia `equipe/LEVAR-PARA-O-PAINEL.md`.**

## Onde está

- Ramo: `frente-b`.
- No `main`: o mesmo.
- Para ver: `galpao/`, botões **Simular stage** e **Simular saída**. O medidor abre com `Shift + M` ou com `?medidor` no fim do endereço.

## O dono pediu em 23/12/2026, das 18h50 às 20h05

| Pedido | Situação |
|---|---|
| **Erro grave: o galpão voltou preto**, sem o chão, as caixas e as placas, depois de trocar de aplicativo | Corrigido. A placa de vídeo soltava a página e devolvia vazia. Agora tudo se refaz no lugar, com a cena no mesmo ponto (`galpao/js/fluidez.js`, `F.cuidar`), e as pinturas ficam na memória do computador (`V3.pincel`). Se nem isso der, a página se abre de novo no mesmo lugar |
| **Cotovelo para baixo** em quem leva a gaiola | Corrigido (`galpao/cenas/poses.js`, `galpao/cenas/saida.js`, `galpao/js/pessoas.js`). O passo também ficou mais curto: antes o corpo afundava |
| **Passeio por dentro, entrando e girando em cada setor.** Nada de volta por cima, como planta. Às 20h, mais três ajustes: não começar rodeando a pessoa da paleteira, ser uma volta só e rápida, e ter pico de velocidade e freada, um depois do outro | Pronto (`galpao/js/app.js`, `ROTA`). Uma volta de 25 s, que se repete. Devagar dentro do Lado B, BIG, tintas, XPT, Lado A, Flow e esteira; disparada entre um e outro; recebimento, PS, veículos e reatribuição só de passagem. A câmera nunca passa a menos de 50 cm de nada |
| **Modo standby**, escrito no canto de cima, à esquerda, com 10 minutos parado **no mapa**. Com Ver tudo, Expedição, Vagas ou outra janela aberta, não começa. Mexeu o mouse, para na hora e volta ao ponto exato | Pronto na página do galpão e no 4D do painel (`galpao/js/app.js`, `STANDBY`; `js/painel/mapa4d.js`, `ocioso` e `filme`) |
| **Stage e saída só animam na rua que está aberta.** Nas outras, muito de vez em quando, por sorteio. O passeio vem antes de tudo | É do diretor. A regra, a receita e a conferência estão em `equipe/LEVAR-PARA-O-PAINEL.md`, parte 4, e em `testes/telas/encaixe.js` |

**Outros defeitos, achados na revisão que ele pediu, e já corrigidos:**

| Defeito | Onde |
|---|---|
| Sem rede na hora do clique, a ficha não abria, a pessoa sumia e o botão não respondia mais | `galpao/cenas/replica.js`, `galpao/cenas/motor.js` |
| O 4D do painel desistia de voltar depois de duas quedas, ou quando o aparelho dormia durante a carga | `js/painel/mapa4d.js` |
| Um toque no galpão durante a cena tirava a câmera dela, e Fechar não voltava para a visão geral | `galpao/js/app.js`, `galpao/js/camera.js` |
| Abrir e fechar a ficha refazia a imagem inteira a cada quadro, por 1 segundo | `galpao/js/nucleo.js` |
| As caixas trocavam de tom e de forma quando a câmera andava | `galpao/js/nucleo.js` |
| Tela de 90 vezes por segundo, ou de 30, era tratada como placa lenta, e a imagem ficava borrada | `galpao/js/fluidez.js` |
| Uma tentativa de subir a nitidez que não dava certo deixava a imagem borrada por 10 minutos | `galpao/js/fluidez.js` |
| Cena acabada e esquecida aberta gastava 60 quadros por segundo o turno todo | `galpao/cenas/motor.js` |
| Quem bipou ia virando de costas para a rua, aos poucos | `galpao/cenas/poses.js` |
| Quem levava a gaiola podia sumir no meio do caminho, se um pedestre entrasse no mesmo instante | `galpao/cenas/motor.js` |
| A parede sumia e a sombra dela ficava; sombra sem dono por alguns segundos | `galpao/js/predio.js`, `galpao/js/pessoas.js` |

## Fluidez (23/12/2026, tarde)

O dono pediu para deixar o galpão mais leve, com capricho, e de uma vez só. A imagem é a mesma: nas fotos de perto, antes e depois, nem um ponto muda.

| O que mudou | Antes | Agora |
|---|---|---|
| Triângulos na visão geral, em 1280 x 720 | 1,03 milhão | 0,62 milhão |
| Tempo de cada quadro nesta máquina, sem placa de vídeo | 2,4 s | 1,5 s |
| Abrir nesta máquina | 11 a 12 s | 7,6 a 8,5 s |
| Sombra, com gente andando | o galpão inteiro, até 22 vezes por segundo | só quem anda. A do que está parado fica guardada |
| Sombra, numa saída de 12 s | o galpão inteiro, sempre | 5 vezes |
| Ninguém mexendo | 60 quadros por segundo | 30; depois de 5 minutos, 20; com uma janela por cima, 5 |

**Arquivo novo: `galpao/js/fluidez.js`.** Mede a placa de vídeo na primeira vez, escolhe um de quatro níveis, lembra do aparelho, baixa a nitidez só enquanto algo se mexe e tem o medidor. Trocar de nível não refaz nenhum programa da placa.

**O que mudou em cada arquivo:**

| Arquivo | O que mudou |
|---|---|
| `galpao/js/nucleo.js` (da Frente A) | `medirRitmo`, `V3.sombra` e a escolha de `V3.fraco` foram para `fluidez.js`. A sombra macia lê o nível no próprio raio. `V3.obra` se divide por região e esconde de longe as miudezas. `V3.lote` só manda desenhar o que a câmera vê e aceita `matLonge` e `ermo`. Novos: `V3.naVista`, `V3.porLonge`, `V3.nivelar`, `V3.regioes` |
| `galpao/js/imagem.js` (da Frente A) | Desenha numa parte do quadro (`I.esc`) e amplia com realce. Com ou sem o sombreado dos cantos (`I.fino`). `I.desligar` saiu |
| `galpao/js/gaiolas.js` (da Frente A) | Uma terceira versão da gaiola, para a visão geral. A que anda, e as vizinhas dela, fazem a sombra à parte. Só vai para a placa de vídeo o pedaço que mudou |
| `galpao/js/caixas.js` (da Frente A) | Versões de longe para caixa, tambor, lata, pneu e rolo |
| `galpao/js/pessoas.js` | A sombra de quem anda se refaz sozinha, também em computador fraco. Quem leva uma gaiola não pisa mais debaixo dela nem da vizinha, na volta apertada (`desviarPe`) |
| `galpao/js/esteira.js`, `galpao/js/areas-topo.js` | A sombra dos pacotes à parte; peças mais leves de longe |
| `galpao/js/app.js` | A tela de espera enquanto a placa de vídeo volta |
| `galpao/cenas/motor.js` | `V3.cenas.ocupado()` |
| `galpao/css/galpao.css`, `galpao/index.html` | A caixa do medidor e o arquivo novo na lista |
| `testes/telas/galpao.js`, `testes/telas/galpao.test.js` | A trava de peso, a sombra remendada comparada com uma feita do zero e o ritmo |
| `testes/telas/encaixe.js` (novo) | A lista de conferência do encaixe no painel, que se confere sozinha |

**Da A6, já está pronto:** a sombra em ritmo menor, 30 quadros por segundo quando nada muda, o piso de nitidez, a pausa atrás das janelas cheias e o aparelho lembrado. O turno simulado (1.200 bips e 24 cenas) não deixou crescer geometria, textura, objeto nem memória. **Falta da A6:** ver doze horas de verdade no computador da operação.

**O que não deu para ver daqui:** a fluidez numa placa de vídeo de verdade. Os números acima são de uma máquina sem placa. O dono abre o medidor no computador da operação e manda a foto.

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
14. **Quando animar:** stage e saída só se animam quando a rua do bip é a que está aberta no painel, na hora. Nas outras ruas o mapa se atualiza sem animação e, de vez em quando, por sorteio, um bip aparece animado.
15. **Modo standby:** com 10 minutos parado no mapa, sem nada aberto nem acontecendo, o passeio começa sozinho e mostra a operação de agora, com "Modo standby" no canto de cima, à esquerda. Ele vem antes das outras animações. Mexeu o mouse, para na hora e volta ao ponto exato. Com Ver tudo, Expedição, Vagas ou outra janela aberta, não começa.
16. **Passeio:** uma volta só e rápida pela operação inteira, 25 s. Entra em cada setor, gira devagar lá dentro e dispara para o próximo: pico de velocidade, freada, pico, freada. Nada de vista de cima, como planta, nem de volta por fora, nem de começar rodeando uma pessoa.
17. **Quem leva a gaiola** fica com o cotovelo para baixo.

Já está escrito em `equipe/PLANO-B.md` (seção 3). Os itens 1 a 5 também estão em `galpao/LEIA-ME.md` (parte 2).

## Módulos

| Módulo | Situação |
|---|---|
| B1 · Gestos e corpo | Pronto. Mais rápido e mais solto |
| B2 · Diretor | Pronto, feito pela Frente A |
| B3 · Câmera e vistas | Prontas e conferidas dentro do painel |
| B4 · Abertura | Pronta, feita pela Frente A. Cinco segundos |
| B5 · Stage | Pronto, com o bip de verdade no painel e a demonstração na página do galpão, nas 14 ruas |
| B6 · Saída | Pronta, com o bip de verdade no painel e a demonstração na página do galpão, nas 14 ruas |
| B7 · Passeio e recebimento para | Prontos. O recebimento, feito pela Frente A |
| B8 · A parte de cima | Pronta, feita pela Frente A |
| B9 · Testes e guia do galpão | Prontos |
| Fluidez e consertos · pedidos pelo dono | Prontos, no `main` e no `frente-b` |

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

## Mexi em arquivos da Frente A

O dono pediu fluidez e consertos na hora, com a outra sessão fechada: `nucleo.js`, `imagem.js`, `gaiolas.js`, `caixas.js`, `predio.js`, `letreiros.js`, `ponte.js`, `js/painel/mapa4d.js` e duas linhas do `css/painel.css`. A lista está nas duas partes de cima, e o que tem de sobrar em cada um, se houver conflito, está em `equipe/LEVAR-PARA-O-PAINEL.md`, parte 2. Os arquivos continuam sendo da Frente A.

## Para a Frente A: o que já dá para usar

- `V3.vistas.ir`, `aproximar`, `parar` e `atual`, com o que o contrato pede. A câmera usa `V3.areaLivre()` e se encaixa de novo sozinha quando o painel da direita abre ou fecha.
- `V3.saida.levar(g, pessoa)`: tira qualquer gaiola do lugar e leva até a expedição, sem encostar em nada.
- `V3.frenteDaRua(rua)`: onde fica quem bipou. Não ponha rótulo nem aviso em cima desse ponto.
- `V3.viva(objeto, raio)` e `V3.sombraViva()`: a sombra do que anda, sem refazer a do resto. Serve para os veículos.
- `V3.fluidez.acordar(segundos)`: garante 60 quadros por segundo quando algo vai se mexer.
- `V3.lote(…, {longe, matLonge, ermo})`: três versões da mesma peça, trocadas pela distância.

## Preciso do A

1. **`equipe/PROTOCOLO.md`:** `cenas/passeio.js` e `cenas/bancada.js` saíram. Tirar os dois nomes da lista da Frente B, na seção 4, e as duas linhas do fim que perguntam por eles. Em `ESTADO-A.md`, a mesma pergunta.
2. **`ONDE-MEXER.md`:** na linha do peso do mapa, o que sobe antes de o mapa aparecer é `V3.fluidez.subir()`, em `galpao/js/fluidez.js` (`preparar()` só a chama). Na do `ritmo.test.js`, entrou o passeio: a volta que aprende e as outras, que já chegam ajustadas. Na do `telas/galpao.test.js`, a parte `sair`.
3. **`testes/telas/peso.js`:** contar também `texStorage2D`. É por ela que o three.js reserva o lugar de cada pintura nova: sem isso, uma pintura que estreasse no meio do voo só apareceria pela metade na régua. A parte `sair` do meu teste já conta.

**Tudo desta lista está pronto.**

## Achei no trabalho do A

**Revisão da A-1 (24/12/2026): certa.** Li o código, rodei a conferência inteira e comparei o quadro da tela com o mesmo instante desenhado sem deixar nada de fora, em 80 quadros da volta e da saída: nenhuma gaiola faltando. Uma coisa só: `preparar()` e a `subir()` faziam o mesmo por caminhos diferentes. Juntei as duas, com o triângulo de verdade da `preparar()` e a sombra e os objetos de mão da `subir()`.

1. **O teste da câmera do celular falha às vezes** em máquina de dois núcleos: `telas.test.js` (parte `aparelhos`) e `imprevistos.test.js` (parte `camera`). O sistema está certo. O vídeo da câmera falsa roda em volta e mostra a mesma gaiola de novo antes de o teste ler o resultado, e o aviso "Essa gaiola já está com VT1" cobre a tela. Não mexi: os arquivos são do A.
2. **Aviso amarelo do painel:** ainda diz "a caminho da vaga". Conferir com a R7.
3. **No celular, com a ficha aberta,** o aviso amarelo de três linhas cobre por alguns segundos metade do botão das vistas, o quarto da coluna do zoom (`css/painel.css`). No computador, não.

## Testes

- `ritmo.test.js`: 45 verificações, 1 segundo. O ritmo e os níveis em telas de 30 a 144 vezes por segundo, e o passeio.
- `telas/galpao.test.js`: 83 verificações, em nove partes que podem rodar ao mesmo tempo. A parte `sair` leva um minuto. Já estavam o corpo inteiro nas duas cenas, a saída de cada tipo de lugar com o mapa cheio, as duas cenas e a ficha nas 14 ruas e cada vista em quatro telas, com e sem o painel cobrindo.
- Fora do teste, uma vez: 616 saídas, uma de cada lugar, e turmas de 40 gaiolas saindo juntas, com alguém bipando em cada rua. Nenhuma encostou em nada.
