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
  assert.equal(calculate(1e308, 1e308, 1e308), null);
});
