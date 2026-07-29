<script setup lang="ts">
import { computed } from 'vue'
import type { RideAnalysis } from '../domain/models'
import { formatCurrency, formatDecimal, formatDuration } from '../domain/number-format'

const props = defineProps<{ analysis: RideAnalysis }>()

defineEmits<{
  'open-correction': []
}>()

const title = computed(() => ({
  good: 'Oferta Boa',
  warning: 'Pense duas vezes',
  bad: 'Oferta Ruim',
})[props.analysis.classification])
</script>

<template>
  <section class="result" :class="`result--${analysis.classification}`">
    <h1 class="result__title">{{ title }}</h1>

    <button
      data-testid="result-card"
      class="result__card"
      type="button"
      aria-label="Abrir correção da análise"
      @click="$emit('open-correction')"
    >
      <span class="result__metrics">
        <span class="metric">
          <small>R$/Km</small>
          <strong>{{ formatCurrency(analysis.valuePerKm) }}</strong>
        </span>
        <span class="metric">
          <small>R$/Hora</small>
          <strong>{{ formatCurrency(analysis.valuePerHour) }}</strong>
        </span>
        <span class="metric">
          <small>Lucro</small>
          <strong>{{ formatCurrency(analysis.estimatedProfit) }}</strong>
        </span>
      </span>

      <span class="result__summary">
        <b
          v-if="analysis.platform === '99'"
          data-testid="platform-99"
          class="platform platform--99"
          aria-label="99"
        >99</b>
        <b
          v-else
          data-testid="platform-uber"
          class="platform platform--uber"
          aria-label="Uber"
        >U</b>
        <span>{{ formatDuration(analysis.consideredTimeMinutes) }} · {{ formatDecimal(analysis.consideredDistanceKm, 1) }}km</span>
      </span>
    </button>
  </section>
</template>
