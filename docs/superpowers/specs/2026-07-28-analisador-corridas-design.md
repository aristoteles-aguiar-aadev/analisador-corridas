# Especificação de design — Analisador de Corridas para iPhone

**Data:** 28/07/2026  
**Status:** aprovado para revisão final do usuário  
**Plataformas analisadas:** Uber e 99  
**Distribuição:** PWA instalada pelo Safari + Atalho do iOS  
**Backend:** inexistente  
**Login:** inexistente

## 1. Objetivo

Criar um aplicativo instalável no iPhone, sem App Store e sem assinatura do Apple Developer Program, que analise capturas de ofertas do Uber e 99 e apresente somente os seguintes dados:

- classificação da oferta;
- R$/km;
- R$/hora;
- lucro estimado;
- plataforma;
- tempo total;
- distância total.

A interface deverá reproduzir o padrão visual aprovado: fundo claro, card branco, borda colorida e leitura imediata.

## 2. Escopo funcional

### 2.1 Fluxo principal

1. O usuário captura a tela da oferta no Uber ou 99.
2. Na folha de compartilhamento do iPhone, escolhe o atalho **Analisar corrida**.
3. O Atalho do iOS extrai o texto da imagem localmente.
4. O atalho abre a PWA usando um fragmento de URL, sem enviar o texto ao servidor.
5. A PWA interpreta os dados da oferta.
6. O resultado é exibido imediatamente no card.
7. O usuário pode tocar no card para corrigir os dados extraídos.
8. A análise é armazenada localmente entre as 20 mais recentes.

### 2.2 Entrada alternativa

A PWA também permitirá selecionar uma captura da galeria como contingência. Nesse caso, o OCR será executado localmente no navegador. A captura não será armazenada após a extração.

### 2.3 Dados extraídos

O analisador tentará identificar:

- plataforma: Uber ou 99;
- valor total da oferta;
- distância até o passageiro;
- tempo até o passageiro;
- distância da viagem;
- tempo da viagem.

Os trechos serão preservados separadamente para permitir correção manual.

### 2.4 Modo de distância

Cada análise terá duas opções:

- **Somente viagem:** usa apenas a distância e o tempo da viagem;
- **Distância total:** soma deslocamento até o passageiro e viagem.

O modo padrão na primeira utilização será **Distância total**, por ser mais conservador. Após a primeira alteração, o aplicativo reutilizará a última opção escolhida.

## 3. Cálculos

### 3.1 Distância e tempo considerados

```text
Distância considerada =
  somente distância da viagem
  ou
  distância até o passageiro + distância da viagem

Tempo considerado =
  somente tempo da viagem
  ou
  tempo até o passageiro + tempo da viagem
```

### 3.2 Indicadores

```text
R$/km = valor da oferta ÷ distância considerada

R$/hora = valor da oferta ÷ (tempo considerado em minutos ÷ 60)

Lucro estimado =
  valor da oferta − (distância considerada × custo operacional por km)
```

### 3.3 Arredondamento

- valores monetários: duas casas decimais;
- distância: uma casa decimal;
- tempo: horas e minutos;
- cálculos internos: sem arredondamento intermediário;
- arredondamento apenas na apresentação.

### 3.4 Custo operacional por quilômetro

O custo por km será configurável. No primeiro uso, o aplicativo exigirá que o usuário informe esse valor antes de concluir a primeira análise. O campo aceitará valores em formato brasileiro, por exemplo `0,75`.

Não haverá custo padrão oculto, para evitar resultados financeiros incorretos.

## 4. Perfis de avaliação

O perfil inicial será **Equilibrado**.

| Perfil | R$/km mínimo | R$/hora mínimo | Lucro mínimo |
|---|---:|---:|---:|
| Econômico | R$ 1,50 | R$ 25,00 | R$ 8,00 |
| Equilibrado | R$ 2,00 | R$ 35,00 | R$ 15,00 |
| Exigente | R$ 2,50 | R$ 45,00 | R$ 25,00 |

Todos os limites poderão ser personalizados.

### 4.1 Regra de classificação

Cada indicador gera um critério booleano:

- R$/km atingiu o limite;
- R$/hora atingiu o limite;
- lucro atingiu o limite.

