# Onde mexer

Mapa do projeto para quem for mudar alguma coisa. Cada assunto fica em um lugar só.

## As três telas

| Página | Para quem | Código |
|---|---|---|
| `index.html` | Painel (computador do gestor) | `css/painel.css` e `js/painel/*.js` |
| `coletor/index.html` | Coletor Zebra/Honeywell e celular | `css/coletor.css` e `js/coletor/*.js` |
| `teste/index.html` | Teste de rede e do aparelho | `css/teste.css` e `js/teste.js` |

Todas usam:

- `js/config.js`: o endereço do script.
- `js/api.js`: a única parte que conversa com o script.

## O resto do projeto

| Pasta ou arquivo | O que é |
|---|---|
| `servidor/Codigo.gs` | O script da planilha (sem tela). Tem a chave, as regras do stage, da saída e da chegada, a gravação com trava e as abas. É ele que decide. |
| `js/dados.js` | Os 41 stage zones (QR das placas), cópia exata da lista do script, e os corredores das vagas da expedição. |
| `js/etiqueta.js` | A leitura da etiqueta e dos QR da gaiola e da expedição. É cópia exata de `lerEtiqueta()`, `gaiolaDe()` e `expedicaoDe()` do script. |
| `qr/` | Os QR das 600 gaiolas (`qr/gaiolas/<código>.svg`), a lista `qr/gaiolas.csv` (abre no Excel) e o QR da expedição (`qr/expedicao.svg`). Quem gera é `qr/gerar.js`, a partir do próprio script: não edite à mão. Ainda sem layout de impressão. |
| `planta/` | A planta 3D em qualidade cheia (`base.webp`, `gaiolas.webp`) e a geometria (`geo.js`). Foi gerada da planta aprovada: não edite à mão. |
| `lib/` | `jsQR.js` lê QR pela câmera e pela foto. `qrcode.js` desenha o QR do "Conectar coletor". As licenças estão junto. |
| `fontes/` | Barlow e Barlow Condensed, servidas pelo próprio site (licença OFL). |
| `testes/` | Os testes (veja no fim). |

## QR das gaiolas

Cada gaiola tem o seu QR, com o mesmo formato dos stage zones: `{"id":1031908,"name":"G-2Z76X"}`.

- **O código:** "G-" e mais 5 símbolos, sem 0, 1, I e O.
  - O primeiro é um algarismo, então o código nunca parece rota.
  - O último confere os outros: um símbolo errado nunca vira outra gaiola.
- **Sem confusão:** o QR da gaiola não se confunde com a placa da rota do cliente nem com os stage zones.
- **QR da expedição:** `{"id":3000000,"name":"G-EXPEDICAO"}`. É um conteúdo só; imprima quantas cópias precisar.

### O fluxo

- **Stage:** QR da gaiola → rota digitada (como está na placa, ex.: VC1) → QR da rua ou da sombra. As regras de sempre continuam: por exemplo, 5 gaiolas da mesma rota na rua 2 ficam 1 na rua e 4 na sombra, sozinhas, mesmo passando do desenho.
- **Saída:** QR da gaiola → QR da expedição. A gaiola sai da planta e aparece "a caminho" na Expedição.
- **Chegada:** QR da gaiola → "chegou na vaga?" → corredor (1–15, 16–44, 45–54, 55–64) → toque na vaga → tela verde. A gaiola fica como expedida, com a vaga, e sai da planta e da Expedição.

### Tela vermelha

Aparece quando:

- vem a placa da rota do cliente, um stage zone ou o QR da expedição no lugar da gaiola;
- a gaiola já está em uso;
- a gaiola não tem rota no dia.

Nada é gravado. O script confere de novo, então nem um coletor desatualizado consegue gravar errado.

### QR obrigatório

Fica no painel: **Conectar coletor → QR da gaiola obrigatório**.

- **Desligado (é como começa):** o coletor aceita o QR da gaiola e também a placa da rota, do jeito de antes.
- **Ligado:** só vale o QR da gaiola. A placa dá tela vermelha.

Ligue no dia em que todas as gaiolas estiverem com o QR colado.

### Na planilha

As abas Gaiolas e Eventos ganham as colunas **QR da gaiola** e **Vaga** no fim. Uma planilha que já existia ganha essas colunas sozinha, sem mexer nas outras.

## Quero mudar…

