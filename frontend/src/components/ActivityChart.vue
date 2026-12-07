<script setup lang="ts">
import ChartDataLabels from "chartjs-plugin-datalabels";
import Chart from "chart.js/auto";
Chart.register(ChartDataLabels);

import type { ChartDataset } from "chart.js";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import type { MonthlyActivityItem, YearlyActivityItem } from "@/scripts/types";
import { GetActivityByMonth } from "@/scripts/api";
import { type PlantType } from "@/scripts/plants";
import { getCssVar, syncDatasets } from "@/scripts/functions";
import { yearBgColorVar, yearColorVar, type YearData } from "@/scripts/years";

import { useI18n } from "vue-i18n";
const { t } = useI18n();

const MONTH_LABELS = [t("common.month.jan"), t("common.month.feb"), t("common.month.mar"), t("common.month.apr"), t("common.month.may"), t("common.month.jun"), t("common.month.jul"), t("common.month.aug"), t("common.month.sep"), t("common.month.oct"), t("common.month.nov"), t("common.month.dec")];

const props = defineProps<{
    data: YearData<YearlyActivityItem>[];
    plant: PlantType;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);

let chart: Chart | null = null;

// Years currently drawn, in dataset order.
let shownYears: number[] = [];

const selectedMonth = ref<{ label: string; entries: MonthlyActivityItem[] } | null>(null);
const loadingMonth = ref(false);

const chartLabel = computed(() =>
    t(`common.type.${props.plant}`)
);

function monthlyCounts(data: YearlyActivityItem[], plant: string): number[] {
    const buckets = Array(12).fill(0);
    for (const row of data) {
        if (row.plant_type === plant) {
            buckets[row.month - 1] += row.count;
        }
    }
    return buckets;
}

// One year: a single bar series named after the plant. Several years: one series per year.
function buildDatasets(data: YearData<YearlyActivityItem>[]): ChartDataset<"bar">[] {
    if (data.length > 1) {
        return data.map(({ year, data: rows }) => ({
            label: String(year),
            data: monthlyCounts(rows, props.plant),
            borderColor: getCssVar(yearColorVar(year)),
            backgroundColor: getCssVar(yearBgColorVar(year)),
            borderWidth: 1.5,
        }));
    }
    return [{
        label: chartLabel.value,
        data: monthlyCounts(data[0]?.data ?? [], props.plant),
        borderColor: getCssVar("--primary"),
        backgroundColor: getCssVar("--primary05"),
        borderWidth: 1.5,
    }];
}

function initChart() {
    if (!canvasRef.value) return;

    chart?.destroy();
    chart = null;

    chart = new Chart(canvasRef.value, {
        type: "bar",
        data: {
            labels: [...MONTH_LABELS],
            datasets: [],
        },
        options: {
            responsive: true,
            animation: { duration: 600, easing: "easeInOutQuart" },
            onClick: async (_e, elements) => {
                const element = elements[0];
                if (!element) {
                    selectedMonth.value = null;
                    return;
                }
                const year = shownYears[element.datasetIndex];
                if (year === undefined) return;
                const monthIndex = element.index;
                const month = monthIndex + 1;
                loadingMonth.value = true;
                try {
                    const resp = await GetActivityByMonth(year, month);
                    const entries = resp.data.filter(
                        (row) => row.plant_type === props.plant
                    );
                    selectedMonth.value = {
                        label: `${MONTH_LABELS[monthIndex] || ""} ${year}`,
                        entries,
                    };
                } catch {
                    selectedMonth.value = null;
                } finally {
                    loadingMonth.value = false;
                }
            },
            scales: {
                x: {
                    ticks: { color: getCssVar("--text") },
                    title: { color: getCssVar("--text"), display: false, text: t("activityChart.xAxis") },
                    grid: { color: getCssVar("--highlight") },
                },
                y: {
                    ticks: { color: getCssVar("--text"), display: false },
                    title: { color: getCssVar("--text"), display: false, text: t("activityChart.yAxis") },
                    beginAtZero: true,
                    grid: { color: getCssVar("--highlight") },
                },
            },
            plugins: {
                datalabels: {
                    anchor: "end",
                    align: "top",
                    clip: false,
                    color: getCssVar("--text"),
                    font: { size: 11 },
                    display: (ctx) => (ctx.dataset.data[ctx.dataIndex] as number) > 0,
                    formatter: (value: number) => value,
                },
                legend: {
                    labels: { color: getCssVar("--text") },
                },
            },
        },
    });
}

async function applyData() {
    await nextTick();
    if (!chart) return;

    shownYears = props.data.map((entry) => entry.year);
    syncDatasets(chart, buildDatasets(props.data) as ChartDataset[]);
    chart.update();
}

watch(
    () => [props.data, props.plant] as const,
    () => {
        if (!chart) return;
        selectedMonth.value = null;
        void applyData();
    },
    { deep: true },
);

onMounted(() => {
    initChart();
    void applyData();
});
</script>

<template>
    <section id="ac">
        <h2>{{ t("activityChart.title") }}</h2>

        <canvas ref="canvasRef"></canvas>

        <div v-if="selectedMonth || loadingMonth" class="popup">
            <div class="popup-header">
                <span>{{ selectedMonth?.label ?? "..." }}</span>
                <button @click="selectedMonth = null" :disabled="loadingMonth">✕</button>
            </div>
            <ul v-if="selectedMonth">
                <li v-for="entry in selectedMonth.entries" :key="entry.date">
                    <span>{{ entry.date }}</span>
                    <span>{{ entry.count }}</span>
                </li>
            </ul>
        </div>
    </section>
</template>

<style lang="css" scoped>
#ac {
    grid-area: ac;
    position: relative;
}

.popup {
    position: absolute;
    top: 1rem;
    right: 1rem;
    z-index: 10;

    min-width: 220px;

    background: var(--bg-light);
    border: 1px solid var(--highlight);
    border-radius: 0.5rem;

    padding: 0.75rem;

    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.popup-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    margin-bottom: 0.5rem;

    button {
        background: none;
        border: none;
        cursor: pointer;
    }
}

li {
    display: flex;
    justify-content: space-between;
}
</style>