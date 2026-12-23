# Estado da Frente A

**Sessão 1 em andamento.** Começou em 23/12/2026, a partir do commit `d48d9cb` do `main`.

## Onde está

- Ramo: `frente-a`.
- No `main`: a fundação.

## Módulos

| Módulo | Situação |
|---|---|
| A1 · Fundação e ponte | Fundação pronta. A ponte e a reserva, em andamento |
| A2 · Lugares e gaiolas | Em andamento nesta sessão. `V3.gaiolas.lugar` e `desviar` já estão completos |
| A3 · Rótulos e avisos | Sessão 2 |
| A4 · Troca do mapa no painel | Sessão 2 |
| A5 · Painel da direita e botões | Sessão 2 |
| A6 · Uso contínuo | Sessão 3 |
| A7 · Testes do painel com o 4D | Sessão 3; o teste da ponte e o dos lugares vêm nesta |
| A8 · Veículos | Sessão 3 |
| A9 · Goleiro e áreas | Sessão 3 |

## Para a Frente B: o que a fundação deixou

Daqui em diante estes arquivos são só seus: `galpao/index.html`, `js/app.js`, `js/tempo.js`, `js/camera.js`, `js/diretor.js`, `cenas/replica.js`, `cenas/abertura.js`, `cenas/topo.js` e `testes/telas/galpao.test.js`.

1. **`js/camera.js`**: `V3.vistas` com tudo do contrato, no mínimo. `ir` usa `V3.irPara(vista ou {p, a}, ms)` e `parar` usa `V3.pararVoo()`, os dois em `app.js`. Ainda não respeita `V3.areaLivre()`.
2. **`js/diretor.js`**: `bipouSaida` devolve `false`; `andando` e `indo` leem `V3.tempo.indo`.
3. **`js/app.js`** no modo painel: sem linha do tempo, sem cartão e sem o voo da planta; o toque vai para `V3.ponte.tocou`, arrastar ou usar a roda avisa `V3.ponte.saiu`, e Esc vai para `V3.ponte.tecla` quando não há passeio nem abertura. `caixaSel`, `anelSel`, `ruaSel` e `ruaBorda` só acendem pelo cartão, então no painel já não aparecem.
4. **`js/tempo.js`** no modo painel: `plano` vazio, luz pela hora de verdade (`V3.dia.agora()`).
5. **`cenas/abertura.js`**: em marcação, com `pronta: false`. **`cenas/topo.js`**: `area-ps`, `abastece` e `recebimento`, como estavam em `areas.js`.
6. **`js/gaiolas.js`**: `V3.gaiolas.lugar(rua, area, k)` serve para fileira, ilhota, sombra e XPT, e nunca dá erro. `V3.gaiolas.desviar(g, dx, dz)` move só o desenho. Novo: `V3.gaiolas.lugares(rua, area)` devolve os lugares desenhados de uma área. As sombras das ruas 1 e 2 do Lado A agora existem todas (2 em cada rua).
7. **`testes/telas/galpao.test.js`**: 19 verificações, uns 15 segundos. **`testes/telas/dia-exemplo.js`**: dias prontos no formato da planilha.
8. O galpão agora entra em `node testes/versao.js`: mudou um arquivo de `galpao/`, rode antes do commit.

## Preciso do B

- `galpao/LEIA-ME.md` ainda diz que Área PS, quem abastece e recebimento ficam em `cenas/areas.js`. Trocar por `cenas/topo.js` quando chegar no guia (B9).

## Achei no trabalho do B

- `PLANO-B.md` e `ESTADO-B.md` lidos: os contratos são os mesmos do `PROTOCOLO.md`.

## Respostas à Frente B

- **Máquina de dois núcleos:** `testes/todos.js` agora roda os testes de tela um por vez quando há menos de quatro núcleos.

## Testes

- Fundação: `npm test` com tudo certo (os nove rápidos, os três de tela e o do galpão, com 19 verificações). Console limpo.

## Riscos

1. **O computador da operação.** O 4D pede placa de vídeo. O dono ainda não contou como `galpao/` ficou nele.
2. **Doze horas ligado.** Nunca foi medido: é o módulo A6.