| O quê | Onde |
|---|---|
| Textos das regras: bloqueios, "→ Rua 3 · Lado B", "a caminho da vaga", "chegou · 1 de 2", "Desfeito" | `servidor/Codigo.gs`: `motorStage`, `motorSaida`, `motorChegada`, `motorDesfazer`. Depois, publique uma nova versão (veja COMO-ATIVAR). |
| Avisos de rede: sem conexão, chave inválida, script fora do ar, falta o endereço | `js/api.js`, no bloco `MSG` |
| Bip ilegível ("Não li a etiqueta. Bipe de novo.") e os outros avisos do coletor | `js/coletor/fluxo.js` |
| Cores | `:root` no topo de `css/coletor.css` e `css/painel.css`: `--bg` é o fundo do coletor (#121641), `--yel` o amarelo, `--navy` o azul, `--ok` o verde e `--err` o vermelho. |
| Regras do stage (fileira, ilhota, sombra) | `servidor/Codigo.gs`, em `motorStage`, `FILL_R` e `FILL_I`. É o motor aprovado: combine antes de mudar. O teste `motor.test.js` confere 62 situações. |
| Como a etiqueta da gaiola é lida | `lerEtiqueta()` em `servidor/Codigo.gs`. Copie igual para `js/etiqueta.js`. O teste `etiqueta.test.js` compara os dois com dezenas de etiquetas. |
| Stage zones (QR das placas) | `servidor/Codigo.gs` e `js/dados.js`. Não altere ids nem nomes. Os testes `dados.test.js` e `etiqueta.test.js` comparam as duas listas. |
| Consulta do painel (2 s) | `INTERVALO` em `js/painel/aovivo.js` |
| Consulta do coletor (3 s em Saída e Chegada, 45 s no Stage) | `agendar()` em `js/coletor/rede.js` |
| Tempo máximo de espera (10 s, depois vai para a fila) | `TEMPO` em `js/api.js` |
| Prazo do Desfazer (10 min) | `motorDesfazer` em `servidor/Codigo.gs` e o botão em `js/coletor/ajustes.js` |
| Endereço do site escrito na aba Painel | `SITE` no topo de `servidor/Codigo.gs` |
| Áreas em construção (XPT, Big, Tintas e pneus) | `js/painel/acoes.js` (fim do arquivo) e a janela `#cons` em `index.html` |
| Quantas gaiolas têm QR (600) | `GAIOLAS` em `servidor/Codigo.gs` e em `js/etiqueta.js`. Depois rode `node qr/gerar.js`. Os 600 códigos de hoje não mudam; os novos entram depois deles. |
| Corredores das vagas e total de vagas | `CORREDORES` em `js/dados.js` e `VAGAS` em `servidor/Codigo.gs`. O teste `gaiolas.test.js` confere que batem. |
| Textos da tela vermelha, da rota digitada e da tela verde | `js/coletor/gaiola.js`. Os textos que vêm do script (gaiola em uso, gaiola sem rota, QR obrigatório) ficam em `servidor/Codigo.gs`: `gaiolaOcupada`, `gaiolaFora` e `semQR`. |

## Próximas fases (ainda não feitas)

### Layout de impressão dos QR (tela "Etiquetas")

Os 600 QR já existem em `qr/`, só os códigos. Falta o layout para imprimir (folha A4, A3 ou adesivo). Para fazer isso dentro do painel:

1. Crie o arquivo `js/painel/etiquetas.js`.
2. Carregue esse arquivo em `index.html`, depois de `vertudo.js`.
3. Crie uma folha como a `#tudo` ("Ver tudo") e um botão na barra de cima, ao lado de "Ver tudo".
4. Para desenhar o QR, use `qrSVG()` de `js/painel/conectar.js`, que usa `lib/qrcode.js`.

### Ronda

Ainda não está decidida.

### Vagas e docas (informação da operação)

- **Vagas da expedição:** vão de 1 a 64, em quatro corredores: 1 a 15, 16 a 44, 45 a 54 e 55 a 64. O gestor que está na vaga da rota informa ao sistema que a gaiola chegou, para ninguém ter de procurar a gaiola fisicamente.
- **Docas:** são chamadas da doca 2 até a doca 5. Em cada chamada, é informado se a rota é do lado esquerdo ou do lado direito da doca.
- **Hoje:** a chegada pelo QR da gaiola já guarda a vaga (corredor e depois a vaga). A doca e o lado ainda não são registrados.
- **Para guardar a doca no futuro:** é preciso decidir como ela é informada. A mudança entraria em `marcarChegada` (`servidor/Codigo.gs`) e na chegada de `js/coletor/gaiola.js`.

## Testes

Para rodar, na pasta `testes`:

1. `npm install` (uma vez).
2. `npx playwright install chromium` (uma vez).
3. `npm test` roda todos.

Para rodar um teste só, use `node motor.test.js`, `node telas/telas.test.js` e assim por diante.

| Teste | O que confere |
|---|---|
| `motor.test.js` | As 62 situações do motor: stage, sombra, ilhota, saída, chegada e desfazer. |
| `chave.test.js` | Sem a chave, nada entra. "Trocar chave" desconecta os aparelhos antigos. A chave nunca aparece numa resposta. Só se grava por POST. |
| `dados.test.js` | Reenviar o mesmo bip (mesmo uid) não duplica. Também confere o estado ilegível, as colunas da planilha e a contagem de aparelhos conectados. |
| `concorrencia.test.js` | Vários coletores bipando ao mesmo tempo, em execuções separadas. Roda também sem a trava, para provar que o teste pega a perda de bips. |
| `etiqueta.test.js` | O site lê etiquetas e QR exatamente como o script. |
| `gaiolas.test.js` | Os 600 QR de gaiola: únicos e lidos igual no site e no script. Nenhum erro de um símbolo vira outra gaiola, e os SVG de `qr/` são lidos de volta. Também o fluxo pelo QR no motor: rota digitada, regra da sombra, QR da expedição, vaga, Desfazer e QR obrigatório. |
| `compat.test.js` | O coletor e a página de teste rodam no Chrome 55 (es-check, acorn e stylelint). As páginas não puxam nada de fora. O código não tem console.log, debugger, TODO nem "a implementar". |
| `telas/telas.test.js` | Um dia inteiro no navegador, com o Google simulado. Cobre os 4 passos, as quatro entradas do bip (leitor, câmera, foto e digitar), os bloqueios, Desfazer, Novo dia, CSV, sem internet, script fora do ar, chave inválida, troca de chave, dois coletores, o QR da gaiola (painel liga o QR obrigatório, tela vermelha, rota digitada, QR da expedição, corredor, vaga e tela verde) e a página de teste. Tira 29 prints em 3 tamanhos (em `testes/telas/prints`, que não vão para o GitHub) e falha com qualquer erro no console. |
