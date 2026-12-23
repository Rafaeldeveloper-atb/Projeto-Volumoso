# Como ativar o Volumoso

Tudo grátis e sem instalar nada. O site fica no GitHub Pages, os dados ficam numa planilha Google e um script da planilha responde ao site (sem tela nenhuma). Faça uma vez só; leva uns 20 minutos.

## 1. Planilha e script

1. No Google Drive da conta da operação, crie uma planilha em branco com o nome **Volumoso**.
2. Na planilha, abra **Extensões → Apps Script**. Clique em "Projeto sem título" e dê o nome **Volumoso**. Apague o que estiver no editor, cole todo o arquivo `servidor/Codigo.gs` e salve (ícone de disquete).
3. Clique em **Implantar → Nova implantação**, na engrenagem escolha **App da Web** e preencha:
   - Executar como: **eu**
   - Quem pode acessar: **qualquer pessoa**
   
   Depois clique em **Implantar**.
4. O Google pede autorização. Clique em **Autorizar acesso**, escolha a conta e depois **Avançado → Acessar Volumoso (não seguro) → Permitir**. O aviso "não seguro" aparece porque o script é seu e não passou pela revisão do Google. O script só mexe nesta planilha.
5. Copie o **URL do app da Web**: é o endereço que termina em `/exec`.
6. Abra esse URL uma vez no navegador. Deve aparecer um texto que começa com `{"status":"ok","sistema":"Volumoso"`.
   - Nesse momento o script cria a chave e a planilha ganha a aba **Painel**, com o link do painel.
   - A chave fica em **Configurações do projeto → Propriedades do script → CHAVE**.
   - Ela nunca vai para o GitHub. Não mande esse link para ninguém de fora.

## 2. Site no GitHub Pages

7. No GitHub, abra **Settings → Pages** do repositório e escolha:
   - Source: **Deploy from a branch**
   - Branch: **main**
   - Pasta: **/ (root)**
   
   Clique em **Save**. Em 1 ou 2 minutos o site fica em `https://project-rafael-antonio.github.io/ProjetovolumososSSP025/`.
8. No ramo **main**, abra `js/config.js` e toque no lápis. Cole o URL `/exec` entre as aspas de `URL_SCRIPT: ''` e clique em **Commit changes**.

## 3. Testar a rede e os aparelhos

10. Em cada aparelho (coletor, celular e computador do painel), abra `https://project-rafael-antonio.github.io/ProjetovolumososSSP025/teste/`.
    - A página mostra: os endereços do Google, se a planilha responde, o navegador e um campo para bipar um QR.
    - **Verde: Pronto para usar.** Antes do passo 12, o aviso amarelo "Falta conectar este aparelho" é normal.
    - **Vermelho: "A rede bloqueia o Google".** Mostre à TI o quadro **Para a TI**. O botão **Copiar resultado** copia tudo para mandar por mensagem. Enquanto isso, use os dados móveis.
    - **"Falta ajustar o leitor".** O leitor não manda Enter: veja o passo 13.

## 4. Painel e coletores

11. **Painel.** No computador do painel, abra o link da aba **Painel** da planilha. A chave fica guardada nesse navegador e some da barra de endereço. Salve o site nos favoritos. No celular ou no coletor, esse mesmo link abre direto o coletor.
12. **Coletores e celulares.** No painel, clique em **Conectar coletor**.
    - **Coletor:** abra o Chrome, toque na barra de endereço e bipe o QR da tela.
    - **Celular:** aponte a câmera para o QR.
    
    Pronto: sem login e sem senha. No Chrome, use **⋮ → Adicionar à tela inicial** para fixar o atalho na tela inicial.
