# Analisador de Corridas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar uma PWA instalável no iPhone que receba texto extraído de capturas do Uber e 99, calcule R$/km, R$/hora e lucro, classifique a oferta e mantenha somente as 20 análises mais recentes no aparelho.

**Architecture:** A aplicação será uma SPA Vue 3 organizada em domínio puro, serviços de aplicação, infraestrutura local e componentes de interface. Os cálculos e parsers permanecerão independentes do Vue; IndexedDB será acessado por repositórios tipados; Pinia coordenará configurações, importação e histórico; o Service Worker manterá o shell e o OCR disponíveis offline.

**Tech Stack:** Vue 3, TypeScript, Vite, Pinia, `idb`, Tesseract.js, `vite-plugin-pwa`, Vitest, Vue Test Utils, `fake-indexeddb`, Playwright e CSS nativo.

## Global Constraints

- Interface em português do Brasil, clara, minimalista e orientada ao iPhone.
- Exibir somente classificação, R$/km, R$/hora, lucro, plataforma, tempo total e distância total no card principal.
- Plataformas suportadas no MVP: Uber e 99.
- Perfis iniciais: Econômico (`1,50/km`, `25,00/h`, lucro `8,00`), Equilibrado (`2,00/km`, `35,00/h`, lucro `15,00`) e Exigente (`2,50/km`, `45,00/h`, lucro `25,00`).
- Perfil inicial: Equilibrado.
- Custo por km obrigatório e configurável; não usar valor financeiro padrão oculto.
- Modo inicial: distância total; reutilizar a última opção selecionada.
- Classificação: 3 critérios = boa; 2 = atenção; 0 ou 1 = ruim.
- Cálculos internos sem arredondamento intermediário; apresentação monetária com duas casas e distância com uma casa.
- Histórico local limitado às 20 análises mais recentes, sem armazenar capturas.
- Nenhum login, backend, API externa de OCR ou sincronização em nuvem.
- Texto recebido pelo Atalho deve usar fragmento `#import=` e ser removido da URL imediatamente após leitura.
- A importação pela galeria deve manter a imagem somente em memória durante o OCR.
- O resultado deve continuar utilizável quando o IndexedDB falhar, exibindo aviso de que o histórico não foi salvo.
- A PWA deve funcionar offline após a primeira instalação e carregamento dos recursos.

---

## File Structure

```text
analisador-corridas/
├── index.html                         # Metadados PWA/iOS e ponto de montagem
├── package.json                       # Scripts e dependências
├── vite.config.ts                     # Vue, testes e vite-plugin-pwa
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── playwright.config.ts
├── public/
│   ├── icon.svg                       # Fonte dos ícones da PWA
│   ├── icons/icon-180.png             # Apple touch icon
│   ├── icons/icon-192.png
│   └── icons/icon-512.png
├── scripts/generate-icons.mjs         # Geração reprodutível dos PNGs
├── src/
│   ├── main.ts                        # Bootstrap Vue/Pinia
│   ├── App.vue                        # Orquestra importação, card e folhas modais
│   ├── assets/base.css                # Tokens e layout global
│   ├── domain/
│   │   ├── models.ts                  # Contratos de domínio
│   │   ├── profiles.ts                # Perfis padrão e personalização
│   │   ├── calculations.ts            # Cálculos, validação e classificação
│   │   ├── number-format.ts            # Conversão e formatação pt-BR
│   │   └── parsers/
│   │       ├── normalize-ocr.ts        # Limpeza do texto OCR
│   │       ├── platform.ts             # Detecção Uber/99
│   │       ├── uber.ts                 # Extração Uber
│   │       ├── ninety-nine.ts          # Extração 99
│   │       └── index.ts                # Fachada parseOfferText
│   ├── application/
│   │   ├── import-fragment.ts          # Consome e limpa #import=
│   │   ├── analyze-offer.ts            # Parser + cálculo + validação
│   │   └── ports.ts                    # Interfaces OCR e repositórios
│   ├── infrastructure/
│   │   ├── db.ts                       # Abertura e migração do IndexedDB
│   │   ├── analysis-repository.ts      # CRUD e limite de 20 itens
│   │   ├── settings-repository.ts      # Persistência das configurações
│   │   └── ocr/tesseract-ocr.ts        # OCR local em Web Worker
│   ├── stores/
│   │   ├── settings.ts                 # Perfil, custo/km e preferência de distância
│   │   └── analyses.ts                 # Histórico, item ativo e correções
│   ├── composables/
│   │   └── use-card-gestures.ts        # Swipe e pressão prolongada
│   └── components/
│       ├── ResultCard.vue              # Card visual aprovado
│       ├── EmptyState.vue              # Importação pela galeria sem poluir o fluxo
│       ├── CorrectionSheet.vue         # Correção e recálculo
│       ├── SettingsSheet.vue           # Configurações e instruções do Atalho
│       └── StorageWarning.vue           # Falha não bloqueante do IndexedDB
├── tests/
│   ├── unit/domain/
│   ├── unit/application/
│   ├── unit/infrastructure/
│   ├── unit/stores/
│   ├── components/
│   └── fixtures/ocr/
├── e2e/app.spec.ts
└── docs/ios-shortcut.md                # Montagem e uso do Atalho “Analisar corrida”
```

---

### Task 1: Scaffold da aplicação e contrato de domínio

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `index.html`
- Create: `src/main.ts`
- Create: `src/App.vue`
- Create: `src/assets/base.css`
- Create: `src/domain/models.ts`
- Create: `tests/components/App.spec.ts`

**Interfaces:**
- Consumes: nenhuma.
- Produces: `Platform`, `DistanceMode`, `Classification`, `ThresholdProfile`, `RideInput`, `RideAnalysis`, `AppSettings` em `src/domain/models.ts`.

- [ ] **Step 1: Criar o manifesto npm e instalar as dependências**

```json
{
  "name": "analisador-corridas",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "typecheck": "vue-tsc -b --force",
    "icons": "node scripts/generate-icons.mjs"
  },
  "dependencies": {
    "idb": "^8.0.3",
    "pinia": "^3.0.3",
    "tesseract.js": "^6.0.1",
    "vue": "^3.5.18"
  },
  "devDependencies": {
    "@playwright/test": "^1.54.1",
    "@types/node": "^24.1.0",
    "@vitejs/plugin-vue": "^6.0.1",
    "@vue/test-utils": "^2.4.6",
    "fake-indexeddb": "^6.1.0",
    "jsdom": "^26.1.0",
    "typescript": "~5.8.3",
    "vite": "^7.0.6",
    "vite-plugin-pwa": "^1.0.1",
    "vitest": "^3.2.4",
    "vue-tsc": "^3.0.3"
  }
}
```

Run: `npm install`
Expected: dependências instaladas e `package-lock.json` criado sem erro.

- [ ] **Step 2: Escrever o teste de smoke antes do componente**

```ts
// tests/components/App.spec.ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import App from '../../src/App.vue'

describe('App', () => {
  it('mostra a ação de selecionar uma captura quando não existe análise', () => {
    const wrapper = mount(App)
    expect(wrapper.get('button').text()).toBe('Selecionar captura')
  })
})
```

- [ ] **Step 3: Configurar Vitest e executar o teste para confirmar a falha**

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
  },
})
```

Run: `npm test -- tests/components/App.spec.ts`
Expected: FAIL porque `src/App.vue` ainda não existe.

- [ ] **Step 4: Criar o domínio tipado e a tela mínima**

```ts
// src/domain/models.ts
export type Platform = 'uber' | '99' | 'unknown'
export type DistanceMode = 'trip' | 'total'
export type Classification = 'good' | 'warning' | 'bad'

export interface ThresholdProfile {
  name: 'Econômico' | 'Equilibrado' | 'Exigente' | 'Personalizado'
  minValuePerKm: number
  minValuePerHour: number
  minProfit: number
}

export interface RideInput {
  platform: Platform
  offerValue: number
  pickupDistanceKm: number
  pickupTimeMinutes: number
  tripDistanceKm: number
  tripTimeMinutes: number
  distanceMode: DistanceMode
}

export interface RideAnalysis extends RideInput {
  id: string
  createdAt: string
  consideredDistanceKm: number
  consideredTimeMinutes: number
  costPerKm: number
  valuePerKm: number
  valuePerHour: number
  estimatedProfit: number
  classification: Classification
  profileSnapshot: ThresholdProfile
}

