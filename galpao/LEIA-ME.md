# Galpão 4D do volumoso

O galpão inteiro em 3D, com o turno das 18h às 6h passando. São dados de exemplo: nada aqui fala com a planilha.

- **Endereço:** `https://project-rafael-antonio.github.io/ProjetovolumososSSP025/galpao/`
- **Separado do sistema:** o painel, o coletor e o teste não usam nada desta pasta. Ela só lê as páginas deles, para mostrar a réplica.

Este guia tem duas partes: **como o galpão funciona** e **o escopo do que falta fazer**, cena por cena.

---

# Parte 1 · Como funciona

## Arquivos

| Pasta ou arquivo | O que é |
|---|---|
| `index.html`, `css/galpao.css` | A página, os botões e a linha do tempo. |
| `js/nucleo.js` | Medidas, luz, materiais, câmera, relógio e as passagens (`V3.PASSAGENS`). |
| `js/planta.js`, `js/modelos.js` | A geometria da planta e as malhas prontas (pessoa e caminhão). Não editar à mão. |
| `js/predio.js`, `js/chao.js`, `js/letreiros.js`, `js/caixas.js` | Paredes e portões, pintura do piso, placas e volumes. |
| `js/esteira.js`, `js/gaiolas.js` | A esteira com os pacotes andando e as gaiolas. |
| `js/areas-topo.js`, `js/areas-esquerda.js`, `js/areas-baixo.js` | Cada área com os objetos dela. |
| `js/pessoas.js` | As pessoas: corpo, passos, poses, o que vai na mão e quem mora no galpão. |
| `js/tempo.js` | O turno: que gaiola entra e sai, e a que horas. |
| `js/app.js` | Câmera, botões, toque, passeio e "Por dentro". |
| `cenas/motor.js` | O motor das cenas. **A lista do que uma cena sabe fazer está no começo dele.** |
| `cenas/poses.js` | Os gestos usados nas cenas. |
| `cenas/replica.js` e `replica/` | O painel e o coletor de verdade, abertos dentro do galpão com um dia de exemplo. |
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
- **Vão entre uma rua e outra:** 1,3 de largura. A pessoa anda no meio dele, a 1,55 do centro da gaiola.
- **Corredores de expedição:** `V3.gaiolas.corredor.B` e `.A`. As gaiolas de saída descem por `corredor - 1,15`; o outro lado fica livre.
- **Passagens:** `V3.PASSAGENS.veiculos`, `.expedicao`, `.recebimento` e `.corredor`.
- **Quem mora no galpão:** `V3.quem('nome')`, com `area-ps`, `flow-1`, `flow-2`, `bancada-1`, `bancada-2`, `goleiro`, `ps`, `recebimento`, `area-big`, `tintas`, `lider-b` e `lider-topo`. Cabem 46 pessoas ao mesmo tempo.

---

# Parte 2 · Escopo

## Regra geral

**Ninguém fica imóvel, e tudo o que cruza uma passagem some.** As funções `entraPor`, `saiPor` e o material `V3.queSome` já cuidam do sumiço.

## 1. Simular stage · `cenas/stage.js`

**O que tem de acontecer**
1. Uma pessoa, e só uma, aparece com o coletor numa rua sorteada.
2. Ela bipa as gaiolas uma por uma, andando de uma para a outra.
3. Do lado, a réplica exata do painel mostra a mesma rua. A cada bip, o quadradinho daquela gaiola acende.

**Já existe:** o sorteio da rua, o caminho, os quatro bips, a câmera e a réplica acendendo o quadradinho certo.

**Falta**
- O gesto de bipar: braço, cabeça e coletor apontados para o QR, sem atravessar a gaiola.
- O adesivo do QR na frente de cada gaiola, no ponto `V3.pontoDoQr`.
- O feixe e o sinal do bip bem visíveis.
- A legenda centrada na parte livre da tela. Hoje a réplica cobre um pedaço dela.

## 2. Simular saída · `cenas/saida.js`

**O que tem de acontecer**
1. Uma pessoa com a prancheta na mão está junto da gaiola.
2. Ela bipa o QR da gaiola.
3. Ela bipa o QR que fica **atrás da prancheta** que está segurando.
4. **Só então** aparece **outra** pessoa.
5. A outra leva a gaiola do corredor até a expedição, e as duas coisas somem no fim. Esse sumiço já existe e deve continuar como está.

