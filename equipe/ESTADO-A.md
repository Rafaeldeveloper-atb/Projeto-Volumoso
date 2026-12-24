# Estado da Frente A

**A1 a A9 prontas, o trabalho da Frente B ligado no painel, a abertura, o recebimento que para e a parte de cima feitos, a entrada nova (A-1) e a união (A-2): o mapa 4D faz o que a planta faz, função por função.** 24/12/2026. Junto com o `a5c5d9b` da Frente B, que traz a B-1, a B-2 e a B-3. As animações foram aprovadas pelo dono. O que falta está em "Falta fazer", com a receita e com quem faz.

## Onde esta frente parou: 24/12/2026, 16h30

Por ordem do dono, a Frente B continua daqui, do ponto exato, sem refazer nada. A A-1 e a A-2 estão prontas e no `main`. Os arquivos desta frente ficam com a Frente B até a Frente A voltar.

**O que falta, nesta ordem:**

1. **O que a Frente B já estava fazendo** (o aviso no começo do `ESTADO-B.md`): a luz e a sombra que piscam nas gaiolas, os engasgos no voo de entrada e a saída da vista "Por dentro". Terminar primeiro.
2. **Juntar com o `main`**, que agora tem a A-2. As duas frentes mexeram em `galpao/js/rotulos.js`, `js/painel/mapa4d.js`, `css/painel.css`, `index.html` e `testes/telas/vistas.test.js`: ficam os dois lados. Conflito só no número `?v=`: aceitar qualquer um e rodar `node testes/versao.js`.
   - Em `vistas.test.js`, a parte `dentro` guarda também os testes do modo standby. Quando o "Por dentro" sair, eles ficam, com a linha da roda do mouse como está agora: cada aviso leva a hora em que a roda girou (`timeStamp`). Sem isso, o teste falha às vezes, e o defeito é do teste.
   - Tirar a menção a "por dentro" da tabela da A-2, aqui embaixo, e do `ONDE-MEXER.md`.
3. **Os dois acertos de "Preciso do B"**, com a receita: dois cliques aproximam o mapa, e o Passeio pedido no último segundo da abertura.
4. **A conferência inteira** (`testes/todos.js`). Em máquina ocupada, `ponte`, `turno` (parte `quedas`) e `rotulos` podem falhar só por tempo: rodar de dois em dois. `telas.test.js aparelhos` roda sozinho.
5. **Perguntar ao dono se o 4D vira o mapa padrão.** Só com o "sim" dele: `MAPA_PADRAO` vira `'4d'` em `js/painel/mapa4d.js`, e os testes da planta passam a abrir com `?mapa=2d`.
6. **O dono confere no computador da operação:** o medidor (Shift + M) e um turno inteiro.

## Onde está

- Ramo: `frente-a`.
- Para ver: o painel com `?mapa=4d` no fim do endereço. Sem isso, o painel continua com o mapa de sempre, até o dono aprovar o 4D.
- "Ver rotas no mapa", "Ver no mapa", a rua fora de uso e a ficha nova valem nos dois mapas.

## Módulos

