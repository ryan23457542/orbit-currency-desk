import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function extractFunction(name, nextMarker, parameters, returnName) {
  const start = html.indexOf("function " + name + "(");
  const end = html.indexOf(nextMarker, start);
  assert.ok(start >= 0 && end > start, "Could not locate " + name);
  return new Function(...parameters, html.slice(start, end) + "; return " + returnName + ";");
}

test("weight calculator derives both currencies from exactly one selected quote", () => {
  const nodes = Object.fromEntries([
    "weightUnitPrice", "weightGrams", "weightCurrency", "weightManualRate",
    "weightINR", "weightMMK", "weightMMKWords", "weightStatus"
  ].map((id) => [id, { value: "", textContent: "" }]));
  const get = (id) => nodes[id];
  let fx = 55000;
  const convert = (amount, from, to, rateFrom, rateTo, rate) => {
    if (from === rateFrom && to === rateTo) return amount * rate;
    if (from === rateTo && to === rateFrom) return amount / rate;
    return null;
  };
  const calcWeight = extractFunction(
    "calcWeight",
    '\n["weightUnitPrice","weightGrams"]',
    ["$", "getMmkPerInr", "convertByManualRate", "fmt", "mmkWords", "tr"],
    "calcWeight"
  )(get, () => fx, convert, (n) => String(n), () => "", (key) => key);

  nodes.weightUnitPrice.value = "1000";
  nodes.weightGrams.value = "2";
  nodes.weightCurrency.value = "INR";
  calcWeight();
  assert.equal(nodes.weightINR.textContent, "2000 INR");
  assert.equal(nodes.weightMMK.textContent, "110000000 MMK");

  nodes.weightCurrency.value = "MMK";
  calcWeight();
  assert.equal(nodes.weightMMK.textContent, "2000 MMK");
  assert.equal(nodes.weightINR.textContent, String(2000 / 55000) + " INR");

  nodes.weightGrams.value = "";
  calcWeight();
  assert.equal(nodes.weightINR.textContent, "—");
  assert.equal(nodes.weightMMK.textContent, "—");

  nodes.weightGrams.value = "0";
  calcWeight();
  assert.equal(nodes.weightMMK.textContent, "0 MMK");

  nodes.weightGrams.value = "-1";
  calcWeight();
  assert.equal(nodes.weightINR.textContent, "—");
  assert.equal(nodes.weightMMK.textContent, "—");

  fx = null;
  calcWeight();
  assert.equal(nodes.weightINR.textContent, "—");
  assert.equal(nodes.weightMMK.textContent, "—");
  assert.equal(nodes.weightStatus.textContent, "weightNeedFx");

  fx = 55000;
  nodes.weightCurrency.value = "INR";
  nodes.weightUnitPrice.value = "1e308";
  nodes.weightGrams.value = "1e308";
  calcWeight();
  assert.equal(nodes.weightINR.textContent, "—");
  assert.equal(nodes.weightMMK.textContent, "—");
  assert.equal(nodes.weightStatus.textContent, "weightInvalid");
});

test("profit and loss covers break-even, zero quantity, invalid values and overflow", () => {
  const calculate = extractFunction(
    "calculateProfitLoss",
    "\nfunction pl()",
    [],
    "calculateProfitLoss"
  )();
  assert.deepEqual(calculate(55, 55, 10), { profit: 0, percent: 0, spread: 0 });
  assert.deepEqual(calculate(55, 56, 0), { profit: 0, percent: 100 / 55, spread: 1 });
  assert.equal(calculate(55, 56, -1), null);
  assert.equal(calculate(0, 56, 1), null);
  assert.equal(calculate(55, 56, ""), null);
  assert.equal(calculate("not-a-rate", 56, 1), null);
  assert.equal(calculate(1, 1e308, 1e308), null);
});


test("currency pair reversal preserves manual rate and reverses trade quote direction", () => {
  const run = (initial, next) => {
    const nodes = Object.fromEntries([
      "from", "to", "buyRate", "sellRate", "manualRate", "manualRateLabel"
    ].map((id) => [id, { value: initial[id] ?? "", textContent: "" }]));
    const get = (id) => nodes[id];
    const start = html.indexOf("function handlePairChange()");
    const end = html.indexOf('\n["amount","manualRate"]', start);
    assert.ok(start >= 0 && end > start, "Pair-change handler not found");
    const execute = new Function(
      "nodes", "$", "activePair", "manualRateReversed", "liveRate", "tr",
      "updateCurrencyButtons", "updateTradeLabels", "calc", "calcWeight", "pl", "status",
      html.slice(start, end) + "; handlePairChange(); return {nodes, activePair, manualRateReversed, liveRate};"
    );
    nodes.from.value = next.from;
    nodes.to.value = next.to;
    return execute(
      nodes, get, { from: initial.from, to: initial.to }, false, 123,
      (key) => key, () => {}, () => {}, () => {}, () => {}, () => {}, () => {}
    );
  };

  const reversed = run(
    { from: "INR", to: "MMK", manualRate: "55", buyRate: "55", sellRate: "56" },
    { from: "MMK", to: "INR" }
  );
  assert.equal(reversed.nodes.manualRate.value, "55");
  assert.equal(reversed.manualRateReversed, true);
  assert.equal(Number(reversed.nodes.buyRate.value), 1 / 56);
  assert.equal(Number(reversed.nodes.sellRate.value), 1 / 55);
  assert.equal(reversed.liveRate, null);

  const unrelated = run(
    { from: "INR", to: "MMK", manualRate: "55", buyRate: "55", sellRate: "56" },
    { from: "USD", to: "MMK" }
  );
  assert.equal(unrelated.nodes.manualRate.value, "");
  assert.equal(unrelated.nodes.buyRate.value, "");
  assert.equal(unrelated.nodes.sellRate.value, "");
  assert.equal(unrelated.manualRateReversed, false);
  assert.equal(unrelated.liveRate, null);
});


