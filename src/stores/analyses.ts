import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { AnalysisRepository } from '../application/ports'
import { analyzeOfferText } from '../application/analyze-offer'
import { calculateRideAnalysis, validateRideInput } from '../domain/calculations'
import type { AppSettings, RideAnalysis, RideInput } from '../domain/models'

function createAnalysisId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
  return `ride-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const useAnalysesStore = defineStore('analyses', () => {
  const items = ref<RideAnalysis[]>([])
  const activeIndex = ref(0)
  const draft = ref<RideInput | null>(null)
  const correctionErrors = ref<string[]>([])
  const storageWarning = ref('')
  const repository = shallowRef<AnalysisRepository | null>(null)
  const correctionTargetId = ref<string | null>(null)
  const initialized = ref(false)

  const current = computed(() => items.value[activeIndex.value] ?? null)
  const isEditingExisting = computed(() => {
    const targetId = correctionTargetId.value
    return targetId !== null && items.value.some((item) => item.id === targetId)
  })

  async function initialize(value: AnalysisRepository): Promise<void> {
    repository.value = value
    storageWarning.value = ''

    try {
      items.value = await value.listRecent(20)
    } catch {
      items.value = []
      storageWarning.value = 'O histórico não pôde ser carregado neste aparelho.'
    } finally {
      initialized.value = true
    }
  }

  async function analyzeText(text: string, settings: AppSettings): Promise<void> {
    const metadata = { id: createAnalysisId(), createdAt: new Date().toISOString() }
    const result = analyzeOfferText(text, settings, metadata)

    draft.value = result.draft
    correctionTargetId.value = null
    correctionErrors.value = result.errors

    if (!result.analysis) return

    items.value = [result.analysis, ...items.value].slice(0, 20)
    activeIndex.value = 0
    correctionTargetId.value = result.analysis.id

    try {
      await repository.value?.save(result.analysis)
    } catch {
      storageWarning.value = 'A análise foi calculada, mas não pôde ser salva no histórico.'
    }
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
      : { id: createAnalysisId(), createdAt: new Date().toISOString() }
    const updated = calculateRideAnalysis(
      input,
      { ...settings, costPerKm: settings.costPerKm },
      metadata,
    )

    if (existing) {
      const index = items.value.findIndex((item) => item.id === existing.id)
      if (index >= 0) {
        items.value.splice(index, 1, updated)
        activeIndex.value = index
      }
    } else {
      items.value = [updated, ...items.value].slice(0, 20)
      activeIndex.value = 0
    }

    draft.value = { ...input }
    correctionTargetId.value = updated.id

    try {
      if (existing) await repository.value?.update(updated)
      else await repository.value?.save(updated)
    } catch {
      storageWarning.value = 'A correção foi aplicada, mas não pôde ser salva no histórico.'
    }

    return true
  }

  function beginCorrection(): void {
    const analysis = current.value
    if (!analysis) return

    draft.value = {
      platform: analysis.platform,
      offerValue: analysis.offerValue,
      pickupDistanceKm: analysis.pickupDistanceKm,
      pickupTimeMinutes: analysis.pickupTimeMinutes,
      tripDistanceKm: analysis.tripDistanceKm,
      tripTimeMinutes: analysis.tripTimeMinutes,
      distanceMode: analysis.distanceMode,
    }
    correctionTargetId.value = analysis.id
    correctionErrors.value = []
  }

  async function deleteCurrent(): Promise<void> {
    const analysis = current.value
    if (!analysis) return

    const id = analysis.id
    items.value.splice(activeIndex.value, 1)
    activeIndex.value = Math.min(activeIndex.value, Math.max(0, items.value.length - 1))
    draft.value = null
    correctionTargetId.value = null

    try {
      await repository.value?.delete(id)
    } catch {
      storageWarning.value = 'A análise foi removida da tela, mas o histórico local não pôde ser atualizado.'
    }
  }

  async function clearHistory(): Promise<void> {
    items.value = []
    activeIndex.value = 0
    draft.value = null
    correctionTargetId.value = null

    try {
      await repository.value?.clear()
    } catch {
      storageWarning.value = 'O histórico foi limpo da tela, mas o armazenamento local não pôde ser atualizado.'
    }
  }

  function previous(): void {
    if (activeIndex.value < items.value.length - 1) activeIndex.value += 1
  }

  function next(): void {
    if (activeIndex.value > 0) activeIndex.value -= 1
  }

  function clearStorageWarning(): void {
    storageWarning.value = ''
  }

  return {
    items,
    activeIndex,
    current,
    isEditingExisting,
    draft,
    correctionErrors,
    storageWarning,
    initialized,
    initialize,
    analyzeText,
    correct,
    beginCorrection,
    deleteCurrent,
    clearHistory,
    previous,
    next,
    clearStorageWarning,
  }
})
