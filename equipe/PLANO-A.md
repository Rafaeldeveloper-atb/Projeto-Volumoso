# Plano da Frente A · Volumoso 4D

O trabalho está dividido em duas frentes, que andam ao mesmo tempo, em cópias separadas. Cada uma responde por metade do projeto e nenhuma manda na outra. **Este é o plano da Frente A: o lugar e a verdade.** O que existe, onde está, que rota é, o painel e a resistência a falhas. O texto fala direto com quem executa.

## Como abrir uma sessão

1. Abrir o ramo: `git fetch origin frente-a && git checkout -B frente-a FETCH_HEAD`
2. Ler `equipe/PROTOCOLO.md`, `equipe/ESTADO-A.md` e o estado da outra frente (`git fetch origin frente-b && git show FETCH_HEAD:equipe/ESTADO-B.md`), e mais nada.
3. Continuar do que falta. Só começar com o "Autorizo" do dono.

O escopo (R1 a R16), os contratos, os donos dos arquivos, a linha de base, as medidas, os testes e a publicação estão no `PROTOCOLO.md` e valem para este plano.

Fale com o dono em português, curto e direto, com passos numerados. O dono lê no celular e dita por voz: palavra trocada no texto é erro da transcrição. **No fim de cada sessão**, mande ao dono: o que ficou pronto, o endereço para ver, até 4 fotos e o que falta. Depois pare e espere.

Para abrir cada sessão nova, o dono só escreve: *"No ramo `frente-a`, leia `equipe/PLANO-A.md` e faça a sessão 2. Autorizo."*

---

## 1. O que esta frente desenvolve

**A1 · Fundação e ponte** (`galpao/js/ponte.js`, `js/painel/mapa4d.js`, `equipe/`) · peso 8
- `galpao/?painel` abre dentro do painel, num quadro do mesmo endereço, e conversa por um objeto só (`V3.ponte`).
- A ponte leva versão, sinal de vida e aviso de erro. Versão diferente, erro repetido, demora ou placa de vídeo perdida: entra o mapa de reserva.
- Segurança: a ponte só aceita chamada do mesmo endereço, confere o formato do que chega e nunca leva a chave da planilha para o 4D.
- **Pronto quando:** o teste manda um dia, `retrato()` devolve o mesmo dia, e derrubar o 4D traz a reserva em até 3 segundos.

**A2 · Lugares e gaiolas** (`galpao/js/gaiolas.js`, `galpao/js/dia.js`, `galpao/js/areas-baixo.js`) · peso 6
- Gaiola com produtos, sem rota, em todos os lugares das fileiras, das sombras e do XPT. A ilhota só recebe gaiola quando o stage puser uma ali: o meio da rua é por onde as gaiolas saem.
- O estado da planilha vira gaiola no lugar certo. Quem sai deixa o lugar vazio até o novo dia.
- **Os bips viram chamadas:** a cada estado novo, `dia.js` compara com o anterior e chama, protegido contra erro, `V3.diretor.bipouStage`, `bipouSaida`, `desfez` e `limpar`. Só para bip de coletor ou celular.
- O adesivo do QR na frente da gaiola, em `V3.pontoDoQr`.
- **Pronto quando:** um teste compara, uma por uma, as posições da planta do painel com as do 4D, com tudo cheio e com sombra além do desenho; e, com um diretor de mentira, cada bip chama a função certa uma vez só.

**A3 · Rótulos e avisos** (`galpao/js/rotulos.js`, `galpao/css/rotulos.css`) · peso 8
- A rota em cada gaiola do stage, a letra de cada rua, as placas dos lados e do XPT com a conta de verdade, "faltam N" piscando em amarelo e a gaiola fora do lugar em laranja.
- O destaque da rua, da gaiola e da rota escolhida (busca, painel da direita e mouse) também é daqui, no modo painel.
- Quando não couber, vizinhas da mesma rota viram um rótulo só (`VF4 ×3`). Nenhum cobre outro.
- **Pronto quando:** zero sobreposição na visão geral, de lado, de rua e de cima, em 1920×1080, 1366×768 e 412×860.

**A4 · Troca do mapa no painel** (`index.html`, `js/painel/*`) · peso 8
- Tudo o que hoje mexe no mapa passa a mexer no 4D: lado, rua, rota, sombra, XPT, Área Big, Tintas e pneus, busca, Ver tudo, Expedição, voltar, endereço com #, botões de zoom, destaques e o aviso ao vivo.
- As áreas de toque ficam em `V3.picaveis` e já devolvem o objeto de `V3.ponte.tocou`. No início, tocar numa rua abre o lado.
- O mapa de antes fica no código, escondido, como reserva. Chave: `?mapa=4d` ou `?mapa=2d`; sem nada, vale o padrão, que é `4d` desde 24/12/2026, com o "sim" do dono.

