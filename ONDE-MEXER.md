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

No endereço principal do site, celular e coletor vão direto para o coletor, levando a chave se ela vier no link. Computador e tablet ficam no painel. Quem decide é `js/aparelho.js`. Para abrir o painel num celular, ponha `?painel` no fim do endereço.

## O resto do projeto

| Pasta ou arquivo | O que é |
|---|---|
| `servidor/Codigo.gs` | O script da planilha (sem tela). Tem a chave, as regras do stage, da saída e da chegada, a gravação com trava e as abas. É ele que decide. |
| `js/dados.js` | Os 41 stage zones (QR das placas), cópia exata da lista do script, e os corredores das vagas da expedição. Também as vagas da rota no dia (`vagasDaRota`), a vaga para onde a próxima gaiola dela vai sozinha (`vagaCerta`), a vaga sugerida (`vagaSugerida`) e o aviso de vaga que parece engano (`avisoVaga`), usados igual pelo painel e pelo coletor. |
| `js/previsao.js` | O que o script vai responder a um bip: a mesma regra e os mesmos textos dele. É por isso que o painel e o coletor mostram o resultado na hora. Quem decide continua sendo o script. **Mudou uma regra ou um texto no script, mude aqui também**: o teste `previsao.test.js` compara os dois em mais de mil bips sorteados. |
| `js/etiqueta.js` | A leitura da etiqueta e dos QR da gaiola e da expedição. É cópia exata de `lerEtiqueta()`, `gaiolaDe()` e `expedicaoDe()` do script. |
| `qr/` | Os QR para imprimir e a lista. Quem gera é `qr/gerar.js`, a partir do próprio script: não edite à mão. Tem `gaiolas.pdf` (2 QR por folha A4, 300 folhas, para cortar no meio), `expedicao.pdf` (o QR da expedição), `gaiolas.csv` (a lista, para o Excel) e um SVG por QR (para outro layout, como adesivo). |
| `planta/` | A planta 3D em qualidade cheia (`base.webp`, `gaiolas.webp`) e a geometria (`geo.js`). Foi gerada da planta aprovada: não edite à mão. |
| `lib/` | `jsQR.js` lê QR pela câmera e pela foto. `qrcode.js` desenha o QR do "Conectar coletor". As licenças estão junto. |
| `fontes/` | Barlow e Barlow Condensed, servidas pelo próprio site (licença OFL). |
| `galpao/` | O Galpão 4D: a maquete em 3D. É o mapa do painel, e mostra o dia de verdade (a conversa entre os dois fica em `js/painel/mapa4d.js` e `galpao/js/ponte.js`). Sozinha, no endereço `galpao/`, tem dados de exemplo. Se ela não abre ou trava, a planta de antes entra sozinha; para abrir direto com a planta, `?mapa=2d` no fim do endereço. Qual dos dois é o padrão: `MAPA_PADRAO`, em `js/painel/mapa4d.js`. O coletor não usa nada dela. O guia e o escopo ficam em `galpao/LEIA-ME.md`; as fotos, em `testes/foto-galpao.js`. |
| `equipe/` | A divisão do trabalho do Galpão 4D em duas frentes: o protocolo, o plano e o estado de cada uma. De quem é cada arquivo está em `equipe/PROTOCOLO.md`. |
| `testes/` | Os testes (veja no fim). |
| `testes/versao.js` | Põe a versão do conteúdo no endereço de cada arquivo das páginas (`painel.css?v=…`). Assim, logo depois de publicar, o navegador nunca mistura arquivo novo com velho. **Depois de mudar qualquer arquivo do site, rode `node testes/versao.js`** (o teste `versao.test.js` avisa se esqueceu). |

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
- **Chegada:** QR da gaiola → tela verde. Só a primeira gaiola da rota no dia pergunta o corredor (1–15, 16–44, 45–54, 55–64) e a vaga; as próximas vão sozinhas para a mesma vaga. A gaiola fica como expedida, com a vaga, e sai da planta e da Expedição.
- **Nos três passos,** o resultado aparece na hora e o próximo bip não espera a planilha.

### Tela vermelha

No primeiro bip só vale o QR da gaiola. Se vier outra coisa, a tela fica vermelha e nada é gravado:

- **Stage zone** (qualquer um, até os que não são do volumoso, como SR1-3-1-26): "Você bipou um Stage Zone".
- **Qualquer outro QR**, como a placa da rota do cliente: "Bipe o QR da gaiola".
- **Gaiola já em uso, ou sem rota no dia:** o aviso diz qual é o caso.

