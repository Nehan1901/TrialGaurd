export const firstYear = 1900;
export const lastYear = 9999;

export const minCivilDate = new Date(Date.UTC(firstYear, 0, 1));
export const maxCivilDate = new Date(Date.UTC(lastYear, 11, 31));

function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseCivilDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return date >= minCivilDate && date <= maxCivilDate && isoDay(date) === value ? date : null;
}

export function civilToday() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function civilDay(date: Date) {
  return isoDay(date);
}

export function shiftDay(date: Date, count: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + count));
}

export function shiftMonth(date: Date, count: number) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + count;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

export function calendarWeeks(date: Date) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = shiftDay(first, week * 7 + weekday - first.getUTCDay());
      return day.getUTCMonth() === first.getUTCMonth() ? day : null;
    }),
  ).filter((week) => week.some(Boolean));
}
