import { convertByManualRate } from "./calculation.mjs";

const CURRENCIES = {
  USD: "US Dollar", EUR: "Euro", GBP: "British Pound", INR: "Indian Rupee",
  MMK: "Myanmar Kyat", THB: "Thai Baht", CNY: "Chinese Yuan", SGD: "Singapore Dollar",
  JPY: "Japanese Yen", AUD: "Australian Dollar", CAD: "Canadian Dollar", CHF: "Swiss Franc",
  MYR: "Malaysian Ringgit", IDR: "Indonesian Rupiah", KRW: "South Korean Won",
  AED: "UAE Dirham", BDT: "Bangladeshi Taka", NPR: "Nepalese Rupee", PHP: "Philippine Peso",
  VND: "Vietnamese Dong", HKD: "Hong Kong Dollar", NZD: "New Zealand Dollar",
  SAR: "Saudi Riyal", PKR: "Pakistani Rupee", LKR: "Sri Lankan Rupee",
  BRL: "Brazilian Real", ZAR: "South African Rand", TRY: "Turkish Lira",
  RUB: "Russian Ruble", KWD: "Kuwaiti Dinar"
};

const FLAGS = {
  USD: "🇺🇸", EUR: "🇪🇺", GBP: "🇬🇧", INR: "🇮🇳", MMK: "🇲🇲", THB: "🇹🇭",
  CNY: "🇨🇳", SGD: "🇸🇬", JPY: "🇯🇵", AUD: "🇦🇺", CAD: "🇨🇦", CHF: "🇨🇭",
  MYR: "🇲🇾", IDR: "🇮🇩", KRW: "🇰🇷", AED: "🇦🇪", BDT: "🇧🇩", NPR: "🇳🇵",
  PHP: "🇵🇭", VND: "🇻🇳", HKD: "🇭🇰", NZD: "🇳🇿", SAR: "🇸🇦", PKR: "🇵🇰",
  LKR: "🇱🇰", BRL: "🇧🇷", ZAR: "🇿🇦", TRY: "🇹🇷", RUB: "🇷🇺", KWD: "🇰🇼"
};

export function applyCurrencyAmountPrompt(getElement, translate) {
  const $ = getElement;
  const code = $("from").value;
  const key = code === "INR" ? "amountINRPrompt" :
    code === "MMK" ? "amountMMKPrompt" : null;
  if (key) {
    const prompt = translate(key);
    $("amountLabel").textContent = prompt;
    $("amount").placeholder = prompt;
  } else {
    $("amountLabel").textContent = translate("amount");
    $("amount").placeholder = translate("amountPlaceholder");
  }
}

export function resolveCurrencyPairChange({
  next,
  activePair,
  manualRateReversed,
  buyRate,
  sellRate
}) {
  const reversed = next.from === activePair.to && next.to === activePair.from;
  if (reversed) {
    return {
      reversed,
      activePair: next,
      manualRateReversed: !manualRateReversed,
      buyRate: buyRate > 0 && sellRate > 0 ? String(1 / sellRate) : "",
      sellRate: buyRate > 0 && sellRate > 0 ? String(1 / buyRate) : ""
    };
  }
  return {
    reversed,
    activePair: next,
    manualRateReversed: false,
    buyRate: "",
    sellRate: ""
  };
}

