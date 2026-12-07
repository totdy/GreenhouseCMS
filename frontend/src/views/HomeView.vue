<script setup lang="ts">
import RevenueChart from '@/components/RevenueChart.vue';
import ActivityChart from '@/components/ActivityChart.vue';
import ActivityTable from '@/components/ActivityTable.vue';
import RevenueTable from '@/components/RevenueTable.vue';
import ActivityWeekly from '@/components/ActivityWeekly.vue';

import { GetActivityByYear, GetActivityByWeek, GetRevenueByYear } from "@/scripts/api";
import type { YearlyActivityItem, YearlyRevenueItem, WeeklyActivityItem } from "@/scripts/types";
import { DEFAULT_PLANT, PLANT_LIST, type PlantType } from "@/scripts/plants";
import { availableYears, type YearData } from "@/scripts/years";

import { ref, watch } from 'vue';

import { useI18n } from "vue-i18n";
const { t } = useI18n();

const YEARS = availableYears();

// Sorted oldest first; at least one year is always selected.
const selectedYears = ref<number[]>([new Date().getFullYear()]);
const selectedPlant = ref<PlantType>(DEFAULT_PLANT);

const activityData = ref<YearData<YearlyActivityItem>[]>([]);
const revenueData = ref<YearData<YearlyRevenueItem>[]>([]);
const weeklyActivityData = ref<YearData<WeeklyActivityItem>[]>([]);

function toggleYear(year: number) {
  const years = selectedYears.value;
  if (years.includes(year)) {
    if (years.length > 1) selectedYears.value = years.filter((y) => y !== year);
  } else {
    selectedYears.value = [...years, year].sort((a, b) => a - b);
  }
}

function loadForYears<T>(years: number[], load: (year: number) => Promise<{ data: T[] }>): Promise<YearData<T>[]> {
  return Promise.all(years.map(async (year) => ({ year, data: (await load(year))?.data ?? [] })));
}

// Ignore responses from an older selection that arrive after a newer one.
let requestId = 0;

watch(selectedYears, async (years) => {
  const id = ++requestId;
  const [activity, weekly, revenue] = await Promise.allSettled([
    loadForYears(years, GetActivityByYear),
    loadForYears(years, GetActivityByWeek),
    loadForYears(years, GetRevenueByYear),
  ]);
  if (id !== requestId) return;

  if (activity.status === "fulfilled") activityData.value = activity.value;
  else console.error("Failed to load activity data:", activity.reason);

  if (weekly.status === "fulfilled") weeklyActivityData.value = weekly.value;
  else console.error("Failed to load weekly activity data:", weekly.reason);

  if (revenue.status === "fulfilled") revenueData.value = revenue.value;
  else console.error("Failed to load revenue data:", revenue.reason);
}, { immediate: true });
</script>

<template>
  <div>
    <section id="sy">
      <h2>
        <label>🗓️:</label>
        <span class="years" role="group">
          <button v-for="year in YEARS" :key="year" type="button" :class="{ active: selectedYears.includes(year) }"
            :aria-pressed="selectedYears.includes(year)" @click="toggleYear(year)">
            {{ year }}
          </button>
        </span>
      </h2>
    </section>
    <RevenueTable :data="revenueData" />
    <RevenueChart :data="revenueData" />
    <ActivityTable :data="activityData" />
    <section id="sp">
      <h2>
        <label>🧺:</label>
        <select v-model="selectedPlant">
          <option v-for="plant in PLANT_LIST" :key="plant" :value="plant">
            {{ t(`common.type.${plant}`) }}
          </option>
        </select>
      </h2>
    </section>
    <ActivityChart :data="activityData" :plant="selectedPlant" />
    <ActivityWeekly :data="weeklyActivityData" :plant="selectedPlant" />
  </div>
</template>

<style lang="css" scoped>
#sy {
  grid-area: sy;
}

.years {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;

  button.active {
    background-color: var(--secondary);

    &:hover,
    &:focus {
      background-color: color-mix(in srgb, var(--secondary), var(--neutral));
    }
  }
}

#sp {
  grid-area: sp;
}

h2 {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

div {
  display: grid;
  gap: 1rem;
  grid-template-columns: 1fr 1fr 1fr;
  grid-template-areas:
    "sy sy sy"
    "rty rc rc"
    "rtm rc rc"
    "sp  sp at"
    "ac  ac at"
    "ac  ac at"
    "aw  aw at";

  &>* {
    min-width: 0;
    min-height: 0;
  }

  @media (max-width: 750px) {
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      "sy sy"
      "rc  rc"
      "rty rtm"
      "at  at"
      "sp  sp"
      "ac  ac"
      "aw  aw";
  }
}
</style>