# Plano da Frente B · Volumoso 4D

O trabalho está dividido em duas frentes, que andam ao mesmo tempo, em cópias separadas. Cada uma responde por metade do projeto e nenhuma manda na outra. **Este é o plano da Frente B: o movimento e a câmera.** O texto fala direto com quem executa.

## Como abrir uma sessão

1. Abrir o ramo: `git fetch origin frente-b && git checkout -B frente-b FETCH_HEAD`
2. Ler `equipe/PROTOCOLO.md`, `equipe/ESTADO-B.md` e o estado da outra frente (seção 13), e mais nada.
3. Continuar do que falta. Só começar com o "Autorizo" do dono.

Fale com o dono em português, curto e direto, com passos numerados. O dono lê no celular e dita por voz: palavra trocada no texto é erro da transcrição.

---

## 1. O projeto

- **Volumoso** é o sistema que mostra onde está cada gaiola de um galpão. O **painel** é a tela do gestor, no computador. O **coletor** é a tela de quem bipa os QR, no coletor ou no celular. Os dados ficam numa planilha do Google.
- O site é estático (GitHub Pages, ramo `main`), em JavaScript puro, sem framework e sem etapa de montagem.
- O **Galpão 4D** (`galpao/`) é uma maquete em three.js com um turno de exemplo. Está no ar em `https://project-rafael-antonio.github.io/ProjetovolumososSSP025/galpao/`. O painel ainda não usa nada dele.
- **O objetivo agora:** o 4D passa a ser o mapa do painel, ao vivo, com a operação de verdade.

**Palavras da operação**

| Palavra | O que é |
|---|---|
| Rota | O destino da gaiola: letras e número, como `VF4`. |
| Rua | Lado A e Lado B têm 7 ruas cada. Cada rua tem duas fileiras de 9 lugares. |
| Ilhota | 5 lugares no meio da rua, encostados na fileira de cima, na metade perto do corredor. |
| Sombra | Lugares fora da rua, do outro lado do corredor. |
| Stage | Bipar a gaiola e a rua: o sistema passa a saber que gaiola está ali. |
| Saída | Bipar o QR da gaiola e o QR da expedição: a gaiola vai para a vaga. |

## 2. Estado de hoje

- `main` está no commit `d48d9cb`. Tudo testado: 670 verificações certas.
- **Pronto:** o galpão, as pessoas articuladas, a esteira, o motor das cenas, a réplica do painel, o fotógrafo de cenas e a cena `pedestres` (o exemplo a seguir).
- **Em marcação** (rodam do começo ao fim, mas sem acabamento): `stage`, `saida`, `parada`, `chegada`, `goleiro`, `bancada`, `areas`, `veiculos` e `passeio`.
- **Peso na visão geral:** 137 chamadas de desenho e 1,76 milhão de triângulos no computador; 79 e 0,74 milhão no celular. Baixa cerca de 0,8 MB.

**Problemas conhecidos nos seus arquivos**

1. `js/tempo.js`: a gaiola que sai anda reto pela fileira e atravessa as outras. No exemplo não aparece, porque a ordem é combinada; na operação, sai qualquer uma.
2. A gaiola que sai mostra a vaga, e o dono quer só a rota: etiqueta em `js/tempo.js:30`, legenda em `cenas/saida.js:16`, cartão e avisos em `js/app.js` (linhas 33, 37, 61 e 86). Troque todos.
3. `js/app.js`: a visão geral e a planta não respeitam o espaço que o painel cobre.
4. `cenas/replica.js`: ao mudar o tamanho da janela, chama `V3.espaco()` e desfaz a reserva de espaço, mesmo sem réplica aberta.
5. `V3.etiqueta()` cria uma textura nova por chamada. Quem cria tem de soltar a textura e o material.
6. `js/pessoas.js`, linha 2: "todo mundo" num comentário reprova no teste de compatibilidade. A Frente A troca essa linha na fundação; não mexa nela antes.

## 3. O que o dono definiu

Isto é o escopo. **Não acrescente, não troque e não tire nada.** Bug e falha você corrige nos seus arquivos. Diferença de escopo você avisa, não decide. As palavras originais do dono não ficam aqui: na dúvida, pergunte a ele.

