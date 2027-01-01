export function calculateWeightTotal(price, quantity) {
  const unitPrice = Number(price);
  const measuredQuantity = Number(quantity);
  if (String(price).trim() === "" || String(quantity).trim() === "" ||
      !Number.isFinite(unitPrice) || !Number.isFinite(measuredQuantity) ||
      unitPrice < 0 || measuredQuantity < 0) return null;

  const total = unitPrice * measuredQuantity;
  return Number.isFinite(total) ? total : null;
}
