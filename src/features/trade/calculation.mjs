export function calculateProfitLoss(buy, sell, quantity) {
  const buyRate = Number(buy);
  const sellRate = Number(sell);
  const units = Number(quantity);

  if (String(quantity).trim() === "" || !Number.isFinite(buyRate) ||
      !Number.isFinite(sellRate) || !Number.isFinite(units) ||
      buyRate <= 0 || sellRate <= 0 || units < 0) return null;

  const spread = sellRate - buyRate;
  const profit = spread * units;
  const percent = spread / buyRate * 100;
  if (!Number.isFinite(spread) || !Number.isFinite(profit) ||
      !Number.isFinite(percent)) return null;

  return { profit, percent, spread };
}