| | O que o dono quer | Quem |
|---|---|---|
| R1 | Animações com acabamento de estúdio, como feitas no Blender. | A e **B** |
| R2 | O 4D substitui todo o mapa atual do painel. | A |
| R3 | Todas as vistas com essa qualidade: planta de cima, visão geral, por dentro e passeio. | **B** |
| R4 | O Passeio apresenta a operação de agora, conforme o estado do sistema. | **B** |
| R5 | Uma linha de base diz o que aparece em cada momento (seção 7). | A e **B** |
| R6 | Ao abrir, uma câmera de drone sai do fundo do galpão, sobe por cima da planta e abre a visão geral em perspectiva, em qualquer momento do dia. Tudo se atualiza em tempo real. | **B** |
| R7 | A gaiola que sai mostra só a rota (`VC4`). Nunca "para a vaga tal". | **B** |
| R8 | O stage e a saída são animados com bip de verdade, do coletor ou do celular, na mesma hora. Sem bip, não há animação. | A e **B** |
| R9 | O mapa nunca abre vazio: gaiolas com produtos em todas as fileiras, sombras e XPT, sem rota, até o stage dizer qual é. Na ilhota, só com stage. | A |
| R10 | Ao clicar na rua, o painel dela continua, no canto direito, como uma janela animada. | A |
| R11 | Cada gaiola do stage mostra a rota no próprio mapa, sem clicar e sem uma cobrir a outra. | A |
| R12 | Rota com parte já expedida pisca amarelo "faltam N", em tempo real, e some quando zera. | A |
| R13 | Na saída, a gaiola some do lugar e sai do ponto exato onde estava, direto para a expedição. | **B** |
| R14 | Um personagem empurra a gaiola, com a rota escrita num campo próprio. | **B** |
| R15 | Não refazer a lógica do sistema. Sem sobrecarga e sem travar. | A e **B** |
| R16 | Este é o escopo principal: sem bugs, sem falhas, sem cair. | A e **B** |

O escopo de cada cena está em `galpao/LEIA-ME.md`, parte 2, e continua valendo. Onde o guia discordar deste texto, vale este texto.

**Mudanças do dono em 23/12/2026, ao meio-dia** (já escritas nos módulos abaixo):

1. **Stage:** quem bipou aparece **parado em frente à rua**, com a prancheta numa mão e o coletor na outra. Uma pessoa só. Ela não vai até a gaiola nem anda de uma para a outra: faz o gesto no lugar.
2. **Saída:** a mesma pessoa aparece em frente à rua da gaiola, na hora do bip. A gaiola continua saindo do lugar exato dela, empurrada por outra pessoa até a expedição, só com a rota.
3. **Chegada na vaga:** sem animação nenhuma. Só se atualiza no sistema. A cena `chegada` saiu do projeto.
4. **Bancada e Flow:** aprovados como estão. Nada de cena nova ali.
5. **Área BIG e Tintas e Pneus** (da Frente A): só um movimento simples, em volta sem fim.
6. **Capricho no lugar certo:** nas gaiolas do Lado A e do Lado B (stage, saída, tudo o que acontece nas ruas), as animações têm de ser muito bem elaboradas e muito bem arquitetadas. Nas áreas que ainda não são usadas, simples e bem-feitas. Em nenhuma área, nada mais complicado do que precisa.
7. **Simples de entender, regra fixa:** quem trabalha no volumoso bate o olho e entende, sem treinamento e sem lógica para decorar. Vale para tudo o que aparece na tela.
8. **Painel da direita** (da Frente A, A5): muito simplificado. Mostra o mapa, o que falta, o que está na sombra, o que já foi expedido e o que falta expedir da sombra. O desenho novo das gaiolas segue a mesma regra. **O painel lateral inteiro é a ficha da rua:** a placa com o número, o desenho das vagas com cada rota no seu quadradinho e, embaixo, a sombra da rua. Dentro dele não entram o mapinha, a barra de cima, os botões de zoom nem o aviso amarelo.
9. **O que esta frente faz com capricho:** as animações, e o encaixe delas no painel e no sistema.
10. **Coletor e celular:** perfeitos como estão. Nada muda neles. O 4D e a simplificação são só do painel, no computador.
11. **Nada se mexe sozinho nas gaiolas:** na página do galpão, gaiola só entra ou sai quando alguém aperta Simular stage ou Simular saída. Saíram o botão de tocar e o de velocidade do turno.
12. **Quem bipa não some:** aparece na hora do clique e fica em frente à rua até fecharem a cena. Só some quem leva a gaiola, junto com ela, pelo portão da expedição.
13. **Fluidez antes de tudo:** abrir rápido, sem engasgo, em qualquer computador. Movimento mais rápido e mais solto. Nenhuma parte do corpo ou da gaiola entra em outra coisa.
14. **Quando animar:** stage e saída só se animam quando a rua do bip é a que está aberta no painel. Nas outras, o mapa se atualiza sem animação e, de vez em quando, por sorteio, um bip aparece animado.
15. **Modo standby:** 10 minutos parado no mapa, sem nada aberto nem acontecendo, e o passeio começa sozinho, com a operação de agora e "Modo standby" no canto de cima, à esquerda. Ele vem antes das outras animações. Mexeu o mouse, para na hora e volta ao ponto exato. Com Ver tudo, Expedição, Vagas ou outra janela aberta, não começa.
16. **Passeio:** uma volta só e rápida pela operação inteira, 25 s. Entra em cada setor, gira devagar lá dentro e dispara para o próximo: pico de velocidade, freada, pico, freada. Nada de vista de cima, como planta, nem de volta por fora, nem de começar rodeando uma pessoa.
17. **Quem leva a gaiola** fica com o cotovelo para baixo.

