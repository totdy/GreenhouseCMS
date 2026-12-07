import type { Chart, ChartDataset } from "chart.js";

export function getISOWeekDates(year: number, week: number) {
    // January 4th is always in ISO week 1
    const jan4 = new Date(year, 0, 4);

    // Find Monday of week 1
    const dayOfWeek = jan4.getDay() || 7; // Sunday -> 7
    const week1Monday = new Date(jan4);
    week1Monday.setDate(jan4.getDate() - dayOfWeek + 1);

    // Monday of requested week
    const firstDay = new Date(week1Monday);
    firstDay.setDate(week1Monday.getDate() + (week - 1) * 7);

    // Sunday of requested week
    const lastDay = new Date(firstDay);
    lastDay.setDate(firstDay.getDate() + 6);

    return {
        firstDay,
        lastDay,
        month: firstDay.getMonth() + 1
    };
}

export function getCssVar(name: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Replace a chart's datasets. When the set of datasets is unchanged (same labels),
// update them in place so Chart.js animates values instead of redrawing from zero.
export function syncDatasets(chart: Chart, next: ChartDataset[]) {
    const current = chart.data.datasets;
    const sameShape = current.length === next.length
        && current.every((dataset, i) => dataset.label === next[i]?.label);

    if (!sameShape) {
        chart.data.datasets = next;
        return;
    }

    next.forEach((incoming, i) => {
        const dataset = current[i];
        if (!dataset) return;
        const { data, ...rest } = incoming;
        Object.assign(dataset, rest);
        (dataset.data as unknown[]).splice(0, dataset.data.length, ...data);
    });
}