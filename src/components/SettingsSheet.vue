<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { AppSettings, DistanceMode, ProfileName, ThresholdProfile } from '../domain/models'
import { formatDecimal, parsePtBrNumber } from '../domain/number-format'
import { DEFAULT_PROFILES } from '../domain/profiles'

const props = defineProps<{
  modelValue: boolean
  settings: AppSettings
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  save: [settings: AppSettings]
  'clear-history': []
}>()

interface SettingsForm {
  profileName: ProfileName
  minValuePerKm: string
  minValuePerHour: string
  minProfit: string
  costPerKm: string
  preferredDistanceMode: DistanceMode
}

const form = reactive<SettingsForm>({
  profileName: 'Equilibrado',
  minValuePerKm: '',
  minValuePerHour: '',
  minProfit: '',
  costPerKm: '',
  preferredDistanceMode: 'total',
})
const errors = ref<string[]>([])
const copyStatus = ref('')

const profileByName: Record<Exclude<ProfileName, 'Personalizado'>, ThresholdProfile> = {
  Econômico: DEFAULT_PROFILES.economical,
  Equilibrado: DEFAULT_PROFILES.balanced,
  Exigente: DEFAULT_PROFILES.demanding,
}

function copySettings(settings: AppSettings): void {
  form.profileName = settings.profile.name
  form.minValuePerKm = formatDecimal(settings.profile.minValuePerKm, 2)
  form.minValuePerHour = formatDecimal(settings.profile.minValuePerHour, 2)
  form.minProfit = formatDecimal(settings.profile.minProfit, 2)
  form.costPerKm = settings.costPerKm === null ? '' : formatDecimal(settings.costPerKm, 2)
  form.preferredDistanceMode = settings.preferredDistanceMode
  errors.value = []
  copyStatus.value = ''
}

watch(
  () => [props.modelValue, props.settings] as const,
  ([isOpen]) => {
    if (isOpen) copySettings(props.settings)
  },
  { immediate: true, deep: true },
)

function close(): void {
  emit('update:modelValue', false)
}

function applyProfile(): void {
  if (form.profileName === 'Personalizado') return
  const profile = profileByName[form.profileName]
  form.minValuePerKm = formatDecimal(profile.minValuePerKm, 2)
  form.minValuePerHour = formatDecimal(profile.minValuePerHour, 2)
  form.minProfit = formatDecimal(profile.minProfit, 2)
}

function markCustom(): void {
  form.profileName = 'Personalizado'
}

function parseNonNegative(label: string, value: string): number | null {
  const parsed = parsePtBrNumber(value)
  if (parsed === null || parsed < 0) {
    errors.value.push(`Informe ${label}.`)
    return null
  }
  return parsed
}

function submit(): void {
  errors.value = []
  const minValuePerKm = parseNonNegative('o mínimo de R$/km', form.minValuePerKm)
  const minValuePerHour = parseNonNegative('o mínimo de R$/hora', form.minValuePerHour)
  const minProfit = parseNonNegative('o lucro mínimo', form.minProfit)
  const costPerKm = parseNonNegative('um custo por km válido', form.costPerKm)

  if ([minValuePerKm, minValuePerHour, minProfit, costPerKm].some((value) => value === null)) return

  emit('save', {
    profile: {
      name: form.profileName,
      minValuePerKm: minValuePerKm!,
      minValuePerHour: minValuePerHour!,
      minProfit: minProfit!,
    },
    costPerKm,
    preferredDistanceMode: form.preferredDistanceMode,
  })
}

async function copyShortcutUrl(): Promise<void> {
  const url = `${window.location.origin}${window.location.pathname}#import=`
  try {
    await navigator.clipboard.writeText(url)
    copyStatus.value = 'URL copiada.'
  } catch {
    copyStatus.value = `Copie esta URL: ${url}`
  }
}
</script>

<template>
  <dialog v-if="modelValue" open class="sheet-dialog" aria-labelledby="settings-title" @cancel.prevent="close">
    <form class="sheet sheet--settings" @submit.prevent="submit">
      <header class="sheet__header">
        <h2 id="settings-title">Configurações</h2>
        <button class="icon-button" type="button" aria-label="Fechar configurações" @click="close">×</button>
      </header>

      <div v-if="errors.length" class="form-errors" role="alert">
        <p v-for="error in errors" :key="error">{{ error }}</p>
      </div>

      <label>
        Perfil
        <select v-model="form.profileName" name="profile" @change="applyProfile">
          <option value="Econômico">Econômico</option>
          <option value="Equilibrado">Equilibrado</option>
          <option value="Exigente">Exigente</option>
          <option value="Personalizado">Personalizado</option>
        </select>
      </label>

      <div class="form-grid form-grid--three">
        <label>
          Mínimo R$/km
          <input v-model="form.minValuePerKm" name="minValuePerKm" inputmode="decimal" @input="markCustom" />
        </label>
        <label>
          Mínimo R$/hora
          <input v-model="form.minValuePerHour" name="minValuePerHour" inputmode="decimal" @input="markCustom" />
        </label>
        <label>
          Lucro mínimo
          <input v-model="form.minProfit" name="minProfit" inputmode="decimal" @input="markCustom" />
        </label>
      </div>

      <label>
        Custo por km
        <input
          v-model="form.costPerKm"
          name="costPerKm"
          aria-label="Custo por km"
          inputmode="decimal"
          placeholder="0,75"
          autocomplete="off"
        />
      </label>

      <fieldset>
        <legend>Modo de distância preferido</legend>
        <label class="radio-option">
          <input v-model="form.preferredDistanceMode" type="radio" value="total" />
          Distância total
        </label>
        <label class="radio-option">
          <input v-model="form.preferredDistanceMode" type="radio" value="trip" />
          Somente viagem
        </label>
      </fieldset>

      <details class="shortcut-help">
        <summary>Como criar o Atalho “Analisar corrida”</summary>
        <ol>
          <li>Abra Atalhos e toque em +.</li>
          <li>Nomeie como Analisar corrida.</li>
          <li>Habilite Mostrar na Folha de Compartilhamento.</li>
          <li>Em Receber, selecione apenas Imagens.</li>
          <li>Adicione Extrair Texto da Imagem.</li>
          <li>Adicione Codificar URL para o texto extraído.</li>
          <li>Copie a URL abaixo.</li>
          <li>Adicione Texto, cole a URL e acrescente a variável codificada.</li>
          <li>Adicione Abrir URLs.</li>
          <li>Salve o atalho.</li>
        </ol>
        <button class="secondary-action" type="button" @click="copyShortcutUrl">Copiar URL do Atalho</button>
        <p v-if="copyStatus" class="copy-status" role="status">{{ copyStatus }}</p>
      </details>

      <button class="danger-action danger-action--full" type="button" @click="$emit('clear-history')">Apagar histórico</button>

      <div class="sheet__actions sheet__actions--end">
        <button class="primary-action" type="submit">Salvar configurações</button>
      </div>
    </form>
  </dialog>
</template>