**A5 · Painel da direita e botões das vistas** (`js/painel/lateral.js`, `css/painel.css`) · peso 4
- O painel da rua entra e sai animado, no canto direito, com letras e rotas. Botões: visão geral, planta de cima e Passeio.

**A6 · Uso contínuo** (`galpao/js/nucleo.js`, `galpao/js/imagem.js`) · peso 8
- Turno de 12 horas sem crescer a memória nem travar; aba escondida; placa de vídeo perdida; computador fraco.
- **Pronto quando:** um turno inteiro simulado, com milhares de entradas e saídas, termina com a mesma memória do começo.

**A7 · Testes do painel com o 4D** (`testes/telas/painel4d.test.js` e os outros arquivos de `testes/`) · peso 4

**A8 · Veículos** (`galpao/cenas/veiculos.js`) · peso 4
- Caminhão de até 13 de comprimento, carro e Fiorino, sem marca. Entram, dobram à esquerda da imagem, seguem para a expedição e somem. Um por vez, sem fim.

**A9 · Goleiro, PS e reprocesso; BIG, Tintas e líderes** (`galpao/cenas/goleiro.js`, `galpao/cenas/areas.js`) · peso 4
- Poses novas ficam nestes arquivos, com `V3.pose`. `pessoas.js` e `poses.js` são da Frente B.

Também são desta frente `README.md`, `ONDE-MEXER.md` e `equipe/PROTOCOLO.md`, e a revisão das entregas da Frente B no que toca os contratos.

## 2. Ordem: 3 sessões

**Sessão 1 · a base**
1. **Fundação**, o primeiro commit no `main`: os documentos desta pasta; os arquivos novos das duas frentes, já registrados na página e funcionando no mínimo; `V3.gaiolas.lugar` e `V3.gaiolas.desviar`; o modo painel (`?painel`); as cenas da parte de cima em `topo.js`; o galpão dentro de `versao.js`, `compat.test.js` e `todos.js`. Foi a única vez que esta frente mexeu em arquivos da Frente B, fora os números `?v=`.
2. A1, a ponte e a reserva.
3. A2, os lugares e as gaiolas.
- **No fim:** o painel abre com o galpão cheio e as gaiolas de verdade no lugar certo.

**Sessão 2 · o painel**
1. Revisar a sessão 1 da Frente B (gestos, saída e stage).
2. A3, os rótulos. 3. A4, o resto da troca. 4. A5, o painel da direita.
- Depende de `V3.vistas` completo; até chegar, usa o mínimo da fundação.
- **No fim:** o painel inteiro funciona com o 4D.

**Sessão 3 · a resistência**
1. Revisar a sessão 2 da Frente B (diretor, vistas, abertura, saída e stage ao vivo) já dentro do painel.
2. A6, o uso contínuo. 3. A7, os testes. 4. A8, os veículos. 5. A9, o goleiro e as áreas.
6. A revisão final é de quem terminar por último: junta tudo, roda `npm test`, o turno simulado e as fotos, e registra. Quem termina primeiro encerra, sem esperar. O dono aprovou em 24/12/2026, e o padrão virou `4d`.

Se a sessão 3 não bastar, sobram para uma quarta, curta, só BIG, Tintas e líderes. Nunca se corta teste.

## 3. O que já foi levantado (não investigar de novo)

**Dados**
- `estado` = `{seq, dia, ini, versao, devs, aps, pcs, agora, cages, ev}`. Resposta curta: `{seq, igual: true}`. Reconhecer por `Array.isArray(cages)`.
- Gaiola: `{id, r: [1 a 4 rotas], side, rua: 1 a 7, area: 'r' | 'i' | 's' | 'n', pos, st: 'arm' | 'cam' | 'ok', t, ts, tc, seq, g, vg}`. Só `arm` está no mapa. `n` = sem lugar.
- `pos`: fileira 0 a 8 em cima e 9 a 17 embaixo, `pos % 9` = 8 na esteira e 0 no corredor; ilhota 0 a 4, 4 na esteira; sombra sem limite e com buracos. Rótulo: `rotulo(r)`; gaiola mista é uma só.
- Comparar estados por **posição** (`side-rua-area-pos` e `ini`), nunca por `id`: há ids provisórios negativos e eles recomeçam a cada dia. Voltas existem: `cam→arm`, `ok→cam`, `ok→arm`. `arm→ok` sem saída também é ter saído.
- Eventos: os últimos 30, com `seq`, `tipo`, `dev`, `origem`, `ids`, `rotas`, `desfeito`. Coletor e celular chegam com `origem: 'coletor'`; botão do painel, com `'painel'` (some sem cena). Eventos só enfeitam: quem manda é o estado.
- Resposta de gravação do próprio painel passa por `aplicarEstado`, não por `aoMudar`: bip de outros que vier nela tem de ser percebido na comparação. `S.seq = -1`: reaplicar calado. `ini` novo: limpar tudo.
- Primeira carga e volta da aba: aplicar sem animar.
- Letra da rua: `letraDe` das gaiolas `arm` daquela rua (0, 1 ou várias). `rua.letra` de `tempo.js` é exemplo.
- "Faltam N" = `resumoDaRota(S.cages, rota).stage`, só com alguma já expedida. `progressoDe` conta o que falta **chegar**: não serve.
- O script nunca cria rua 0: a conta do XPT é 0.