export interface AppSettings {
  profile: ThresholdProfile
  costPerKm: number | null
  preferredDistanceMode: DistanceMode
}
```

```vue
<!-- src/App.vue -->
<script setup lang="ts">
function selectImage(): void {
  document.querySelector<HTMLInputElement>('#capture-input')?.click()
}
</script>

<template>
  <main class="app-shell">
    <button type="button" @click="selectImage">Selecionar captura</button>
    <input id="capture-input" hidden type="file" accept="image/*" />
  </main>
</template>
```

```ts
// src/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './assets/base.css'

createApp(App).use(createPinia()).mount('#app')
```

- [ ] **Step 5: Executar smoke test e typecheck**

Run: `npm test -- tests/components/App.spec.ts && npm run typecheck`
Expected: PASS e nenhum erro TypeScript.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vite.config.ts tsconfig*.json index.html src tests/components/App.spec.ts
git commit -m "chore: scaffold ride analyzer pwa"
```

---

### Task 2: Cálculos, perfis e formatação pt-BR

**Files:**
- Create: `src/domain/profiles.ts`
- Create: `src/domain/calculations.ts`
- Create: `src/domain/number-format.ts`
- Create: `tests/unit/domain/calculations.spec.ts`
- Create: `tests/unit/domain/number-format.spec.ts`

**Interfaces:**
- Consumes: `RideInput`, `RideAnalysis`, `ThresholdProfile`, `AppSettings` de `src/domain/models.ts`.
- Produces: `DEFAULT_PROFILES`, `calculateRideAnalysis(input, settings, metadata)`, `validateRideInput(input, costPerKm)`, `parsePtBrNumber(value)`, `formatCurrency(value)`, `formatDecimal(value)` e `formatDuration(minutes)`.

- [ ] **Step 1: Escrever testes das fórmulas e limites**

```ts
// tests/unit/domain/calculations.spec.ts
import { describe, expect, it } from 'vitest'
import { calculateRideAnalysis } from '../../../src/domain/calculations'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

const baseInput = {
  platform: 'uber' as const,
  offerValue: 23.47,
  pickupDistanceKm: 1.3,
  pickupTimeMinutes: 5,
  tripDistanceKm: 6.8,
  tripTimeMinutes: 12,
  distanceMode: 'total' as const,
}

describe('calculateRideAnalysis', () => {
  it('calcula distância total, R$/km, R$/hora e lucro sem arredondar internamente', () => {
    const result = calculateRideAnalysis(
      baseInput,
      { profile: DEFAULT_PROFILES.balanced, costPerKm: 0.75, preferredDistanceMode: 'total' },
      { id: 'ride-1', createdAt: '2026-07-28T12:00:00.000Z' },
    )

    expect(result.consideredDistanceKm).toBeCloseTo(8.1)
    expect(result.consideredTimeMinutes).toBe(17)
    expect(result.valuePerKm).toBeCloseTo(23.47 / 8.1)
    expect(result.valuePerHour).toBeCloseTo(23.47 / (17 / 60))
    expect(result.estimatedProfit).toBeCloseTo(23.47 - 8.1 * 0.75)
    expect(result.classification).toBe('good')
  })

  it('usa somente o trecho da viagem quando distanceMode é trip', () => {
    const result = calculateRideAnalysis(
      { ...baseInput, distanceMode: 'trip' },
      { profile: DEFAULT_PROFILES.balanced, costPerKm: 0.75, preferredDistanceMode: 'trip' },
      { id: 'ride-2', createdAt: '2026-07-28T12:00:00.000Z' },
    )
    expect(result.consideredDistanceKm).toBe(6.8)
    expect(result.consideredTimeMinutes).toBe(12)
  })

  it.each([
    [{ minValuePerKm: 2, minValuePerHour: 35, minProfit: 15 }, 'good'],
    [{ minValuePerKm: 3, minValuePerHour: 35, minProfit: 15 }, 'warning'],
    [{ minValuePerKm: 3, minValuePerHour: 90, minProfit: 15 }, 'bad'],
  ] as const)('classifica pela quantidade de critérios atingidos', (limits, expected) => {
    const result = calculateRideAnalysis(
      baseInput,
      {
        profile: { name: 'Personalizado', ...limits },
        costPerKm: 0.75,
        preferredDistanceMode: 'total',
      },
      { id: 'ride-3', createdAt: '2026-07-28T12:00:00.000Z' },
    )
    expect(result.classification).toBe(expected)
  })
})
```

- [ ] **Step 2: Executar os testes para confirmar a falha**

Run: `npm test -- tests/unit/domain/calculations.spec.ts`
Expected: FAIL por módulos ausentes.

- [ ] **Step 3: Implementar perfis e cálculo puro**

```ts
// src/domain/profiles.ts
import type { ThresholdProfile } from './models'

export const DEFAULT_PROFILES = {
  economical: { name: 'Econômico', minValuePerKm: 1.5, minValuePerHour: 25, minProfit: 8 },
  balanced: { name: 'Equilibrado', minValuePerKm: 2, minValuePerHour: 35, minProfit: 15 },
  demanding: { name: 'Exigente', minValuePerKm: 2.5, minValuePerHour: 45, minProfit: 25 },
} satisfies Record<string, ThresholdProfile>
```

```ts
// src/domain/calculations.ts
import type { AppSettings, Classification, RideAnalysis, RideInput } from './models'

export interface AnalysisMetadata { id: string; createdAt: string }

export function validateRideInput(input: RideInput, costPerKm: number | null): string[] {
  const errors: string[] = []
  const distance = input.distanceMode === 'trip'
    ? input.tripDistanceKm
    : input.pickupDistanceKm + input.tripDistanceKm
  const time = input.distanceMode === 'trip'
    ? input.tripTimeMinutes
    : input.pickupTimeMinutes + input.tripTimeMinutes

  if (input.platform === 'unknown') errors.push('Selecione Uber ou 99.')
  if (!Number.isFinite(input.offerValue) || input.offerValue <= 0) errors.push('Informe um valor de oferta maior que zero.')
  if (!Number.isFinite(distance) || distance <= 0) errors.push('Informe uma distância considerada maior que zero.')
  if (!Number.isFinite(time) || time <= 0) errors.push('Informe um tempo considerado maior que zero.')
  if (costPerKm === null || !Number.isFinite(costPerKm) || costPerKm < 0) errors.push('Informe um custo por km válido.')
  return errors
}

function classify(valuePerKm: number, valuePerHour: number, profit: number, settings: AppSettings): Classification {
  const hits = [
    valuePerKm >= settings.profile.minValuePerKm,
    valuePerHour >= settings.profile.minValuePerHour,
    profit >= settings.profile.minProfit,
  ].filter(Boolean).length
  return hits === 3 ? 'good' : hits === 2 ? 'warning' : 'bad'
}

export function calculateRideAnalysis(
  input: RideInput,
  settings: AppSettings & { costPerKm: number },
  metadata: AnalysisMetadata,
): RideAnalysis {
  const consideredDistanceKm = input.distanceMode === 'trip'
    ? input.tripDistanceKm
    : input.pickupDistanceKm + input.tripDistanceKm
  const consideredTimeMinutes = input.distanceMode === 'trip'
    ? input.tripTimeMinutes
    : input.pickupTimeMinutes + input.tripTimeMinutes
  const valuePerKm = input.offerValue / consideredDistanceKm
  const valuePerHour = input.offerValue / (consideredTimeMinutes / 60)
  const estimatedProfit = input.offerValue - consideredDistanceKm * settings.costPerKm

  return {
    ...input,
    ...metadata,
    consideredDistanceKm,
    consideredTimeMinutes,
    costPerKm: settings.costPerKm,
    valuePerKm,
    valuePerHour,
    estimatedProfit,
    classification: classify(valuePerKm, valuePerHour, estimatedProfit, settings),
    profileSnapshot: { ...settings.profile },
  }
}
```

- [ ] **Step 4: Escrever e implementar testes de números pt-BR**

```ts
// tests/unit/domain/number-format.spec.ts
import { describe, expect, it } from 'vitest'
import { formatCurrency, formatDecimal, formatDuration, parsePtBrNumber } from '../../../src/domain/number-format'

describe('number-format', () => {
  it('interpreta números com vírgula decimal e separador de milhar', () => {
    expect(parsePtBrNumber('R$ 1.234,56')).toBe(1234.56)
    expect(parsePtBrNumber('12,1 km')).toBe(12.1)
  })

  it('formata valores para o card', () => {
    expect(formatCurrency(41.5)).toBe('41,50')
    expect(formatDecimal(12.14, 1)).toBe('12,1')
    expect(formatDuration(95)).toBe('1h35m')
  })
})
```

