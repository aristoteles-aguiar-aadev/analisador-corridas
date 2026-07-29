import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { SettingsRepository } from '../application/ports'
import type { AppSettings, DistanceMode, ThresholdProfile } from '../domain/models'
import { DEFAULT_PROFILES } from '../domain/profiles'

function createDefaultSettings(): AppSettings {
  return {
    profile: { ...DEFAULT_PROFILES.balanced },
    costPerKm: null,
    preferredDistanceMode: 'total',
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>(createDefaultSettings())
  const repository = shallowRef<SettingsRepository | null>(null)
  const storageWarning = ref('')
  const initialized = ref(false)

  const isReadyForAnalysis = computed(() => {
    const cost = settings.value.costPerKm
    return cost !== null && Number.isFinite(cost) && cost >= 0
  })

  async function initialize(value: SettingsRepository): Promise<void> {
    repository.value = value
    storageWarning.value = ''

    try {
      settings.value = await value.load()
    } catch {
      settings.value = createDefaultSettings()
      storageWarning.value = 'As configurações não puderam ser carregadas neste aparelho.'
    } finally {
      initialized.value = true
    }
  }

  async function persist(): Promise<void> {
    if (!repository.value) return

    try {
      await repository.value.save(settings.value)
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'As configurações foram aplicadas, mas não puderam ser salvas neste aparelho.'
    }
  }

  async function replaceSettings(value: AppSettings): Promise<void> {
    settings.value = structuredClone(value)
    await persist()
  }

  async function setCostPerKm(value: number): Promise<void> {
    settings.value.costPerKm = value
    await persist()
  }

  async function setProfile(value: ThresholdProfile): Promise<void> {
    settings.value.profile = { ...value }
    await persist()
  }

  async function setDistanceMode(value: DistanceMode): Promise<void> {
    settings.value.preferredDistanceMode = value
    await persist()
  }

  function clearStorageWarning(): void {
    storageWarning.value = ''
  }

  return {
    settings,
    initialized,
    isReadyForAnalysis,
    storageWarning,
    initialize,
    replaceSettings,
    setCostPerKm,
    setProfile,
    setDistanceMode,
    clearStorageWarning,
  }
})
