<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ dismiss: [] }>()
</script>

<template>
  <aside v-if="message" class="storage-warning" role="status">
    <span>{{ message }}</span>
    <button type="button" aria-label="Fechar aviso" @click="$emit('dismiss')">×</button>
  </aside>
</template>