| Módulo | Situação |
|---|---|
| A1 · Fundação e ponte | Pronto. O painel abre o galpão num quadro, manda o dia da planilha e recebe os toques. Se o 4D não abre, trava ou perde a placa de vídeo, o mapa de sempre entra em até 3 segundos |
| A2 · Lugares e gaiolas | Pronto. O mapa abre cheio, cada gaiola da planilha no lugar certo, e cada bip de coletor ou celular chama o diretor uma vez só |
| A3 · Rótulos e avisos | Pronto. O mapa abre limpo. Um botão só mostra e esconde as rotas: no início, uma faixa fina por rua com as letras dela (laranja a que está fora do lugar); num lado, numa rua ou no XPT, a rota de cada gaiola. "Ver no mapa" mostra só o que falta expedir, piscando em amarelo. A gaiola que acabou de entrar mostra a rota por 6 segundos. A rua, a gaiola e a rota escolhidas no painel acendem no 4D |
| Rua fora de uso (pedido do dono) | Pronto nos dois mapas: só o sombreado. A chave fica no botão ⋯ da ficha da rua. Vale no computador em que foi marcada: para valer em todos, precisa de uma mudança no script da planilha, que está congelado |
| A4 · Troca do mapa no painel | Pronto. Lado, rua, rota, sombra, XPT, áreas, busca, Ver tudo, Expedição, voltar, endereço e zoom movem o 4D, conferidos um por um |
| A5 · Painel da direita e botões | Pronto. A ficha é só a placa, os quadradinhos e a sombra; o resto mora no botão ⋯. Um botão na coluna do zoom abre visão geral, planta de cima, por dentro e passeio |
| A6 · Uso contínuo | Pronto. Milhares de bips, três horas de aba escondida, meia hora de standby, a placa de vídeo que solta e o galpão que cai e volta: no fim, a mesma memória e cada gaiola no lugar. O aparelho que passa meio minuto com menos de 5 quadros por segundo, já na imagem mais simples, recebe a planta de reserva, com aviso |
| A7 · Testes do painel com o 4D | Pronto. São doze: `dia`, `ponte`, `rotulos`, `luzes` (o feixe, o arco, o caminho até a sombra, os números e o "+N", com os mesmos toques nos dois mapas), `diretor`, `vistas`, `abertura`, `peso` (o que vai para a placa de vídeo na abertura e no passeio, e se nada some da tela), `entorno` (o que acontece em volta das ruas, sem bip: veículos, goleiro, reprocesso, áreas, o recebimento e a Área PS, com as folgas medidas nas peças de verdade), `painel4d` (cada botão, lista, busca e endereço, em quatro tamanhos de tela), `turno` (o uso contínuo) e `caminho` (o voltar e a gaiola certa, na planta e no 4D) |
| A8 · Veículos | Pronto. Em volta sem fim, um por vez: um caminhão, um carro, um furgão. Cada um sai do escuro com os faróis acesos, freia, liga a seta, dobra à direita de quem dirige e some na passagem. As rodas giram e esterçam, e nada encosta em nada: a folga é medida com as peças de verdade |
| A9 · Goleiro e áreas | Pronto. O PS vai até o goleiro, os dois conversam de frente, com gestos, e voltam. Enquanto isso, outra pessoa leva a gaiola do reprocesso pelo corredor da expedição e pelo do Lado B até a bancada do Flow, confere volume por volume e a traz de volta vazia; ela dá a vez para as gaiolas que saem. BIG e Tintas: a volta simples, com o coletor. Líderes: a ronda com a prancheta |
| B2 · Diretor | Pronto, feito por esta frente a partir da receita da Frente B |
| B7 e B3 no painel | O passeio, o modo standby e as vistas conferidos dentro do painel |
| B4 · Abertura | Pronta, feita por esta frente. O voo sai de baixo, do Flow, recua por cima da esteira, sobe e abre a visão geral, em 5 segundos. Vem uma vez, quando o sistema carrega. As barras do painel entram do topo ao rodapé, com a câmera ainda chegando. Um toque ou uma tecla levam para o fim |
| B7 · O recebimento para | Pronto, feito por esta frente. O stage de exemplo terminou e alguém apertou Fechar: os últimos volumes descem, alguém avisa com a mão, outra pessoa aperta o botão, a luz fica vermelha, a esteira freia e os quatro descansam. Fica parado durante a saída e volta depois dela. Só na página do galpão: a planilha não avisa quando o recebimento para |
| B8 · A parte de cima | Pronta, feita por esta frente. Recebimento: alguém entra pela passagem puxando um palete cheio, confere com o coletor, deixa na fila do Flow e sai com a transpaleteira vazia para buscar outro. Área PS: tira um volume da caixa, vê que falta a etiqueta, busca uma na impressora, cola e devolve. Quem abastece a esteira e a bancada ficam como estão, por decisão do dono |

## Falta fazer

A divisão desta etapa está em `PROTOCOLO.md`, seção 4. Aqui, o que falta em cada entrega e a receita. Um teste para cada conserto.

### A-1 · A entrada (Frente A): pronta

**Medido com `testes/telas/peso.js`, numa tela de 1920 × 1080:**

| | Dura | Triângulos por quadro | Fora da tela | Pico |
|---|---|---|---|---|
| Abertura, antes | 7,6 s | 1.332 mil | 57% | 1.639 mil |
| **Abertura, agora** | **5 s** | **651 mil** | **15%** | **892 mil** |
| Passeio, antes | uma volta | 1.484 mil | 72% | 2.166 mil |
| **Passeio, agora** | uma volta | **490 mil** | **20%** | **888 mil** |

