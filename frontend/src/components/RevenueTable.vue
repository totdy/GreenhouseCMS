<script lang="ts" setup>
import type { YearlyRevenueItem } from '@/scripts/types';
import type { YearData } from '@/scripts/years';
import { computed } from 'vue';

import { useI18n } from "vue-i18n";
const { t } = useI18n();

const props = defineProps<{
    data: YearData<YearlyRevenueItem>[]
}>();

function roundToTwo(num: number) {
    return Math.round(num * 100) / 100;
}

// One row per selected year, newest first.
const rows = computed(() => {
    const now = new Date();
    return props.data
        .map(({ year, data }) => {
            const total = roundToTwo(data.reduce((sum, item) => sum + item.revenue, 0));
            const months = year === now.getFullYear() ? now.getMonth() + 1 : 12;
            return { year, total, monthly: roundToTwo(total / months) };
        })
        .sort((a, b) => b.year - a.year);
});

</script>
<template>
    <section id="rty">
        <h2>{{ t('revenueTable.title.y') }}</h2>
        <h1 v-if="rows.length <= 1">€{{ rows[0]?.total ?? 0 }}</h1>
        <ul v-else>
            <li v-for="row in rows" :key="row.year">
                <span>{{ row.year }}</span>
                <strong>€{{ row.total }}</strong>
            </li>
        </ul>
    </section>
    <section id="rtm">
        <h2>{{ t('revenueTable.title.m') }}</h2>
        <h1 v-if="rows.length <= 1">€{{ rows[0]?.monthly ?? 0 }}</h1>
        <ul v-else>
            <li v-for="row in rows" :key="row.year">
                <span>{{ row.year }}</span>
                <strong>€{{ row.monthly }}</strong>
            </li>
        </ul>
    </section>
</template>
<style lang="css" scoped>
#rty {
    grid-area: rty;
}

#rtm {
    grid-area: rtm;
}

ul {
    gap: 0.25rem;
}

li {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    font-size: 1.25rem;
}
</style>
