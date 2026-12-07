<script setup lang="ts">
import ChartDataLabels from "chartjs-plugin-datalabels";
import Chart from "chart.js/auto";
Chart.register(ChartDataLabels);

import type { ChartDataset } from "chart.js";
import { nextTick, onMounted, ref, watch } from "vue";
import type { MonthlyRevenueItem, YearlyRevenueItem } from "@/scripts/types";
import { GetRevenueByMonth } from "@/scripts/api";
import { DESTINATION_LIST, type Destination } from "@/scripts/destinations";
import { getCssVar, syncDatasets } from "@/scripts/functions";
import { yearBgColorVar, yearColorVar, type YearData } from "@/scripts/years";

import { useI18n } from 'vue-i18n'
const { t } = useI18n()

const MONTH_LABELS = [t("common.month.jan"), t("common.month.feb"), t("common.month.mar"), t("common.month.apr"), t("common.month.may"), t("common.month.jun"), t("common.month.jul"), t("common.month.aug"), t("common.month.sep"), t("common.month.oct"), t("common.month.nov"), t("common.month.dec")];
const DESTINATION_COLOR_VARS = ["--primary", "--secondary", "--success", "--warning", "--info"] as const;
const DESTINATION_BG_COLOR_VARS = ["--primary05", "--secondary05", "--success05", "--warning05", "--info05"] as const;
const SLOVYANSKIY = DESTINATION_LIST[0];

const props = defineProps<{
    data: YearData<YearlyRevenueItem>[];
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);

let chart: Chart | null = null;

// Years currently drawn, in dataset order (one entry when showing a single year).
let shownYears: number[] = [];
// Several years: one line per year with total revenue. One year: one line per destination.
const isCompare = () => shownYears.length > 1;

const selectedMonth = ref<{ label: string; entries: MonthlyRevenueItem[] } | null>(null);
const loadingMonth = ref(false);

function monthlyTotals(data: YearlyRevenueItem[], destination?: Destination): number[] {
    const buckets = Array(12).fill(0);
    for (const row of data) {
        if (!destination || row.destination === destination) {
            buckets[row.month - 1] += row.revenue;
        }
    }
    return buckets;
}

function buildDatasets(data: YearData<YearlyRevenueItem>[]): ChartDataset<"line">[] {
    if (data.length > 1) {
        return data.map(({ year, data: rows }) => ({
            label: String(year),
            data: monthlyTotals(rows),
            borderColor: getCssVar(yearColorVar(year)),
            backgroundColor: getCssVar(yearBgColorVar(year)),
            fill: true,
            tension: 0.3,
            pointHoverRadius: 8,
            pointHitRadius: 16,
        }));
    }

    const rows = data[0]?.data ?? [];
    return DESTINATION_LIST.map((destination, index) => ({
        label: t(`common.destination.${destination}`),
        data: monthlyTotals(rows, destination),
        borderColor: getCssVar(DESTINATION_COLOR_VARS[index] ?? "--primary"),
        backgroundColor: getCssVar(DESTINATION_BG_COLOR_VARS[index] ?? "--primary05"),
        fill: true,
        order: destination === SLOVYANSKIY ? 1 : 0,
        tension: 0.3,
        pointHoverRadius: 8,
        pointHitRadius: 16,
    }));
}

function initChart() {
    if (!canvasRef.value) return;

    chart?.destroy();
    chart = null;

    chart = new Chart(canvasRef.value, {
        type: "line",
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
                const year = isCompare() ? shownYears[element.datasetIndex] : shownYears[0];
                if (year === undefined) return;
                const monthIndex = element.index;
                const month = monthIndex + 1;
                loadingMonth.value = true;
                try {
                    const resp = await GetRevenueByMonth(year, month);
                    selectedMonth.value = {
                        label: `${MONTH_LABELS[monthIndex] || ""} ${year}`,
                        entries: resp.data,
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
                    title: { color: getCssVar("--text"), display: false, text: t("revenueChart.xAxis") },
                    grid: { color: getCssVar("--highlight") },
                },
                y: {
                    ticks: { color: getCssVar("--text"), display: false },
                    title: { color: getCssVar("--text"), display: false, text: t("revenueChart.yAxis") },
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
                    display: (ctx) => {
                        if (isCompare()) return (Number(ctx.dataset.data[ctx.dataIndex]) || 0) > 0;
                        const values = ctx.chart.data.datasets.map(
                            (dataset) => Number(dataset.data[ctx.dataIndex]) || 0,
                        );
                        const highestRevenue = Math.max(...values);
                        return highestRevenue > 0
                            && ctx.datasetIndex === values.indexOf(highestRevenue);
                    },
                    formatter: (value, ctx) => {
                        if (isCompare()) return `€${(Number(value) || 0).toLocaleString()}`;
                        const total = ctx.chart.data.datasets.reduce(
                            (sum, dataset) => sum + (Number(dataset.data[ctx.dataIndex]) || 0),
                            0,
                        );
                        return `€${total.toLocaleString()}`;
                    },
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
    () => props.data,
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
    <section id="rc">
        <h2>{{ t("revenueChart.title") }}</h2>
        <canvas ref="canvasRef"></canvas>

        <div v-if="selectedMonth || loadingMonth" class="popup">
            <div class="popup-header">
                <span>{{ selectedMonth?.label ?? "..." }}</span>
                <button @click="selectedMonth = null" :disabled="loadingMonth">✕</button>
            </div>
            <ul v-if="selectedMonth">
                <li v-for="entry in selectedMonth.entries" :key="entry.date">
                    <span>{{ entry.date }}</span>
                    <span>€{{ entry.revenue.toLocaleString() }}</span>
                </li>
            </ul>
        </div>
    </section>
</template>

<style lang="css" scoped>
#rc {
    grid-area: rc;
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