- **As gaiolas** só vão para a placa de vídeo quando a câmera vê, mais simples conforme a distância (`JOGOS`, em `galpao/js/gaiolas.js`). As que estão fora da tela, mas fazem sombra dentro dela, continuam fazendo.
- **Nada aparece pela primeira vez no meio do voo:** tudo vai para a placa por trás da tela de carregamento. Desde a B-2, quem faz isso é `V3.fluidez.subir()`, em `galpao/js/fluidez.js`.
- **A planta de reserva** (12 milhões de pontos) baixa 3 segundos depois de a entrada acabar. Se o galpão cair antes disso, ela vem na hora.
- **As barras do painel** entravam fora de ordem, e os botões da esquerda pareciam piscar. Agora entram do topo ao rodapé.
- **Os pneus** da Área de Tintas, que faziam o pico do passeio, têm os cravos mais simples. Na tela não muda nada.
- **Rede lenta:** o dia da planilha que chegava antes de o galpão terminar de carregar dava erro. Corrigido em `galpao/js/ponte.js`.

O limite de cada número está em `testes/telas/peso.test.js`: quem passar dele fica sabendo antes de ir ao ar.

### A-2 · A união (Frente A): pronta

**O que só a planta fazia, e agora também acontece no 4D:**

1. A faixa de luz amarela que passa uma vez sobre o lado, a rua ou o XPT que abriu.
2. O arco amarelo da gaiola que não coube na rua e foi para a sombra.
3. O caminho que liga a rua à sombra, no "Ver sombra", com a câmera mostrando as duas pontas.
4. O número de cada gaiola da rota aberta: "1 de 3"; no celular, "1/3", como na ficha.
5. O "+N" da sombra que tem mais gaiolas do que o desenho, com o lado, a rua ou a rota aberta. No início não: o mapa abre limpo.

A conversa entre o painel e o galpão não mudou (`VERSAO` continua 2). Tudo isso mora em `galpao/js/rotulos.js`.

**Função por função, nos dois mapas:**

| No painel | Planta | 4D | Quem confere |
|---|---|---|---|
| Abertura | a planta assenta e as gaiolas caem | o voo do drone, em 5 segundos | `abertura`, `peso` |
| Placas do início, com o número que rola | sim | sim | `rotulos` |
| Tocar num lado, rua, XPT, gaiola, BIG ou Tintas | abre | abre, com a câmera indo até lá | `painel4d`, `vistas` |
| Lista da direita, busca, Ver tudo, Expedição, Voltar e o endereço da página | leva o mapa | leva a câmera | `painel4d`, `caminho` |
| Mouse em cima do lado, da rua ou do quadradinho da ficha | acende | acende | `rotulos` |
| Arrastar, roda do mouse, pinça e os botões + e − | sim | sim, e ainda gira com o botão direito | `vistas`, `galpao` |
| Dois cliques aproximam | sim | **falta:** veja "Preciso do B" | |
| Stage | a gaiola cai no lugar | entra com luz e a rota por 6 segundos; na rua aberta, quem bipou aparece | `dia`, `diretor` |
| Saída | a gaiola some | na rua aberta, alguém a leva até a expedição | `diretor`, `galpao` |
| Chegada, Desfazer, novo dia | sim | sim | `dia`, `painel4d`, `turno` |
| Ver rotas no mapa, Ver no mapa | sim | sim | `rotulos` |
| Gaiola fora do lugar, em laranja | contorno | rótulo e contorno | `rotulos` |
| Rua fora de uso | sombreada | sombreada | `rotulos` |
| Feixe, arco, caminho, números e "+N" | sim | sim | `luzes` |
| Planta de cima, por dentro, passeio, modo standby e o movimento em volta | | só no 4D | `vistas`, `entorno`, `turno` |

Os dois caminhos que ninguém tinha conferido estão certos: "Ver rotas no mapa" com uma rota aberta não muda nada em nenhum dos dois, e o Passeio começado de dentro do "Ver no mapa" volta ao mesmo lugar.

### B-1, B-2 e B-3 (Frente B): prontas

Conferidas por esta frente e juntas com a união. B-1: o botão do aviso com uma janela aberta e a barra de cima no celular. B-2: o passeio e o standby. B-3: os dois arquivos sem uso saíram.

### Depende do dono

1. Dizer "sim" para o 4D virar o mapa padrão, quando a união estiver conferida. Só então `MAPA_PADRAO` vira `'4d'` em `js/painel/mapa4d.js`, e os testes da planta passam a abrir com `?mapa=2d`.
2. Testar no computador da operação, com o medidor (Shift + M), e num turno inteiro.

## O que esta frente criou ou mudou: leia por aqui