```ts
// src/domain/number-format.ts
export function parsePtBrNumber(value: string): number | null {
  const normalized = value
    .replace(/R\$/gi, '')
    .replace(/[^0-9,.-]/g, '')
    .replace(/\.(?=\d{3}(?:\D|$))/g, '')
    .replace(',', '.')
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
}

export function formatDecimal(value: number, digits: number): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
}

export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return hours > 0 ? `${hours}h${String(remainder).padStart(2, '0')}m` : `${remainder}min`
}
```

- [ ] **Step 5: Executar todos os testes de domínio**

Run: `npm test -- tests/unit/domain`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain tests/unit/domain
git commit -m "feat: add ride profitability calculations"
```

---

### Task 3: Normalização e parsers de ofertas Uber/99

**Files:**
- Create: `src/domain/parsers/normalize-ocr.ts`
- Create: `src/domain/parsers/platform.ts`
- Create: `src/domain/parsers/uber.ts`
- Create: `src/domain/parsers/ninety-nine.ts`
- Create: `src/domain/parsers/index.ts`
- Create: `tests/fixtures/ocr/uber-basic.txt`
- Create: `tests/fixtures/ocr/99-basic.txt`
- Create: `tests/unit/domain/parsers.spec.ts`

**Interfaces:**
- Consumes: `Platform`, `RideInput` e `DistanceMode` de `src/domain/models.ts`.
- Produces: `ParsedOffer`, `normalizeOcrText(text)`, `detectPlatform(text)` e `parseOfferText(text, preferredMode)`.

- [ ] **Step 1: Criar fixtures realistas e testes do parser**

```text
# tests/fixtures/ocr/uber-basic.txt
UberX
R$ 23,47
5 min (1,3 km) até o passageiro
12 min (6,8 km) viagem
Rua A, 123
```

```text
# tests/fixtures/ocr/99-basic.txt
99Pop
R$ 18,20
3 min • 0,9 km até embarque
14 min • 5,6 km corrida
```

```ts
// tests/unit/domain/parsers.spec.ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseOfferText } from '../../../src/domain/parsers'

const fixture = (name: string) => readFileSync(new URL(`../../fixtures/ocr/${name}`, import.meta.url), 'utf8')

describe('parseOfferText', () => {
  it('extrai oferta Uber em dois trechos', () => {
    const result = parseOfferText(fixture('uber-basic.txt'), 'total')
    expect(result.input).toEqual({
      platform: 'uber',
      offerValue: 23.47,
      pickupDistanceKm: 1.3,
      pickupTimeMinutes: 5,
      tripDistanceKm: 6.8,
      tripTimeMinutes: 12,
      distanceMode: 'total',
    })
    expect(result.missingFields).toEqual([])
  })

  it('extrai oferta 99 em dois trechos', () => {
    const result = parseOfferText(fixture('99-basic.txt'), 'trip')
    expect(result.input.platform).toBe('99')
    expect(result.input.offerValue).toBe(18.2)
    expect(result.input.pickupDistanceKm).toBe(0.9)
    expect(result.input.tripDistanceKm).toBe(5.6)
    expect(result.input.distanceMode).toBe('trip')
  })

  it('marca campos ausentes sem inventar valores', () => {
    const result = parseOfferText('Uber\nR$ 20,00\n10 min', 'total')
    expect(result.missingFields).toEqual(expect.arrayContaining([
      'pickupDistanceKm', 'tripDistanceKm', 'tripTimeMinutes',
    ]))
  })
})
```

- [ ] **Step 2: Executar os testes para confirmar a falha**

Run: `npm test -- tests/unit/domain/parsers.spec.ts`
Expected: FAIL por módulos ausentes.

- [ ] **Step 3: Implementar normalização e detecção da plataforma**

```ts
// src/domain/parsers/normalize-ocr.ts
export function normalizeOcrText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/\r/g, '\n')
    .replace(/[•·]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim()
}
```

```ts
// src/domain/parsers/platform.ts
import type { Platform } from '../models'

export function detectPlatform(text: string): Platform {
  if (/\b99(?:pop)?\b/i.test(text)) return '99'
  if (/\buber(?:x|comfort|black)?\b/i.test(text)) return 'uber'
  return 'unknown'
}
```

- [ ] **Step 4: Implementar extratores específicos e fachada**

```ts
// src/domain/parsers/uber.ts
import { parsePtBrNumber } from '../number-format'

export interface Segment { timeMinutes: number; distanceKm: number }

export function extractUber(text: string): { offerValue: number | null; segments: Segment[] } {
  const money = text.match(/R\$\s*([\d.]+,\d{2})/i)?.[1] ?? null
  const segments = [...text.matchAll(/(\d+)\s*min[^\d]{0,12}([\d.,]+)\s*km/gi)]
    .map((match) => ({
      timeMinutes: Number(match[1]),
      distanceKm: parsePtBrNumber(match[2]) ?? Number.NaN,
    }))
    .filter((segment) => Number.isFinite(segment.distanceKm))
  return { offerValue: money ? parsePtBrNumber(money) : null, segments }
}
```

```ts
// src/domain/parsers/ninety-nine.ts
import { parsePtBrNumber } from '../number-format'
import type { Segment } from './uber'

export function extractNinetyNine(text: string): { offerValue: number | null; segments: Segment[] } {
  const money = text.match(/R\$\s*([\d.]+,\d{2})/i)?.[1] ?? null
  const segments = [...text.matchAll(/(\d+)\s*min[^\d]{0,12}([\d.,]+)\s*km/gi)]
    .map((match) => ({ timeMinutes: Number(match[1]), distanceKm: parsePtBrNumber(match[2]) ?? Number.NaN }))
    .filter((segment) => Number.isFinite(segment.distanceKm))
  return { offerValue: money ? parsePtBrNumber(money) : null, segments }
}
```

```ts
// src/domain/parsers/index.ts
import type { DistanceMode, Platform, RideInput } from '../models'
import { normalizeOcrText } from './normalize-ocr'
import { detectPlatform } from './platform'
import { extractUber } from './uber'
import { extractNinetyNine } from './ninety-nine'

export type RideInputField = Exclude<keyof RideInput, 'platform' | 'distanceMode'>
export interface ParsedOffer {
  input: RideInput
  missingFields: RideInputField[]
  sourceText: string
}

export function parseOfferText(rawText: string, preferredMode: DistanceMode): ParsedOffer {
  const text = normalizeOcrText(rawText)
  const platform: Platform = detectPlatform(text)
  const extracted = platform === '99' ? extractNinetyNine(text) : extractUber(text)
  const [pickup, trip] = extracted.segments
  const input: RideInput = {
    platform,
    offerValue: extracted.offerValue ?? Number.NaN,
    pickupDistanceKm: pickup?.distanceKm ?? Number.NaN,
    pickupTimeMinutes: pickup?.timeMinutes ?? Number.NaN,
    tripDistanceKm: trip?.distanceKm ?? Number.NaN,
    tripTimeMinutes: trip?.timeMinutes ?? Number.NaN,
    distanceMode: preferredMode,
  }
  const numericFields: RideInputField[] = [
    'offerValue', 'pickupDistanceKm', 'pickupTimeMinutes', 'tripDistanceKm', 'tripTimeMinutes',
  ]
  return {
    input,
    missingFields: numericFields.filter((field) => !Number.isFinite(input[field])),
    sourceText: text,
  }
}
```

- [ ] **Step 5: Executar parser tests e adicionar casos de OCR degradado**

Adicione ao teste:

```ts
it('normaliza ponto médio e espaços duplicados', () => {
  const result = parseOfferText('99 Pop\nR$ 15,90\n4 min  ·  1,1 km\n9 min • 4,2 km', 'total')
  expect(result.input.pickupDistanceKm).toBe(1.1)
  expect(result.input.tripDistanceKm).toBe(4.2)
})
```

Run: `npm test -- tests/unit/domain/parsers.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain/parsers tests/fixtures tests/unit/domain/parsers.spec.ts
git commit -m "feat: parse uber and 99 offer text"
```

---

### Task 4: IndexedDB, configurações e histórico limitado

**Files:**
- Create: `src/application/ports.ts`
- Create: `src/infrastructure/db.ts`
- Create: `src/infrastructure/analysis-repository.ts`
- Create: `src/infrastructure/settings-repository.ts`
- Create: `tests/unit/infrastructure/repositories.spec.ts`

**Interfaces:**
- Consumes: `RideAnalysis`, `AppSettings` de `src/domain/models.ts`; `DEFAULT_PROFILES` de `src/domain/profiles.ts`.
- Produces: `AnalysisRepository`, `SettingsRepository`, `IndexedDbAnalysisRepository`, `IndexedDbSettingsRepository`, `openRideDatabase()`.

- [ ] **Step 1: Escrever testes de persistência e limite de 20**

```ts
// tests/unit/infrastructure/repositories.spec.ts
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { deleteDB } from 'idb'
import { IndexedDbAnalysisRepository } from '../../../src/infrastructure/analysis-repository'
import { IndexedDbSettingsRepository } from '../../../src/infrastructure/settings-repository'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'
import type { RideAnalysis } from '../../../src/domain/models'

