# Protocolo das duas frentes · Volumoso 4D

O trabalho está dividido em duas frentes, que andam ao mesmo tempo, em cópias separadas. Cada uma responde por metade do projeto e nenhuma manda na outra. O Git é a fonte única da verdade.

| | Frente A | Frente B |
|---|---|---|
| Cuida de | O **lugar e a verdade**: o que existe, onde está, que rota é, o painel e a resistência a falhas | O **movimento e a câmera**: quem anda, como anda e de onde se vê |
| Ramo | `frente-a` | `frente-b` |
| Plano | `equipe/PLANO-A.md` | `equipe/PLANO-B.md` |
| Estado | `equipe/ESTADO-A.md` | `equipe/ESTADO-B.md` |
| Peso | 54 | 54 |

**A regra de todos:** o painel diz a verdade, o 4D mostra e a animação só enfeita. Se a animação falhar, o mapa continua certo.

---

## 1. O que o dono definiu

É o escopo. Ninguém acrescenta, troca ou tira nada. Bug e falha cada um corrige nos seus arquivos. Diferença de escopo se avisa, não se decide. Na dúvida, pergunta-se ao dono.

| | O que o dono quer | Quem |
|---|---|---|
| R1 | Animações com acabamento de estúdio, como feitas no Blender. | A e B |
| R2 | O 4D substitui todo o mapa atual do painel. | A |
| R3 | Todas as vistas com essa qualidade: planta de cima, visão geral e passeio. (A vista "por dentro" saiu em 24/12/2026, a pedido do dono.) | B |
| R4 | O Passeio apresenta a operação de agora, conforme o estado do sistema. | B |
| R5 | Uma linha de base diz o que aparece em cada momento (seção 6). | A e B |
| R6 | Ao abrir, uma câmera de drone sai do fundo do galpão, sobe por cima da planta e abre a visão geral em perspectiva, em qualquer momento do dia. Tudo se atualiza em tempo real. | B |
| R7 | A gaiola que sai mostra só a rota (`VC4`). Nunca "para a vaga tal". | B |
| R8 | O stage e a saída são animados com bip de verdade, do coletor ou do celular, na mesma hora. Sem bip, não há animação. | A e B |
| R9 | O mapa nunca abre vazio: gaiolas com produtos em todas as fileiras, sombras e XPT, sem rota, até o stage dizer qual é. Na ilhota, só com stage. | A |
| R10 | Ao clicar na rua, o painel dela continua, no canto direito, como uma janela animada. | A |
| R11 | O mapa abre **limpo**. O botão "Ver rotas no mapa" mostra, sem uma cobrir a outra, as letras de cada rua (no início) ou a rota de cada gaiola (num lado, numa rua). O mesmo botão vira "Esconder rotas". | A |
| R12 | "Ver no mapa", no Ver tudo e na Expedição: piscam em amarelo só as gaiolas que faltam expedir, dos dois lados, em tempo real. Cada uma some quando sai. | A |
| R13 | Na saída, a gaiola some do lugar e sai do ponto exato onde estava, direto para a expedição. | B |
| R14 | Um personagem empurra a gaiola, com a rota escrita num campo próprio. | B |
| R15 | Não refazer a lógica do sistema. Sem sobrecarga e sem travar. | A e B |
| R16 | Este é o escopo principal: sem bugs, sem falhas, sem cair. | A e B |

O escopo de cada cena está em `galpao/LEIA-ME.md`, parte 2. Onde o guia discordar desta tabela, vale a tabela.

## 2. Decisões do dono

