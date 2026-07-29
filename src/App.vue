<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { consumeImportFragment } from './application/import-fragment'
import EmptyState from './components/EmptyState.vue'
import CorrectionSheet from './components/CorrectionSheet.vue'
import ResultCard from './components/ResultCard.vue'
import SettingsSheet from './components/SettingsSheet.vue'
import StorageWarning from './components/StorageWarning.vue'
import { createCardGestureHandlers } from './composables/use-card-gestures'
import type { AppSettings, RideInput } from './domain/models'
import { IndexedDbAnalysisRepository } from './infrastructure/analysis-repository'
import { IndexedDbSettingsRepository } from './infrastructure/settings-repository'
import { TesseractOcrService } from './infrastructure/ocr/tesseract-ocr'
import { useAnalysesStore } from './stores/analyses'
import { useSettingsStore } from './stores/settings'

const settings = useSettingsStore()
const analyses = useAnalysesStore()
const settingsRepository = new IndexedDbSettingsRepository()
const analysisRepository = new IndexedDbAnalysisRepository()
const ocr = new TesseractOcrService()

const showSettings = ref(false)
const showCorrection = ref(false)
const pendingImportText = ref<string | null>(null)
const isReadingImage = ref(false)
const appWarning = ref('')
const importedText = consumeImportFragment(window.location, window.history)

const isInitialized = computed(() => settings.initialized && analyses.initialized)
const warningMessage = computed(() => appWarning.value || analyses.storageWarning || settings.storageWarning)

async function analyzeText(text: string): Promise<void> {
  if (!settings.isReadyForAnalysis) {
    pendingImportText.value = text
    showSettings.value = true
    return
  }

  await analyses.analyzeText(text, settings.settings)
  if (analyses.correctionErrors.length > 0) showCorrection.value = true
}

onMounted(async () => {
  await Promise.all([
    settings.initialize(settingsRepository),
    analyses.initialize(analysisRepository),
  ])

  if (importedText && !settings.isReadyForAnalysis) pendingImportText.value = importedText
  if (!settings.isReadyForAnalysis) showSettings.value = true
  if (importedText && settings.isReadyForAnalysis) await analyzeText(importedText)
})

async function handleImage(file: File): Promise<void> {
  isReadingImage.value = true
  appWarning.value = ''

  try {
    const text = await ocr.recognize(file)
    await analyzeText(text)
  } catch {
    appWarning.value = 'Não foi possível ler a captura. Tente novamente ou use o Atalho do iPhone.'
  } finally {
    isReadingImage.value = false
  }
}

function openCorrection(): void {
  if (gestures.consumeClick()) return
  analyses.beginCorrection()
  showCorrection.value = true
}

async function recalculate(input: RideInput): Promise<void> {
  await settings.setDistanceMode(input.distanceMode)
  const updatedSettings: AppSettings = {
    ...settings.settings,
    preferredDistanceMode: input.distanceMode,
  }
  const succeeded = await analyses.correct(input, updatedSettings)
  if (succeeded) showCorrection.value = false
}

async function saveSettings(value: AppSettings): Promise<void> {
  await settings.replaceSettings(value)
  showSettings.value = false

  if (pendingImportText.value) {
    const text = pendingImportText.value
    pendingImportText.value = null
    await analyzeText(text)
  }
}

async function deleteAnalysis(): Promise<void> {
  await analyses.deleteCurrent()
  showCorrection.value = false
}

async function clearHistory(): Promise<void> {
  await analyses.clearHistory()
  showSettings.value = false
}

function dismissWarning(): void {
  appWarning.value = ''
  analyses.clearStorageWarning()
  settings.clearStorageWarning()
}

const gestures = createCardGestureHandlers({
  previous: analyses.previous,
  next: analyses.next,
  openSettings: () => { showSettings.value = true },
})
</script>

<template>
  <main class="app-shell">
    <div
      v-if="isInitialized && analyses.current"
      class="result-gesture-area"
      @pointerdown="gestures.pointerDown"
      @pointermove="gestures.pointerMove"
      @pointerup="gestures.pointerUp"
      @pointercancel="gestures.pointerCancel"
    >
      <ResultCard :analysis="analyses.current" @open-correction="openCorrection" />
    </div>

    <EmptyState v-else-if="isInitialized && !isReadingImage" @selected="handleImage" />

    <div v-else class="loading-state" role="status">
      <span class="loading-state__spinner" aria-hidden="true"></span>
      <span>{{ isReadingImage ? 'Lendo captura…' : 'Carregando…' }}</span>
    </div>

    <StorageWarning :message="warningMessage" @dismiss="dismissWarning" />

    <CorrectionSheet
      v-if="analyses.draft"
      v-model="showCorrection"
      :input="analyses.draft"
      :errors="analyses.correctionErrors"
      :allow-delete="analyses.isEditingExisting"
      @recalculate="recalculate"
      @delete="deleteAnalysis"
    />

    <SettingsSheet
      v-model="showSettings"
      :settings="settings.settings"
      @save="saveSettings"
      @clear-history="clearHistory"
    />
  </main>
</template>
