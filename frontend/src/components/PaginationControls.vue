<script setup lang="ts">
// Prev / "page / total" / next controls. Hidden when there's only one page.
// The parent owns the page state: bind it with v-model, or listen to @update:modelValue.
const page = defineModel<number>({ required: true })

defineProps<{
    totalPages: number
}>()
</script>

<template>
    <div class="pagination" v-if="totalPages > 1">
        <button type="button" :disabled="page <= 1" @click="page--">‹</button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button type="button" :disabled="page >= totalPages" @click="page++">›</button>
    </div>
</template>

<style lang="css" scoped>
.pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
}

.pagination button {
    padding: 0.25rem 0.75rem;
    font-size: 1.1rem;
    cursor: pointer;
}

.pagination button:disabled {
    opacity: 0.35;
    cursor: default;
}
</style>