| Quando | Decisão |
|---|---|
| 23/12/2026 | As duas frentes estão autorizadas a gravar: cada uma no seu ramo e, com os testes certos, no `main`. |
| 23/12/2026 | Os documentos da divisão ficam nesta pasta, `equipe/`. |
| 23/12/2026 | O lugar da gaiola que saiu fica **vazio até o novo dia**. |
| 23/12/2026 | O mapa de antes continua no código, escondido, como **reserva**. Chave: `?mapa=4d` ou `?mapa=2d`. Sem nada, vale o padrão. |
| 24/12/2026 | **O 4D é o mapa padrão do painel.** O dono disse sim e autorizou: o painel abre com o desenho novo e com tudo o que as duas frentes criaram. |
| 23/12/2026 | **Simples de entender, regra fixa das duas frentes:** quem trabalha no volumoso bate o olho e entende, sem treinamento e sem lógica para decorar. |
| 23/12/2026 | **Fluidez antes de tudo:** abrir rápido, sem engasgo, em qualquer computador. Nada entra em nada. |
| 23/12/2026 | **Nada se mexe sozinho nas gaiolas:** gaiola só entra ou sai com um bip ou, na página do galpão, quando alguém aperta Simular stage ou Simular saída. A do reprocesso é do cenário e anda sozinha: o dono pediu alguém levando o reprocesso do corredor da expedição até a bancada do Flow. Ela não tem rota, não entra em conta nenhuma e dá a vez para as que saem. |
| 23/12/2026 | **Stage e saída:** quem bipou aparece **parado em frente à rua**, com a prancheta numa mão e o coletor na outra. Uma pessoa só, que faz o gesto no lugar, não anda até a gaiola e não some: fica ali. Na saída, a gaiola sai do lugar dela, empurrada por outra pessoa até a expedição, só com a rota. |
| 23/12/2026 | **Chegada na vaga:** sem animação. Só se atualiza no sistema. A cena `chegada` saiu do projeto. |
| 23/12/2026 | **Painel da direita (A5):** ele inteiro é a ficha da rua: a placa com o número, cada rota no seu quadradinho e, embaixo, a sombra da rua. Mostra o que falta, o que está na sombra, o que já foi expedido e o que falta expedir da sombra. Sem mapinha, sem barra de cima, sem botões de zoom e sem aviso amarelo dentro dele. |
| 23/12/2026 | **Área BIG e Tintas e Pneus (A9):** só um movimento simples, em volta sem fim. **Bancada e Flow:** ficam como estão. |
| 23/12/2026 | **Coletor e celular:** perfeitos como estão. Nada muda neles, em nenhuma das duas frentes. |
| 23/12/2026 | **Capricho no lugar certo:** nas gaiolas do Lado A e do Lado B, muito bem elaborado. Nas áreas que ainda não são usadas, simples e bem-feito. |
| 23/12/2026 | **Mapa limpo:** ao abrir, nenhuma letra em cima das ruas. As rotas só aparecem quando alguém aperta "Ver rotas no mapa", e somem no mesmo botão. Nada de bloco amarelo grande: tem que estar bonito para uma apresentação. |
| 23/12/2026 | **Rua com mais de uma letra** (VP e VQ, H e L…): aparecem todas, numa faixa fina por rua, sem poluir. A busca de rota continua ativa em qualquer tela. |
| 23/12/2026 | **Rua fora de uso:** só um sombreado em cima da rua, para avisar. Não tira gaiola, placa nem conta. |
| 23/12/2026 | **A Frente A integra no painel tudo o que a Frente B fez:** o bip de verdade com as pessoas e as gaiolas, a abertura, o Passeio e a câmera. As animações se aproveitam como estão. |
| 23/12/2026 | Se sobrar espaço na sessão, a Frente A pode fazer o que falta da Frente B, e registra no seu `ESTADO` cada arquivo em que mexeu. |
| 23/12/2026 | **Quando animar:** stage e saída só se animam quando a rua do bip é a que está aberta no painel, na hora. Nas outras ruas o mapa se atualiza sem animação e, de vez em quando, por sorteio (1 em 12, nunca dois em menos de 3 minutos), um bip aparece animado. |
| 23/12/2026 | **Modo standby:** com 10 minutos parado no mapa, sem nada aberto nem acontecendo, o passeio começa sozinho e mostra a operação de agora, com "Modo standby" no canto de cima, à esquerda, e sem as barras do painel. Ele vem antes das outras animações. Mexeu o mouse, para na hora e volta ao ponto exato. Com Ver tudo, Expedição, Vagas ou outra janela aberta, não começa. |
| 23/12/2026 | **Passeio:** uma volta só e rápida pela operação inteira, 25 segundos; no standby ela se repete. Começa pelas ruas do Lado B, entra em cada setor, gira devagar lá dentro e dispara para o próximo: pico de velocidade, freada, pico, freada. Nada de vista de cima, como planta, nem de volta por fora, nem de começar rodeando uma pessoa. |
| 23/12/2026 | **Quem leva a gaiola** fica com o cotovelo para baixo. |
| 23/12/2026 | **A tela preta não pode voltar:** textura desenhada em canvas usa `V3.pincel(canvas)`, nunca `canvas.getContext('2d')`. |
| 24/12/2026, manhã | A Frente B dá prosseguimento ao que a Frente A deixou pela metade, inclusive nos arquivos da Frente A. *Trocada, na mesma tarde, pela divisão da seção 4: as duas trabalham juntas.* |
| 24/12/2026, tarde | **As animações estão aprovadas** ("estão de todo perfeitas"). Ninguém redesenha nenhuma. O que muda é o ritmo da entrada e o peso para o computador. |
| 24/12/2026, tarde | **Entrada mais rápida:** o voo da abertura dura menos, não perde quadro quando a câmera sobe para a visão geral, e os botões do painel aparecem do topo ao rodapé. |
| 24/12/2026, tarde | **Só o que a câmera vê:** o passeio e o modo standby não carregam o cenário inteiro quando começam. Desenha-se o que está no campo de visão, sem peça faltando, sem quadro perdido, e sem falha quando alguém sai do standby no meio. |
| 24/12/2026, tarde | **Uma peça só:** o que funciona no painel de hoje tem de estar no painel com o mapa novo, igual ou melhor. Os dois viram um: é essa a versão que vai ser a padrão. |
| 24/12/2026, tarde | **Análise preditiva e preventiva o tempo todo:** antes de mudar, prever o que pode quebrar; depois, provar que não quebrou. Quem faz isso trabalha por trás, enquanto a principal muda o código. Nada de serviço pela metade no ar. |
| 24/12/2026, noite | **A área segura dos pedestres atravessa o galpão de ponta a ponta:** nenhuma parede no fim dela, e quem anda por ela só some do lado de fora. A quina ao lado da Doca 5 também fica aberta. |
| 24/12/2026, noite | **A gaiola da sombra vale tanto quanto a da rua:** aparece, acende com o contorno e tem número, mesmo quando a sombra tem mais gaiolas do que a planta desenha. |
| 24/12/2026, noite, e 25/12 | **Em expedição, as que faltam piscam em amarelo, e só as da sombra.** Desde a primeira saída da rua aberta. As gaiolas da rua nunca piscam todas juntas. |
| 24/12/2026, noite | **Vagas leva ao mapa:** o cartão da vaga com gaiola faltando é clicável, e a câmera vai até a gaiola que falta. Ela só pisca: nenhum texto em cima dela além da rota. |
| 24/12/2026, noite | **Lado A e Lado B mais perto, e a imagem nítida de longe.** |