**Já existe:** a ordem inteira, o painel mudando no segundo bip, a segunda pessoa tirando a gaiola da fileira e levando até sumir.

**Falta**
- O gesto de virar a prancheta. Hoje a pessoa fica de costas para a câmera, e a prancheta quase não aparece.
- O QR desenhado atrás da prancheta, igual ao de `qr/expedicao.svg`.
- O encaixe das mãos na gaiola quando ela sai de lado.

## 3. O recebimento para · `cenas/parada.js`

**O que tem de acontecer:** uma animação própria mostra que a bancada parou de receber. É o sinal de que o stage acabou e a saída vai começar.

**Já existe:** a esteira parando aos poucos (`V3.esteiraCentral.ritmo`), alguém pedindo para parar e a bancada largando o serviço.

**Falta:** o gesto de cada um e um sinal claro de "recebimento parado", como uma luz ou um letreiro no próprio galpão.

## 4. A chegada na vaga · `cenas/chegada.js`

**O que tem de acontecer:** só uma demonstração simples. **Não construir as vagas em 4D.**

**Já existe:** a câmera na passagem da expedição e a réplica do painel na tela Vagas, com a gaiola entrando na vaga dela.

**Falta:** o acabamento, para quem não conhece o sistema entender o que aconteceu.

## 5. Goleiro, PS e reprocesso · `cenas/goleiro.js`

**O que tem de acontecer**
1. O PS conversa com o goleiro.
2. Enquanto isso, uma terceira pessoa empurra a gaiola do reprocesso do corredor da expedição de volta para a bancada do Flow.

**Já existe:** o PS vai até o goleiro, os dois se revezam falando e voltam. O reprocesso faz o caminho pelas setas do chão: corredor da expedição, corredor do Lado B e CAMINHO DO FLOW.

**Falta**
- Gestos de conversa de verdade.
- A gaiola do reprocesso não bater com as de saída no corredor de baixo. Sugestão: encostar na área REPROCESSO e esperar.

## 6. Bancada do Flow · `cenas/bancada.js`

**O que tem de acontecer:** um gesto específico de quem trabalha na bancada.

**Já existe:** tirar a etiqueta da impressora, virar para o volume e mandar para a esteira, em marcação.

**Falta:** a etiqueta saindo da impressora, na mão e no volume; o volume indo de verdade para a esteira.

## 7. As outras áreas · `cenas/areas.js`

- **Área BIG e Tintas e Pneus:** basta um gesto simples em volta. Prioridade menor. Não mexer em mais nada nessas duas áreas.
- **Área PS:** um gesto próprio, como conferir o que veio na caixa.
- **Quem abastece a esteira, líderes e recebimento:** o gesto do trabalho de cada um.

**Já existe:** uma volta curta para cada um.

**Falta:** o acabamento dos gestos. No recebimento, a pessoa pode entrar pela passagem puxando o palete. Para isso, a transpaleteira precisa virar um objeto solto (`V3.avulsa` com `V3.transpaleteira`).

## 8. Chegada de veículos · `cenas/veiculos.js`

**O que tem de acontecer**
1. O veículo entra pela ENTRADA DE VEÍCULOS.
2. Dobra à direita de quem dirige, que é a **esquerda da imagem**, como a seta pintada no chão.
3. Segue direto para a expedição e some na passagem.
4. Em volta sem fim, um por vez, alternando: caminhão, depois carro, depois Fiorino e outros.

**Já existe:** o caminho, a curva, o sumiço, o intervalo e três blocos lisos do tamanho certo de cada veículo.

**Falta:** o desenho dos veículos. Leve, sem marca nem logotipo, mas que não passe despercebido. O caminhão grande de hoje não cabe na curva: usar um de até 13 de comprimento.

## 9. O Passeio vira um vídeo · `cenas/passeio.js`

**O que tem de acontecer**
1. O topo e o rodapé da tela somem. O galpão continua.
2. As cenas passam em sequência: stage, recebimento parando, saída com a prancheta, outra pessoa levando a gaiola e chegada na vaga.
3. Um toque, a roda do mouse ou Esc param o vídeo. No fim, os botões voltam.

**Já existe:** tudo isso, chamando as cenas 1 a 4 em marcação.

**Falta:** ligar uma cena na outra sem corte seco, ajustar o ritmo e pôr legendas curtas. **É a última a ligar:** só depois das cenas 1 a 4.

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