## 4. A sua metade: o movimento e a câmera

**A divisão:** a Frente A cuida do **lugar e da verdade**: o que existe, onde está, que rota é, o painel e a resistência a falhas. Você cuida do **movimento e da câmera**: quem anda, como anda e de onde se vê. Você decide a arquitetura, implementa, testa e documenta a sua metade.

**B1 · Gestos e corpo** (`js/pessoas.js`, `cenas/poses.js`) · peso 8
- Linha do tempo de gesto: várias poses em sequência, cada uma com preparação, ação e acomodação.
- Bipar, segurar a prancheta, virá-la, pegar no tubo da gaiola e empurrar com o peso do corpo.
- O QR atrás da prancheta, igual ao de `qr/expedicao.svg`.
- **Pronto quando:** nas fotos quadro a quadro, o pé não escorrega, a mão encosta no objeto sem atravessar, o olhar vai antes da mão e duas pessoas lado a lado não se mexem iguais.

**B2 · Diretor** (`js/diretor.js`, `cenas/motor.js`, `js/tempo.js`) · peso 6
- Recebe os bips da Frente A e decide quem anima, em que ordem e com que limite. Uma pessoa por aparelho.
- Limite: 9 gaiolas andando no computador e 5 no celular, como hoje. O que passar disso sai sem caminhar.
- Duas saídas na mesma rua andam em fila: quem entra no meio espera a que vem passando.
- No modo painel, `tempo.js` não inventa plano: só cuida da luz, pela hora real.
- **Pronto quando:** 30 saídas e 20 stages de uma vez não travam, `andando()` volta a 0 e a memória volta ao que era.

**B3 · Câmera e vistas** (`js/camera.js`, `js/app.js`, `galpao/index.html`, `css/galpao.css`) · peso 8
- Geral, planta de cima, por dentro, lado, rua, XPT e um grupo de pontos, sempre dentro de `V3.areaLivre()`.
- No modo painel: sem linha do tempo, sem cartão e sem os botões do galpão. Arrastar move, botão direito ou dois dedos gira, roda ou pinça aproxima, toque escolhe e Esc vai para o painel.
- Bip de outra pessoa **nunca** move a câmera do gestor.
- No modo painel, o destaque da rua, da gaiola e da rota, e a etiqueta de quem passa o mouse, são da Frente A: desligue ali os de `app.js` (`caixaSel`, `anelSel`, `ruaSel`, `ruaBorda` e `etiquetar`).
- **Pronto quando:** cada vista cabe na área livre em 1920×1080, 1366×768 e 412×860.