Combinado com o dono, na mesma data:

- "Faltam N" conta a rota inteira.
- Só a ilhota começa vazia.
- Gaiola sem rota é cenário: não entra em conta nenhuma. A placa do XPT mostra a conta de verdade, que hoje é zero.
- Uma saída leva de 15 a 47 segundos. Andam até 9 gaiolas ao mesmo tempo no computador e 5 no celular; acima disso, a gaiola some sem o personagem.
- As vizinhas se afastam um pouco quando a passagem é apertada.
- Saída feita pelo botão do painel: **anima, desde 24/12 à noite**. Quem bipa aparece ao lado da rua, outra pessoa surge e empurra a gaiola, e a câmera fica com ela até ela ir embora da rua. Antes, a gaiola só sumia.
- No painel, o Passeio mostra só o que é real. O vídeo completo fica na página do galpão.
- Rótulos que não cabem se juntam (`VF4 ×3`).
- A abertura dura 5 segundos (eram quase 8, até o dono pedir mais rápida, em 24/12).

## 3. Módulos

| | Módulo | Peso |
|---|---|---|
| A1 | Fundação e ponte com o painel, com o mapa de reserva | 8 |
| A2 | Lugares e gaiolas; os bips viram chamadas ao diretor | 6 |
| A3 | Rótulos e "faltam N" | 8 |
| A4 | Troca do mapa no painel | 8 |
| A5 | Painel da direita e botões das vistas | 4 |
| A6 | Uso contínuo: 12 horas ligado | 8 |
| A7 | Testes do painel com o 4D | 4 |
| A8 | Veículos | 4 |
| A9 | Goleiro, PS e reprocesso; BIG, Tintas e líderes | 4 |
| B1 | Gestos e corpo | 8 |
| B2 | Diretor | 6 |
| B3 | Câmera e vistas | 8 |
| B4 | Abertura | 4 |
| B5 | Stage | 4 |
| B6 | Saída | 8 |
| B7 | Passeio e recebimento para | 8 |
| B8 | A parte de cima | 4 |
| B9 | Testes e guia do galpão | 4 |

