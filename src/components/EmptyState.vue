<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  selected: [file: File]
}>()

const input = ref<HTMLInputElement | null>(null)

function openPicker(): void {
  input.value?.click()
}

function handleSelection(event: Event): void {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (file) emit('selected', file)
}
</script>

<template>
  <section class="empty-state" aria-labelledby="empty-title">
    <div class="empty-state__icon" aria-hidden="true">↗</div>
    <h1 id="empty-title">Analisar corrida</h1>
    <p>Selecione uma captura do Uber ou 99.</p>
    <button class="primary-action" type="button" @click="openPicker">Selecionar captura</button>
    <input
      ref="input"
      hidden
      type="file"
      accept="image/png,image/jpeg,image/webp"
      @change="handleSelection"
    />
  </section>
</template>
