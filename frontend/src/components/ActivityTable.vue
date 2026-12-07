<script setup lang="ts">
import type { YearlyActivityItem } from "@/scripts/types";
import type { YearData } from "@/scripts/years";
import { isPlantType, getPlantUnit } from "@/scripts/plants";
import { computed } from "vue";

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

const gridColumns = computed(() =>
    isCompare.value ? `1fr repeat(${years.value.length}, auto)` : "1fr 1fr"
);

function unitLabel(plant: string) {
    return isPlantType(plant) ? t(`common.unit.${getPlantUnit(plant)}`) : "";
}

</script>

<template>
    <section id="at">
        <h2>{{ t("activityTable.title") }}</h2>
        <ol :style="{ '--columns': gridColumns }">
            <li v-if="isCompare" class="header">
                <span></span>
                <span v-for="year in years" :key="year">{{ year }}</span>
            </li>
            <li v-for="item in rows" :key="item.plant_type">
                <template v-if="isCompare">
                    <span>
                        {{ t(`common.type.${item.plant_type}`) }}
                        <small>{{ unitLabel(item.plant_type) }}</small>
                    </span>
                    <span v-for="(total, i) in item.totals" :key="years[i]">{{ total }}</span>
                </template>
                <template v-else>
                    <span>{{ t(`common.type.${item.plant_type}`) }}</span>
                    <span>{{ item.totals[0] }} {{ unitLabel(item.plant_type) }}</span>
                </template>
            </li>
        </ol>
    </section>
</template>

<style lang="css" scoped>
#at {
    grid-area: at;

    /* ???? */
    min-width: 20rem;
}

ol {
    gap: 0.5rem;
}

li {
    display: grid;
    grid-template-columns: var(--columns);
    column-gap: 1rem;
}

.header {
    font-weight: 600;
}

small {
    color: var(--text-muted);
}
</style>
