export function convertByManualRate(amount, from, to, rateFrom, rateTo, rate) {
  const value = Number(amount);
  const factor = Number(rate);
  if (!Number.isFinite(value) || !Number.isFinite(factor) || factor <= 0) return null;
  if (from === to) return value;

  let result = null;
  if (from === rateFrom && to === rateTo) result = value * factor;
  else if (from === rateTo && to === rateFrom) result = value / factor;

  if (result === null || !Number.isFinite(result)) return null;
  return result;
}