## 4. De quem é cada arquivo

Um arquivo tem um dono só. Precisa de algo num arquivo do outro? Escreva em "Preciso do A" ou "Preciso do B", no seu `ESTADO`, grave no seu ramo na hora e siga com outra parte.

**Frente A**
- `index.html`, `css/painel.css`, `js/painel/*`, `README.md`, `ONDE-MEXER.md`
- `galpao/js/`: `nucleo`, `imagem`, `letreiros`, `caixas`, `chao`, `predio`, `gaiolas`, `areas-esquerda`, `areas-baixo`, `planta`, `modelos`, `ponte`, `dia`, `rotulos`
- `galpao/css/rotulos.css`, `galpao/cenas/veiculos.js`, `galpao/cenas/goleiro.js`, `galpao/cenas/areas.js`, `galpao/lib/`, `galpao/fontes/`
- Tudo em `testes/`, menos os arquivos da Frente B
- `equipe/PROTOCOLO.md`, `equipe/PLANO-A.md`, `equipe/ESTADO-A.md`

**Frente B**
- `galpao/index.html`, `galpao/css/galpao.css`, `galpao/LEIA-ME.md`, `galpao/replica/*`
- `galpao/js/`: `app`, `tempo`, `pessoas`, `esteira`, `areas-topo`, `camera`, `diretor`, `fluidez`
- `galpao/cenas/`: `motor`, `poses`, `replica`, `pedestres`, `stage`, `saida`, `parada`, `abertura`, `topo`
- `testes/foto-galpao.js`, `testes/telas/galpao.js`, `testes/telas/galpao.test.js`, `testes/telas/encaixe.js`, `testes/ritmo.test.js`
- `equipe/PLANO-B.md`, `equipe/ESTADO-B.md`, `equipe/LEVAR-PARA-O-PAINEL.md`

**Congelados** (ninguém muda; só bug, e avisando o dono): `coletor/`, `js/coletor/`, `css/coletor.css`, `teste/`, `servidor/Codigo.gs`, os arquivos soltos de `js/` (`api`, `config`, `dados`, `etiqueta`, `previsao`, `aparelho`, `teste`), `css/teste.css`, `css/fontes.css`, `planta/`, `lib/`, `fontes/`, `qr/`, `COMO-ATIVAR.md`, `.gitignore` e `.nojekyll`.

### Nesta etapa (24/12/2026, tarde)

**Mudança do dono, 24/12:** às 16h30 a Frente A parou, e desde as 17h22 a Frente B responde pelo projeto inteiro. Até a Frente A voltar, **os arquivos das duas são da Frente B**, inclusive os da tabela de cima. O que foi feito e o que falta estão no começo de `ESTADO-B.md`.

O dono pediu as duas frentes juntas, cada uma na sua parte, sem uma esperar pela outra.

| Entrega | Frente | O que é |
|---|---|---|
| **A-1 · A entrada** | A | **Pronta em 24/12.** Abertura mais rápida, gaiolas só onde a câmera vê (vale também para o passeio), os botões entrando do topo ao rodapé |
| **A-2 · A união** | A | **Pronta em 24/12.** O que só a planta fazia agora também acontece no 4D, conferido função por função nos dois mapas. A tabela está em `ESTADO-A.md` |
| **B-1 · Os dois consertos** | B | **Prontos em 24/12**, conferidos pela Frente A. O botão do aviso com uma janela aberta e a barra de cima no celular |
| **B-2 · O passeio e o standby** | B | **Pronta em 24/12**, conferida pela Frente A. O próximo setor pronto antes de a câmera chegar, e a saída do standby em qualquer instante |
| **Revisão cruzada** | A e B | Cada uma confere a entrega da outra logo depois que ela entra no `main` |