13. **O leitor precisa mandar Enter no fim de cada bipe.**
    - **Zebra (DataWedge):** abra DataWedge → perfil usado pelo Chrome (ou Profile0). Deixe assim:
      - Barcode input ligado, com QR Code ligado;
      - Keystroke output ligado, e em **Basic data formatting** marque **Send ENTER key**;
      - Intent output desligado.
    - **Honeywell:** abra Configurações → **Honeywell Settings → Scanning → Internal Scanner → Default profile → Data Processing Settings**. Em **Suffix**, digite `\n` (Enter). Deixe o Wedge ligado, no modo padrão.
    - Confira bipando no campo do leitor da página `teste/`. Deve aparecer "Enter chegou".

## 5. QR das gaiolas

Cada gaiola ganha um QR só dela.

14. Imprima `qr/gaiolas.pdf`: 300 folhas A4, com 2 QR por folha. Corte na linha do meio; cada etiqueta tem o código escrito grande (ex.: G-2Z76X). O arquivo também abre direto no site: `https://project-rafael-antonio.github.io/ProjetovolumososSSP025/qr/gaiolas.pdf`.
15. Imprima `qr/expedicao.pdf`, com o QR da expedição, e cole nos pontos de saída. Pode tirar quantas cópias quiser.
16. Cole um QR em cada gaiola.

Como fica o trabalho:

- **Sem espera entre um bip e outro:** o resultado aparece na hora e a próxima gaiola já pode ser bipada. O coletor manda tudo para a planilha por trás, na ordem (no alto aparece "salvando 2").
  - Se a planilha recusar um bip que já tinha aparecido (outro coletor usou a mesma gaiola, por exemplo), abre um aviso vermelho: "Não entrou na planilha", com o motivo.
- **Stage:** bipe o QR da gaiola, digite a rota (ex.: VC1) e bipe o QR da rua ou da sombra.
- **Saída:** bipe o QR da gaiola e depois o QR da expedição. A gaiola aparece "a caminho" na Expedição, sem precisar avisar no rádio.
  - O coletor mostra "VG6 expedida!" e, no pé do cartão, numa linha só: "Faltam 3 gaiolas da VG na Rua 2 · Lado B" (as gaiolas daquela letra que ainda estão no stage daquela rua).
  - Essa linha fica lá e se atualiza sozinha (outro coletor também pode estar expedindo). Ela só troca de rua quando a pessoa expede uma gaiola de outra rua. Quando acaba a letra ali, fica verde: "Não faltam gaiolas da VG na Rua 2 · Lado B".
- **Chegada pelo coletor:** quem está na vaga bipa o QR da gaiola.
  - **Na primeira gaiola da rota,** escolhe o corredor (1–15, 16–44, 45–54 ou 55–64) e toca na vaga. Exemplo: VF4 na vaga 45. A tela fica verde e a gaiola sai da planta e da Expedição, como expedida.
  - **Nas próximas gaiolas da rota,** é só bipar. O sistema já aprendeu: a tela fica verde sozinha, com "Na vaga 45 · expedida". Vale em todos os coletores.
  - **Ficou em outra vaga?** Toque em **Outra vaga** na tela verde, ou na gaiola em **Últimas bipagens**. Com a rota em duas vagas, o coletor pergunta em qual das duas.
  - Vaga que parece engano (a rota já está em outra vaga, ou a vaga já tem outra rota) pede confirmação.
