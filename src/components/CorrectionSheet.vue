<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { Platform, RideInput } from '../domain/models'
import { formatDecimal, parsePtBrNumber } from '../domain/number-format'

const props = withDefaults(defineProps<{
  modelValue: boolean
  input: RideInput
  errors: string[]
  allowDelete?: boolean
}>(), {
  allowDelete: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  recalculate: [input: RideInput]
  delete: []
}>()

interface CorrectionForm {
  platform: Platform
  offerValue: string
  pickupDistanceKm: string
  pickupTimeMinutes: string
  tripDistanceKm: string
  tripTimeMinutes: string
  distanceMode: RideInput['distanceMode']
}

const form = reactive<CorrectionForm>({
  platform: 'unknown',
  offerValue: '',
  pickupDistanceKm: '',
  pickupTimeMinutes: '',
  tripDistanceKm: '',
  tripTimeMinutes: '',
  distanceMode: 'total',
})
const localErrors = ref<string[]>([])

function numericText(value: number, digits = 1): string {
  return Number.isFinite(value) ? formatDecimal(value, digits) : ''
}

function copyInput(input: RideInput): void {
  form.platform = input.platform
  form.offerValue = numericText(input.offerValue, 2)
  form.pickupDistanceKm = numericText(input.pickupDistanceKm)
  form.pickupTimeMinutes = numericText(input.pickupTimeMinutes, 0)
  form.tripDistanceKm = numericText(input.tripDistanceKm)
  form.tripTimeMinutes = numericText(input.tripTimeMinutes, 0)
  form.distanceMode = input.distanceMode
  localErrors.value = []
}

watch(
  () => [props.modelValue, props.input] as const,
  ([isOpen]) => {
    if (isOpen) copyInput(props.input)
  },
  { immediate: true, deep: true },
)

function close(): void {
  emit('update:modelValue', false)
}

function parseRequired(label: string, value: string, errors: string[]): number {
  const parsed = parsePtBrNumber(value)
  if (parsed === null || parsed < 0) {
    errors.push(`Informe ${label}.`)
    return Number.NaN
  }
  return parsed
}

function submit(): void {
  const errors: string[] = []
  if (form.platform === 'unknown') errors.push('Selecione Uber ou 99.')

  const input: RideInput = {
    platform: form.platform,
    offerValue: parseRequired('o valor da oferta', form.offerValue, errors),
    pickupDistanceKm: parseRequired('a distância até o passageiro', form.pickupDistanceKm, errors),
    pickupTimeMinutes: parseRequired('o tempo até o passageiro', form.pickupTimeMinutes, errors),
    tripDistanceKm: parseRequired('a distância da viagem', form.tripDistanceKm, errors),
    tripTimeMinutes: parseRequired('o tempo da viagem', form.tripTimeMinutes, errors),
    distanceMode: form.distanceMode,
  }

  localErrors.value = errors
  if (errors.length === 0) emit('recalculate', input)
}
</script>

<template>
  <dialog v-if="modelValue" open class="sheet-dialog" aria-labelledby="correction-title" @cancel.prevent="close">
    <form class="sheet" @submit.prevent="submit">
      <header class="sheet__header">
        <h2 id="correction-title">Corrigir dados</h2>
        <button class="icon-button" type="button" aria-label="Fechar correção" @click="close">×</button>
      </header>

      <div v-if="errors.length || localErrors.length" class="form-errors" role="alert">
        <p v-for="error in [...errors, ...localErrors]" :key="error">{{ error }}</p>
      </div>

      <label>
        Plataforma
        <select v-model="form.platform" name="platform">
          <option value="unknown">Selecione</option>
          <option value="uber">Uber</option>
          <option value="99">99</option>
        </select>
      </label>

      <label>
        Valor da oferta
        <input v-model="form.offerValue" name="offerValue" inputmode="decimal" autocomplete="off" />
      </label>

      <div class="form-grid">
        <label>
          Distância até o passageiro (km)
          <input v-model="form.pickupDistanceKm" name="pickupDistanceKm" inputmode="decimal" autocomplete="off" />
        </label>
        <label>
          Tempo até o passageiro (min)
          <input v-model="form.pickupTimeMinutes" name="pickupTimeMinutes" inputmode="numeric" autocomplete="off" />
        </label>
        <label>
          Distância da viagem (km)
          <input v-model="form.tripDistanceKm" name="tripDistanceKm" inputmode="decimal" autocomplete="off" />
        </label>
        <label>
          Tempo da viagem (min)
          <input v-model="form.tripTimeMinutes" name="tripTimeMinutes" inputmode="numeric" autocomplete="off" />
        </label>
      </div>

      <fieldset>
        <legend>Distância usada no cálculo</legend>
        <label class="radio-option">
          <input v-model="form.distanceMode" type="radio" value="total" />
          Distância total
        </label>
        <label class="radio-option">
          <input v-model="form.distanceMode" type="radio" value="trip" />
          Somente viagem
        </label>
      </fieldset>

      <div class="sheet__actions">
        <button v-if="allowDelete" class="danger-action" type="button" @click="$emit('delete')">Excluir análise</button>
        <button class="primary-action" type="submit">Recalcular</button>
      </div>
    </form>
  </dialog>
</template>