**B4 · Abertura** (`cenas/abertura.js`) · peso 4
- Um voo só, sem corte: começa baixo no fundo do galpão, passa entre as gaiolas, sobe e abre a visão geral.
- Até 8 segundos. Toque, clique ou tecla pula para o fim. O mapa continua se atualizando durante o voo.
- **Pronto quando:** funciona no começo do dia, no meio do stage e no meio da expedição.

**B5 · Stage** (`cenas/stage.js`) · peso 4
- Ao vivo: quando chega um bip de stage, a pessoa daquele aparelho aparece parada em frente à rua (`V3.frenteDaRua`), com a prancheta e o coletor, e faz o gesto do bip no lugar. Enquanto bipa na mesma rua, continua ali. Bipou em outra rua, some de uma e aparece na outra. A rota aparece na hora; a pessoa só enfeita.
- Cena de demonstração: a do guia, com a réplica do painel ao lado.

**B6 · Saída** (`cenas/saida.js`) · peso 8
- Ao vivo: quem bipou aparece em frente à rua e bipa o QR atrás da prancheta. A gaiola sai do ponto exato, com a etiqueta só da rota, empurrada por outra pessoa, que aparece junto dela, até o fim do corredor, onde as duas somem. O sumiço de hoje fica como está.
- Tem de servir para **qualquer** gaiola: fileira, ilhota e sombra, com vizinhas dos dois lados.
- Caminhos que cabem nas medidas da seção 8, conferidos no modelo com a gaiola inteira:
  - **Pelo meio:** a gaiola anda de lado para dentro da rua, segue sem virar, com a pessoa atrás, e só vira no corredor. Na metade perto da esteira ela passa rente à fileira de baixo, porque a carretilha (a mesa de roletes de cada rua) ocupa o resto.
  - **Ilhota no caminho:** a fileira de cima, com as ilhotas, e a de baixo se afastam 0,5 para fora com `V3.gaiolas.desviar`, e voltam quando ela passa.
  - **Fileira de cima sem saída pela frente:** lugares 5 a 8 sempre (a carretilha tapa) e lugares 0 a 4 quando há ilhota na frente. Ela sai por trás, pelo vão entre a rua dela e a de cima. Só a fileira de baixo da rua de cima se afasta, 0,6 para dentro da rua dela, e o vão fica com 1,9. Na Rua 1, sai pelo espaço livre atrás dela.
  - **Sombra:** a do Lado B sai pelo meio das duas fileiras dela; a do Lado A sai direto.
  - Um vão e o meio das ruas ao lado dele nunca abrem ao mesmo tempo: quem chega depois espera.
- Cena de demonstração: a do guia (a gaiola, o QR atrás da prancheta e só então outra pessoa).
- **Pronto quando:** um teste solta gaiolas de todos os tipos de lugar com o mapa cheio e nenhuma encosta em outra, na carretilha, na esteira ou em pessoa parada.

**B7 · Passeio e recebimento para** (`js/app.js`, `cenas/parada.js`, `replica.js`, `replica/`) · peso 8
- *O vídeo comprido deu lugar à volta de 25 segundos (decisão 16), e `cenas/passeio.js` saiu em 24/12/2026.*
- **No painel:** o Passeio mostra só o que é real. No stage, vai às ruas que estão sendo bipadas; na expedição, acompanha a gaiola que sai; parado, percorre o galpão como está. As barras do painel somem (`V3.ponte.filme(true)`) e voltam no fim.
- **Na página do galpão:** o vídeo completo do guia, com o turno de exemplo.
- A cena `parada` (a bancada para o recebimento) é só desse vídeo: no painel ela não toca.
- Um toque, a roda do mouse ou Esc param.

**B8 · A parte de cima** (`cenas/topo.js`, `js/areas-topo.js`, `js/esteira.js`) · peso 4
- A bancada e quem abastece a esteira ficam como estão (o dono aprovou). Área PS e recebimento: um gesto simples, em volta sem fim.

