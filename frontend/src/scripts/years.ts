// First year that can be picked on the main page.
export const FIRST_YEAR = 2025;

// Data for one selected year, as passed to the main-page charts and tables.
export interface YearData<T> {
  year: number
  data: T[]
}

const YEAR_COLOR_VARS = ["--primary", "--secondary", "--info", "--warning", "--success"] as const;
const YEAR_BG_COLOR_VARS = ["--primary05", "--secondary05", "--info05", "--warning05", "--success05"] as const;

// Newest first, from next year (so it can be picked ahead of time) back to FIRST_YEAR.
export function availableYears(): number[] {
  const years: number[] = [];
  for (let year = new Date().getFullYear() + 1; year >= FIRST_YEAR; year--) years.push(year);
  return years;
}

// Colors are tied to the year itself, so a year keeps its color when others are toggled.
function colorIndex(year: number): number {
  const n = YEAR_COLOR_VARS.length;
  return (((year - FIRST_YEAR) % n) + n) % n;
}

export function yearColorVar(year: number): string {
  return YEAR_COLOR_VARS[colorIndex(year)] ?? "--primary";
}

export function yearBgColorVar(year: number): string {
  return YEAR_BG_COLOR_VARS[colorIndex(year)] ?? "--primary05";
}