test("manual conversion handles both directions, same-currency values and invalid boundaries", () => {
  const convert = extractFunction(
    "convertByManualRate",
    "\nfunction calc()",
    [],
    "convertByManualRate"
  )();

  assert.equal(convert(100, "INR", "MMK", "INR", "MMK", 55000), 5500000);
  assert.equal(convert(5500000, "MMK", "INR", "INR", "MMK", 55000), 100);
  assert.equal(convert(12.5, "INR", "INR", "INR", "MMK", 55000), 12.5);
  assert.equal(convert(0, "INR", "MMK", "INR", "MMK", 55000), 0);
  assert.equal(convert(-1, "INR", "MMK", "INR", "MMK", 55000), -55000);
  assert.equal(convert(1, "INR", "MMK", "INR", "MMK", 0), null);
  assert.equal(convert(1, "INR", "MMK", "INR", "MMK", -1), null);
  assert.equal(convert("not-a-number", "INR", "MMK", "INR", "MMK", 55000), null);
  assert.equal(convert(1e308, "INR", "MMK", "INR", "MMK", 1e308), null);
  assert.equal(convert(1, "USD", "MMK", "INR", "MMK", 55000), null);
});

test("profit and loss distinguishes profit, loss and invalid zero rates", () => {
  const calculate = extractFunction(
    "calculateProfitLoss",
    "\nfunction pl()",
    [],
    "calculateProfitLoss"
  )();

  assert.deepEqual(calculate(50, 55, 10), { profit: 50, percent: 10, spread: 5 });
  assert.deepEqual(calculate(55, 50, 10), { profit: -50, percent: (-5 / 55) * 100, spread: -5 });
  assert.equal(calculate(0, 50, 10), null);
  assert.equal(calculate(50, 0, 10), null);
  assert.equal(calculate(50, 55, "  "), null);
});


test("currency UI clears stale results for blank input and rejects overflow", () => {
  const nodes = Object.fromEntries([
    "amount", "from", "to", "manualRate", "converted", "convertedWords", "rateLine"
  ].map((id) => [id, { value: "", textContent: "" }]));
  const get = (id) => nodes[id];
  let rate = 55;
  const messages = [];
  const calc = extractFunction(
    "calc",
    "\nfunction setMode()",
    ["$", "getEffectivePairRate", "convertByManualRate", "fmt", "mmkWords", "tr", "status", "manualRateReversed"],
    "calc"
  )(get, () => rate, (amount, from, to, rateFrom, rateTo, value) => {
    const result = from === rateFrom && to === rateTo ? amount * value : null;
    return Number.isFinite(result) ? result : null;
  }, String, () => "", (key) => key, (...args) => messages.push(args), false);

  nodes.amount.value = "100";
  nodes.from.value = "INR";
  nodes.to.value = "MMK";
  nodes.manualRate.value = "55";
  calc();
  assert.equal(nodes.converted.textContent, "5500 MMK");
  assert.equal(messages.at(-1)[0], "rateReady");

  nodes.amount.value = "";
  calc();
  assert.equal(nodes.converted.textContent, "—");
  assert.equal(nodes.convertedWords.textContent, "");
  assert.equal(nodes.rateLine.textContent, "rateEnterAmount");

  nodes.amount.value = "1e308";
  rate = 1e308;
  calc();
  assert.equal(nodes.converted.textContent, "—");
  assert.equal(nodes.convertedWords.textContent, "");
  assert.equal(nodes.rateLine.textContent, "rateMissingPair");
  assert.deepEqual(messages.at(-1), ["rateMissingPair", "error"]);
});

test("profit/loss UI clears stale output when fields are invalid or overflow", () => {
  const nodes = Object.fromEntries([
    "buyRate", "sellRate", "tradeAmount", "to", "plAmount", "plPercent", "spreadLine"
  ].map((id) => [id, { value: "", textContent: "", className: "" }]));
  const get = (id) => nodes[id];
  const calculate = extractFunction(
    "calculateProfitLoss",
    "\nfunction pl()",
    [],
    "calculateProfitLoss"
  )();
  const pl = extractFunction(
    "pl",
    "\n[\"buyRate\",\"sellRate\",\"tradeAmount\"]",
    ["$", "calculateProfitLoss", "fmt", "tr"],
    "pl"
  )(get, calculate, String, (key) => key);

  nodes.buyRate.value = "50";
  nodes.sellRate.value = "55";
  nodes.tradeAmount.value = "10";
  nodes.to.value = "MMK";
  pl();
  assert.equal(nodes.plAmount.textContent, "+50 MMK");
  assert.equal(nodes.plAmount.className, "amount positive");

  nodes.sellRate.value = "1e308";
  nodes.tradeAmount.value = "1e308";
  pl();
  assert.equal(nodes.plAmount.textContent, "—");
  assert.equal(nodes.plAmount.className, "amount");
  assert.equal(nodes.plPercent.textContent, "tradeEnterAmount");
  assert.equal(nodes.spreadLine.textContent, "beforeFees");
});