**B9 · Testes e guia do galpão** (`testes/telas/galpao.test.js`, `testes/telas/galpao.js`, `testes/foto-galpao.js`, `galpao/LEIA-ME.md`) · peso 4

O seu total é 54. O da Frente A também é 54: a ponte com o painel, os lugares e as gaiolas, os rótulos e o "faltam N", a troca do mapa no painel, o painel da direita, o uso de 12 horas, os testes do painel, os veículos e o goleiro com as áreas BIG, Tintas e líderes.

## 5. Arquivos

**Seus** (só você muda):
- `galpao/index.html`, `galpao/css/galpao.css`, `galpao/LEIA-ME.md`, `galpao/replica/*`
- `galpao/js/`: `app.js`, `tempo.js`, `pessoas.js`, `esteira.js`, `areas-topo.js`, `camera.js` (novo), `diretor.js` (novo)
- `galpao/cenas/`: `motor.js`, `poses.js`, `replica.js`, `pedestres.js`, `stage.js`, `saida.js`, `parada.js`, `abertura.js` (novo), `topo.js` (novo)
- `testes/foto-galpao.js`, `testes/telas/galpao.js`, `testes/telas/galpao.test.js` (novo)
- `equipe/PLANO-B.md` e `equipe/ESTADO-B.md`

**Da Frente A** (leia, use, não mude):
- `index.html`, `css/painel.css`, `js/painel/*`, `README.md`, `ONDE-MEXER.md`
- `galpao/js/`: `nucleo.js`, `imagem.js`, `letreiros.js`, `caixas.js`, `chao.js`, `predio.js`, `gaiolas.js`, `areas-esquerda.js`, `areas-baixo.js`, `planta.js`, `modelos.js`, `ponte.js`, `dia.js`, `rotulos.js`
- `galpao/css/rotulos.css`, `galpao/cenas/veiculos.js`, `galpao/cenas/goleiro.js`, `galpao/cenas/areas.js`, `galpao/lib/`, `galpao/fontes/`
- os outros arquivos de `testes/`, `equipe/PROTOCOLO.md`, `equipe/PLANO-A.md`, `equipe/ESTADO-A.md`

**Congelados** (ninguém muda; só bug, e avisando o dono): `coletor/`, `js/coletor/`, `css/coletor.css`, `teste/`, `servidor/Codigo.gs`, os arquivos soltos de `js/` (`api`, `config`, `dados`, `etiqueta`, `previsao`, `aparelho`, `teste`), `css/teste.css`, `css/fontes.css`, `planta/`, `lib/`, `fontes/`, `qr/`, `COMO-ATIVAR.md`, `.gitignore` e `.nojekyll`.

Precisa de algo num arquivo que não é seu? Escreva em `ESTADO-B.md`, em "Preciso do A", e siga com outra parte.

## 6. Contratos

**A regra de todos:** o painel diz a verdade, o 4D mostra e a animação só enfeita. Você nunca conta gaiola, nunca escolhe lugar e nunca grava nada. Se a sua parte falhar, o mapa continua certo.

**O que você entrega e a Frente A chama** (ele chama com proteção contra erro; responda na hora e trabalhe em `V3.animar`):

```js
// galpao/js/diretor.js
V3.diretor = {
  bipouStage(g, {dev}),   // g já está no lugar e já mostra a rota
  bipouSaida(g, {dev}),   // g já saiu das contas. true = "assumi, e apago no fim"; qualquer outra resposta: o A apaga na hora
  desfez(id),             // o stage ou a saída foi desfeita: a pessoa vai embora e a gaiola que estava andando some
  limpar(),               // novo dia, aba escondida, janela cheia por cima, volta de erro: pare tudo e apague o que estiver andando
  andando(),              // quantas gaiolas estão em movimento
  indo()                  // [{x, z, lado}] de cada uma, no painel e na página do galpão (o goleiro do A desvia delas)
}
// galpao/js/camera.js
V3.vistas = {
  ir(v, {ja} = {}),       // Promise<boolean>: true quando a câmera chegou, false se foi interrompida; ja: sem voo
  aproximar(passo),       // +1 aproxima, -1 afasta
  abertura(),             // Promise: o voo do drone, que termina na visão geral
  parar(),                // abertura: pula para o fim. Passeio: para e chama V3.ponte.filme(false). Voo comum: fica onde está
  atual()                 // a vista de agora
}
// v = {tipo: 'geral' | 'planta' | 'dentro' | 'passeio'} | {tipo: 'lado' | 'xpt', lado: 'A'} | {tipo: 'rua', lado: 'B', rua: 3} | {tipo: 'pontos', pontos: [[x, z], …]}
```

