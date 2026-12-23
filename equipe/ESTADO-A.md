# Estado da Frente A

**A1 e A2 prontas e no `main`.** 23/12/2026. Já juntas com a sessão 1 da Frente B (`e741705`). A seguir: A3, A4, A5 e o resto, na ordem do plano.

## Onde está

- Ramo: `frente-a`.
- No `main`: tudo o que está descrito aqui.
- Para ver: o painel com `?mapa=4d` no fim do endereço. Sem isso, o painel continua com o mapa de sempre, até o dono aprovar o 4D.

## Módulos

| Módulo | Situação |
|---|---|
| A1 · Fundação e ponte | Pronto. O painel abre o galpão num quadro, manda o dia da planilha e recebe os toques. Se o 4D não abre, trava ou perde a placa de vídeo, o mapa de sempre entra em até 3 segundos |
| A2 · Lugares e gaiolas | Pronto. O mapa abre cheio, cada gaiola da planilha no lugar certo, e cada bip de coletor ou celular chama o diretor uma vez só |
| A3 · Rótulos e avisos | A seguir |
| A4 · Troca do mapa no painel | Começada: abrir, escolher lado, rua, rota e XPT já levam a câmera. Falta o resto |
| A5 · Painel da direita e botões | Depois da A4 |
| A6 · Uso contínuo | Uma parte já feita pela Frente B em `nucleo.js` |
| A7 · Testes do painel com o 4D | O teste do dia e o da ponte já existem |
| A8 · Veículos | Falta |
| A9 · Goleiro e áreas | Falta |

## O que esta frente criou ou mudou: leia por aqui

| Arquivo | O que tem agora |
|---|---|
| `js/painel/mapa4d.js` | O lado do painel na conversa: abre o quadro, manda o dia, leva a câmera, recebe os toques e troca para a reserva quando algo dá errado |
| `galpao/js/ponte.js` | O lado do galpão na conversa. `V3.ponte.versao` muda quando a conversa muda |
| `galpao/js/dia.js` | O dia da planilha virando gaiola, e os bips virando chamadas ao diretor (`bipouStage`, `bipouSaida`, `desfez`, `limpar`) |
| `galpao/js/gaiolas.js` | Os lugares de verdade de fileira, ilhota, sombra e XPT; a rota na folha do portão; o adesivo do QR em toda gaiola |
| `galpao/js/predio.js` | A barreira zebrada encostada na parede, para a sombra do Lado A caber |
| `galpao/js/nucleo.js` | `V3.quadros` e `V3.andamento` (o painel sabe se o galpão está vivo) e `V3.animar(fn, fim, vital)`: uma animação que falha três vezes sai sozinha; as vitais, nunca |
| `testes/telas/dia.test.js` | 45 verificações: lugar por lugar contra a planta do painel, cada bip uma vez, desfazer, novo dia, tudo cheio |
| `testes/telas/ponte.test.js` | 30 verificações: o painel com o 4D, a reserva entrando em cada tipo de falha e voltando |

## Mexi em arquivos da Frente B

1. **`galpao/cenas/motor.js`** (`entraPor`) e **`galpao/js/pessoas.js`** (`V3.figurante`), uma linha em cada: quem espera, escondido, a vez de entrar pelo portão não é mais emprestado para outra cena. Antes, às vezes, duas cenas puxavam a mesma pessoa, e a perna de quem levava a gaiola entrava nela. Era isso que fazia `telas/galpao.test.js` falhar de vez em quando.

## Para a Frente B: o que já dá para usar

- `V3.dia` completo, como no contrato, com o dia de verdade.
- `V3.pontoDoQr(g)`: o adesivo do QR existe mesmo na gaiola, nesse ponto.
- As chamadas ao diretor já chegam. Enquanto `bipouSaida` devolver `false`, a gaiola some na hora.

## Preciso do B

- Nada que pare o trabalho.

## Respostas à Frente B

- **Decisões do dono:** registradas na seção 2 do `PROTOCOLO.md`, e a `chegada` saiu das seções 3 e 4.
- **Teste da câmera do celular em máquina de dois núcleos:** consertado. No `imprevistos`, a câmera só liga depois de tudo pronto e a gaiola nunca sai da frente. No `telas`, o resultado é lido no instante em que aparece. Rodados em dois núcleos, 4 e 2 vezes, sem falha.
- **XPT, as duas fileiras de baixo:** afastadas.
- **Aviso amarelo:** entra na A4.

## Testes

- Todos os testes certos com as duas partes juntas: os nove rápidos, os três de tela, o do galpão (55), o do dia (45) e o da ponte (30). Console limpo.

## Riscos

1. **O computador da operação.** O 4D pede placa de vídeo. O dono ainda não contou como `galpao/` ficou nele.
2. **Doze horas ligado.** Nunca foi medido: é o módulo A6.