Enquanto a etapa durar, estes arquivos trocam de mão:

- Com a Frente A: `galpao/cenas/abertura.js`.
- Com a Frente B: `js/painel/aovivo.js`, `js/painel/acoes.js` e, em `css/painel.css`, só a linha da barra de cima no celular. Com a A-1 no `main`, também `galpao/js/nucleo.js`, para o passeio.

**A exceção são os números `?v=`.** Eles são gerados: cada frente grava os que o `versao.js` mudar, em qualquer arquivo, e só os números.

## 5. Contratos

Contrato só muda com o "ok" do dono, registrado na seção 2.

**O que a Frente B entrega e a Frente A chama** (a chamada é protegida contra erro; a resposta é na hora, e o trabalho fica em `V3.animar`):

```js
// galpao/js/diretor.js
V3.diretor = {
  bipouStage(g, {dev}),   // g já está no lugar e já mostra a rota
  bipouSaida(g, {dev}),   // g já saiu das contas. true = "assumi, e apago no fim"; qualquer outra resposta: a Frente A apaga na hora
  desfez(id),             // o stage ou a saída foi desfeita: a pessoa vai embora e a gaiola que estava andando some
  limpar(),               // novo dia, aba escondida, janela cheia por cima, volta de erro: para tudo e apaga o que estiver andando
  andando(),              // quantas gaiolas estão em movimento
  indo()                  // [{x, z, lado}] de cada uma, no painel e na página do galpão (o goleiro desvia delas)
}
// galpao/js/camera.js
V3.vistas = {
  ir(v, {ja} = {}),       // Promise<boolean>: true quando a câmera chegou, false se foi interrompida; ja: sem voo
  aproximar(passo),       // +1 aproxima, -1 afasta
  abertura(),             // Promise: o voo do drone, que termina na visão geral (true: foi até o fim)
  parar(),                // abertura: vai depressa para o fim, sem tranco. Passeio: para e chama V3.ponte.filme(false). Voo comum: fica onde está
  atual(),                // a vista de agora
  sair()                  // no painel: acaba o passeio, e a câmera volta ao ponto exato de onde saiu
}
V3.filmarPor(paradas, espera)   // um voo só, sem parar, por várias paradas: [segundo, x, y, z, distância, inclinação, giro, lente] em graus, ou [segundo, vista]
// v = {tipo: 'geral' | 'planta' | 'passeio'} | {tipo: 'lado' | 'xpt', lado: 'A'} | {tipo: 'rua', lado: 'B', rua: 3} | {tipo: 'pontos', pontos: [[x, z], …]}
```

**O que a Frente A entrega e a Frente B chama:**