**O que a Frente A entrega e você chama:**

```js
// galpao/js/gaiolas.js: tudo o que V3.gaiolas tem hoje continua igual
V3.gaiolas.lugar(rua, area, pos)   // {x, z, ry}. rua: o objeto de V3.RUAS, como hoje; no XPT, {lado: 'A', n: 0}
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
V3.ponte.filme(on)        // o passeio começou ou terminou
V3.ponte.saiu()           // a pessoa mexeu na câmera
V3.ponte.estado({ini, agora, cages, ev})   // para os testes: o mesmo formato da planilha
V3.ponte.retrato()                         // para os testes: o que está na tela, gaiola por gaiola
// testes/telas/dia-exemplo.js: dias prontos para mandar pela ponte (começo, stage, expedição, tudo cheio)
```

**Quem chama o diretor.** A Frente A compara cada estado novo da planilha com o anterior e chama você só para bip de coletor ou celular. Na primeira carga, na volta da aba e com janela cheia por cima, não chama: o estado certo entra direto. No novo dia, chama também `V3.vistas.parar()`.

**Toques.** As áreas de toque (rua, sombra, XPT, Área Big, Tintas e pneus) são do A, em `V3.picaveis`, e no modo painel já devolvem o objeto de `V3.ponte.tocou`. Você descobre o que foi tocado e repassa. Quem decide o que abrir é o painel.

**Teclado.** Esc dentro do 4D para a abertura ou o passeio; sem eles, vai para `V3.ponte.tecla('Escape')`. Tecla no painel durante a abertura, ou Esc durante o passeio: o A chama `V3.vistas.parar()`.

**Limites dos dois:** até 46 pessoas e 640 gaiolas; no computador, até 160 chamadas de desenho e 2,2 milhões de triângulos na visão geral; no celular, 95 e 0,9 milhão. Nada é criado a cada quadro. Tudo o que é criado é solto.

**O que já existe.** Toda função `V3.*` do commit `d48d9cb` que é usada em arquivo do outro pode ganhar opção, mas não muda de nome nem de efeito. Vale também para as funções de cena da lista no começo de `cenas/motor.js`.

Contrato só muda com o "ok" do dono, registrado em `equipe/PROTOCOLO.md`.

## 7. Linha de base: o que aparece em cada momento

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

## 8. Medidas úteis (1 unidade = 40 cm)

- Gaiola: 2,12 de largura, 1,72 de fundo e 2,9 de altura. Pessoa: 4,4 de altura.
- Ruas do Lado B: x de −7,4 a 12,2. Do Lado A: x de 16,5 a 36,1. Esteira: x 14,4.
- Entre as duas fileiras de uma rua: 2,83 livres. O vão entre uma rua e outra: 1,3. Entre gaiolas vizinhas: 0,32.
- Com ilhota (lugares 0 a 4), sobram 1,07 na rua. O A recua a ilhota 0,15, porque no desenho ela encosta na fileira de cima.
- Com a carretilha (lugares 5 a 8, fixa em todas as ruas, encostada na fileira de cima, em `r.trilho`), sobram 1,86.
- Atrás da Rua 1: 1,86 livres até as gaiolas da bancada. As placas do chão ali têm 0,19 de altura: a gaiola passa por cima, sem afundar a roda.
- Corredores: Lado B em x −15; Lado A em x 43,6. Corredor da expedição: z de 40,7 a 41,3. Estão livres de ponta a ponta.
- Dois ajustes em arquivos seus: o `lider-topo` mora no caminho atrás da Rua 1 (x 1,6 · z −28,8), então mude a casa dele em `js/pessoas.js`; o motor da esteira (`js/esteira.js:30`) entra 0,46 no último lugar da Rua 1 do Lado A, então recue-o para perto de z −30.
- Sombras: Lado B em x −21,5 e −19; Lado A em x 47,3. Fundo do galpão: z −40,3. Frente: z 45,9.
- Uma saída anda de 58 a 190 unidades: de 15 a 47 segundos na velocidade de hoje.