const analysis = (index: number): RideAnalysis => ({
  id: `ride-${index}`,
  createdAt: new Date(Date.UTC(2026, 6, 28, 12, index)).toISOString(),
  platform: 'uber', offerValue: 20, pickupDistanceKm: 1, pickupTimeMinutes: 5,
  tripDistanceKm: 5, tripTimeMinutes: 10, distanceMode: 'total',
  consideredDistanceKm: 6, consideredTimeMinutes: 15, costPerKm: 0.75,
  valuePerKm: 20 / 6, valuePerHour: 80, estimatedProfit: 15.5,
  classification: 'good', profileSnapshot: DEFAULT_PROFILES.balanced,
})

beforeEach(async () => { await deleteDB('ride-analyzer') })

describe('IndexedDbAnalysisRepository', () => {
  it('mantém somente as 20 análises mais recentes', async () => {
    const repository = new IndexedDbAnalysisRepository()
    for (let index = 0; index < 21; index += 1) await repository.save(analysis(index))
    const all = await repository.listRecent(20)
    expect(all).toHaveLength(20)
    expect(all[0].id).toBe('ride-20')
    expect(all.at(-1)?.id).toBe('ride-1')
  })
})

describe('IndexedDbSettingsRepository', () => {
  it('retorna configuração inicial sem custo por km oculto', async () => {
    const repository = new IndexedDbSettingsRepository()
    const settings = await repository.load()
    expect(settings.profile).toEqual(DEFAULT_PROFILES.balanced)
    expect(settings.costPerKm).toBeNull()
    expect(settings.preferredDistanceMode).toBe('total')
  })
})
```

- [ ] **Step 2: Executar os testes para confirmar a falha**

Run: `npm test -- tests/unit/infrastructure/repositories.spec.ts`
Expected: FAIL por repositórios ausentes.

- [ ] **Step 3: Definir portas e banco tipado**

```ts
// src/application/ports.ts
import type { AppSettings, RideAnalysis } from '../domain/models'

export interface AnalysisRepository {
  save(analysis: RideAnalysis): Promise<void>
  listRecent(limit: number): Promise<RideAnalysis[]>
  update(analysis: RideAnalysis): Promise<void>
  delete(id: string): Promise<void>
  clear(): Promise<void>
}

export interface SettingsRepository {
  load(): Promise<AppSettings>
  save(settings: AppSettings): Promise<void>
}

export interface OcrService {
  recognize(image: File): Promise<string>
}
```

```ts
// src/infrastructure/db.ts
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AppSettings, RideAnalysis } from '../domain/models'

interface RideDb extends DBSchema {
  analyses: {
    key: string
    value: RideAnalysis
    indexes: { 'by-created-at': string }
  }
  settings: { key: 'current'; value: AppSettings }
}

let databasePromise: Promise<IDBPDatabase<RideDb>> | null = null

export function openRideDatabase(): Promise<IDBPDatabase<RideDb>> {
  databasePromise ??= openDB<RideDb>('ride-analyzer', 1, {
    upgrade(database) {
      const analyses = database.createObjectStore('analyses', { keyPath: 'id' })
      analyses.createIndex('by-created-at', 'createdAt')
      database.createObjectStore('settings')
    },
  })
  return databasePromise
}
```

- [ ] **Step 4: Implementar os repositórios**

```ts
// src/infrastructure/analysis-repository.ts
import type { AnalysisRepository } from '../application/ports'
import type { RideAnalysis } from '../domain/models'
import { openRideDatabase } from './db'

export class IndexedDbAnalysisRepository implements AnalysisRepository {
  async save(analysis: RideAnalysis): Promise<void> {
    const database = await openRideDatabase()
    await database.put('analyses', analysis)
    const all = await this.listRecent(Number.MAX_SAFE_INTEGER)
    const stale = all.slice(20)
    const transaction = database.transaction('analyses', 'readwrite')
    await Promise.all(stale.map((item) => transaction.store.delete(item.id)))
    await transaction.done
  }

  async listRecent(limit: number): Promise<RideAnalysis[]> {
    const database = await openRideDatabase()
    const all = await database.getAllFromIndex('analyses', 'by-created-at')
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)
  }

  async update(analysis: RideAnalysis): Promise<void> { await (await openRideDatabase()).put('analyses', analysis) }
  async delete(id: string): Promise<void> { await (await openRideDatabase()).delete('analyses', id) }
  async clear(): Promise<void> { await (await openRideDatabase()).clear('analyses') }
}
```

```ts
// src/infrastructure/settings-repository.ts
import type { SettingsRepository } from '../application/ports'
import type { AppSettings } from '../domain/models'
import { DEFAULT_PROFILES } from '../domain/profiles'
import { openRideDatabase } from './db'

const DEFAULT_SETTINGS: AppSettings = {
  profile: DEFAULT_PROFILES.balanced,
  costPerKm: null,
  preferredDistanceMode: 'total',
}

export class IndexedDbSettingsRepository implements SettingsRepository {
  async load(): Promise<AppSettings> {
    return (await (await openRideDatabase()).get('settings', 'current')) ?? structuredClone(DEFAULT_SETTINGS)
  }

  async save(settings: AppSettings): Promise<void> {
    await (await openRideDatabase()).put('settings', structuredClone(settings), 'current')
  }
}
```

- [ ] **Step 5: Executar testes e corrigir o cache do banco nos testes**

Exporte de `db.ts`:

```ts
export async function resetRideDatabaseForTests(): Promise<void> {
  if (databasePromise) (await databasePromise).close()
  databasePromise = null
}
```

Chame `await resetRideDatabaseForTests()` no `beforeEach`, antes de `deleteDB`, para fechar a conexão anterior e impedir reutilização do banco em cache.

Run: `npm test -- tests/unit/infrastructure/repositories.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/application/ports.ts src/infrastructure tests/unit/infrastructure
git commit -m "feat: persist settings and recent analyses locally"
```

---

### Task 5: Serviço de análise, fragmento de URL e OCR local

**Files:**
- Create: `src/application/analyze-offer.ts`
- Create: `src/application/import-fragment.ts`
- Create: `src/infrastructure/ocr/tesseract-ocr.ts`
- Create: `tests/unit/application/analyze-offer.spec.ts`
- Create: `tests/unit/application/import-fragment.spec.ts`
- Create: `tests/unit/infrastructure/tesseract-ocr.spec.ts`

**Interfaces:**
- Consumes: `parseOfferText`, `calculateRideAnalysis`, `validateRideInput`, `AppSettings`, `OcrService`.
- Produces: `analyzeOfferText(text, settings, metadata)`, `consumeImportFragment(locationLike, historyLike)`, `TesseractOcrService.recognize(file)`.

- [ ] **Step 1: Escrever testes do serviço de análise**

```ts
// tests/unit/application/analyze-offer.spec.ts
import { describe, expect, it } from 'vitest'
import { analyzeOfferText } from '../../../src/application/analyze-offer'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

const settings = { profile: DEFAULT_PROFILES.balanced, costPerKm: 0.75, preferredDistanceMode: 'total' as const }