| Arquivo | O que tem agora |
|---|---|
| `js/painel/mapa4d.js` | O lado do painel na conversa: abre o quadro, manda o dia, leva a câmera, recebe os toques e troca para a reserva quando algo dá errado. Novos: `mostrar`, `acender`, `vista` e `sair` |
| `js/painel/rotulos.js` (novo) | "Ver rotas no mapa", "Esconder rotas" e "Ver no mapa" |
| `js/painel/foradeuso.js` (novo) | A rua fora de uso |
| `js/painel/vistas.js` (novo) | O botão das vistas do 4D e o Sair que fica no canto quando as barras somem |
| `js/painel/lateral.js` | A ficha da direita. O quadradinho que mudou dá um pulo e acende em amarelo; o já expedido fica claro, com um ✓ |
| `galpao/js/ponte.js` | O lado do galpão na conversa. `V3.ponte.versao` muda quando a conversa muda |
| `galpao/js/rotulos.js` | O que se lê por cima do 4D, a penumbra em volta do que está aberto, a luz das gaiolas e a poça de luz que acompanha a gaiola que sai. Da união: o feixe, o arco, o caminho até a sombra, os números da rota e o "+N" |
| `galpao/js/dia.js` | O dia da planilha virando gaiola, e os bips virando chamadas ao diretor (`bipouStage`, `bipouSaida`, `desfez`, `limpar`) |
| `galpao/js/diretor.js` | Quando um bip vira animação, quem aparece, quem leva a gaiola e o que fazer quando muita coisa chega junta |
| `galpao/cenas/veiculos.js` | A chegada dos veículos: as medidas e o caminho de cada um na tabela `TIPOS` |
| `galpao/cenas/goleiro.js` | A conversa do PS com o goleiro e a volta do reprocesso, com a regra de dar a vez (`podeIr`) |
| `galpao/cenas/areas.js` | A volta de quem está na Área BIG, em Tintas e Pneus e dos dois líderes |
| `galpao/js/modelos.js` | Mais dois modelos, `carro` e `furgao`, e a cabine do caminhão mais leve, uma só para computador e celular |
| `galpao/js/nucleo.js` | `V3.aoDesenhar(f)`: chama f uma vez por desenho, já com a câmera do quadro, para quem escolhe o que mostrar. `V3.queSome(material, z)`: do lado de fora, além desse z, a peça vai virando a cor da noite, em vez de se desmanchar em pontos |
| `galpao/js/gaiolas.js` | Só vai para a placa a gaiola que a câmera vê (`JOGOS`). Os lugares de verdade de fileira, ilhota, sombra e XPT; a rota na folha do portão; o adesivo do QR em toda gaiola. `V3.reprocesso`: as duas gaiolas do cenário, que andam sem acordar a imagem do descanso |

## Mexi em arquivos da Frente B

Para ligar tudo no painel. Os arquivos continuam sendo da Frente B.