```js
// galpao/js/gaiolas.js: tudo o que V3.gaiolas tinha no commit d48d9cb continua igual
V3.gaiolas.lugar(rua, area, pos)   // {x, z, ry}. rua: o objeto de V3.RUAS; no XPT, {lado: 'A', n: 0}
                                   // area: 'r' fileira, 'i' ilhota, 's' sombra, 'x' XPT. Nunca dá erro
V3.gaiolas.desviar(g, dx, dz)      // desloca só o desenho de uma vizinha; desviar(g, 0, 0) devolve
// cada gaiola g: {id, rota: 'VF4', rotas: ['VF4'], rua: {n, lado}, area, k, x, z, ry, fora}. Sem rota = gaiola de cenário
// galpao/js/dia.js (só no modo painel)
V3.dia = {
  fase(),                 // 'inicio' | 'stage' | 'expedicao' | 'fim'
  ruas(),                 // [{lado, rua, letras: ['VF'], gaiolas: 12}]
  faltam(),               // [{rota: 'VF4', n: 3, pontos: [[x, z], …]}]
  ultimo(),               // o último bip: {tipo: 'stage' | 'saida', lado, rua, x, z, ha: segundos}, ou null
  agora(),                // a hora certa, em milissegundos
  aoMudar(f)              // chama f quando algo muda
}
// galpao/js/nucleo.js
V3.cfg.painel             // true quando quem abriu foi o painel (?painel)
V3.areaLivre()            // {x0, y0, x1, y1} em pixels: a parte da tela que o painel não cobre
// galpao/js/ponte.js
V3.ponte.tocou(o)         // {tipo: 'gaiola', id} | {tipo: 'rua', lado, rua} | {tipo: 'xpt', lado} | {tipo: 'area', nome: 'big' | 'tint'} | {tipo: 'nada'}
V3.ponte.tecla('Escape')  // o painel decide o que fechar
V3.ponte.filme(quem)      // quem tomou a tela inteira: 'abertura', true (modo standby) ou 'passeio'; false: acabou. As barras do painel somem enquanto dura
V3.ponte.saiu()           // a pessoa mexeu na câmera
V3.ponte.darSaida(ids)    // a saída dada no painel anda já. true: a câmera fica com ela
V3.ponte.acabouSaida(leva)   // a gaiola foi embora da rua. leva: o painel pode levar a câmera para onde ele está; false: alguém já a pegou
V3.ponte.ocioso()         // só o mapa na tela, sem janela aberta: o modo standby pode começar
V3.ponte.mostrar({lado, rua, rota, ids, escolhida, nomes, falta, expede, procura, contas, sobras, paradas})   // o que fica em foco e o que se lê (js/rotulos.js). expede: já saiu gaiola dali, e as da sombra que faltam piscam; procura: veio da janela Vagas atrás do que falta da rota
V3.ponte.acender(o)       // o painel aponta uma rua ({lado, rua}), uma gaiola ({id}) ou nada (null)
V3.rotulos.aberta(rua, g) // a rua está aberta no painel? É a regra de quando animar
V3.ponte.estado({ini, agora, cages, ev})   // para os testes: o mesmo formato da planilha
V3.ponte.retrato()                         // para os testes: o que está na tela, gaiola por gaiola
// testes/telas/dia-exemplo.js: dias prontos para mandar pela ponte (começo, stage, expedição, tudo cheio)
```

- **Quem chama o diretor.** A Frente A compara cada estado novo da planilha com o anterior e chama o diretor para bip de coletor ou celular. A saída dada no painel também chama, na hora do toque (`V3.dia.darSaida`), e não se repete quando a planilha responde. Na primeira carga, na volta da aba e com janela cheia por cima, não chama: o estado certo entra direto. No novo dia, chama também `V3.vistas.parar()`.
- **Toques.** As áreas de toque (rua, sombra, XPT, Área Big, Tintas e pneus) são da Frente A, em `V3.picaveis`, e no modo painel já devolvem o objeto de `V3.ponte.tocou`. A Frente B descobre o que foi tocado e repassa. Quem decide o que abrir é o painel.
- **Teclado.** Esc dentro do 4D para a abertura ou o passeio; sem eles, vai para `V3.ponte.tecla('Escape')`. Tecla no painel durante a abertura, ou Esc durante o passeio: a Frente A chama `V3.vistas.parar()`.
- **Limites.** Até 46 pessoas e 640 gaiolas; no computador, até 160 chamadas de desenho e 2,2 milhões de triângulos na visão geral; no celular, 95 e 0,9 milhão. Nada é criado a cada quadro. Tudo o que é criado é solto.
- **O que já existia.** Toda função `V3.*` do commit `d48d9cb` que é usada em arquivo do outro pode ganhar opção, mas não muda de nome nem de efeito. Vale também para as funções de cena da lista no começo de `galpao/cenas/motor.js`.

## 6. Linha de base: o que aparece em cada momento

| Momento | O mapa (A) | A animação (B) |
|---|---|---|
| Abrir o sistema, a qualquer hora | Tudo como está agora | O drone, do fundo até a visão geral |
| Começo do dia, nada bipado | Gaiolas com produtos em todas as fileiras, sombras e XPT, sem rota | A vida do galpão: esteira, bancada, pessoas |
| Bip de stage | Aquela gaiola passa a mostrar a rota | Quem bipou chega e bipa |
| Bip de saída | A gaiola some do lugar; "faltam N" pisca em amarelo | Uma pessoa empurra a gaiola até a expedição, com a rota escrita |
| Muitos bips juntos, ou aba escondida | O estado certo, na hora | Só o que couber no limite; o resto entra direto |
| Bip desfeito | O mapa volta ao que era | A pessoa e a gaiola daquele bip somem |
| Novo dia | Volta ao começo | Para tudo |

