<script setup lang="ts">
import type { YearlyActivityItem } from "@/scripts/types";
import type { YearData } from "@/scripts/years";
import { isPlantType, getPlantUnit } from "@/scripts/plants";
import { computed, ref, watch } from "vue";
import PaginationControls from "./PaginationControls.vue";

import { useI18n } from "vue-i18n";
const { t } = useI18n();

const props = defineProps<{
    data: YearData<YearlyActivityItem>[]
}>();

// Newest year first, matching the revenue totals.
const years = computed(() => props.data.map((entry) => entry.year).sort((a, b) => b - a));
const isCompare = computed(() => years.value.length > 1);

// One row per plant, with its total for each selected year.
const rows = computed(() => {
    const totals = new Map<string, Map<number, number>>();
    for (const { year, data } of props.data) {
        for (const row of data) {
            const byYear = totals.get(row.plant_type) ?? new Map<number, number>();
            byYear.set(year, (byYear.get(year) ?? 0) + row.count);
            totals.set(row.plant_type, byYear);
        }
    }
    return [...totals.entries()].map(([plant_type, byYear]) => ({
        plant_type,
        totals: years.value.map((year) => byYear.get(year) ?? 0),
    }));
});

// Visual pagination only: all rows are already loaded, this just limits how many are shown.
// 12 per page: all plant types (23) fit on two pages.
const PAGE_SIZE = 12;
const page = ref(1);
const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE_SIZE)));
const pageRows = computed(() => rows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));

// Back to the first page when the selected years change; stay in range if rows shrink.
watch(years, () => { page.value = 1; });
watch(totalPages, (count) => { if (page.value > count) page.value = count; });

// Unknown names (e.g. a since-renamed key) show as-is rather than as a raw i18n key.
function plantLabel(plant: string) {
    return isPlantType(plant) ? t(`common.type.${plant}`) : plant;
}

function unitLabel(plant: string) {
    return isPlantType(plant) ? t(`common.unit.${getPlantUnit(plant)}`) : "";
}

</script>

<template>
    <section id="at">
        <h2>{{ t("activityTable.title") }}</h2>

        <PaginationControls v-model="page" :total-pages="totalPages" />

        <table>
            <thead v-if="isCompare">
                <tr>
                    <th></th>
                    <th v-for="year in years" :key="year" class="num">{{ year }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="item in pageRows" :key="item.plant_type">
                    <td>
                        <span class="plant">{{ plantLabel(item.plant_type) }}</span>
                        <small class="unit">{{ unitLabel(item.plant_type) }}</small>
                    </td>
                    <td v-for="(total, i) in item.totals" :key="years[i]" class="num">
                        {{ total.toFixed(1) }}
                    </td>
                </tr>
            </tbody>
        </table>
    </section>
</template>

<style lang="css" scoped>
#at {
    grid-area: at;

    /* ???? */
    min-width: 20rem;
}

table {
    width: 100%;
    border-collapse: collapse;
}

th,
td {
    border: none;
    padding: 0.35rem 0;
    vertical-align: top;
    text-align: left;
}

th+th,
td+td {
    padding-left: 1rem;
}

th {
    font-weight: 600;
}

.num {
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

.plant,
.unit {
    display: block;
}

.unit {
    color: var(--text-muted);
}
</style>