## 9. Ordem de execução: 3 sessões

**Sessão 1**
1. Este plano e `equipe/ESTADO-B.md`, no ramo `frente-b`. No repositório os dois lados se chamam só "Frente A" e "Frente B".
2. B1, os gestos. Não depende de ninguém.
3. Quando a **fundação** da Frente A estiver em `main` (existe `equipe/PROTOCOLO.md`), traga para o seu ramo. Ela prepara, uma única vez, arquivos que depois são só seus: `galpao/index.html`, `js/app.js`, `js/tempo.js`, `js/camera.js`, `js/diretor.js`, `cenas/replica.js`, `cenas/abertura.js`, `cenas/topo.js` e `testes/telas/galpao.test.js`. **Antes dela, não mexa neles nem os crie.** Se ela demorar, adiante `cenas/saida.js`, `cenas/stage.js` e `cenas/motor.js`.
4. B6, a cena da saída, no ensaio (`galpao/?cena=saida&de=B3r7`), já com fileira, ilhota e sombra.
5. B5, a cena do stage, no ensaio.
6. O começo de B3.

**Sessão 2** · com os lugares, a ponte e os bips da Frente A
1. B2, o diretor. 2. B3, as vistas. 3. B4, a abertura. 4. B5 e B6 ao vivo, com o mapa cheio.

**Sessão 3**
1. B7, o Passeio e as cenas dele. 2. B8, a parte de cima. 3. B9, os testes e o guia.

**A revisão final é de quem terminar por último.** Quem termina primeiro grava no `main`, escreve "sessão 3 pronta" no seu estado e encerra, sem esperar. O segundo junta tudo, roda todos os testes, o turno simulado e as fotos, e registra. O que quebrar no arquivo do outro vai para "Achei no trabalho do A", e o dono abre uma sessão curta para o conserto.

Se a sessão 3 não bastar, sobra para uma quarta, curta, só o "recebimento". Nunca corte teste.

Para abrir cada sessão nova, o dono só escreve: *"No ramo `frente-b`, leia `equipe/PLANO-B.md` e faça a sessão 2. Autorizo."* Se R1 a R16 deixarem dúvida, pergunte ao dono: as palavras originais não ficam no repositório.

## 10. Testes obrigatórios

- Uma vez: `npm install` na pasta `testes`. Neste ambiente o navegador já vem instalado: **não** rode `playwright install`.
- Cena inteira: `node testes/foto-galpao.js --cena saida --de 1 --ate 70 --cada 4 --com-tela`. A tira tem de chegar até a gaiola e a pessoa sumirem. No celular, some `--cel --tam 412x860`.
- Gesto: um trecho curto, com `--cada 0.3`. Olhe as fotos, quadro a quadro. Cada foto nova apaga a anterior; para guardar, `--saida arquivo.png`.
- Seu teste, `testes/telas/galpao.test.js`, cresce a cada módulo: a página abre, cada cena vai até o fim, interromper em qualquer passo devolve tudo, nenhuma gaiola encosta em outra, a memória volta ao que era.
- Antes de integrar: `npm test` na pasta `testes`, com tudo certo (uns 2 minutos). Confira que `telas/galpao` aparece na saída: a fundação põe ele na lista. Os testes do 3D rodam sozinhos, uma página por vez.
- Zero erro e zero aviso no console.
- Se um teste falhar, conserte a causa. Nunca pule, apague ou afrouxe um teste.

## 11. Qualidade