describe('analyzeOfferText', () => {
  it('retorna análise quando todos os campos são válidos', () => {
    const result = analyzeOfferText(
      'UberX\nR$ 23,47\n5 min (1,3 km)\n12 min (6,8 km)',
      settings,
      { id: 'ride-1', createdAt: '2026-07-28T12:00:00.000Z' },
    )
    expect(result.analysis?.platform).toBe('uber')
    expect(result.errors).toEqual([])
  })

  it('preserva campos extraídos e retorna erros para abrir correção', () => {
    const result = analyzeOfferText('Uber\nR$ 20,00\n10 min', settings, { id: 'ride-2', createdAt: '2026-07-28T12:00:00.000Z' })
    expect(result.analysis).toBeNull()
    expect(result.draft.offerValue).toBe(20)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: Implementar `analyzeOfferText`**

```ts
// src/application/analyze-offer.ts
import { calculateRideAnalysis, validateRideInput, type AnalysisMetadata } from '../domain/calculations'
import type { AppSettings, RideAnalysis, RideInput } from '../domain/models'
import { parseOfferText } from '../domain/parsers'

export interface AnalyzeOfferResult {
  draft: RideInput
  analysis: RideAnalysis | null
  errors: string[]
  missingFields: string[]
}

export function analyzeOfferText(text: string, settings: AppSettings, metadata: AnalysisMetadata): AnalyzeOfferResult {
  const parsed = parseOfferText(text, settings.preferredDistanceMode)
  const errors = validateRideInput(parsed.input, settings.costPerKm)
  if (errors.length > 0 || settings.costPerKm === null) {
    return { draft: parsed.input, analysis: null, errors, missingFields: parsed.missingFields }
  }
  return {
    draft: parsed.input,
    analysis: calculateRideAnalysis(parsed.input, { ...settings, costPerKm: settings.costPerKm }, metadata),
    errors: [],
    missingFields: [],
  }
}
```

- [ ] **Step 3: Escrever teste do fragmento e confirmar limpeza imediata**

```ts
// tests/unit/application/import-fragment.spec.ts
import { describe, expect, it, vi } from 'vitest'
import { consumeImportFragment } from '../../../src/application/import-fragment'

describe('consumeImportFragment', () => {
  it('decodifica #import e remove o fragmento da URL', () => {
    const replaceState = vi.fn()
    const text = consumeImportFragment(
      { hash: `#import=${encodeURIComponent('Uber\nR$ 20,00')}`, pathname: '/app/', search: '?x=1' },
      { replaceState },
    )
    expect(text).toBe('Uber\nR$ 20,00')
    expect(replaceState).toHaveBeenCalledWith(null, '', '/app/?x=1')
  })
})
```

```ts
// src/application/import-fragment.ts
interface LocationLike { hash: string; pathname: string; search: string }
interface HistoryLike { replaceState(data: unknown, unused: string, url?: string): void }

export function consumeImportFragment(location: LocationLike, history: HistoryLike): string | null {
  const match = location.hash.match(/^#import=(.*)$/s)
  if (!match) return null
  let decoded: string | null = null
  try { decoded = decodeURIComponent(match[1]) } catch { decoded = null }
  history.replaceState(null, '', `${location.pathname}${location.search}`)
  return decoded
}
```

- [ ] **Step 4: Implementar OCR local com interface testável**

```ts
// src/infrastructure/ocr/tesseract-ocr.ts
import { createWorker, type Worker } from 'tesseract.js'
import type { OcrService } from '../../application/ports'

export type WorkerFactory = () => Promise<Worker>

export class TesseractOcrService implements OcrService {
  constructor(private readonly create: WorkerFactory = () => createWorker('por')) {}

  async recognize(image: File): Promise<string> {
    const worker = await this.create()
    try {
      const result = await worker.recognize(image)
      return result.data.text
    } finally {
      await worker.terminate()
    }
  }
}
```

```ts
// tests/unit/infrastructure/tesseract-ocr.spec.ts
import { describe, expect, it, vi } from 'vitest'
import { TesseractOcrService } from '../../../src/infrastructure/ocr/tesseract-ocr'

describe('TesseractOcrService', () => {
  it('encerra o worker depois do OCR', async () => {
    const terminate = vi.fn().mockResolvedValue(undefined)
    const worker = { recognize: vi.fn().mockResolvedValue({ data: { text: 'Uber R$ 20,00' } }), terminate }
    const service = new TesseractOcrService(async () => worker as never)
    const text = await service.recognize(new File(['image'], 'offer.png', { type: 'image/png' }))
    expect(text).toBe('Uber R$ 20,00')
    expect(terminate).toHaveBeenCalledOnce()
  })
})
```

- [ ] **Step 5: Executar testes de aplicação e infraestrutura**

Run: `npm test -- tests/unit/application tests/unit/infrastructure/tesseract-ocr.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/application src/infrastructure/ocr tests/unit/application tests/unit/infrastructure/tesseract-ocr.spec.ts
git commit -m "feat: import and analyze shared offer text"
```

---

### Task 6: Stores Pinia e tolerância a falhas de armazenamento

**Files:**
- Create: `src/stores/settings.ts`
- Create: `src/stores/analyses.ts`
- Create: `tests/unit/stores/settings.spec.ts`
- Create: `tests/unit/stores/analyses.spec.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: repositórios definidos em `src/application/ports.ts`, cálculo de `src/domain/calculations.ts`.
- Produces: `useSettingsStore` e `useAnalysesStore`.

- [ ] **Step 1: Escrever teste das configurações obrigatórias**

```ts
// tests/unit/stores/settings.spec.ts
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettingsStore } from '../../../src/stores/settings'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

beforeEach(() => setActivePinia(createPinia()))

describe('settings store', () => {
  it('exige custo por km antes da primeira análise e persiste alterações', async () => {
    const repository = {
      load: vi.fn().mockResolvedValue({ profile: DEFAULT_PROFILES.balanced, costPerKm: null, preferredDistanceMode: 'total' }),
      save: vi.fn().mockResolvedValue(undefined),
    }
    const store = useSettingsStore()
    await store.initialize(repository)
    expect(store.isReadyForAnalysis).toBe(false)
    await store.setCostPerKm(0.75)
    expect(store.isReadyForAnalysis).toBe(true)
    expect(repository.save).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Implementar `useSettingsStore`**

```ts
// src/stores/settings.ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { SettingsRepository } from '../application/ports'
import type { AppSettings, DistanceMode, ThresholdProfile } from '../domain/models'
import { DEFAULT_PROFILES } from '../domain/profiles'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>({ profile: DEFAULT_PROFILES.balanced, costPerKm: null, preferredDistanceMode: 'total' })
  const repository = ref<SettingsRepository | null>(null)
  const isReadyForAnalysis = computed(() => settings.value.costPerKm !== null && settings.value.costPerKm >= 0)

  async function initialize(value: SettingsRepository): Promise<void> {
    repository.value = value
    settings.value = await value.load()
  }
  async function persist(): Promise<void> { if (repository.value) await repository.value.save(settings.value) }
  async function setCostPerKm(value: number): Promise<void> { settings.value.costPerKm = value; await persist() }
  async function setProfile(value: ThresholdProfile): Promise<void> { settings.value.profile = { ...value }; await persist() }
  async function setDistanceMode(value: DistanceMode): Promise<void> { settings.value.preferredDistanceMode = value; await persist() }

  return { settings, isReadyForAnalysis, initialize, setCostPerKm, setProfile, setDistanceMode }
})
```

- [ ] **Step 3: Escrever teste do histórico e do snapshot**

```ts
// tests/unit/stores/analyses.spec.ts
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAnalysesStore } from '../../../src/stores/analyses'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

beforeEach(() => setActivePinia(createPinia()))

describe('analyses store', () => {
  it('mantém resultado em memória quando o IndexedDB falha', async () => {
    const repository = {
      listRecent: vi.fn().mockResolvedValue([]),
      save: vi.fn().mockRejectedValue(new Error('quota')),
      update: vi.fn(), delete: vi.fn(), clear: vi.fn(),
    }
    const store = useAnalysesStore()
    await store.initialize(repository)
    await store.analyzeText('Uber\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km', {
      profile: DEFAULT_PROFILES.balanced, costPerKm: 0.75, preferredDistanceMode: 'total',
    })
    expect(store.current?.offerValue).toBe(23.47)
    expect(store.storageWarning).toContain('histórico')
  })
})
```

- [ ] **Step 4: Implementar `useAnalysesStore` com dependências explícitas**

```ts
// src/stores/analyses.ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { AnalysisRepository } from '../application/ports'
import { analyzeOfferText } from '../application/analyze-offer'
import { calculateRideAnalysis, validateRideInput } from '../domain/calculations'
import type { AppSettings, RideAnalysis, RideInput } from '../domain/models'

