# Estado da Frente B

**Sessão 1 em andamento.** Começou em 23/12/2026, a partir do commit `d48d9cb` do `main`. Já trouxe a fundação da Frente A (`75ad4e9`).

## Onde está

- Ramo: `frente-b`.
- No `main`: nada desta frente ainda.

## O dono mudou o escopo em 23/12/2026, ao meio-dia

1. **Stage:** quem bipou aparece **parado em frente à rua**, com a prancheta numa mão e o coletor na outra. Uma pessoa só, que faz o gesto no lugar. Ninguém anda de gaiola em gaiola.
2. **Saída:** a mesma pessoa aparece em frente à rua da gaiola, na hora do bip. A gaiola continua saindo do lugar dela, empurrada por outra pessoa até a expedição, só com a rota.
3. **Chegada na vaga:** sem animação. Só se atualiza no sistema. A cena `chegada` saiu do projeto.
4. **Bancada e Flow:** aprovados como estão.
5. **Área BIG e Tintas e Pneus:** só um movimento simples, em volta sem fim, porque o sistema ainda não usa essas áreas. **É da Frente A** (A9).
6. **Capricho no lugar certo:** nas gaiolas do Lado A e do Lado B, animações muito bem elaboradas e muito bem arquitetadas. Nas áreas que ainda não são usadas, simples e bem-feitas. Em nenhuma área, nada mais complicado do que precisa. **Vale para as duas frentes.**

Já está escrito em `equipe/PLANO-B.md` (seção 3) e em `galpao/LEIA-ME.md` (parte 2).

## Módulos

| Módulo | Situação |
|---|---|
| B1 · Gestos e corpo | Pronto no ramo; faltam os testes no arquivo de teste |
| B2 · Diretor | Sessão 2. O turno de exemplo já usa o caminho novo da saída |
| B3 · Câmera e vistas | Começa nesta sessão |
| B4 · Abertura | Sessão 2 |
| B5 · Stage | Cena de demonstração pronta no ramo (`galpao/?cena=stage&de=B3`). Ao vivo, na sessão 2 |
| B6 · Saída | Caminho de qualquer gaiola e cena de demonstração prontos no ramo (`galpao/?cena=saida&de=B3r7`). Ao vivo, na sessão 2 |
| B7 · Passeio e recebimento para | Sessão 3 |
| B8 · A parte de cima | Sessão 3 |
| B9 · Testes e guia do galpão | Sessão 3 |

## Preciso do A

1. **Registrar no `PROTOCOLO.md`** as decisões de cima: na seção 2, e tirar `chegada` das seções 3 (B7) e 4.
2. **Área BIG e Tintas e Pneus (A9):** o recado do dono é o item 5 de cima.

## Achei no trabalho do A

Nada por enquanto. A fundação entrou no meu ramo sem conflito, e os contratos batem com o plano.

## Testes

- No ponto de partida: 670 verificações, todas certas.
- Saída: solta uma gaiola de cada lugar com o mapa cheio, com e sem ilhotas, e mede a folga da gaiola e de quem empurra em cada quadro.