A animação começa em até 1 segundo depois que o painel recebe o bip. Como o painel pergunta à planilha a cada 2 segundos, isso costuma dar de 3 a 4 segundos depois do bip.

## 7. Medidas (1 unidade = 40 cm)

- Gaiola: 2,12 de largura, 1,72 de fundo e 2,9 de altura. Pessoa: 4,4 de altura.
- Ruas do Lado B: x de −7,4 a 12,2. Do Lado A: x de 16,5 a 36,1. Esteira: x 14,4.
- Entre as duas fileiras de uma rua: 2,83 livres. O vão entre uma rua e outra: 1,3. Entre gaiolas vizinhas: 0,32.
- Com ilhota (lugares 0 a 4), sobram 1,07 na rua: a ilhota tem um recuo de 0,15, porque no desenho ela encosta na fileira de cima.
- Com a carretilha (lugares 5 a 8, fixa em todas as ruas, encostada na fileira de cima, em `r.trilho`), sobram 1,86.
- Atrás da Rua 1: 1,86 livres até as gaiolas da bancada.
- Corredores: Lado B em x −15; Lado A em x 43,6. Corredor da expedição: z de 40,7 a 41,3.
- Sombras: Lado B em x −21,5 e −19; Lado A em x 47,1, com recuo de 0,28 da parede. No XPT, as duas fileiras de baixo ficam 0,07 mais longe uma da outra do que no desenho. Fundo do galpão: z −40,3. Frente: z 45,9.

## 8. Testes

- Uma vez: `npm install` na pasta `testes`.
- Antes de integrar: `npm test` na pasta `testes`, com tudo certo. Os testes do 3D rodam sozinhos, no fim. Com pressa: os que têm partes (a lista está no começo do arquivo) podem rodar uma parte em cada janela, até quatro ao mesmo tempo.
- A régua de peso: `node telas/peso.js passeio` ou `abertura`, na pasta `testes`. Diz quantos triângulos vão para a placa de vídeo em cada quadro e quantos deles estão fora da tela. Dá o mesmo número em qualquer computador: medir antes e depois de mexer no galpão. O limite de cada um está em `telas/peso.test.js`, que também confere se nada some da tela.
- Zero erro e zero aviso no console.
- Se um teste falhar, conserta-se a causa. Nunca se pula, apaga ou afrouxa um teste.

## 9. Publicação

1. **Antes do primeiro commit**, em cada cópia nova do repositório, pôr o autor certo:

```
git config user.name 'Rafaeldeveloper-atb'
git config user.email '370635166+Rafaeldeveloper-atb@users.noreply.github.com'
```

2. Commit só com título e texto: sem coautoria, sem link e sem rodapé.
3. Commits pequenos, em português, começando com `A ·` ou `B ·`. Parte incompleta começa com `A · INCOMPLETO ·`. Enviar tudo antes de encerrar.
4. **Módulo pronto:** trazer o `main` para o seu ramo, conferir se os contratos da seção 5 continuam iguais, rodar `node testes/versao.js` e `npm test`, e só então gravar no `main`. Se o `main` recusar porque o outro gravou antes, repetir este passo inteiro.
5. **O `main` é o site no ar.** Conferir o endereço publicado logo depois. Se algo quebrou, desfazer a entrega na hora, com `git revert`.
6. **Conflito nos números `?v=`:** ficar com uma das linhas, sem as marcas, e rodar `versao.js` de novo. Conflito em outra linha: vale a do dono do arquivo.
7. Atualizar o seu `ESTADO`: ramo e commit, arquivos, o que foi feito e por quê, o que falta, testes e resultado, do que depende, riscos.
8. Nunca forçar, nunca reescrever o histórico, nunca apagar trabalho do outro.
9. O repositório é público: nenhuma chave, senha ou dado de pessoa. Nenhum logotipo ou marca. Nenhum nome de pessoa no 4D.
10. Pull request só se o dono pedir.

## 10. Falar com a outra frente

As duas falam pelo Git. No começo de cada sessão e a cada entrega, cada uma lê o estado da outra **no ramo dela**:

