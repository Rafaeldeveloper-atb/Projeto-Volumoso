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
   - Branch: **claude/optimistic-gates-uvvy2a**
   - Pasta: **/ (root)**
   
   Clique em **Save**. Em 1 ou 2 minutos o site fica em `https://rafaeldeveloper-atb.github.io/Projeto-Volumoso/`.
8. Nesse mesmo ramo, abra `js/config.js` e toque no lápis. Cole o URL `/exec` entre as aspas de `URL_SCRIPT: ''` e clique em **Commit changes**.
9. Quando quiser deixar o site no ramo principal:
   1. Abra **Pull requests → New pull request**, com base **main** e compare **claude/optimistic-gates-uvvy2a**.
   2. Clique em **Create pull request → Merge pull request**.
   3. Em **Settings → Pages**, troque o Branch para **main**.

## 3. Testar a rede e os aparelhos

10. Em cada aparelho (coletor, celular e computador do painel), abra `https://rafaeldeveloper-atb.github.io/Projeto-Volumoso/teste/`.
    - A página mostra: os endereços do Google, se a planilha responde, o navegador e um campo para bipar um QR.
    - **Verde: Pronto para usar.** Antes do passo 12, o aviso amarelo "Falta conectar este aparelho" é normal.
    - **Vermelho: "A rede bloqueia o Google".** Mostre à TI o quadro **Para a TI**. O botão **Copiar resultado** copia tudo para mandar por mensagem. Enquanto isso, use os dados móveis.
    - **"Falta ajustar o leitor".** O leitor não manda Enter: veja o passo 13.

## 4. Painel e coletores

11. **Painel.** No computador do painel, abra o link da aba **Painel** da planilha. A chave fica guardada nesse navegador e some da barra de endereço. Salve o site nos favoritos.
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

## 5. QR das gaiolas (quando as etiquetas estiverem prontas)

Cada gaiola ganha um QR só dela. Os 600 QR estão em `qr/gaiolas/`, com a lista em `qr/gaiolas.csv`. O QR da expedição está em `qr/expedicao.svg`; imprima quantas cópias precisar, para os pontos de saída. O layout de impressão (A4, A3 ou adesivo) é a próxima etapa.

14. Cole um QR em cada gaiola.
15. No painel, abra **Conectar coletor → QR da gaiola obrigatório → Ligar**. A partir daí, a placa da rota dá tela vermelha nos coletores.

    Antes de ligar, os dois jeitos valem: o QR da gaiola e a placa da rota.

Como fica o trabalho:

- **Stage:** bipe o QR da gaiola, digite a rota (ex.: VC1) e bipe o QR da rua ou da sombra.
- **Saída:** bipe o QR da gaiola e depois o QR da expedição. A gaiola aparece "a caminho" na Expedição, sem precisar avisar no rádio.
- **Chegada:** quem está na vaga bipa o QR da gaiola. Depois toca **Sim, chegou**, escolhe o corredor (1–15, 16–44, 45–54 ou 55–64) e toca na vaga. A tela fica verde e a gaiola sai da planta e da Expedição, como expedida.
- **QR errado:** se vier a placa da rota do cliente, um stage zone ou uma gaiola sem rota, a tela fica vermelha e nada é gravado.

## No dia a dia

- **Começar novo dia:** no painel, abra **Conectar coletor → Começar novo dia**. O dia anterior vai para as abas **Arquivo gaiolas** e **Arquivo eventos** e o mapa fica limpo.
- **CSV:** no painel, abra **Ver tudo → Baixar CSV**. Abre direto no Excel.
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

## Limites do Google (conta grátis)

- O painel consulta a planilha a cada 2 s. O coletor consulta a cada 3 s nas telas Saída e Chegada; na tela Stage, só manda um sinal de vida a cada 45 s.
- Tudo para quando a tela apaga ou o navegador fica em segundo plano.
- Quando nada mudou, a resposta é mínima e sai do cache do script, sem ler a planilha.
- O Google aceita até 30 execuções ao mesmo tempo por conta. Para uma operação com alguns coletores e um painel, isso sobra.