- Parece filme, não jogo de blocos: formas arredondadas, luz e materiais do galpão de hoje.
- Movimento com aceleração e freada, preparação antes e acomodação depois. Nada aparece ou some no meio da tela.
- Ninguém fica imóvel e ninguém repete o mesmo gesto junto com o vizinho.
- Quem pede pouco movimento no aparelho vê o galpão parado, com o estado certo.
- **Nunca** use logotipo ou marca. **Nunca** mostre nome de pessoa no 4D.
- Sem código morto, sem `console.log`, sem tarefa anotada em comentário.

## 12. Publicação

Depois do "Autorizo", você pode gravar no ramo `frente-b` e, com os testes certos, no `main`. Em nenhum outro. Se o dono disser algo diferente ao autorizar, vale o que disser.

1. **Antes do primeiro commit**, em cada cópia nova do repositório, ponha o autor certo. Assim vale também para as junções:

```
git config user.name 'Rafaeldeveloper-atb'
git config user.email '370635166+Rafaeldeveloper-atb@users.noreply.github.com'
```

2. Commit só com título e texto: sem coautoria, sem link e sem rodapé, mesmo que o ambiente peça. O autor é sempre o do item 1.
3. Trabalhe em `frente-b`. Commits pequenos, em português, começando com `B ·`. Parte incompleta começa com `B · INCOMPLETO ·`. Envie tudo antes de encerrar.
4. **Módulo pronto:** traga o `main` para o seu ramo, confira se os contratos da seção 6 continuam iguais, rode `node testes/versao.js` e `npm test`, e só então grave no `main`. Se o `main` recusar porque o outro gravou antes, repita este passo inteiro.
5. **O `main` é o site no ar.** Confira o endereço publicado logo depois; se a rede do seu ambiente não abrir `project-rafael-antonio.github.io`, peça ao dono para liberar. Se algo quebrou, desfaça a entrega na hora, com `git revert`.
6. **Cena ainda incompleta** também entra no `main`, com `pronta: false`: ninguém a vê, e o dono confere em `galpao/?cena=nome`. Só vira `true` quando cumprir o "pronto quando".
7. **Os números `?v=`** são gerados: cada um grava os que o `versao.js` mudar, em qualquer arquivo, e só os números. Conflito só neles: fique com uma das linhas, sem as marcas, e rode `versao.js` de novo. Conflito em outra linha: vale a do dono do arquivo.
8. Atualize `equipe/ESTADO-B.md`: ramo e commit, arquivos, o que foi feito e por quê, o que falta, testes e resultado, do que depende, riscos.
9. Nunca force, nunca reescreva o histórico, nunca apague trabalho do outro.
10. O repositório é público: nenhuma chave, senha ou dado de pessoa. Você não precisa da chave da planilha: os testes simulam o Google.
11. As palavras originais do dono não ficam no repositório. Aqui vai a lista R1 a R16.
12. Não abra pull request, a não ser que o dono peça.

## 13. Falar com a Frente A

Vocês não conversam direto: falam pelo Git. No começo de cada sessão e a cada entrega, leia o estado do outro **no ramo dele**, não na sua cópia:

```
git fetch origin frente-a && git show FETCH_HEAD:equipe/ESTADO-A.md
```

Responda o que ele pediu. Escreveu um pedido em "Preciso do A"? Grave em `frente-b` na hora, sem esperar o módulo ficar pronto. No começo da sessão, revise a última entrega dele no que toca os contratos e anote o que achar em "Achei no trabalho do A"; quem conserta é ele.

## 14. Limites

**Decida sozinho:** como organizar o seu código, tempos, curvas de movimento, enquadramentos e bugs nos seus arquivos.
**Peça ao dono:** qualquer coisa fora de R1 a R16 e do guia, mudar algo já aprovado, trazer arquivo ou biblioteca de fora, mudar contrato ou divisão.
**Proibido:** servidor próprio, serviço pago, instalar algo em computador, refazer o que já funciona, mudar o coletor ou o script da planilha.

O mapa novo só vira o padrão do painel depois que o dono aprovar. Até lá, dá para ver em `…/ProjetovolumososSSP025/?mapa=4d`, e a operação continua no mapa de hoje.

**No fim de cada sessão**, mande ao dono: o que ficou pronto, o endereço para ver, até 4 fotos e o que falta. Depois pare e espere.
