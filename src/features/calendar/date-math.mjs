export function parseCalendarDate(value) {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value || "")) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day) return null;

  return date;
}

export function calculateDateDifferenceDays(fromValue, toValue) {
  const from = parseCalendarDate(fromValue);
  const to = parseCalendarDate(toValue);
  if (!from || !to) return null;
  return Math.abs((to.getTime() - from.getTime()) / 86400000);
}
