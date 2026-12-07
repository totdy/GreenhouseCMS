<script setup lang="ts">
import ChartDataLabels from "chartjs-plugin-datalabels";
import Chart from "chart.js/auto";
Chart.register(ChartDataLabels);

import type { ChartDataset } from "chart.js";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import type { WeeklyActivityItem } from "@/scripts/types";
import { type PlantType, getPlantUnit } from "@/scripts/plants";
import { getCssVar, getISOWeekDates, syncDatasets } from "@/scripts/functions";
import { yearBgColorVar, yearColorVar, type YearData } from "@/scripts/years";

import { useI18n } from "vue-i18n";
const { t } = useI18n();

const props = defineProps<{
    data: YearData<WeeklyActivityItem>[],
    plant: PlantType,
}>();

const MONTH_LABELS = [t("common.month.jan"), t("common.month.feb"), t("common.month.mar"), t("common.month.apr"), t("common.month.may"), t("common.month.jun"), t("common.month.jul"), t("common.month.aug"), t("common.month.sep"), t("common.month.oct"), t("common.month.nov"), t("common.month.dec")];

const canvasRef = ref<HTMLCanvasElement | null>(null);

let chart: Chart | null = null;

function weekRows(data: WeeklyActivityItem[]) {
    const unit = getPlantUnit(props.plant);
    return data
        .filter((e) => e.plant_type === props.plant)
        .map((e) => ({
            week: e.week,
            count: e.count,
            avg: Math.round((e.count / 7) * 10) / 10,
            unit,
        }))
        .sort((a, b) => a.week - b.week);
}

const LINE_STYLE = { tension: 0.3, pointHoverRadius: 8, pointHitRadius: 16 } as const;

function fmt(d: Date) {
    return d.toISOString().split('T')[0]?.split('-').slice(2).join('') ?? '';
}

const unitLabel = computed(() => t(`common.unit.${getPlantUnit(props.plant)}`));

function initChart() {
    if (!canvasRef.value) return;

    chart?.destroy();
    chart = null;

    chart = new Chart(canvasRef.value, {
        type: "line",
        data: {
            labels: [],
            datasets: [],
        },
        options: {
            responsive: true,
            animation: { duration: 600, easing: "easeInOutQuart" },
            scales: {
                x: {
                    ticks: { color: getCssVar("--text") },
                    title: { color: getCssVar("--text"), display: false, text: t("activityWeekly.shortWeek") },
                    grid: { color: getCssVar("--highlight") },
                },
                y: {
                    ticks: { color: getCssVar("--text"), display: false },
                    title: { color: getCssVar("--text"), display: false, text: unitLabel.value },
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
                    formatter: (value: number, ctx) => {
                        if (ctx.datasetIndex === 1) return value.toLocaleString();
                        return `${value.toLocaleString()}`;
                    },
                },
                legend: {
                    labels: { color: getCssVar("--text") },
                },
            },
        },
    });
}

// One year: weeks labelled with their dates, plus a per-day average line.
function applySingleYear(chart: Chart, entry: YearData<WeeklyActivityItem> | undefined) {
    const year = entry?.year ?? new Date().getFullYear();
    const rows = weekRows(entry?.data ?? []);

    chart.data.labels = rows.map((row) => {
        const { month, firstDay, lastDay } = getISOWeekDates(year, row.week);
        return `${MONTH_LABELS[month - 1]} ${fmt(firstDay)} - ${fmt(lastDay)}`;
    });

    const datasets: ChartDataset<"line">[] = [
        {
            label: `${t("activityWeekly.title")}`,
            data: rows.map((row) => row.count),
            borderColor: getCssVar("--primary"),
            backgroundColor: getCssVar("--primary05"),
            fill: true,
            ...LINE_STYLE,
        },
        {
            label: `~${t("activityWeekly.day")}`,
            data: rows.map((row) => row.avg),
            borderColor: getCssVar("--highlight"),
            backgroundColor: "transparent",
            borderDash: [6, 4],
            fill: false,
            ...LINE_STYLE,
        },
    ];
    syncDatasets(chart, datasets as ChartDataset[]);
}

// Several years: week numbers on the axis (dates differ per year), one line per year.
function applyCompare(chart: Chart, data: YearData<WeeklyActivityItem>[]) {
    const perYear = data.map(({ year, data: rows }) => ({
        year,
        counts: new Map(weekRows(rows).map((row) => [row.week, row.count])),
    }));
    const weeks = [...new Set(perYear.flatMap(({ counts }) => [...counts.keys()]))].sort((a, b) => a - b);

    chart.data.labels = weeks.map((week) => `${t("activityWeekly.shortWeek")}${week}`);

    const datasets: ChartDataset<"line">[] = perYear.map(({ year, counts }) => ({
        label: String(year),
        data: weeks.map((week) => counts.get(week) ?? 0),
        borderColor: getCssVar(yearColorVar(year)),
        backgroundColor: getCssVar(yearBgColorVar(year)),
        fill: true,
        ...LINE_STYLE,
    }));
    syncDatasets(chart, datasets as ChartDataset[]);
}

async function applyData() {
    await nextTick();
    if (!chart) return;

    if (props.data.length > 1) applyCompare(chart, props.data);
    else applySingleYear(chart, props.data[0]);

    chart.update();
}

watch(
    () => [props.data, props.plant] as const,
    () => {
        if (!chart) return;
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
    <section id="aw">
        <h2>{{ t("activityWeekly.title") }}</h2>
        <canvas ref="canvasRef"></canvas>
    </section>
</template>

<style lang="css" scoped>
#aw {
    grid-area: aw;
    position: relative;
}
</style>
