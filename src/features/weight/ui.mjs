import { calculateWeightTotal } from "./calculation.mjs";
import { convertByManualRate } from "../currency/calculation.mjs";
import { readStoredJson, writeStoredJson } from "../../core/storage.mjs";

const WEIGHT_SETTINGS_KEY = "orbit-weight-price-settings-v6";

export function initializeWeightFeature({
  getElement,
  translate,
  getLanguage,
  formatNumber,
  amountWords
}) {
  const $ = getElement;
  const tr = translate;
  const fmt = value => formatNumber(value, getLanguage());

  function loadSettings() {
    let saved = {};
    try {
      saved = readStoredJson(WEIGHT_SETTINGS_KEY, {}) || {};
    } catch (error) {
      console.warn("ORBIT could not read weight settings", error);
    }
    $("weightUnitPrice").value = "";
    $("weightGrams").value = "";
    $("weightCurrency").value =
      saved.currency === "INR" || saved.currency === "MMK" ? saved.currency : "MMK";
    $("weightUnit").value =
      ["kg", "g", "lb", "oz", "viss"].includes(saved.unit) ? saved.unit : "kg";
    $("weightManualRate").value = typeof saved.rate === "string" ? saved.rate : "";
  }

  function saveSettings() {
    try {
      writeStoredJson(WEIGHT_SETTINGS_KEY, {
        rate: $("weightManualRate").value,
        currency: $("weightCurrency").value,
        unit: $("weightUnit").value
      });
    } catch (error) {
      console.warn("ORBIT could not save weight settings", error);
    }
  }

  function updateUnitCopy() {
    const unit = $("weightUnit").value;
    const unitName = tr("weightUnitName_" + unit);
    const apply = key => tr(key).replaceAll("{unit}", unitName);
    $("weightUnitPriceLabel").textContent = apply("weightPriceLabel");
    $("weightUnitPrice").placeholder = apply("weightPricePlaceholder");
    $("weightAmountLabel").textContent = apply("weightAmountLabel");
    $("weightGrams").placeholder = apply("weightAmountPlaceholder");
    $("weightIntro").textContent = apply("weightIntro");
    $("weightHelp").textContent = apply("weightHelp");
    $("weightUnitPrice").title = apply("weightPriceLabel");
    $("weightGrams").title = apply("weightAmountLabel");
    $("weightUnit").querySelectorAll("option").forEach(option => {
      option.textContent = tr("weightUnitName_" + option.value);
    });
  }

  function hideExplanation() {
    const explanation = $("weightExplanation");
    if (explanation) {
      explanation.hidden = true;
      explanation.open = false;
    }
    const explanationText = $("weightExplanationText");
    if (explanationText) explanationText.textContent = "";
  }

  function calculate() {
    const rateRaw = $("weightManualRate").value;
    const rate = Number(rateRaw);
    const fx = rateRaw !== "" && Number.isFinite(rate) && rate > 0 ? rate : null;
    const priceRaw = $("weightUnitPrice").value;
    const kilogramsRaw = $("weightGrams").value;
    const price = Number(priceRaw);
    const kilograms = Number(kilogramsRaw);
    const currency = $("weightCurrency").value;
    const language = getLanguage();
    const hasPrice = priceRaw !== "" && Number.isFinite(price) && price >= 0;
    const hasGrams = kilogramsRaw !== "" && Number.isFinite(kilograms) && kilograms >= 0;

    if (!hasPrice || !hasGrams) {
      $("weightINR").textContent = "—";
      $("weightMMK").textContent = "—";
      $("weightINRWords").textContent = "";
      $("weightMMKWords").textContent = "";
      const formula = $("weightCalculationSummary");
      if (formula) {
        formula.textContent = "";
        formula.hidden = true;
      }
      $("weightStatus").textContent =
        !hasPrice ? tr("weightEnterPrice") :
          !hasGrams ? tr("weightEnterGrams") : tr("weightInvalid");
      hideExplanation();
      return;
    }

    const total = calculateWeightTotal(price, kilograms);
    if (total === null) {
      $("weightINR").textContent = "—";
      $("weightMMK").textContent = "—";
      $("weightINRWords").textContent = "";
      $("weightMMKWords").textContent = "";
      $("weightStatus").textContent = tr("weightInvalid");
      const formula = $("weightCalculationSummary");
      if (formula) {
        formula.textContent = "";
        formula.hidden = true;
      }
      hideExplanation();
      return;
    }

    const inr = currency === "INR"
      ? total
      : fx === null ? null : convertByManualRate(total, "MMK", "INR", "INR", "MMK", fx);
    const mmk = currency === "MMK"
      ? total
      : fx === null ? null : convertByManualRate(total, "INR", "MMK", "INR", "MMK", fx);

    if ((fx !== null && (inr === null || mmk === null)) ||
        (inr !== null && !Number.isFinite(inr)) ||
        (mmk !== null && !Number.isFinite(mmk))) {
      $("weightINR").textContent = "—";
      $("weightMMK").textContent = "—";
      $("weightINRWords").textContent = "";
      $("weightMMKWords").textContent = "";
      $("weightStatus").textContent = tr("weightInvalid");
      const formula = $("weightCalculationSummary");
      if (formula) {
        formula.textContent = "";
        formula.hidden = true;
      }
      hideExplanation();
      return;
    }

    $("weightINR").textContent =
      inr === null ? "—" : fmt(inr) + (language === "my" ? " အိန္ဒိယရူပီး (INR)" : " INR");
    $("weightINRWords").textContent = inr === null ? "" : amountWords(inr, "INR");
    $("weightMMK").textContent =
      mmk === null ? "—" : fmt(mmk) + (language === "my" ? " မြန်မာကျပ် (MMK)" : " MMK");
    $("weightMMKWords").textContent = mmk === null ? "" : amountWords(mmk, "MMK");
    $("weightStatus").textContent = fx === null
      ? tr("weightNeedFx") : tr("weightCalculatedStatus");

    const formula = $("weightCalculationSummary");
    if (formula) {
      let summary = tr("weightWhyBase");
      const values = {
        price: fmt(price),
        quantity: fmt(kilograms),
        total: fmt(total),
        currency,
        unit: tr("weightUnitName_" + $("weightUnit").value)
      };
      for (const [key, value] of Object.entries(values)) {
        summary = summary.replaceAll("{" + key + "}", value);
      }
      if (fx !== null) {
        const template = currency === "INR"
          ? tr("weightWhyInrToMmk") : tr("weightWhyMmkToInr");
        const conversion = { rate: fmt(fx), inr: fmt(inr), mmk: fmt(mmk) };
        summary += " " + Object.entries(conversion).reduce(
          (text, [key, value]) => text.replaceAll("{" + key + "}", value),
          template
        );
      }
      formula.textContent = summary;
      formula.hidden = false;
    }

    const explanation = $("weightExplanation");
    const explanationText = $("weightExplanationText");
    if (explanation && explanationText) {
      const unitName = tr("weightUnitName_" + $("weightUnit").value);
      let message = tr("weightWhyBase");
      const values = {
        price: fmt(price),
        quantity: fmt(kilograms),
        total: fmt(total),
        currency,
        unit: unitName
      };
      for (const [key, value] of Object.entries(values)) {
        message = message.replaceAll("{" + key + "}", value);
      }
      if (fx === null) {
        message += " " + tr("weightWhyNeedFx");
      } else {
        const template = currency === "INR"
          ? tr("weightWhyInrToMmk") : tr("weightWhyMmkToInr");
        const conversion = { rate: fmt(fx), inr: fmt(inr), mmk: fmt(mmk) };
        message += " " + Object.entries(conversion).reduce(
          (text, [key, value]) => text.replaceAll("{" + key + "}", value),
          template
        );
      }
      explanationText.textContent = message;
      explanation.hidden = false;
    }
  }

  ["weightUnitPrice", "weightGrams", "weightManualRate"].forEach(id => {
    $(id).addEventListener("input", () => {
      saveSettings();
      calculate();
    });
  });
  $("weightCurrency").addEventListener("change", () => {
    saveSettings();
    calculate();
  });
  $("weightUnit").addEventListener("change", () => {
    updateUnitCopy();
    saveSettings();
    calculate();
  });
  $("weightReset").onclick = () => {
    $("weightUnitPrice").value = "";
    $("weightGrams").value = "";
    $("weightManualRate").value = "";
    saveSettings();
    calculate();
    $("weightStatus").textContent = tr("weightResetDone");
  };

  return {
    loadSettings,
    saveSettings,
    updateUnitCopy,
    calculate
  };
}