export const useAnalysesStore = defineStore('analyses', () => {
  const items = ref<RideAnalysis[]>([])
  const activeIndex = ref(0)
  const draft = ref<RideInput | null>(null)
  const correctionErrors = ref<string[]>([])
  const storageWarning = ref('')
  const repository = ref<AnalysisRepository | null>(null)
  const correctionTargetId = ref<string | null>(null)
  const current = computed(() => items.value[activeIndex.value] ?? null)

  async function initialize(value: AnalysisRepository): Promise<void> {
    repository.value = value
    try { items.value = await value.listRecent(20) }
    catch { storageWarning.value = 'O histórico não pôde ser carregado neste aparelho.' }
  }

  async function analyzeText(text: string, settings: AppSettings): Promise<void> {
    const metadata = { id: crypto.randomUUID(), createdAt: new Date().toISOString() }
    const result = analyzeOfferText(text, settings, metadata)
    draft.value = result.draft
    correctionTargetId.value = null
    correctionErrors.value = result.errors
    if (!result.analysis) return
    items.value = [result.analysis, ...items.value].slice(0, 20)
    activeIndex.value = 0
    try { await repository.value?.save(result.analysis) }
    catch { storageWarning.value = 'A análise foi calculada, mas não pôde ser salva no histórico.' }
  }

  async function correct(input: RideInput, settings: AppSettings): Promise<boolean> {
    const errors = validateRideInput(input, settings.costPerKm)
    correctionErrors.value = errors
    if (errors.length > 0 || settings.costPerKm === null) return false
    const existing = correctionTargetId.value
      ? items.value.find((item) => item.id === correctionTargetId.value) ?? null
      : null
    const metadata = existing
      ? { id: existing.id, createdAt: existing.createdAt }
      : { id: crypto.randomUUID(), createdAt: new Date().toISOString() }
    const updated = calculateRideAnalysis(input, { ...settings, costPerKm: settings.costPerKm }, metadata)
    if (existing) {
      const index = items.value.findIndex((item) => item.id === existing.id)
      items.value.splice(index, 1, updated)
      activeIndex.value = index
    } else {
      items.value = [updated, ...items.value].slice(0, 20)
      activeIndex.value = 0
    }
    draft.value = input
    correctionTargetId.value = updated.id
    try { existing ? await repository.value?.update(updated) : await repository.value?.save(updated) }
    catch { storageWarning.value = 'A correção foi aplicada, mas não pôde ser salva no histórico.' }
    return true
  }

  function beginCorrection(): void {
    if (!current.value) return
    draft.value = {
      platform: current.value.platform, offerValue: current.value.offerValue,
      pickupDistanceKm: current.value.pickupDistanceKm, pickupTimeMinutes: current.value.pickupTimeMinutes,
      tripDistanceKm: current.value.tripDistanceKm, tripTimeMinutes: current.value.tripTimeMinutes,
      distanceMode: current.value.distanceMode,
    }
    correctionTargetId.value = current.value.id
  }

  async function deleteCurrent(): Promise<void> {
    if (!current.value) return
    const id = current.value.id
    items.value.splice(activeIndex.value, 1)
    activeIndex.value = Math.min(activeIndex.value, Math.max(0, items.value.length - 1))
    await repository.value?.delete(id)
  }

  async function clearHistory(): Promise<void> {
    items.value = []
    activeIndex.value = 0
    await repository.value?.clear()
  }

  function previous(): void { if (activeIndex.value < items.value.length - 1) activeIndex.value += 1 }
  function next(): void { if (activeIndex.value > 0) activeIndex.value -= 1 }

  return { items, activeIndex, current, draft, correctionErrors, storageWarning, initialize, analyzeText, correct, beginCorrection, deleteCurrent, clearHistory, previous, next }
})
```

- [ ] **Step 5: Executar testes dos stores**

Run: `npm test -- tests/unit/stores`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/stores src/main.ts tests/unit/stores
git commit -m "feat: coordinate local settings and analyses"
```

---

### Task 7: Card de resultado fiel ao layout aprovado

**Files:**
- Create: `src/components/ResultCard.vue`
- Create: `tests/components/ResultCard.spec.ts`
- Modify: `src/assets/base.css`

**Interfaces:**
- Consumes: `RideAnalysis`; funções de `number-format.ts`.
- Produces: componente `<ResultCard :analysis="analysis" />` e evento `open-correction`.

- [ ] **Step 1: Escrever testes das três classificações e conteúdo mínimo**

```ts
// tests/components/ResultCard.spec.ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ResultCard from '../../src/components/ResultCard.vue'
import { DEFAULT_PROFILES } from '../../src/domain/profiles'
import type { RideAnalysis } from '../../src/domain/models'

const analysis: RideAnalysis = {
  id: '1', createdAt: '2026-07-28T12:00:00.000Z', platform: '99', offerValue: 21.4,
  pickupDistanceKm: 1, pickupTimeMinutes: 5, tripDistanceKm: 11.1, tripTimeMinutes: 30,
  distanceMode: 'total', consideredDistanceKm: 12.1, consideredTimeMinutes: 35,
  costPerKm: 0, valuePerKm: 1.92, valuePerHour: 41.5, estimatedProfit: 21.4,
  classification: 'warning', profileSnapshot: DEFAULT_PROFILES.balanced,
}

describe('ResultCard', () => {
  it('mostra somente os indicadores aprovados', () => {
    const wrapper = mount(ResultCard, { props: { analysis } })
    expect(wrapper.text()).toContain('Pense duas vezes')
    expect(wrapper.text()).toContain('R$/Km')
    expect(wrapper.text()).toContain('1,92')
    expect(wrapper.text()).toContain('R$/Hora')
    expect(wrapper.text()).toContain('41,50')
    expect(wrapper.text()).toContain('Lucro')
    expect(wrapper.text()).toContain('21,40')
    expect(wrapper.text()).toContain('35min · 12,1km')
    expect(wrapper.find('[data-testid="platform-99"]').exists()).toBe(true)
  })

  it('emite abertura da correção ao tocar no card', async () => {
    const wrapper = mount(ResultCard, { props: { analysis } })
    await wrapper.get('[data-testid="result-card"]').trigger('click')
    expect(wrapper.emitted('open-correction')).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Executar teste para confirmar a falha**

Run: `npm test -- tests/components/ResultCard.spec.ts`
Expected: FAIL porque o componente não existe.

- [ ] **Step 3: Implementar o componente**

```vue
<!-- src/components/ResultCard.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import type { RideAnalysis } from '../domain/models'
import { formatCurrency, formatDecimal, formatDuration } from '../domain/number-format'

const props = defineProps<{ analysis: RideAnalysis }>()
defineEmits<{ 'open-correction': [] }>()

const title = computed(() => ({ good: 'Oferta Boa', warning: 'Pense duas vezes', bad: 'Oferta Ruim' })[props.analysis.classification])
</script>

<template>
  <section class="result" :class="`result--${analysis.classification}`">
    <h1 class="result__title">{{ title }}</h1>
    <button data-testid="result-card" class="result__card" type="button" @click="$emit('open-correction')">
      <span class="metric"><small>R$/Km</small><strong>{{ formatCurrency(analysis.valuePerKm) }}</strong></span>
      <span class="metric"><small>R$/Hora</small><strong>{{ formatCurrency(analysis.valuePerHour) }}</strong></span>
      <span class="metric"><small>Lucro</small><strong>{{ formatCurrency(analysis.estimatedProfit) }}</strong></span>
      <span class="result__summary">
        <b v-if="analysis.platform === '99'" data-testid="platform-99" class="platform platform--99">99</b>
        <b v-else data-testid="platform-uber" class="platform platform--uber">U</b>
        {{ formatDuration(analysis.consideredTimeMinutes) }} · {{ formatDecimal(analysis.consideredDistanceKm, 1) }}km
      </span>
    </button>
  </section>