| Arquivo | O que mudou |
|---|---|
| `galpao/cenas/abertura.js` | O voo inteiro (B4) |
| `galpao/cenas/parada.js` | A cena inteira (B7), com o sinaleiro da bancada e `V3.recebimento` |
| `galpao/js/esteira.js` | Os volumes andam em fila: antes, uns entravam nos outros, e nos que estão parados na carretilha. Os da mesa de cima e os que estão nas mãos de quem abastece são soltos (`V3.esteiraCentral.solto`, `mesa` e `fechar`) |
| `galpao/js/app.js` | Com `?abertura`, o voo começa antes de a tela de carregamento sair; `V3.fluidez.lento`: a placa não deu conta dos primeiros quadros, e não há voo. `V3.noPasseio()`; outra vista pedida para o passeio; no standby, a vista nova fica para a volta. O toque que acorda o standby, ou que cai na volta dele, não abre nada; dois dedos no mapa também não. No painel: `V3.vistas.sair()`, o passeio do botão dá uma volta só, e o toque no "por dentro" anda em vez de abrir ficha. Fechar o stage que já terminou chama o recebimento que para |
| `galpao/js/camera.js` | `V3.filmarPor(paradas, espera)`: um voo só por várias paradas, com a curva suave. Parar a abertura leva para a visão geral sem tranco. A vista `ruas` (só as ruas e as sombras dos dois lados, o maior possível) e a opção `xpt: true` nela e em `lado`, para o "Ver no mapa". `V3.firme()` e `ir(v, {preso: true})`: o voo de volta ao ponto exato, que nenhum gesto interrompe |
| `galpao/js/diretor.js` | O diretor inteiro (B2) |
| `galpao/js/fluidez.js`, `testes/ritmo.test.js` | O aparelho que não dá conta nem na imagem mais simples: no painel, chama a planta de reserva (`V3.ponte.caiu('pesado')`). E `V3.viva`, que ninguém tinha usado ainda, parava o desenho no primeiro uso: corrigido |
| `galpao/cenas/topo.js` | As duas cenas da parte de cima (B8). A de quem abastece saiu: o dono aprovou a bancada e o Flow como estão |
| `galpao/js/areas-topo.js` | O caminhão parado usa o modelo novo da cabine. A transpaleteira virou duas peças soltas, o corpo e o cabo (`V3.transpaleteira.corpo` e `.cabo`); o palete ao lado da doca é a carga da cena (`V3.naDoca`); e a caixa aberta da Área PS tem o que tirar de dentro (`V3.naPS`) |
| `galpao/js/pessoas.js` | O posto de quem está na Área BIG e o do líder do Lado B foram um passo para o lado: encostavam na mesa e no palete. A caixa de quem abastece é um volume solto (`p.caixa`). Quem recebe espera com a mão na alça da transpaleteira (`V3.PUXA`). **A mão que trocava de ponto e depois soltava dava um salto:** ela voltava do ponto antigo. Agora volta de onde está (`V3.agarrar` e `V3.largar`), em todas as cenas |
| `galpao/LEIA-ME.md` | As partes 3 (o recebimento para), 5 (goleiro e reprocesso), 7 (áreas), 8 (veículos), 9 (o passeio) e 10 (a abertura de 5 segundos) |
| `galpao/cenas/motor.js` | `V3.cenas.abrir(nome)`: uma rodada sem roteiro, para o diretor; `espera(seg, ate)`, que larga a espera quando chega serviço; `ajeita(ponto)`, os passinhos sem virar o corpo; e `V3.cenas.ocupado(nome)`. `saiPor`: com a passagem ocupada, a pessoa espera a vez no último ponto do caminho dado, e não mais na boca |
| `galpao/cenas/poses.js` | A espera de quem bipou larga na hora quando chega outro bip (`ate`). As poses de fala (`V3.FALA`) e de descanso, o gesto `concorda` e `V3.rosto(pessoa)`, para olhar nos olhos de alguém |
| `galpao/cenas/stage.js` | `V3.naRua(c, r, o)`: a pessoa pode entrar ainda sem ser vista |
| `galpao/cenas/saida.js`, `galpao/js/tempo.js` | `V3.saida.freios`: uma lista de funções que dizem até onde cada gaiola que sai pode ir agora (o reprocesso usa); a que não consegue terminar a etapa não pega a passagem de ninguém. `V3.saida.maximo`, um limite só para os dois; `g.quem`, para o rótulo acompanhar quem leva; no painel, a rota vai no rótulo e não na etiqueta |
| `galpao/css/galpao.css` | O controle de andar aparece no painel, no celular |
| `galpao/replica/abrir.js`, `galpao/replica/planilha.js` | A ficha nova tem o ⋯, que as cenas escondem; a luz do quadradinho agora vem da própria ficha do painel, e o `acende` da réplica saiu. **`LEVAR-PARA-O-PAINEL.md` e `ESTADO-B.md` ainda falam nele** |
| `testes/telas/galpao.js`, `testes/telas/galpao.test.js` | `MEDIR.roca`: a folga de cada parte do corpo até o que está parado em volta; a lista do que a réplica esconde; o reprocesso fica parado nas medidas que não são dele. O `galpao.test.js` tem oito partes, que podem rodar ao mesmo tempo: um minuto e meio no lugar de três e meio |

## Defeitos achados e corrigidos no caminho