O script confere de novo. Um stage zone nunca vira rota (nada de rota "SR1").

### Na planilha

As abas Gaiolas e Eventos ganham as colunas **QR da gaiola** e **Vaga** no fim. Uma planilha que já existia ganha essas colunas sozinha, sem mexer nas outras.

## Quero mudar…

| O quê | Onde |
|---|---|
| Textos das regras: bloqueios, "→ Rua 3 · Lado B", "a caminho da vaga", "chegou · 1 de 2", "Desfeito" | `servidor/Codigo.gs`: `motorStage`, `motorSaida`, `motorChegada`, `motorDesfazer`, e os mesmos textos em `js/previsao.js`. Depois, publique uma nova versão (veja COMO-ATIVAR). |
| Coletor sem espera: a fila que manda os bips para a planilha, um por vez, na ordem | `js/coletor/fila.js`. `prever()` diz o resultado na hora; `filaEnviar()` manda; `respondeu()` confirma ou corrige. A ordem das coisas: a gaiola aparece como ficou (`gaiolasAgora()`) antes de a planilha gravar |
| Aviso que chega depois ("Não entrou na planilha", ou a pergunta da rua com a próxima gaiola já em andamento) | `recusar()` e `avisarTarde()` em `js/coletor/fila.js`; a janela é `#tarde` em `coletor/index.html` |
| Quanto tempo o resultado fica na tela do coletor (o próximo bip nunca espera) | `TTL` em `js/coletor/fluxo.js` |
| A vaga que o sistema aprende com a primeira gaiola da rota | `vagaCerta()` em `js/dados.js` (quando vai sozinha) e `decidirVaga()` em `js/coletor/gaiola.js` (tela verde, opções ou corredor). "Outra vaga": `trocarVaga()` |
| Avisos de rede: sem conexão, chave inválida, script fora do ar, falta o endereço | `js/api.js`, no bloco `MSG` |
| Bip ilegível ("Não li a etiqueta. Bipe de novo.") e os outros avisos do coletor | `js/coletor/fluxo.js` |
| Cores | `:root` no topo de `css/coletor.css` e `css/painel.css`: `--bg` é o fundo do coletor (#121641), `--yel` o amarelo, `--navy` o azul, `--ok` o verde e `--err` o vermelho. No painel, a cor de letra muda com o tema claro ou escuro: use `--certa` (verde), `--avisa` (âmbar), `--nega` (vermelho), `--fora` (laranja) e `--dela` (azul), e nunca a cor fixa. O teste `tablet.test.js letras` mede cada texto nos dois temas. |
| Regras do stage (fileira, ilhota, sombra) | `servidor/Codigo.gs`, em `motorStage`, `FILL_R` e `FILL_I`. É o motor aprovado: combine antes de mudar. O teste `motor.test.js` confere 62 situações. |
| Como a etiqueta da gaiola é lida | `lerEtiqueta()` em `servidor/Codigo.gs`. Copie igual para `js/etiqueta.js`. O teste `etiqueta.test.js` compara os dois com dezenas de etiquetas. |
| Stage zones (QR das placas) | `servidor/Codigo.gs` e `js/dados.js`. Não altere ids nem nomes. Os testes `dados.test.js` e `etiqueta.test.js` comparam as duas listas. |
| Consulta do painel (2 s) | `INTERVALO` em `js/painel/aovivo.js` |
| Consulta do coletor (3 s em Saída e Chegada, 5 s no Stage) | `agendar()` em `js/coletor/rede.js` |
| Tempo máximo de espera (10 s, depois vai para a fila) | `TEMPO` em `js/api.js` |
| Prazo do Desfazer (10 min) | `motorDesfazer` em `servidor/Codigo.gs` e o botão em `js/coletor/ajustes.js` |
| Endereço do site (a troca do nome está em COMO-ATIVAR, **Trocar o endereço do site**) | `SITE` no topo de `servidor/Codigo.gs` (o link escrito na aba Painel), `README.md` e `COMO-ATIVAR.md`. As páginas não têm o endereço escrito: usam o que estiver no navegador. |
| Áreas em construção (XPT, Big, Tintas e pneus) | `js/painel/acoes.js` (fim do arquivo) e a janela `#cons` em `index.html` |
| Quantas gaiolas têm QR (600) | `GAIOLAS` em `servidor/Codigo.gs` e em `js/etiqueta.js`. Depois rode `node qr/gerar.js`. Os 600 códigos de hoje não mudam; os novos entram depois deles. |
| Corredores das vagas e total de vagas | `CORREDORES` em `js/dados.js` e `VAGAS` em `servidor/Codigo.gs`. O teste `gaiolas.test.js` confere que batem. |
| Textos da tela vermelha, da rota digitada, do corredor e da vaga | `js/coletor/gaiola.js`. A tela verde e os outros resultados ficam em `viewOk()` de `js/coletor/fluxo.js`. Os textos de gaiola em uso e gaiola sem rota ficam em `gaiolaOcupada()` e `gaiolaFora()`, em `servidor/Codigo.gs`, e em `gaiolaErrada()` de `js/previsao.js`. |
| Layout do PDF de impressão (tamanho do QR, letra, 2 por folha) | `etiqueta()` e `pdf()` em `qr/gerar.js`. Depois rode `node qr/gerar.js`. |
| Painel sem espera: stage, saída e chegada aparecem na hora | `gravar()` em `js/painel/acoes.js` mostra na hora e o script confirma por trás. O lugar do stage é previsto por `preverStage()`, em `js/previsao.js`; o script sempre corrige o lugar. |
| "Ordenar por" da Expedição: rota (A → Z), saída mais recente ou mais antiga, vaga de destino, falta menos para completar, ou só uma letra | `ORDENS`, `ordenar()` e `drawExped()` em `js/painel/expedicao.js` (a letra escolhida fica em `expOrd`, como `L:VC`) |
| Ver tudo: a vaga da rota, quantas estão nela, a caminho dela e quantas faltam | `etiquetas()` e `falta()` em `js/painel/vertudo.js`; "da vaga 20" e "para a vaga 20" em `daVaga()` e `paraVaga()` de `js/painel/estado.js` |
| Chegou pelo painel: corredor, quadradinhos das vagas e Confirmar | `abrirChegada()`, `drawChegada()` e `confirmarChegada()` em `js/painel/vagas.js`; a gravação é `chegadaAoVivo()` em `js/painel/acoes.js` |
| Vagas ao vivo (as 64 vagas por corredor) | `drawVagas()` em `js/painel/vagas.js` |
| O cartão da vaga com gaiola faltando, que leva ao mapa e mostra onde ela está | `drawVagas()`, `ondeEstao()` e `verAsQueFaltam()` em `js/painel/vagas.js`; a volta para a janela, em `back()`, de `js/painel/navegacao.js`; no mapa ela só pisca, sem texto em cima (`luzDe()`, em `galpao/js/rotulos.js`) |
| Planilha do Excel (Resumo, Gaiolas, Rotas e Vagas) | `retrato()` em `js/painel/planilha.js` (o que vai em cada aba); `livro()` monta o arquivo |
| "Faltam N gaiolas" piscando (Expedição e vaga de destino) e o ritmo da piscada | `progressoDe()`, `piscar()` e `RITMO` em `js/painel/estado.js`; as cores em `.pisca` e `@keyframes pisca` de `css/painel.css` |
| Gaiola fora do lugar (contorno laranja no mapa, no painel da rua e da rota) | `foraDoLugar()` em `js/painel/estado.js`: fora do lugar é a gaiola stageada numa rua quando a mesma rota, ou a mesma letra, já estava em outra |
| "Ver rotas no mapa" / "Esconder rotas" (as letras de cada rua no início, a rota de cada gaiola num lado, numa rua ou no XPT) e "Ver no mapa" (só o que falta expedir, piscando) | `js/painel/rotulos.js`; no mapa 4D quem escreve é `galpao/js/rotulos.js`; a aparência na planta, em `#rot` de `css/painel.css` |
| O botão das vistas do mapa 4D (visão geral, planta de cima e passeio) e o "Sair" que fica no canto quando as barras somem | `js/painel/vistas.js`; a aparência, em `#zVer`, `.vst` e `#sair4d` de `css/painel.css`; a câmera, em `galpao/js/app.js` |
| Ficha da rua, à direita: a placa, os quadradinhos (com gaiola, já expedida, livre), a sombra e a luz do bip | `renderPanel()`, `tileHTML()` e `acenderMudancas()` em `js/painel/lateral.js`. O ⋯ (stagear, fora de uso, diagnóstico): `maisHTML()` |
| As letras de cada rua, na lista do lado (a célula dividida ao lado dos quadradinhos) | `letrasHTML()` em `js/painel/lateral.js`; quem diz que letras estão na rua é `letrasDa()`, em `js/painel/rotulos.js`, a mesma conta do mapa. O tamanho e as cores: `.lts` em `css/painel.css`, só na tela de computador |
| Qual mapa o painel abre: o 4D (padrão) ou a planta de antes (reserva) | `MAPA_PADRAO` em `js/painel/mapa4d.js`; no endereço, `?mapa=4d` ou `?mapa=2d`. No mesmo arquivo: quando ele desiste e mostra a planta (`cair()`), de quanto em quanto tenta de novo (`VOLTAS` e `TENTATIVAS`) e o aparelho que não deu conta duas vezes no mesmo dia (`PESADO`). O arquivo do galpão que não chegou: `galpao/js/falta.js` |
| Abrir um lado ou o XPT só com o teclado, no início do mapa 4D | Os botões `#tec` em `index.html`, que só aparecem quando o Tab chega neles; `peloTeclado()` em `js/painel/vistas.js` |
| O stage feito no próprio painel acende no mapa 4D na hora, antes de a planilha responder | `entrou()` em `js/painel/mapa4d.js`, em `galpao/js/ponte.js` e em `galpao/js/dia.js` (`acender()`); quem chama é `mostrarStage()`, em `js/painel/acoes.js` |
| A saída dada no próprio painel se anima no mapa 4D na hora, e a câmera fica com a gaiola até ela ir embora da rua | `darSaida()`, `comSaida()` e `acabouSaida()` em `js/painel/mapa4d.js`, `darSaida()` em `galpao/js/dia.js` e `acompanhar()` em `galpao/js/diretor.js`; quem chama é `saidaAoVivo()`, em `js/painel/acoes.js` |
| A sombra com mais gaiolas do que a planta desenha: qual delas aparece no mapa 4D | `representar()` em `galpao/js/dia.js`: primeiro a da rota aberta, depois a que acabou de chegar |
| A luz em volta das gaiolas no mapa 4D: qual acende, qual pisca, qual tem o contorno grosso | `luzDe()` em `galpao/js/rotulos.js`. Em expedição só piscam as da sombra (regra do dono); quando a rua está em expedição: `emExpedicao()`, em `js/painel/lateral.js` |
| A nitidez do mapa 4D | `galpao/js/fluidez.js`: `PARADAS` (a câmera parada: imagem inteira, e quanto ela pode ceder num aparelho simples) e `PISO` (a câmera andando) |
| Quanto o Lado A e o Lado B se aproximam no mapa 4D | `deLado()` em `galpao/js/camera.js` |
| Rua fora de uso (o sombreado e a chave no ⋯ da ficha da rua) | `js/painel/foradeuso.js`. Fica guardado no computador em que a chave foi ligada |
| Limite de aparelhos conectados ao mesmo tempo (hoje 10) | `MAX_APARELHOS` em `servidor/Codigo.gs` (quem recusa o 11º: `marcar`) e em `js/painel/aovivo.js` (o que o painel mostra) |
| Lista "Coletores conectados" (nome, ID, o que faz, situação, Renomear, Desconectar) | `desenharAparelhos()` em `js/painel/conectar.js`; os textos de cada atividade em `ATIVIDADE` e de cada situação em `SITUACAO_AP`. No script: `marcar`, `listaAparelhos`, `presenca` e `aparelhoPeloPainel` |
| Quando o aparelho conta como online, sem sinal ou some da lista | `ONLINE_MS` (90 s), `SUMIR_MS` (30 min) e, para os computadores do selo, `PC_MS` (150 s), em `servidor/Codigo.gs` |
| "Começar novo dia" zerando o painel e os coletores | No painel (em todos os computadores): `recomecarDia()` em `js/painel/aovivo.js`. No coletor: `conferirDia()` em `js/coletor/rede.js` (apaga o que é de antes da hora em que o dia começou). No script: `N.ini` em `novoDia`, `foraDoDia` (bip guardado de antes fica fora) e `zerarAparelhos`. **Campo, filtro ou memória nova? Ponha também nessas duas funções** |
| Selo "Ao vivo · N computadores conectados" | `setLive()` em `js/painel/aovivo.js` |
| Saída no coletor: "VG6 expedida!" e o pé do cartão "Faltam N gaiolas da VG na Rua 2 · Lado B" | A tela em `viewOk()` de `js/coletor/fluxo.js`; o pé do cartão em `drawFaltam()` de `js/coletor/lista.js` (a última saída fica em `SAIDA`); a conta e o texto em `faltamNaRua()` e `faltamTexto()` de `js/dados.js`. No painel: `faltamDe()` em `js/painel/conectar.js`; no script, a última saída de cada aparelho é guardada em `contarBip` |
| Desconectar no coletor e a tela "Desconectado" | `perguntarDesconectar()` e `desconectado()` em `js/coletor/ajustes.js`; a tela é `#fim` em `coletor/index.html` |
| Aviso de "saiu da tela" ou "fechou" (sai mesmo com a página fechando) | `API.avisar()` em `js/api.js` |
| Tela de alerta do stage (rota ou letra em outra rua, sombra com a rua ainda com vaga) | Painel: `abrirAlerta()` e `ALERTA` em `js/painel/acoes.js`. Coletor: `viewAsk()` e `ALERTA` em `js/coletor/fluxo.js`. Os textos vêm de `motorStage` (`servidor/Codigo.gs`) |
| Abertura do mapa: a planta surge um pouco maior e assenta, as gaiolas caem rua por rua e as placas Lado B, Lado A, XPT B e XPT A entram uma a uma | `abrirMapa()` em `js/painel/navegacao.js` (o quanto a planta começa maior: `1.22`); a velocidade em `.stage.abre` e `.stage.intro` de `css/painel.css`; o atraso de cada placa em `zpDl`, dentro de `renderMap()` (`js/painel/mapa.js`). Só opacidade e posição animam, sem desfoque, para não engasgar em computador fraco. |
| Abertura do mapa 4D: o voo do drone, do Flow até a visão geral | `galpao/cenas/abertura.js`: as paradas em `VOO` (segundo, para onde olha, distância, inclinação, giro e lente). Quem decide se há voo: `abrir()` em `js/painel/mapa4d.js` e `voa` em `galpao/js/app.js`. As barras que esperam: `.m4d-abre` em `css/painel.css`; quanto antes do fim elas entram: `BARRAS`, em `abertura.js`; a ordem, do topo ao rodapé: os atrasos de `.m4d.ready`, logo abaixo. Para ver em volta: `galpao/?cena=abertura` |
| O peso do mapa 4D para o computador: o que vai para a placa de vídeo em cada quadro | As gaiolas: `JOGOS` em `galpao/js/gaiolas.js` (de que distância em diante cada uma fica mais simples; a que está fora da tela não vai). O resto: `V3.lote` e `V3.obra` em `galpao/js/nucleo.js`. O que sobe antes de o mapa aparecer: `V3.fluidez.subir()`, em `galpao/js/fluidez.js`; a peça que só aparece no meio de uma cena entra nela com `V3.prever(f)`. Para medir: `node telas/peso.js abertura` ou `passeio`, na pasta `testes` |
| Números das placas do início (sobem na entrada e rolam até o valor novo a cada bip) | `contarPlacas()` em `js/painel/mapa.js` |
| Piscar amarelo em volta das placas do início | `.zp .pw>i` e `@keyframes halo` em `css/painel.css` (uma piscada a cada 3,2 s). A consulta ao vivo não refaz as placas, só troca os números: a animação nunca é cortada. |
| Feixe de luz amarela (XPT, Lado A e B, ruas) | `feixe()` e `FEIXE` (duração, inclinação e curva) em `js/painel/gaiolas.js`; quando ele passa: `passarFeixe()` (lado e rua) e `camera()` (XPT) em `js/painel/navegacao.js`; a aparência em `.feixe` de `css/painel.css`. Cada gaiola acende no instante em que o feixe passa por ela. No mapa 4D: `pedirFeixe()`, `passar()` e `acabouDeAbrir()` em `galpao/js/rotulos.js`. |
| O arco da gaiola que não coube na rua e foi para a sombra, o caminho da rua até a sombra no "Ver sombra", o número de cada gaiola da rota aberta ("1 de 3") e o "+N" da sombra com mais gaiolas do que o desenho | Na planta: `flyArc()` em `js/painel/gaiolas.js`; o caminho, os números e o "+N" em `renderMap()`, de `js/painel/mapa.js`. No mapa 4D: `arco()`, `olhar()`, `escrito()` e `extras` em `galpao/js/rotulos.js`, com os lugares que vêm de `galpao/js/dia.js` (`doLugar()` e `ateASombra()`). O arco e o caminho têm folha própria, só do tamanho deles (`caber()` e `riscar()`), que anda a cada vez que a tela se renova (`V3.entreQuadros`, em `galpao/js/nucleo.js`) |
| Vagas de sombra que faltam na planta (Lado A, ruas 1 e 2, onde encosta a parede da doca) | começo de `js/painel/base.js`: completa com a coluna de uma rua cheia do mesmo lado |

## Próximas fases (ainda não feitas)

### Tela "Etiquetas" no painel

O PDF para imprimir já existe: `qr/gaiolas.pdf`. Se um dia quiser imprimir só algumas etiquetas direto do painel (para repor uma rasgada, por exemplo):

1. Crie o arquivo `js/painel/etiquetas.js`.
2. Carregue esse arquivo em `index.html`, depois de `vertudo.js`.
3. Crie uma folha como a `#tudo` ("Ver tudo") e um botão na barra de cima, ao lado de "Ver tudo".
4. Para desenhar o QR, use `qrSVG()` de `js/painel/conectar.js`, que usa `lib/qrcode.js`.

### Ronda

Ainda não está decidida.

### Vagas e docas (informação da operação)

- **Vagas da expedição:** vão de 1 a 64, em quatro corredores: 1 a 15, 16 a 44, 45 a 54 e 55 a 64. O gestor que está na vaga da rota informa ao sistema que a gaiola chegou, para ninguém ter de procurar a gaiola fisicamente.
- **Docas:** são chamadas da doca 2 até a doca 5. Em cada chamada, é informado se a rota é do lado esquerdo ou do lado direito da doca.
- **Hoje:** a chegada guarda a vaga, pelo coletor (QR da gaiola) e pelo painel (Chegou na Expedição ou nas Vagas). A doca e o lado ainda não são registrados.
- **Para guardar a doca no futuro:** é preciso decidir como ela é informada. A mudança entraria em `marcarChegada` (`servidor/Codigo.gs`) e na chegada de `js/coletor/gaiola.js`.

## Testes

Para rodar, na pasta `testes`:

1. `npm install` (uma vez).
2. `npx playwright install chromium` (uma vez).
3. `npm test` roda todos (uns 20 minutos: os do 3D vão um por vez, no fim).

Para rodar um teste só, use `node motor.test.js`, `node telas/fluxo.test.js` e assim por diante. O `telas/telas.test.js` tem quatro partes: `node telas/telas.test.js expedicao` roda só uma (`dia`, `expedicao`, `aparelhos` ou `teste`). Os testes do 3D que têm partes dizem quais são no começo do arquivo.

| Teste | O que confere |
|---|---|
| `motor.test.js` | As 67 situações do motor: stage, sombra, ilhota, saída, chegada com a vaga e desfazer (que nunca põe uma gaiola em cima de outra). |
| `previsao.test.js` | A previsão do site (`js/previsao.js`) é igual à resposta do script, no lugar, na regra e no texto, em mais de mil bips sorteados (stage, saída, chegada e desfazer). Também quando a chegada escolhe a vaga sozinha e quando pergunta. |
| `chave.test.js` | Sem a chave, nada entra. "Trocar chave" desconecta os aparelhos antigos. A chave nunca aparece numa resposta. Só se grava por POST. |
| `dados.test.js` | Reenviar o mesmo bip (mesmo uid) não duplica. Novo dia: a hora de início, bip guardado de antes fica fora, aparelhos zerados. Também confere o estado ilegível, as colunas da planilha, a lista de aparelhos conectados (nome, ID, coletor ou celular, o que faz, último bip), o limite de 10, fora da tela e de volta, renomear (vale o nome mais recente), desconectar pelo painel, fechar, os computadores e a aba Aparelhos. |
| `concorrencia.test.js` | Vários coletores bipando ao mesmo tempo, em execuções separadas. Roda também sem a trava, para provar que o teste pega a perda de bips. |
| `etiqueta.test.js` | O site lê etiquetas e QR exatamente como o script. |
| `gaiolas.test.js` | Os 600 QR de gaiola: únicos e lidos igual no site e no script. Nenhum erro de um símbolo vira outra gaiola. Os SVG e as 600 etiquetas do PDF são desenhados em pixels e lidos de volta. Também o fluxo pelo QR no motor: rota digitada, regra da sombra, stage zone que não vira rota, QR da expedição, vaga e Desfazer. |
| `versao.test.js` | Toda página, a do Galpão 4D também, pede cada arquivo com a versão do conteúdo dele: nenhuma citação ficou para trás. |
| `telas/dia.test.js` | O dia da planilha dentro do Galpão 4D: cada gaiola no lugar da planta, cada bip uma vez, desfazer, novo dia. |
| `telas/ponte.test.js` | O painel com o mapa 4D, que é o padrão: abre, mostra o dia, recebe os toques, e a planta entra sozinha quando ele falha. Um arquivo que não chega, a rede muito lenta, o aparelho que não dá conta, e `?mapa=2d`. |
| `telas/ficha.test.js` | A ficha da direita: a placa, os quadradinhos (tem gaiola, já expedida, livre) e a sombra; o quadradinho que acende no bip; o ⋯; e tudo cabendo em cinco tamanhos de tela. E, na lista do lado, as letras de cada rua, de uma a oito. |
| `telas/caminho.test.js` | O caminho dentro do painel: tocar numa gaiola abre a certa (na rua ou na sombra), o Voltar devolve ao lugar de antes, e o lugar que deixa de existir (última gaiola saiu, stage desfeito) leva o mapa junto; o que está escondido não recebe toque nem teclado; e a tela estreita. |
| `telas/vistas.test.js` | As vistas do mapa 4D: o botão, com as três vistas; a planta de cima e o passeio; as barras que somem e voltam; a câmera de volta ao ponto exato; o bip que não acorda o modo standby; e o primeiro movimento (mouse, roda ou dedo), que só acorda. |
| `telas/diretor.test.js` | Quando um bip vira animação no mapa 4D: só na rua que está aberta, na hora do bip, uma pessoa só; o sorteio nas outras ruas; muita coisa junta; desfazer e novo dia no meio. |
| `telas/entorno.test.js` | O que acontece em volta das ruas, sem bip nenhum: veículos, goleiro, reprocesso, áreas, o recebimento e a Área PS. Mede, com as peças de verdade, que ninguém atravessa nada, que nada some de perto, que tudo volta ao lugar quando é interrompido e que, em três horas seguidas, nenhuma cena para. |
| `ritmo.test.js` | O ritmo do 4D: quantas imagens por segundo em cada situação, quando a imagem fica mais simples e quando a planta de reserva entra. E o passeio: a primeira volta aprende quanto a placa aguenta em cada pedaço, e as outras já chegam ajustadas. E um detalhe se mexendo, com a câmera parada, não mexe na nitidez da imagem inteira. |
| `telas/peso.test.js` | O peso do mapa 4D na abertura e no passeio: quantos triângulos por quadro, quantos fora da tela, o pico, e nada subindo para a placa no meio do voo. E o contrário: toda gaiola e todo volume que está na tela é mesmo desenhado, sem trocar de forma nem de tom. |
| `telas/abertura.test.js` | O voo que abre o mapa 4D: cinco segundos, sem tranco, sem atravessar nada, terminando na visão geral; as barras, que entram do topo ao rodapé; um bip no meio; pular com um toque, uma tecla ou a roda; e quando não há voo. |
| `telas/painel4d.test.js` | O painel inteiro com o mapa 4D: cada botão, linha de lista, busca e endereço leva o galpão para o lugar certo, com tudo cabendo na parte livre da tela; stagear, dar saída e desfazer pelo painel; o novo dia; e quatro tamanhos de tela, com a ficha aberta e fechada. |
| `telas/dia-inteiro.test.js` | Um dia de operação, do mapa vazio ao novo dia, com os mesmos passos na planta e no 4D, no computador e no celular: a cada passo, a conta do painel é a da planilha, cada gaiola está desenhada no lugar dela, a câmera foi para o que abriu e nada ficou tapado nem cortado. Os dois dias têm de dar igual. Também dois computadores na mesma planilha, um em cada mapa. |
| `telas/turno.test.js` | Um turno inteiro em poucos minutos: milhares de bips com todas as telas abrindo e fechando, a planilha fora do ar, a aba escondida por horas, a placa de vídeo que solta, o galpão que cai e volta, o modo standby por meia hora. No fim, cada gaiola no lugar dela e a mesma memória do começo. |
| `telas/luzes.test.js` | O que o mapa mostra para explicar o que acabou de acontecer, com os mesmos toques na planta e no 4D: o feixe passa uma vez só, e só no que abriu; o arco da gaiola que foi para a sombra; o caminho do "Ver sombra", que não cobre nenhum número; os números da rota aberta e o "+N". Nada disso no passeio nem para quem pede menos movimento. O arco começa em até um décimo de segundo, não faz os rótulos se refazerem e não espera a planilha responder. |
| `telas/rotulos.test.js` | As rotas em cima do mapa, na planta e no 4D: abre limpo, mostra e esconde, só o que falta expedir, nenhum rótulo cobre outro em nenhuma tela, e a rua fora de uso. |
| `telas/galpao.test.js` | O Galpão 4D: abre no computador e no celular sem erro, os botões levam às vistas, as cenas estão registradas e, no modo do painel (`?painel`), vem sem botões e sem turno de exemplo. A parte `sair` mexe o mouse em vinte instantes sorteados do modo standby: nada falta na tela, e a câmera volta ao ponto exato. Roda sozinho, no fim: o 3D é feito por software. |
| `compat.test.js` | O coletor e a página de teste rodam no Chrome 55 (es-check, acorn e stylelint). As páginas não puxam nada de fora. Dois scripts da mesma página não usam o mesmo nome no topo (isso trava a página inteira). O código não tem console.log, debugger, TODO nem "a implementar". |
| `telas/telas.test.js` | Um dia inteiro no navegador, com o Google simulado, em quatro partes que rodam ao mesmo tempo.<br>**dia:** a abertura do mapa, o stage pelo QR da gaiola com a rota digitada, a saída pelo QR da expedição (com o "faltam" no pé do cartão), a chegada com corredor, vaga e tela verde, as mesmas ações pelo painel, a tela de alerta, a gaiola fora do lugar em laranja, os coletores conectados, a planilha do Excel (aberta e conferida) e o novo dia.<br>**expedicao:** a rua cheia, o feixe de luz, o Ordenar por e "só a letra", o Chegou com a vaga (sugerida, aviso de engano, digitada), as Vagas ao vivo, o Ver tudo com a vaga e a sombra do Lado A.<br>**aparelhos:** as quatro entradas do bip (leitor, câmera, foto e digitar), a tela vermelha, os bloqueios, Desfazer, sem internet, resposta perdida, script fora do ar, dois coletores, desconectar, chave inválida e troca de chave.<br>**teste:** o site sem o endereço do script e a página de teste.<br>**Prints:** tira 36 em 3 tamanhos (ficam em `testes/telas/prints`, que não vão para o GitHub).<br>**Confere pelos pixels** que a gaiola aparece de verdade no mapa (não basta estar na página).<br>**Falha** com qualquer erro no console. |
| `telas/fluxo.test.js` | O ritmo dos bips, com a planilha lenta de propósito (900 ms por resposta). O resultado tem de aparecer em até 150 ms no Stage, na Saída e na Chegada, com cada gaiola gravada uma vez só. Também a vaga que o sistema aprende (no mesmo coletor, em outro e sem internet), "Outra vaga", Desfazer antes e depois de gravar, a recusa e a pergunta que chegam depois, a câmera lendo a próxima gaiola com o resultado na tela, e o novo dia limpando dois computadores e o coletor. |
| `telas/imprevistos.test.js` | O que tem de continuar certo quando algo sai do normal, em sete partes que rodam ao mesmo tempo.<br>**toques:** o toque duplo não aperta o botão que abre no mesmo lugar, o toque rápido vale na primeira vez, e o Enter do leitor nunca aperta um botão.<br>**camera:** Desfazer com a gaiola ainda na frente da câmera.<br>**semrede:** saída, chegada e "Outra vaga" da mesma gaiola sem internet; bipar de novo depois do "Não" e de uma recusa.<br>**recarga:** a página recarregada com a pergunta aberta e no meio da conferência.<br>**dia:** o novo dia com o relógio do aparelho errado, com bips na fila, com janelas abertas e com o painel ainda gravando.<br>**painel:** a lista e o menu ficam no mesmo ponto quando chega um bip, e o clique vale mesmo com um bip no meio dele.<br>**planta:** a rede falha bem na hora de baixar a planta e as figuras das gaiolas: o painel abre assim mesmo, e elas entram sozinhas quando a rede volta.<br>Uma parte só: `node telas/imprevistos.test.js dia`. |