</template>
```

- [ ] **Step 4: Implementar tokens e CSS responsivo**

```css
/* src/assets/base.css */
:root {
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif;
  color: #282828;
  background: #fff7ef;
  --good: #18bf70;
  --warning: #ffb914;
  --bad: #ed6662;
}
* { box-sizing: border-box; }
body { margin: 0; min-width: 320px; min-height: 100vh; background: #fff7ef; }
button, input, select { font: inherit; }
.app-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.result { width: min(100%, 430px); text-align: center; --state: var(--good); }
.result--warning { --state: var(--warning); }
.result--bad { --state: var(--bad); }
.result__title { margin: 0 0 -8px; color: var(--state); font-size: clamp(1.5rem, 7vw, 2rem); }
.result__card { width: 100%; border: 6px solid var(--state); border-radius: 20px; background: #fff; padding: 18px; color: inherit; text-align: left; box-shadow: 0 18px 45px rgb(70 45 30 / 10%); }
.metric { display: inline-grid; width: 33.333%; gap: 3px; padding-left: 12px; border-left: 7px solid var(--state); }
.metric small { color: #777; font-size: .82rem; }
.metric strong { font-size: clamp(1.35rem, 6vw, 1.75rem); line-height: 1; }
.result__summary { display: flex; align-items: center; gap: 7px; margin-top: 16px; font-size: 1.1rem; font-weight: 700; }
.platform { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 7px; font-size: .8rem; }
.platform--99 { background: #ffe000; color: #151515; }
.platform--uber { background: #e83443; color: #fff; }
@media (max-width: 360px) { .result__card { padding: 14px 10px; } .metric { padding-left: 7px; border-left-width: 5px; } }
```

- [ ] **Step 5: Executar teste e build**

Run: `npm test -- tests/components/ResultCard.spec.ts && npm run build`
Expected: PASS e build concluído.

- [ ] **Step 6: Commit**

```bash
git add src/components/ResultCard.vue src/assets/base.css tests/components/ResultCard.spec.ts
git commit -m "feat: add minimal profitability result card"
```

---

### Task 8: Correção, configurações, gestos e fluxo completo da tela

**Files:**
- Create: `src/components/EmptyState.vue`
- Create: `src/components/CorrectionSheet.vue`
- Create: `src/components/SettingsSheet.vue`
- Create: `src/components/StorageWarning.vue`
- Create: `src/composables/use-card-gestures.ts`
- Modify: `src/App.vue`
- Modify: `src/main.ts`
- Create: `tests/components/CorrectionSheet.spec.ts`
- Create: `tests/components/AppFlow.spec.ts`
- Create: `tests/unit/application/card-gestures.spec.ts`

**Interfaces:**
- Consumes: `useSettingsStore`, `useAnalysesStore`, `TesseractOcrService`, repositórios IndexedDB, `consumeImportFragment`.
- Produces: fluxo funcional: importar texto, exigir custo/km, mostrar resultado, corrigir, navegar histórico e abrir configurações por pressão prolongada.

- [ ] **Step 1: Escrever teste da folha de correção**

```ts
// tests/components/CorrectionSheet.spec.ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CorrectionSheet from '../../src/components/CorrectionSheet.vue'

const input = {
  platform: 'uber' as const, offerValue: 23.47,
  pickupDistanceKm: 1.3, pickupTimeMinutes: 5,
  tripDistanceKm: 6.8, tripTimeMinutes: 12,
  distanceMode: 'total' as const,
}

describe('CorrectionSheet', () => {
  it('emite todos os trechos revisados ao recalcular', async () => {
    const wrapper = mount(CorrectionSheet, { props: { modelValue: true, input, errors: [] } })
    await wrapper.get('[name="offerValue"]').setValue('25,00')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('recalculate')?.[0]?.[0]).toMatchObject({ offerValue: 25 })
  })
})
```

- [ ] **Step 2: Implementar folhas modais com `<dialog>`**

`CorrectionSheet.vue` deve copiar a prop para estado local ao abrir, usar `parsePtBrNumber` em todos os campos numéricos e emitir `recalculate` apenas com um `RideInput` completo. `SettingsSheet.vue` deve oferecer os três perfis, campos de limites, custo por km, modo preferido, botão para apagar histórico e uma seção recolhível com as instruções do Atalho. Use este contrato:

```ts
// CorrectionSheet emits
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  recalculate: [input: RideInput]
  delete: []
}>()
```

```ts
// SettingsSheet emits
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  save: [settings: AppSettings]
  'clear-history': []
}>()
```

- [ ] **Step 3: Implementar gestos testáveis**

```ts
// src/composables/use-card-gestures.ts
export interface GestureCallbacks { previous(): void; next(): void; openSettings(): void }

export function createCardGestureHandlers(callbacks: GestureCallbacks, longPressMs = 550) {
  let startX = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  const clear = () => { if (timer) clearTimeout(timer); timer = null }
  return {
    pointerDown(event: PointerEvent) {
      startX = event.clientX
      timer = setTimeout(callbacks.openSettings, longPressMs)
    },
    pointerUp(event: PointerEvent) {
      clear()
      const delta = event.clientX - startX
      if (delta <= -50) callbacks.previous()
      if (delta >= 50) callbacks.next()
    },
    pointerCancel: clear,
  }
}
```

```ts
// tests/unit/application/card-gestures.spec.ts
import { describe, expect, it, vi } from 'vitest'
import { createCardGestureHandlers } from '../../../src/composables/use-card-gestures'

describe('card gestures', () => {
  it('navega para análise anterior ao deslizar para a esquerda', () => {
    const previous = vi.fn()
    const handlers = createCardGestureHandlers({ previous, next: vi.fn(), openSettings: vi.fn() })
    handlers.pointerDown({ clientX: 200 } as PointerEvent)
    handlers.pointerUp({ clientX: 120 } as PointerEvent)
    expect(previous).toHaveBeenCalledOnce()
  })
})
```

- [ ] **Step 4: Orquestrar dependências e importação em `App.vue`**

O `App.vue` deve:

1. inicializar `IndexedDbSettingsRepository` e `IndexedDbAnalysisRepository` em `onMounted`;
2. chamar `consumeImportFragment(window.location, window.history)` antes de qualquer renderização de resultado;
3. abrir configurações quando não houver custo por km e manter o texto importado em `pendingImportText`;
4. chamar `analyses.analyzeText(text, settings.settings)` imediatamente quando houver custo por km, ou logo após salvar o primeiro custo quando `pendingImportText` estiver preenchido;
5. no seletor da galeria, chamar `TesseractOcrService.recognize(file)` e descartar a referência ao arquivo após concluir;
6. abrir correção automaticamente se `analyses.draft` existir sem `analyses.current`;
7. renderizar somente `ResultCard`, `EmptyState`, folhas modais e aviso de armazenamento;
8. aplicar `pointerdown`, `pointerup` e `pointercancel` do composable no contêiner do card.

Use a seguinte inicialização:

```ts
const settingsRepository = new IndexedDbSettingsRepository()
const analysisRepository = new IndexedDbAnalysisRepository()
const ocr = new TesseractOcrService()

onMounted(async () => {
  await Promise.all([
    settings.initialize(settingsRepository),
    analyses.initialize(analysisRepository),
  ])
  const importedText = consumeImportFragment(window.location, window.history)
  if (importedText && !settings.isReadyForAnalysis) pendingImportText.value = importedText
  if (!settings.isReadyForAnalysis) showSettings.value = true
  if (importedText && settings.isReadyForAnalysis) await analyses.analyzeText(importedText, settings.settings)
})
```

- [ ] **Step 5: Escrever teste de fluxo com dependências simuladas**

```ts
// tests/components/AppFlow.spec.ts
import 'fake-indexeddb/auto'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { deleteDB } from 'idb'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.vue'
import { DEFAULT_PROFILES } from '../../src/domain/profiles'
import { resetRideDatabaseForTests } from '../../src/infrastructure/db'
import { IndexedDbSettingsRepository } from '../../src/infrastructure/settings-repository'

vi.mock('../../src/application/import-fragment', () => ({
  consumeImportFragment: () => 'Uber\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km',
}))

beforeEach(async () => {
  await resetRideDatabaseForTests()
  await deleteDB('ride-analyzer')
  await new IndexedDbSettingsRepository().save({
    profile: DEFAULT_PROFILES.balanced,
    costPerKm: 0.75,
    preferredDistanceMode: 'total',
  })
})

describe('App flow', () => {
  it('remove o fluxo de importação e apresenta o card calculado', async () => {
    const wrapper = mount(App, { global: { plugins: [createPinia()] } })
    await vi.waitFor(() => expect(wrapper.text()).toContain('R$/Km'))
  })
})
```

- [ ] **Step 6: Executar testes de componentes e stores**

Run: `npm test -- tests/components tests/unit/application/card-gestures.spec.ts tests/unit/stores`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/App.vue src/main.ts src/components src/composables tests/components tests/unit/application/card-gestures.spec.ts
git commit -m "feat: complete correction and settings flow"
```

---

### Task 9: PWA instalável, cache offline e ícones iOS

**Files:**
- Modify: `vite.config.ts`
- Modify: `index.html`
- Create: `public/icon.svg`
- Create: `scripts/generate-icons.mjs`
- Create: `public/icons/icon-180.png`
- Create: `public/icons/icon-192.png`
- Create: `public/icons/icon-512.png`
- Create: `tests/unit/application/pwa-config.spec.ts`

**Interfaces:**
- Consumes: build Vite existente.
- Produces: manifest `Analisador de Corridas`, Service Worker com atualização automática e assets de Tesseract em cache de runtime.

- [ ] **Step 1: Escrever teste da configuração PWA**

```ts
// tests/unit/application/pwa-config.spec.ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('PWA metadata', () => {
  it('declara nome, cor de fundo e apple touch icon', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')
    expect(html).toContain('apple-mobile-web-app-capable')
    expect(html).toContain('/icons/icon-180.png')
    expect(html).toContain('#fff7ef')
  })
})
```

- [ ] **Step 2: Gerar ícones a partir de um SVG versionado**

```svg
<!-- public/icon.svg -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#fff7ef"/>
  <path d="M112 328a144 144 0 1 1 288 0" fill="none" stroke="#18bf70" stroke-width="34" stroke-linecap="round"/>
  <path d="M256 128v42M154 170l30 30M358 170l-30 30" stroke="#282828" stroke-width="24" stroke-linecap="round"/>
  <path d="M256 306l88-68" stroke="#282828" stroke-width="30" stroke-linecap="round"/>
  <circle cx="256" cy="306" r="28" fill="#282828"/>
</svg>
```

```js
// scripts/generate-icons.mjs
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('public/icons', { recursive: true })
for (const size of [180, 192, 512]) {
  await sharp('public/icon.svg').resize(size, size).png().toFile(`public/icons/icon-${size}.png`)
}
```

Adicione `"sharp": "^0.34.3"` a `devDependencies`, execute `npm install` e depois `npm run icons`.

- [ ] **Step 3: Configurar manifest e Service Worker**

```ts
// trecho de vite.config.ts
import { VitePWA } from 'vite-plugin-pwa'

plugins: [
  vue(),
  VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'],
    manifest: {
      name: 'Analisador de Corridas',
      short_name: 'Corridas',
      description: 'Analisa ofertas do Uber e 99 diretamente no iPhone.',
      theme_color: '#fff7ef',
      background_color: '#fff7ef',
      display: 'standalone',
      start_url: '/',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    workbox: {
      navigateFallback: '/index.html',
      runtimeCaching: [{
        urlPattern: ({ url }) => url.hostname.includes('cdn.jsdelivr.net'),
        handler: 'CacheFirst',
        options: { cacheName: 'tesseract-assets', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
      }],
    },
  }),
],
```

- [ ] **Step 4: Adicionar metadados iOS em `index.html`**

```html
<meta name="theme-color" content="#fff7ef" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
<meta name="apple-mobile-web-app-title" content="Corridas" />
<link rel="apple-touch-icon" href="/icons/icon-180.png" />
```

- [ ] **Step 5: Executar testes, build e inspeção do manifest**

Run: `npm test -- tests/unit/application/pwa-config.spec.ts && npm run build`
Expected: PASS; `dist/manifest.webmanifest` e `dist/sw.js` presentes.

Run: `test -f dist/manifest.webmanifest && test -f dist/sw.js`
Expected: código de saída `0`.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vite.config.ts index.html public scripts tests/unit/application/pwa-config.spec.ts
git commit -m "feat: make ride analyzer installable offline"
```

---

### Task 10: Atalho do iOS, E2E e validação final

**Files:**
- Create: `docs/ios-shortcut.md`
- Create: `playwright.config.ts`
- Create: `e2e/app.spec.ts`
- Modify: `src/components/SettingsSheet.vue`
- Modify: `README.md`

**Interfaces:**
- Consumes: aplicação completa e URL base de implantação.
- Produces: roteiro reproduzível do Atalho “Analisar corrida”, teste navegável do resultado e checklist de instalação no iPhone.

- [ ] **Step 1: Documentar o Atalho sem depender de arquivo assinado**

```markdown
# Atalho do iOS — Analisar corrida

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
4. A PWA abrirá e removerá o fragmento da barra de endereço após importar o texto.
```

A URL é obtida dinamicamente da própria PWA, eliminando endereço fixo na documentação e evitando erro quando o host mudar.

- [ ] **Step 2: Configurar Playwright com servidor de preview**

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:4173', ...devices['iPhone 13'] },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
})
```

- [ ] **Step 3: Escrever E2E do fragmento e do histórico**

```ts
// e2e/app.spec.ts
import { expect, test } from '@playwright/test'

test('importa oferta compartilhada e mantém a URL limpa', async ({ page }) => {
  const text = encodeURIComponent('UberX\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km')
  await page.goto(`/#import=${text}`)
  await page.getByLabel('Custo por km').fill('0,75')
  await page.getByRole('button', { name: 'Salvar configurações' }).click()
  await expect(page.getByText('R$/Km')).toBeVisible()
  await expect(page).toHaveURL('/')
  await expect(page.getByText('Oferta Boa')).toBeVisible()
})

