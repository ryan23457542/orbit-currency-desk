import { calculateProfitLoss } from "./calculation.mjs";

export function initializeTradeFeature({
  getElement,
  translate,
  formatNumber,
  amountWords,
  getPair,
  getLanguage = () => "en"
}) {
  const $ = getElement;
  const tr = translate;
  const fmt = value => formatNumber(value, getLanguage());

  function updateTradeLabels() {
    const { from, to } = getPair();
    $("tradePairHint").textContent = "1 " + from + " → " + to;
    $("buyRateLabel").textContent = tr("buyRate") + " (" + to + " / " + from + ")";
    $("sellRateLabel").textContent = tr("sellRate") + " (" + to + " / " + from + ")";
    $("tradeAmountLabel").textContent = tr("baseAmount") + " (" + from + ")";
  }

  function calculate() {
    const buyRaw = $("buyRate").value;
    const sellRaw = $("sellRate").value;
    const quantityRaw = $("tradeAmount").value;
    const result = calculateProfitLoss(buyRaw, sellRaw, quantityRaw);
    const explanation = $("tradeExplanation");
    const explanationText = $("tradeExplanationText");

    if (!result) {
      $("plAmount").textContent = "—";
      $("plAmount").className = "amount";
      $("plWords").textContent = "";
      const formula = $("tradeCalculationSummary");
      if (formula) {
        formula.textContent = "";
        formula.hidden = true;
      }
      $("plPercent").textContent =
        buyRaw === "" || sellRaw === "" ? tr("tradeEnterRates") : tr("tradeEnterAmount");
      $("spreadLine").textContent = tr("beforeFees");
      if (explanation) {
        explanation.hidden = true;
        explanation.open = false;
      }
      return;
    }

    const { to } = getPair();
    $("plAmount").textContent = (result.profit > 0 ? "+" : "") + fmt(result.profit) + " " + to;
    $("plAmount").className = "amount " + (result.profit >= 0 ? "positive" : "negative");
    $("plWords").textContent = amountWords(result.profit, to);
    $("plPercent").textContent = result.percent.toFixed(2) + "% · " + tr("beforeFees");
    $("spreadLine").textContent = tr("spreadLabel") + ": " + fmt(result.spread) + " " + to;

    const formula = $("tradeCalculationSummary");
    if (formula) {
      formula.textContent = tr("tradeFormulaText")
        .replaceAll("{sell}", fmt(Number(sellRaw)))
        .replaceAll("{buy}", fmt(Number(buyRaw)))
        .replaceAll("{quantity}", fmt(Number(quantityRaw)))
        .replaceAll("{profit}", (result.profit > 0 ? "+" : "") + fmt(result.profit))
        .replaceAll("{currency}", to);
      formula.hidden = false;
    }

    if (explanation && explanationText) {
      explanationText.textContent = tr("tradeWhyText")
        .replaceAll("{sell}", fmt(Number(sellRaw)))
        .replaceAll("{buy}", fmt(Number(buyRaw)))
        .replaceAll("{quantity}", fmt(Number(quantityRaw)))
        .replaceAll("{profit}", (result.profit > 0 ? "+" : "") + fmt(result.profit))
        .replaceAll("{currency}", to)
        .replaceAll("{spread}", fmt(result.spread))
        .replaceAll("{percent}", result.percent.toFixed(2));
      explanation.hidden = false;
    }
  }

  ["buyRate", "sellRate", "tradeAmount"].forEach(id =>
    $(id).addEventListener("input", calculate)
  );

  return { updateTradeLabels, calculate };
}
