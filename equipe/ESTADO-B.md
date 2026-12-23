# Estado da Frente B

**Sessão 1 em andamento.** Começou em 23/12/2026, a partir do commit `d48d9cb` do `main`.

## Onde está

- Ramo: `frente-b`.
- No `main`: nada desta frente ainda.

## Módulos

| Módulo | Situação |
|---|---|
| B1 · Gestos e corpo | Em andamento |
| B2 · Diretor | Sessão 2 |
| B3 · Câmera e vistas | Espera a fundação da Frente A |
| B4 · Abertura | Sessão 2 |
| B5 · Stage | A cena de demonstração vem nesta sessão |
| B6 · Saída | A cena de demonstração vem nesta sessão |
| B7 · Passeio, recebimento para e chegada | Sessão 3 |
| B8 · A parte de cima | Sessão 3 |
| B9 · Testes e guia do galpão | Sessão 3 |

## Preciso do A

- A **fundação** no `main`, para começar a câmera (B3). Até lá, sigo com os gestos, a saída e o stage.

## Achei no trabalho do A

Nada por enquanto.

## Testes

- No ponto de partida: 670 verificações, todas certas.
- Em máquina de dois núcleos, `npm test` pode acusar falha de tempo nos testes de tela, porque roda dois juntos. Um por vez (`node telas/fluxo.test.js`, `node telas/telas.test.js` e `node telas/imprevistos.test.js`), todos passam.
