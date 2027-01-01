export function formatNumber(value) {
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 7 });
}