1. **Um bip acordava o modo standby.** Qualquer aviso do painel contava como toque da pessoa, porque o galpão era avisado de "janela aberta ou fechada" a cada mudança da página. Agora só quando muda de verdade (`js/painel/mapa4d.js`, `cobrir`). Está no teste das vistas.
2. **No passeio e no standby** os rótulos ficavam na tela, e um bip ainda chamava gente para a frente da câmera.
3. **Um arquivo do painel ia com número de versão fixo** (`js/painel/vistas.js?v=0`): o navegador podia guardar a versão velha. O teste das versões agora acusa qualquer número errado.
4. **O botão Voltar perdia o caminho** quando a rota ou a rua aberta deixava de existir, e uma folha escondida ainda recebia toque e teclado. Está no teste do caminho.
5. **Desfazer que chegava atrasado** deixava a mesma gaiola em dois lugares do 4D (`galpao/js/dia.js`).
6. **Um sorteio podia prender a página:** ele se repetia até sair um gesto diferente do anterior. Agora sai diferente na primeira vez, e o teste das áreas confere todas as voltas com o sorteio parado num número só.
7. **Quem espera escondido a vez de entrar** pelo portão não é mais emprestado para outra cena (`galpao/cenas/motor.js`, `galpao/js/pessoas.js`).
8. **A mão que solta** depois de trocar de ponto dava um salto (`galpao/js/pessoas.js`). Está no teste do entorno, na parte `etiqueta`.
9. **Quem levava o reprocesso** passava rente a um palete na bancada do Flow, e o teste só pegava conforme o sorteio do passo. A gaiola agora para um pouco antes (`galpao/cenas/goleiro.js`).
10. **O reprocesso parava para sempre depois de uns dez minutos.** Quem ia embora esperava a vez parado na boca da passagem, no caminho de quem já estava com a vez: um trancava o outro. Agora espera fora do caminho (`galpao/cenas/motor.js`, `galpao/cenas/goleiro.js`). Em seis horas de relógio, foram 90 idas e voltas. O teste do entorno ganhou a parte `horas`: três horas seguidas, no galpão e no painel, sem nenhuma cena parar e sem ninguém preso.
11. **No celular, com uma rota aberta,** a folha dos rótulos podia ser refeita sem parar, com tudo parado: a posição da câmera era guardada com menos casas do que a conta, e parecia que ela andava (`galpao/js/rotulos.js`). Está no teste `luzes`.
12. **A planta de reserva sem o fundo.** Se a rede falhasse bem na hora de baixar a planta ou as figuras das gaiolas, elas não vinham mais até alguém recarregar a página. Agora tentam de novo a cada 5 segundos (`js/painel/inicio.js`). Está no teste `imprevistos`, na parte `planta`.

## Para a Frente B: o que já dá para usar

- `V3.dia` completo, como no contrato, com o dia de verdade.
- `V3.pontoDoQr(g)`: o adesivo do QR existe mesmo na gaiola, nesse ponto.
- `V3.rotulos.aberta(rua, g)`: a rua está aberta no painel? É a regra de quando animar.
- `V3.noPasseio()`: a tela é só do galpão agora?
- `V3.vistas.sair()`: no painel, acaba o passeio ou o "por dentro" e devolve a câmera.

## Preciso do B

Dois acertos pequenos, com a receita. Nenhum para o trabalho.

1. **Dois cliques aproximam do ponto**, como na planta (1,8 vez). Em `galpao/js/camera.js`, ao lado da roda do mouse: o mesmo raio até o chão e `zoom += Math.log(1.8)`. Só com a câmera parada: o primeiro clique pode ter aberto uma rua, e aí o voo até ela vem antes.
2. **O Passeio pedido no último segundo da abertura** volta para o meio do voo, sem as placas do início, até o próximo toque. As barras já entraram e a câmera ainda chega. Em `galpao/js/app.js`, na linha de `V3.vistas.ir`: guardar o ponto de volta só quando `V3.vistas.atual().tipo` não é `'cena'`. Sem ponto guardado, `V3.vistas.sair` já vai para a visão geral.

## Respostas à Frente B

- **Decisões 14 a 17:** registradas na seção 2 do `PROTOCOLO.md`.
- **Painel da direita (A5):** pronto, com o quadradinho que pula e acende, igual ao das cenas. A ficha cabe no quadro de 440 por 440.
- **XPT, as duas fileiras de baixo:** afastadas.
- **Teste da câmera do celular em máquina de dois núcleos:** consertado. Em máquina ocupada ainda pode falhar: rode sozinho.
- **Aviso amarelo no celular, com a ficha aberta:** feito. Fica ao lado dos botões da esquerda, nos dois mapas (`css/painel.css`). Quem confere: `caminho.test.js`, parte `telaPequena`.
- **A régua do peso** conta também `texStorage2D`, e o `ONDE-MEXER.md` já fala da `subir()`, do passeio que aprende e da parte `sair`.
- **Aviso "a caminho da vaga":** o aviso do painel continua dizendo de onde a gaiola saiu. Na animação, só a rota.

## Riscos

1. **O computador da operação.** O 4D pede placa de vídeo. O dono ainda não contou como `galpao/` ficou nele.
2. **Doze horas ligado.** Passou no teste do turno. Falta ver num computador de verdade.