- **Chegada pelo painel:** na **Expedição**, toque em **Chegou** na gaiola. Escolha o corredor, toque na vaga (os quadradinhos) e em **Confirmar**. Se a rota já chegou numa vaga hoje, a janela já abre com ela marcada.
- **Ordenar por:** na Expedição, o botão **Ordenar por** organiza a lista por rota (A → Z), pela saída mais recente ou mais antiga, pela vaga de destino (1 → 64) ou pela rota que falta menos para completar. Escolhendo uma letra (VC, VF…), aparecem **só as gaiolas e as rotas dela**; **Mostrar todas** volta para a lista inteira. As letras aparecem sozinhas conforme as gaiolas saem.
- **Ver tudo:** cada rota mostra a vaga dela: "1 na vaga 20", "1 a caminho da vaga 20", "Faltam 3 gaiolas para a vaga 20". Enquanto a primeira gaiola não chega, aparece só "a caminho".
- **Vagas:** o botão **Vagas**, no alto do painel, abre as 64 vagas por corredor, ao vivo: que rota chegou em cada vaga, quantas gaiolas e quantas ainda estão a caminho.
- **QR errado:** no primeiro bip só vale o QR da gaiola. Se vier outra coisa, a tela fica vermelha ("Você bipou um Stage Zone" ou "Bipe o QR da gaiola") e nada é gravado.
- **Rota em outra rua:** se a rota (ou a letra dela) já está em outra rua, aparece uma **tela de alerta** laranja, no coletor e no painel. O botão em destaque é o "não" (levar para a rua certa). Se mesmo assim guardar ali, a gaiola fica com um **contorno laranja** no mapa e um aviso no painel da rua, dizendo onde a rota está.
- **Faltam gaiolas:** enquanto uma rota está saindo, ela pisca em amarelo na Expedição e na vaga de destino (nas Vagas), com "Faltam 3 gaiolas". A piscada fica mais lenta quando falta 1. Quando a última chega, para de piscar, fica verde e aparece "As gaiolas VC4 do volumoso estão na vaga 24" (a rota pode ter carga de outros setores: o sistema fala só das gaiolas do volumoso).

## No dia a dia

- **Vários aparelhos ao mesmo tempo:** dá para ter, por exemplo, um coletor no Lado A e outro no Lado B fazendo stage juntos. Os bips de todos entram na planilha sem se perder.
  - Cada aparelho entra pelo mesmo QR do painel (**Conectar coletor**) e já abre pronto para usar.
  - O selo do alto mostra só os computadores com o painel aberto: "Ao vivo · 1 computador conectado", "Ao vivo · 2 computadores conectados".
  - O máximo é **10 aparelhos conectados ao mesmo tempo**: com mais, a planilha do Google fica lenta. O 11º espera a vez; os bips dele ficam guardados no aparelho e entram sozinhos quando outro sair (coletor fechado, ou 90 s sem uso). O painel não conta nesse limite.
- **Coletores conectados:** no painel, abra **Conectar coletor** e toque em **Coletores conectados**. Abre a lista, ao vivo:
  - O nome e o **ID** de cada aparelho (o ID é criado sozinho no aparelho, na primeira vez; o IP não é usado), e se é coletor ou celular.
  - O que ele está fazendo: **Stage zone**, **Expedição: saída para a vaga** ou **Chegada na vaga**, com o último bip e desde que horas está conectado. Na Saída, aparece também a mesma linha do coletor ("Faltam 3 gaiolas da VG na Rua 2 · Lado B").
  - **Bips:** quantos bips aquele aparelho gravou desde que conectou (stage, saída e chegada que deram certo). Bip com erro, repetido ou desfeito não conta.
  - A situação: **online**; **fora da tela** (foi para outra página, outro aplicativo ou apagou a tela); ou **sem sinal** (parou de responder, por exemplo sem internet). Fechou o coletor: sai da lista na hora.
  - **Renomear:** muda o nome no painel e o aparelho passa a se chamar assim sozinho. No coletor, o nome muda em **Ajustes**, e o painel mostra na hora. Vale sempre o nome mais recente.
  - **Desconectar:** o painel pergunta antes. O aparelho sai do sistema e a tela dele mostra "Desconectado pelo painel". Para voltar, toque em **Conectar de novo** no aparelho.