| Critérios atingidos | Classificação | Cor |
|---:|---|---|
| 3 | Oferta boa | Verde |
| 2 | Pense duas vezes | Amarelo |
| 0 ou 1 | Oferta ruim | Vermelho |

## 5. Interface

### 5.1 Tela de resultado

A tela principal exibirá somente um card com:

- título da classificação acima do card;
- três colunas: R$/km, R$/hora e lucro;
- ícone da plataforma;
- tempo total;
- distância total.

Não haverá menus, gráficos, saldos, jornadas, abastecimentos ou relatórios.

### 5.2 Identidade visual

- fundo creme claro;
- card branco;
- cantos arredondados;
- borda grossa na cor da classificação;
- barras verticais coloridas ao lado dos três indicadores;
- tipografia escura, grande e de alto contraste;
- verde para oferta boa;
- amarelo para pense duas vezes;
- vermelho para oferta ruim.

### 5.3 Interações

- **Toque no card:** abre a folha de correção;
- **Deslizar para a esquerda ou direita:** navega pelas últimas 20 análises;
- **Pressão prolongada:** abre configurações;
- **Tela sem análise:** permite selecionar uma captura da galeria.

### 5.4 Folha de correção

A correção será exibida como uma folha modal, sem substituir permanentemente o card. Campos:

- plataforma;
- valor da oferta;
- distância até o passageiro;
- tempo até o passageiro;
- distância da viagem;
- tempo da viagem;
- modo de distância.

A ação **Recalcular** atualiza o card e o item do histórico.

### 5.5 Configurações

As configurações conterão:

- perfil ativo;
- limites personalizados;
- custo operacional por km;
- modo de distância preferido;
- exclusão de todo o histórico;
- recriação/instruções do Atalho do iOS.

Essas opções não ficarão visíveis na tela principal.

## 6. Histórico local

- máximo de 20 análises;
- ordenação da mais recente para a mais antiga;
- navegação por gesto horizontal;
- remoção automática da análise mais antiga ao inserir a 21ª;
- exclusão individual na folha de correção;
- nenhuma captura será armazenada;
- somente os dados extraídos, cálculos e metadados serão persistidos.

### 6.1 Estrutura de dados

```ts
interface RideAnalysis {
  id: string;
  createdAt: string;
  platform: 'uber' | '99' | 'unknown';
  offerValue: number;
  pickupDistanceKm: number;
  pickupTimeMinutes: number;
  tripDistanceKm: number;
  tripTimeMinutes: number;
  distanceMode: 'trip' | 'total';
  consideredDistanceKm: number;
  consideredTimeMinutes: number;
  costPerKm: number;
  valuePerKm: number;
  valuePerHour: number;
  estimatedProfit: number;
  classification: 'good' | 'warning' | 'bad';
  profileSnapshot: {
    name: string;
    minValuePerKm: number;
    minValuePerHour: number;
    minProfit: number;
  };
}
```

O perfil e o custo por km usados na análise serão salvos como snapshot para que resultados antigos não mudem quando as configurações forem alteradas.

## 7. Arquitetura técnica

### 7.1 PWA

- Vue 3;
- TypeScript;
- Vite;
- Pinia para estado;
- IndexedDB, por meio de uma camada de repositório;
- Service Worker para cache offline;
- Web App Manifest para instalação na tela inicial;
- CSS responsivo orientado ao iPhone.

### 7.2 Atalho do iOS

O atalho terá as seguintes ações:

1. receber imagens da folha de compartilhamento;
2. validar que existe uma imagem;
3. executar **Extrair Texto da Imagem**;
4. codificar o texto para URL;
5. abrir a PWA usando um fragmento, por exemplo:

```text
/#import=<texto-codificado>
```

O fragmento não é transmitido ao servidor HTTP. Após a leitura, a PWA removerá imediatamente o fragmento do endereço usando `history.replaceState`.

### 7.3 OCR na galeria

A importação direta pela PWA usará OCR local em Web Worker. A imagem será mantida apenas em memória durante o processamento e descartada em seguida.

### 7.4 Parser de ofertas

O parser será dividido em três camadas:

1. normalização do texto;
2. detecção da plataforma;
3. extratores específicos para Uber e 99.