**Painel: onde encaixar**
- `S` e `st` são `let`: não aparecem em `parent`. A ponte é um objeto posto em `window` de propósito.
- `go()` é a porta única da troca de vista (busca, Ver tudo, Expedição, lateral, ao vivo). `render()` → `renderMap()` é o ponto para mandar o retrato. `saidaAoVivo` muda `st` sem passar por `go()`.
- `aposCamera` espera a transição do `#stage`: com o 4D, esperar `V3.vistas.ir`, com prazo (900 e 2200 ms).
- Cobertura do painel: topo 84; esquerda 76 (16 no celular); direita 432 com o painel aberto, 20 sem; embaixo 94, ou a altura do painel no celular.
- Tocar também: `syncSprites`, `ring`, `flyArc`, `peekCage`, `setLit`, `feixe`, `enquadrar`, `lateral.js` (passa o mouse em `SPR` e `cg`). Ficam: `keyOf`, `countUp`, `G`, `geo.js`, `base.js`, usados fora do mapa.
- `booted` e `body.ready` continuam querendo dizer "dá para usar", sem esperar o 3D. A réplica depende disso.
- Com `window.REPLICA`, o painel usa sempre a reserva: senão abre um 4D dentro do 4D.
- No início, tocar num lado abre o lado. `Esc` e toques dentro do quadro não chegam ao painel sozinhos.

**4D: o que muda em `gaiolas.js` e `nucleo.js`**
- `NMAX` 470 → 640 (a folha de rotas vai até 672) e `NSACO` 260 → 400. `nova()` devolve `null` calada quando enche: a ponte confere a conta.
- `lugar()` não conhece ilhota nem XPT e dá erro na sombra que não existe. Completar as sombras das ruas 1 e 2 do Lado A como em `js/painel/base.js:26-38`: hoje a ordem está trocada na rua 2. Da sombra que passar do desenho, mostrar `+N`.
- Ilhota: recuo de 0,15, porque no desenho ela entra 0,11 na fileira de cima. Sobram 1,07 no meio.
- Sombra do Lado A: recuo de 0,15 para dentro, porque no desenho ela entra 0,14 na parede.
- Cada mudança de rota reenvia a folha inteira (34 MB) à placa: aplicar em lote, no mesmo quadro.
- Quadro parado por erro fica com cara de mapa certo: por isso o sinal de vida.
- Placa de vídeo perdida: avisar, mostrar a reserva e refazer o quadro; 2 tentativas.
- Ganhos para o turno longo: sombra em ritmo menor (hoje a esteira pede em todo quadro), 30 quadros por segundo quando nada muda, piso de nitidez menor, contador `lentos` que zera, pausa atrás das janelas cheias e telas de 2048 no modo econômico.
- Memória hoje: cerca de 380 MB na placa de vídeo e 285 MB na comum.
- O quadro nasce já no tamanho final; esconder com `visibility`, nunca `display: none`. `V3.fraco` por parâmetro. O `src` leva versão.
- Separar "mudou o tamanho" de "mudou a área livre" em `V3.espaco`.
- `planta/gaiolas.webp` (2,1 MB) só baixa se a reserva entrar.

**Testes**
- Com a reserva forçada por parâmetro, mudam só: `comum.js:73` e `telas.test.js:138, 431, 629, 783, 822`.
- `versao.js`: incluir `galpao/index.html`, `cenas/` e `replica/`; a ordem é galpão, `mapa4d.js` (o `src` do quadro) e `index.html`. `versao.test.js:12-18` tem duas travas. `compat.test.js`: listas `PAGINAS` e `NOSSOS`. No galpão, só a linha 2 de `pessoas.js` reprova hoje.
- O 3D por software existe nos testes: a reserva não entra sozinha. Uma página por vez, tela pequena, `rapido` + `semao` + `passo`.

## 4. Riscos

1. **O computador da operação.** O 4D pede placa de vídeo. O dono testa `galpao/` nele.
2. **Doze horas ligado.** Nunca foi medido. É a A6, com teste próprio, e o mapa de reserva cobre a falha.
3. **Rótulos na visão geral.** Podem ser 364 de uma vez: por isso juntam quando não cabem.
