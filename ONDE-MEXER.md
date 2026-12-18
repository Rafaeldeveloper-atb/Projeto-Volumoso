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
| `js/dados.js` | Os 41 stage zones (QR das placas). É cópia exata da lista do script. |
| `js/etiqueta.js` | A leitura da etiqueta da gaiola. É cópia exata de `lerEtiqueta()` do script. |
| `planta/` | A planta 3D em qualidade cheia (`base.webp`, `gaiolas.webp`) e a geometria (`geo.js`). Foi gerada da planta aprovada: não edite à mão. |
| `lib/` | `jsQR.js` lê QR pela câmera e pela foto. `qrcode.js` desenha o QR do "Conectar coletor". As licenças estão junto. |
| `fontes/` | Barlow e Barlow Condensed, servidas pelo próprio site (licença OFL). |
| `testes/` | Os testes (veja no fim). |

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

## Próximas fases (ainda não feitas)

### Etiquetas com QR nas gaiolas

A leitura já fica num lugar só: `lerEtiqueta()`. Ela guarda o texto cru da etiqueta e tira a rota quando dá. Para criar a tela "Etiquetas" no painel:

1. Crie o arquivo `js/painel/etiquetas.js`.
2. Carregue esse arquivo em `index.html`, depois de `vertudo.js`.
3. Crie uma folha como a `#tudo` ("Ver tudo") e um botão na barra de cima, ao lado de "Ver tudo".
4. Para desenhar o QR, use `qrSVG()` de `js/painel/conectar.js`, que usa `lib/qrcode.js`.

### Ronda

Ainda não está decidida.

### Vagas e docas (informação da operação)

- **Vagas da expedição:** vão de 1 a 64, em quatro corredores: 1 a 15, 16 a 44, 45 a 54 e 55 a 64. O gestor que está na vaga da rota informa ao sistema que a gaiola chegou, para ninguém ter de procurar a gaiola fisicamente.
- **Docas:** são chamadas da doca 2 até a doca 5. Em cada chamada, é informado se a rota é do lado esquerdo ou do lado direito da doca.
- **Hoje:** a etapa Chegada registra que a gaiola chegou na vaga da rota, mas não guarda o número da vaga nem a doca.
- **Para guardar a vaga ou a doca no futuro:** é preciso decidir como o gestor informa isso (QR na vaga, número digitado…). A mudança entraria em `motorChegada` (`servidor/Codigo.gs`) e na tela de Chegada (`js/coletor/fluxo.js`).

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
| `compat.test.js` | O coletor e a página de teste rodam no Chrome 55 (es-check, acorn e stylelint). As páginas não puxam nada de fora. O código não tem console.log, debugger, TODO nem "a implementar". |
| `telas/telas.test.js` | Um dia inteiro no navegador, com o Google simulado. Cobre os 4 passos, as quatro entradas do bip (leitor, câmera, foto e digitar), os bloqueios, Desfazer, Novo dia, CSV, sem internet, script fora do ar, chave inválida, troca de chave, dois coletores e a página de teste. Tira 20 prints em 3 tamanhos (em `testes/telas/prints`, que não vão para o GitHub) e falha com qualquer erro no console. |