- **Desconectar no coletor:** em **Ajustes → Desconectar este aparelho**. Ele pergunta se tem certeza. Se o navegador deixar, a página fecha sozinha; se não, aparece "Desconectado" e é só fechar. Bip que estava na fila fica guardado e entra quando o aparelho voltar.
- **Histórico dos aparelhos:** a aba **Aparelhos** da planilha guarda quando cada um conectou, saiu da tela, voltou, foi renomeado, desconectado ou fechou.
- **Começar novo dia:** no painel, abra **Conectar coletor → Começar novo dia**. O dia anterior vai para as abas **Arquivo gaiolas** e **Arquivo eventos** e o mapa fica limpo.
  - O painel volta ao começo em todos os computadores: letra e ordem da Expedição, filtros, busca, janelas abertas e o corredor lembrado.
  - Os coletores zeram também, sozinhos: a tela que estava aberta, as **Últimas bipagens**, a linha "Faltam…" da Saída, as listas e o último corredor usado. Aparece "Novo dia: o coletor recomeçou.".
  - Coletor aberto: zera em poucos segundos. Coletor desligado ou sem internet: zera quando ligar de novo.
  - Bip que ficou guardado no coletor sem internet desde antes do novo dia não entra no dia novo.
  - Na lista **Coletores conectados**, cada aparelho volta para 0 bips.
- **Planilha:** no painel, toque em **Baixar planilha** (no Ver tudo, na Expedição ou nas Vagas). Sai um arquivo do Excel, já formatado, com o retrato do sistema naquela hora: Resumo, Gaiolas, Rotas e Vagas. Abre também no Google Planilhas.
- **Trocar chave:** no painel, abra **Conectar coletor → Trocar chave**.
  - Todos os aparelhos antigos param de gravar e os bips deles ficam guardados.
  - Eles voltam bipando o QR novo, e o que estava guardado é enviado.
  - Outro computador de painel volta pelo link novo da aba **Painel**.
- **Sem internet:** o coletor guarda os bips (aparece "N na fila") e envia sozinho quando a rede volta. Nada é perdido nem duplicado.

## Quando mudar o script (`servidor/Codigo.gs`)

1. No Apps Script, cole o arquivo novo e salve.
2. Clique em **Implantar → Gerenciar implantações → lápis (editar)**. Em **Versão**, escolha **Nova versão** e clique em **Implantar**.
3. O URL `/exec` continua o mesmo, então não precisa mexer em `js/config.js`.

Se a planilha já estava em uso antes do QR das gaiolas, as abas **Gaiolas** e **Eventos** ganham sozinhas as colunas **QR da gaiola** e **Vaga**, no fim.

Quando o site muda (arquivos do GitHub), os aparelhos pegam a versão nova em até 10 minutos. Para ser na hora, recarregue a página.

## Trocar o endereço do site

O endereço é `https://CONTA.github.io/REPOSITORIO/`. Para ficar só `https://NOME.github.io/`, a conta do GitHub e o repositório precisam ter o mesmo nome. Faça fora do horário da operação: o endereço antigo para na hora.

1. No computador do painel, abra **Conectar coletor** e copie o link que aparece embaixo do QR. No fim dele está a chave (`k=…`). Não mande para ninguém.
2. No GitHub, toque na sua foto e abra **Settings → Account → Change username**. Escreva `NOME`.
3. No repositório, abra **Settings → General → Repository name**. Escreva `NOME.github.io` e toque em **Rename**.
4. Espere uns 2 minutos e abra `https://NOME.github.io/?k=…` no computador do painel, com a chave do passo 1. Salve nos favoritos.
   - Não abriu em 5 minutos? No repositório: **Actions → pages build and deployment → Re-run all jobs**.
5. Em cada coletor e celular, bipe o QR novo em **Conectar coletor**.
6. Na planilha, aba **Painel**, escreva o endereço novo no lugar do antigo (célula A2). O antigo não deve mais ser aberto: ele leva a chave.

Não mudam: os QR das gaiolas, das ruas e da expedição, a planilha, o script e a chave.

## Limites do Google (conta grátis)

- O painel consulta a planilha a cada 2 s. O coletor consulta a cada 3 s nas telas Saída e Chegada, e a cada 5 s na tela Stage.
- Tudo para quando a tela apaga ou o navegador fica em segundo plano.
- Quando nada mudou, a resposta é mínima e sai do cache do script, sem ler a planilha.
- O Google aceita até 30 execuções ao mesmo tempo por conta. Para uma operação com alguns coletores e um painel, isso sobra.
