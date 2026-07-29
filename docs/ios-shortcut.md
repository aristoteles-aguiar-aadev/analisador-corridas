# Atalho do iOS — Analisar corrida

O atalho recebe uma captura do Uber ou 99, extrai o texto no próprio iPhone e abre a PWA com os dados codificados no fragmento `#import=`. O fragmento não é enviado ao servidor e é removido da barra de endereço assim que a aplicação o lê.

## Criação

1. Abra **Atalhos** e toque em **+**.
2. Nomeie o atalho como **Analisar corrida**.
3. Abra os detalhes e habilite **Mostrar na Folha de Compartilhamento**.
4. Em **Receber**, selecione apenas **Imagens**.
5. Adicione a ação **Extrair Texto da Imagem** usando a entrada do atalho.
6. Adicione **Codificar URL** e selecione o texto extraído.
7. Na PWA, mantenha pressionado o card, abra **Configurações** e toque em **Copiar URL do Atalho**. Essa ação copia a URL atual terminada em `#import=`.
8. No Atalho, adicione **Texto**, cole a URL copiada e acrescente a variável codificada ao final.
9. Adicione **Abrir URLs** usando o texto montado.
10. Salve o atalho.

## Uso

1. Capture a oferta no Uber ou 99.
2. Abra a captura e toque em **Compartilhar**.
3. Escolha **Analisar corrida**.
4. A PWA abrirá, analisará o texto e removerá o fragmento da barra de endereço.

## Contingência

Na tela sem análise, toque em **Selecionar captura**. O OCR será executado localmente no navegador. A imagem será mantida apenas em memória durante a leitura e não será salva no histórico.