test('carrega o shell da aplicação sem rede após a primeira visita', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Selecionar captura' })).toBeVisible()
})
```

- [ ] **Step 4: Expor instruções do Atalho dentro das configurações**

Em `SettingsSheet.vue`, adicione uma seção `<details>` intitulada **Como criar o Atalho “Analisar corrida”**, reproduzindo os dez passos de `docs/ios-shortcut.md`. Inclua o botão **Copiar URL do Atalho**, que copia `${window.location.origin}${window.location.pathname}#import=` para a área de transferência.

- [ ] **Step 5: Criar README operacional**

```markdown
# Analisador de Corridas

## Desenvolvimento

```bash
npm install
npm run dev
```

## Validação

```bash
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

## Implantação

Publique o conteúdo de `dist/` em um host HTTPS com fallback de SPA para `index.html`. Depois, abra as configurações da PWA, copie a URL do Atalho e use esse valor na montagem do atalho no iPhone.

## Privacidade

A aplicação não possui backend, não envia OCR para serviços externos e não guarda capturas. Configurações e as últimas 20 análises ficam somente no IndexedDB do aparelho.
```

- [ ] **Step 6: Rodar a verificação completa**

Run:

```bash
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

Expected: todos os testes unitários, de componentes e E2E passam; build sem erros; manifest e Service Worker presentes.

- [ ] **Step 7: Inspeção manual em iPhone antes da entrega**

1. Publicar `dist/` em HTTPS.
2. Abrir no Safari e escolher **Compartilhar → Adicionar à Tela de Início → Abrir como App da Web**.
3. Abrir o app uma vez com internet.
4. Ativar modo avião e confirmar que o shell abre.
5. Criar o Atalho conforme `docs/ios-shortcut.md`.
6. Compartilhar uma captura Uber e uma captura 99.
7. Confirmar o card verde, amarelo e vermelho com fixtures conhecidas.
8. Confirmar toque para correção, swipe entre análises e pressão prolongada para configurações.
9. Confirmar que a 21ª análise remove a mais antiga.
10. Confirmar no Safari Web Inspector que o fragmento não permanece na URL e nenhuma requisição contém o texto da oferta.

- [ ] **Step 8: Commit final**

```bash
git add docs README.md playwright.config.ts e2e src/components/SettingsSheet.vue
git commit -m "test: validate ios pwa installation flow"
```

---

## Final Verification Checklist

- [ ] `npm test` passa sem testes ignorados.
- [ ] `npm run typecheck` passa.
- [ ] `npm run build` gera `dist/manifest.webmanifest` e `dist/sw.js`.
- [ ] `npm run test:e2e` passa no perfil iPhone 13.
- [ ] O card não contém menus, gráficos, jornadas, abastecimentos ou relatórios.
- [ ] Perfis e classificação correspondem exatamente à especificação.
- [ ] Custo por km é solicitado antes do primeiro resultado válido.
- [ ] Capturas não são persistidas.
- [ ] O fragmento `#import=` é removido imediatamente.
- [ ] Histórico contém no máximo 20 itens e preserva snapshot de perfil/custo.
- [ ] A aplicação permanece utilizável quando o IndexedDB falha.
- [ ] O app abre offline após a primeira visita online.