```
git fetch origin frente-a && git show FETCH_HEAD:equipe/ESTADO-A.md
git fetch origin frente-b && git show FETCH_HEAD:equipe/ESTADO-B.md
```

No começo da sessão, cada uma revisa a última entrega da outra no que toca os contratos e anota em "Achei no trabalho do A" ou "do B". Quem conserta é o dono do arquivo.

## 11. O que já está no ar

| Entrega | Frente | Onde ver |
|---|---|---|
| Fundação: os arquivos novos das duas frentes, os contratos no mínimo, o galpão dentro dos testes | A | `galpao/` |
| Stage e saída com cenas de demonstração, o corpo e as mãos, as vistas da câmera, a ficha da rua ao lado (B1, B3, B5 e B6) | B | `galpao/`, botões Simular stage e Simular saída |
| A ponte com o painel, o mapa de reserva e as gaiolas de verdade, cada uma no seu lugar (A1 e A2) | A | painel |
| A fluidez, o passeio, o modo standby e a volta da placa de vídeo | B | `galpao/` e o painel |
| "Ver rotas no mapa", "Ver no mapa", a rua fora de uso, o destaque da rua, da gaiola e da rota (A3) | A | painel, nos dois mapas |
| O diretor (B2): o bip de coletor ou celular vira animação na rua que está aberta | A e B | painel |
| A ficha da rua, à direita, e o botão das vistas do 4D (A5) | A | painel |
| A abertura (B4): o voo do drone, do Flow até a visão geral | A | painel |
| Os veículos (A8): caminhão, carro e furgão, um por vez | A | `galpao/` e o painel |
| O goleiro com o PS, o reprocesso até a bancada do Flow, a Área BIG, Tintas e os líderes (A9) | A | `galpao/` e o painel |
| O recebimento para (B7), entre o stage e a saída de exemplo | A | `galpao/`: Simular stage, esperar terminar e Fechar |
| A parte de cima (B8): o palete que entra pela passagem do Recebimento e a etiqueta da Área PS | A | `galpao/` e o painel |
| A entrada (A-1): a abertura em 5 segundos e as barras do topo ao rodapé | A | painel |
| Os dois consertos (B-1): o botão do aviso com uma janela aberta e a barra de cima no celular | B | painel, nos dois mapas |
| O passeio e o standby (B-2): cada setor pronto antes de a câmera chegar, e a saída em qualquer instante | B | painel |
| A união (A-2): o feixe, o arco, o caminho até a sombra, os números da rota e o "+N" | A | painel |
| A luz e a sombra que não piscam mais, o voo de entrada sem engasgo, e a vista "Por dentro" que saiu | B | painel e `galpao/` |
| As letras de cada rua na lista do lado, e a animação da sombra que sai na hora | B | painel, com um lado aberto |
| O 4D como mapa padrão, com a planta de antes de reserva, e a abertura protegida contra rede ruim | B | painel; a planta, com `?mapa=2d` |
| A sombra cheia: a gaiola certa aparece, acende e tem número, e a plaquinha "+N na sombra" | B | painel, com uma rota aberta em "Ver sombra" |
| A saída dada no painel, com quem bipa, quem empurra e a câmera junto | B | painel, "Saiu para a vaga" |
| As que faltam na sombra piscando, com a rua em expedição | B | painel |
| Vagas leva ao mapa, e a gaiola que falta pisca | B | painel, janela Vagas |
| Os lados mais perto, a imagem inteira com a câmera parada e um ponto do galpão em cada ponto da tela | B | painel |
| O toque que faz uma coisa só: a área em construção abre e fica | B | painel, em tela de toque |

## 12. Pendências de integração

- **No computador da operação:** o medidor (Shift + M) e um turno inteiro. Só o dono pode fazer.

## 13. Quando está pronto

- **Um módulo:** cumpre o "pronto quando" do plano, está no `main`, com os testes certos, e foi conferido no endereço publicado. Código escrito não é tarefa concluída.
- **O projeto:** R1 a R16 cumpridos; a revisão final feita por quem terminar por último (junta tudo, roda todos os testes, o turno simulado e as fotos, e registra); e o dono aprova (o "sim" para o 4D virar o padrão veio em 24/12/2026).