export function initializeCurrencyFeature({
  getElement,
  translate,
  getLanguage,
  formatNumber,
  getLanguage,
  amountWords,
  updateTradeLabels,
  calculateTrade,
  historyFeature,
  getDocument = () => document
}) {
  const $ = getElement;
  const documentRef = getDocument();
  const tr = translate;
  const fmt = value => formatNumber(value, getLanguage());
  let mode = "manual";
  let liveRate = null;
  let manualRateReversed = false;
  let pickerTarget = null;
  let pickerReturnFocus = null;
  let activePair = null;

  function status(message, kind = "") {
    $("rateStatus").textContent = message;
    $("rateStatus").className = "status " + kind;
  }

  function updateAmountPrompt() { applyCurrencyAmountPrompt($, tr); }

  function getEffectivePairRate() {
    const rate = Number($("manualRate").value);
    if (!(Number.isFinite(rate) && rate > 0)) return null;
    return manualRateReversed ? 1 / rate : rate;
  }

  function calculate() {
    const rate = getEffectivePairRate();
    const rawAmount = $("amount").value;
    const amount = rawAmount === "" ? null : Number(rawAmount);
    const from = $("from").value;
    const to = $("to").value;
    if (rate === null || amount === null || !Number.isFinite(amount) || amount < 0) {
      $("converted").textContent = "—";
      $("convertedWords").textContent = "";
      const formula = $("currencyCalculationSummary");
      if (formula) {
        formula.textContent = "";
        formula.hidden = true;
      }
      const explanation = $("currencyExplanation");
      if (explanation) {
        explanation.hidden = true;
        explanation.open = false;
      }
      $("rateLine").textContent = rate === null ? tr("rateEnterManual") : tr("rateEnterAmount");
      status(rate === null ? tr("rateEnterManual") : tr("rateEnterAmount"));
      return;
    }

    const result = convertByManualRate(amount, from, to, from, to, rate);
    if (result === null) {
      $("converted").textContent = "—";
      $("convertedWords").textContent = "";
      const formula = $("currencyCalculationSummary");
      if (formula) {
        formula.textContent = "";
        formula.hidden = true;
      }
      const explanation = $("currencyExplanation");
      if (explanation) {
        explanation.hidden = true;
        explanation.open = false;
      }
      $("rateLine").textContent = tr("rateMissingPair");
      status(tr("rateMissingPair"), "error");
      return;
    }

    $("converted").textContent = fmt(result) + " " + to;
    $("convertedWords").textContent = amountWords(result, to);
    const formula = $("currencyCalculationSummary");
    if (formula) {
      formula.textContent = tr(manualRateReversed ? "currencyFormulaReverse" : "currencyFormulaNormal")
        .replaceAll("{amount}", fmt(amount))
        .replaceAll("{from}", from)
        .replaceAll("{rate}", fmt(Number($("manualRate").value)))
        .replaceAll("{result}", fmt(result))
        .replaceAll("{to}", to);
      formula.hidden = false;
    }
    const explanation = $("currencyExplanation");
    const explanationText = $("currencyExplanationText");
    if (explanation && explanationText) {
      explanationText.textContent = tr(manualRateReversed ? "currencyWhyReverse" : "currencyWhyNormal")
        .replaceAll("{amount}", fmt(amount))
        .replaceAll("{from}", from)
        .replaceAll("{to}", to)
        .replaceAll("{rate}", fmt(Number($("manualRate").value)))
        .replaceAll("{result}", fmt(result));
      explanation.hidden = false;
    }
    $("rateLine").textContent = manualRateReversed
      ? from + " ÷ " + fmt(Number($("manualRate").value)) + " = " + to + " · " + tr("reverseDirection")
      : "1 " + from + " = " + fmt(Number($("manualRate").value)) + " " + to;
    status(tr("rateReady"), "ok");
  }

  function setMode() {
    mode = "manual";
    calculate();
  }

  function currencyName(code) {
    const language = getLanguage();
    if (language === "my" && code === "MMK") return "မြန်မာကျပ်";
    if (language === "my" && code === "INR") return "အိန္ဒိယရူပီး";
    try {
      return new Intl.DisplayNames([language], { type: "currency" }).of(code) || CURRENCIES[code];
    } catch {
      return CURRENCIES[code];
    }
  }

  function updateCurrencyButtons() {
    for (const side of ["from", "to"]) {
      const code = $(side).value;
      const button = $(side + "Picker");
      button.querySelector(".currency-code").textContent = code;
      button.querySelector(".currency-name").textContent = (FLAGS[code] || "🌐") + " " + currencyName(code);
    }
  }

  function renderCurrencyOptions(query = "") {
    const normalized = query.trim().toLowerCase();
    const matches = Object.entries(CURRENCIES).filter(([code, name]) =>
      (code + " " + name + " " + currencyName(code)).toLowerCase().includes(normalized)
    );
    $("currencyList").innerHTML = matches.length
      ? matches.map(([code]) =>
          '<button type="button" class="currency-option ' +
          ($(pickerTarget).value === code ? "selected" : "") +
          '" data-currency="' + code + '"><span class="option-flag">' +
          (FLAGS[code] || "🌐") +
          '</span><span class="option-copy"><strong>' + currencyName(code) +
          '</strong><small>' + code +
          '</small></span><span class="option-code">' + code +
          '</span></button>'
        ).join("")
      : '<div class="empty-search">' + tr("noCurrencyFound") + "</div>";
  }

  function openCurrencyPicker(side) {
    pickerTarget = side;
    pickerReturnFocus = $(side + "Picker");
    pickerReturnFocus.setAttribute("aria-expanded", "true");
    $("pickerTitle").textContent = side === "from" ? tr("chooseFrom") : tr("chooseTo");
    $("currencySearch").value = "";
    renderCurrencyOptions();
    $("currencyPicker").classList.remove("hidden");
    $("currencyPicker").setAttribute("aria-hidden", "false");
    documentRef.body.style.overflow = "hidden";
    $("currencySearch").focus();
  }

  function closeCurrencyPicker() {
    $("currencyPicker").classList.add("hidden");
    $("currencyPicker").setAttribute("aria-hidden", "true");
    documentRef.body.style.overflow = "";
    if (pickerReturnFocus) {
      pickerReturnFocus.setAttribute("aria-expanded", "false");
      pickerReturnFocus.focus();
    }
    pickerReturnFocus = null;
    pickerTarget = null;
  }

  function handlePairChange() {
    const next = { from: $("from").value, to: $("to").value };
    const change = resolveCurrencyPairChange({
      next,
      activePair,
      manualRateReversed,
      buyRate: Number($("buyRate").value),
      sellRate: Number($("sellRate").value)
    });
    manualRateReversed = change.manualRateReversed;
    $("buyRate").value = change.buyRate;
    $("sellRate").value = change.sellRate;
    activePair = change.activePair;
    liveRate = null;
    updateAmountPrompt();
    $("manualRateLabel").textContent = tr("manualRate");
    updateCurrencyButtons();
    updateTradeLabels();
    calculate();
    calculateTrade();
    status(change.reversed ? tr("ratePairReversed") : tr("ratePairChanged"), change.reversed ? "ok" : "");
  }

  for (const [code, name] of Object.entries(CURRENCIES)) {
    const option = documentRef.createElement("option");
    option.value = code;
    option.textContent = (FLAGS[code] || "🌐") + " " + code + " — " + name;
    $("from").append(option.cloneNode(true));
    $("to").append(option);
  }
  $("from").value = "INR";
  $("to").value = "MMK";
  activePair = { from: $("from").value, to: $("to").value };
  updateCurrencyButtons();

  $("fromPicker").onclick = () => openCurrencyPicker("from");
  $("toPicker").onclick = () => openCurrencyPicker("to");
  $("closePicker").onclick = closeCurrencyPicker;
  $("currencySearch").oninput = event => renderCurrencyOptions(event.target.value);
  $("currencyList").onclick = event => {
    const option = event.target.closest("[data-currency]");
    if (!option || !pickerTarget) return;
    $(pickerTarget).value = option.dataset.currency;
    handlePairChange();
    updateCurrencyButtons();
    closeCurrencyPicker();
  };
  $("currencyPicker").onclick = event => {
    if (event.target === $("currencyPicker")) closeCurrencyPicker();
  };
  documentRef.addEventListener("keydown", event => {
    const dialog = $("currencyPicker");
    if (dialog.classList.contains("hidden")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeCurrencyPicker();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...dialog.querySelectorAll(
      'button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )].filter(element => element.getClientRects().length);
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && documentRef.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && documentRef.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  $("swapCurrencies").onclick = () => {
    const from = $("from").value;
    const to = $("to").value;
    $("from").value = to;
    $("to").value = from;
    handlePairChange();
    updateCurrencyButtons();
  };
  ["amount", "manualRate"].forEach(id => $(id).addEventListener("input", calculate));
  $("from").onchange = $("to").onchange = handlePairChange;
  $("saveRate").onclick = () => {
    const rate = mode === "manual" ? Number($("manualRate").value) : liveRate;
    if (!(rate > 0)) {
      status(tr("rateNoValid"), "error");
      return;
    }
    const effectiveRate = mode === "manual" && manualRateReversed ? 1 / rate : rate;
    if (!historyFeature.addRate({
      date: new Date().toISOString(),
      from: $("from").value,
      to: $("to").value,
      rate: effectiveRate,
      source: mode === "manual" ? (manualRateReversed ? "Manual (reverse)" : "Manual") : "Live"
    })) {
      status(tr("storageUnavailable"), "error");
      return;
    }
    status(tr("rateSaved"), "ok");
  };

  return { calculate, setMode, updateAmountPrompt, updateCurrencyButtons, handlePairChange };
}
