<script setup lang="ts">
import { onMounted, ref } from "vue"

import { UpdateHarvest } from "@/scripts/api"
import { useHarvest } from "@/scripts/useHarvest"
import { PLANT_LIST, getPlantUnit, isPlantType } from "@/scripts/plants"
import { DESTINATION_LIST, isDestination } from "@/scripts/destinations"
import type { HarvestIn, HarvestOut } from "@/scripts/types"
import PaginationControls from "./PaginationControls.vue"
import PopUp from "./PopUp.vue"

import { useI18n } from 'vue-i18n'
const { t } = useI18n()

// API rows can hold plant names the registry no longer has (e.g. a renamed key):
// show the raw name and no unit instead of failing the whole list.
function plantLabel(plant: string) {
  return isPlantType(plant) ? t(`common.type.${plant}`) : plant
}

function unitLabel(plant: string) {
  return isPlantType(plant) ? t(`common.unit.${getPlantUnit(plant)}`) : ""
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("default", { day: "numeric", month: "short", year: "numeric" })
}

const { harvests, loadingHarvests, currentPage, totalPages, loadPage } = useHarvest()

onMounted(() => loadPage(1))

// One row is edited at a time; `draft` holds its unsaved values.
const editingId = ref<number | null>(null)
const draft = ref<HarvestIn | null>(null)
const isSaving = ref(false)
const error = ref<string | null>(null)
const successMsg = ref<string | null>(null)

function startEdit(item: HarvestOut) {
  editingId.value = item.id
  draft.value = {
    date: item.date.slice(0, 10),
    plant_type: item.plant_type,
    destination: item.destination,
    count: item.count,
    unit_price: item.unit_price,
  }
}

function cancelEdit() {
  editingId.value = null
  draft.value = null
}

function isValid(harvest: HarvestIn) {
  return Boolean(harvest.date)
    && isPlantType(harvest.plant_type)
    && isDestination(harvest.destination)
    && Number.isFinite(harvest.count) && harvest.count >= 0
    && Number.isFinite(harvest.unit_price) && harvest.unit_price >= 0
}

async function saveEdit() {
  if (editingId.value === null || !draft.value) return
  if (!isValid(draft.value)) {
    error.value = t("getHarvest.msg.invalid")
    return
  }

  isSaving.value = true
  try {
    await UpdateHarvest(editingId.value, draft.value)
    cancelEdit()
    successMsg.value = t("getHarvest.msg.saved")
    await loadPage(currentPage.value)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    isSaving.value = false
  }
}

function changePage(page: number) {
  cancelEdit()
  loadPage(page)
}
</script>

<template>
  <section>
    <h2>{{ t("getHarvest.title") }}</h2>

    <ul v-show="harvests.length" :style="{ opacity: loadingHarvests ? 0.4 : 1 }">
      <li v-for="item in harvests" :key="item.id">
        <form v-if="editingId === item.id && draft" class="row" @submit.prevent="saveEdit" @keydown.esc="cancelEdit">
          <select v-model="draft.plant_type" required :aria-label="t('addHarvest.type.title')">
            <option v-for="plant in PLANT_LIST" :key="plant" :value="plant">
              {{ t(`common.type.${plant}`) }}
            </option>
          </select>
          <select v-model="draft.destination" required :aria-label="t('addHarvest.destination.title')">
            <option v-for="destination in DESTINATION_LIST" :key="destination" :value="destination">
              {{ t(`common.destination.${destination}`) }}
            </option>
          </select>
          <input v-model.number="draft.count" type="number" step="0.1" min="0" required
            :aria-label="t('addHarvest.count.title')" :title="unitLabel(draft.plant_type)" />
          <input v-model.number="draft.unit_price" type="number" step="0.05" min="0" required
            :aria-label="t('addHarvest.price.title')" />
          <input v-model="draft.date" type="date" required :aria-label="t('addHarvest.date.title')" />
          <div class="actions">
            <button type="submit" :disabled="isSaving">
              {{ isSaving ? t("getHarvest.msg.saving") + "..." : t("getHarvest.btn.save") }}
            </button>
            <button type="button" :disabled="isSaving" @click="cancelEdit">{{ t("getHarvest.btn.cancel") }}</button>
          </div>
        </form>

        <div v-else class="row">
          <p>{{ plantLabel(item.plant_type) }}</p>
          <p>{{ t(`common.destination.${item.destination}`) }}</p>
          <p>{{ item.count }} {{ unitLabel(item.plant_type) }}</p>
          <p>€{{ item.unit_price.toFixed(2) }}/{{ t("common.unit.title") }}</p>
          <p>{{ formatDate(item.date) }}</p>
          <div class="actions">
            <button type="button" :disabled="isSaving" @click="startEdit(item)">{{ t("getHarvest.btn.edit") }}</button>
          </div>
        </div>
      </li>
    </ul>

    <h2 v-if="!loadingHarvests && !harvests.length">{{ t("getHarvest.empty") }}</h2>

    <PaginationControls class="pager" :model-value="currentPage" :total-pages="totalPages"
      @update:model-value="changePage" />

    <PopUp v-if="successMsg" type="success" :msg="successMsg" @close="successMsg = null" />
    <PopUp v-if="error" type="error" :msg="error" @close="error = null" />
  </section>
</template>

<style lang="css" scoped>
li {
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border-muted);
}

li:last-child {
  border-bottom: none;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr 1fr auto;
  align-items: center;
  gap: 1rem;
}

.actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

@media (max-width: 750px) {
  .row {
    grid-template-columns: 1fr;
  }

  .actions {
    justify-content: flex-start;
  }
}

.pager {
  padding-top: 1rem;
}
</style>