Cada extrator retornará campos com nível de confiança. Campos ausentes ou ambíguos abrirão a folha de correção automaticamente.

## 8. Tratamento de erros

### 8.1 OCR incompleto

Quando um campo obrigatório não for encontrado:

- o card não exibirá cálculo enganoso;
- a folha de correção será aberta;
- os campos reconhecidos permanecerão preenchidos;
- os campos ausentes serão destacados.

### 8.2 Valores inválidos

Bloquear cálculo quando houver:

- valor da oferta menor ou igual a zero;
- distância considerada menor ou igual a zero;
- tempo considerado menor ou igual a zero;
- custo por km negativo;
- números não reconhecidos.

### 8.3 Plataforma desconhecida

Quando Uber ou 99 não puder ser identificado:

- usar o estado `unknown`;
- solicitar seleção manual na correção;
- impedir salvamento definitivo enquanto não houver plataforma válida.

### 8.4 Falha de armazenamento

Se o IndexedDB estiver indisponível:

- o resultado ainda será calculado;
- o usuário será informado de que o histórico não pôde ser salvo;
- a aplicação não apagará dados existentes automaticamente.

## 9. Privacidade e segurança

- sem cadastro;
- sem autenticação;
- sem backend de aplicação;
- sem envio da captura ou do texto extraído para APIs externas;
- fragmento de URL utilizado para impedir o envio do OCR ao servidor;
- remoção imediata do fragmento após a importação;
- armazenamento somente no IndexedDB do iPhone;
- opção de exclusão integral do histórico;
- imagem descartada após OCR.

A instalação inicial e a atualização da PWA exigem acesso ao host estático. As análises funcionam offline após os arquivos necessários estarem em cache.

## 10. Testes

### 10.1 Testes unitários

- fórmulas de R$/km, R$/hora e lucro;
- regras dos três perfis;
- limites exatos;
- arredondamento;
- distância somente da viagem;
- distância total;
- parser Uber;
- parser 99;
- normalização de moeda e números pt-BR;
- remoção do 21º item do histórico.

### 10.2 Testes de integração

- importar texto pelo fragmento;
- remover fragmento sem perder o resultado;
- salvar e recuperar análise no IndexedDB;
- corrigir dados e recalcular;
- atualizar configurações sem alterar snapshots antigos;
- funcionamento offline após instalação.

### 10.3 Testes de interface

- card verde, amarelo e vermelho;
- leitura em iPhones com telas pequenas e grandes;
- contraste e tamanho de fonte;
- gestos de navegação;
- pressão prolongada;
- folha de correção;
- importação pela galeria.

## 11. Critérios de aceite

O MVP será aceito quando:

1. puder ser instalado pela tela inicial do iPhone;
2. funcionar offline depois da primeira instalação;
3. receber texto OCR pelo Atalho do iOS;
4. reconhecer ofertas de Uber e 99 nos formatos de teste definidos;
5. calcular corretamente R$/km, R$/hora e lucro;
6. classificar corretamente as ofertas;
7. reproduzir o layout claro aprovado;
8. permitir correção manual;
9. guardar somente as últimas 20 análises;
10. não armazenar capturas;
11. não enviar dados da oferta para serviços externos;
12. permitir configurar perfis, limites e custo por km.

## 12. Fora do escopo

- publicação na App Store;
- TestFlight;
- aplicativo iOS nativo;
- leitura automática da tela do Uber ou 99 em segundo plano;
- sobreposição sobre outros aplicativos;
- login e sincronização em nuvem;
- controle de jornada;
- abastecimentos;
- despesas detalhadas;
- relatórios financeiros;
- mapas e rotas;
- integração oficial com APIs do Uber ou 99;
- armazenamento de capturas.

## 13. Decisões consolidadas

- solução: PWA + Atalho do iOS;
- plataforma: Uber e 99;
- resultado imediato;
- interface clara e minimalista;
- custo por km configurável;
- perfis prontos e personalizáveis;
- perfil inicial Equilibrado;
- classificação por R$/km, R$/hora e lucro;
- distância escolhida por análise;
- histórico local das últimas 20 análises;
- sem imagens no histórico;
- sem servidor de aplicação;
- sem login.
