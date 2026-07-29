# Analisador de Corridas

PWA para iPhone que analisa ofertas do Uber e 99 sem login ou backend. A aplicação calcula **R$/km**, **R$/hora** e **lucro estimado**, classifica a oferta e mantém localmente apenas as 20 análises mais recentes.

## Requisitos

- Node.js 20 ou superior;
- npm com acesso ao registro público ou ao espelho corporativo;
- host HTTPS para instalação e Service Worker;
- iPhone com Safari e aplicativo Atalhos.

## Desenvolvimento

```bash
npm install
npm run dev
```

A aplicação será disponibilizada em `http://localhost:5173`.

## Validação

```bash
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

O build deve gerar, entre outros arquivos:

```text
dist/index.html
dist/manifest.webmanifest
dist/sw.js
```

## Implantação

Publique o conteúdo de `dist/` em um host HTTPS com fallback de SPA para `index.html`.

Exemplo de build:

```bash
npm install
npm run build
```

Depois da publicação:

1. abra a URL no Safari do iPhone;
2. toque em **Compartilhar**;
3. escolha **Adicionar à Tela de Início**;
4. habilite **Abrir como App da Web**, quando essa opção estiver disponível;
5. abra o aplicativo uma vez com internet;
6. mantenha o card pressionado, abra as configurações e copie a URL do Atalho;
7. monte o atalho conforme [docs/ios-shortcut.md](docs/ios-shortcut.md).

## Configuração inicial

Na primeira utilização, informe o custo operacional do veículo por quilômetro. Exemplo: `0,75`. O aplicativo não utiliza custo financeiro oculto.

O perfil inicial é **Equilibrado**:

| Critério | Limite |
|---|---:|
| R$/km | R$ 2,00 |
| R$/hora | R$ 35,00 |
| Lucro mínimo | R$ 15,00 |

## Privacidade

- não possui backend ou login;
- não envia OCR para APIs externas;
- não salva capturas de tela;
- remove imediatamente o fragmento `#import=` da URL;
- armazena configurações e as últimas 20 análises somente no IndexedDB do aparelho.

## Estrutura principal

```text
src/domain/          regras, cálculos e parsers
src/application/     casos de uso e portas
src/infrastructure/  IndexedDB e OCR local
src/stores/          estado Pinia
src/components/      card e folhas de correção/configuração
```
