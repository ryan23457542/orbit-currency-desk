import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const expectedScreens = [
  "screen-home", "screen-converter", "screen-weight", "screen-trade",
  "screen-market", "screen-history", "screen-settings"
];

test("all primary screens exist exactly once and are top-level siblings", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "HTML contains duplicate IDs");
  for (const id of expectedScreens) {
    assert.equal(ids.filter((value) => value === id).length, 1, "Missing or duplicated screen: " + id);
  }

  const stack = [];
  const screenParents = new Map();
  for (const match of html.matchAll(/<\/?section\b[^>]*>/gi)) {
    const token = match[0];
    if (token.startsWith("</")) {
      assert.ok(stack.length, "Unexpected closing section tag");
      stack.pop();
      continue;
    }
    const id = token.match(/\bid="([^"]+)"/)?.[1] ?? null;
    const classes = token.match(/\bclass="([^"]+)"/)?.[1]?.split(/\s+/) ?? [];
    if (classes.includes("screen")) screenParents.set(id, stack.findLast((item) => item.isScreen)?.id ?? null);
    stack.push({ id, isScreen: classes.includes("screen") });
  }
  assert.equal(stack.length, 0, "Unclosed section tag");
  for (const id of expectedScreens) assert.equal(screenParents.get(id), null, id + " is nested inside another screen");
});

test("every navigation target points to an existing screen", () => {
  const targets = [...html.matchAll(/data-go="([^"]+)"/g)].map((m) => m[1]);
  for (const target of targets) assert.ok(html.includes('id="screen-' + target + '"'), "Missing screen for nav target: " + target);
});

test("all inline JavaScript parses without syntax errors", () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  assert.ok(scripts.length, "No inline scripts found");
  for (const [index, script] of scripts.entries()) assert.doesNotThrow(() => new Function(script), "Inline script " + index + " has a syntax error");
});

test("manual conversion multiplies forward and divides in reverse", () => {
  const start = html.indexOf("function convertByManualRate(");
  const end = html.indexOf("\nfunction calc()", start);
  assert.ok(start >= 0 && end > start, "Manual conversion helper not found");
  const convert = new Function(html.slice(start, end) + "; return convertByManualRate;")();
  assert.equal(convert(100, "INR", "MMK", "INR", "MMK", 55), 5500);
  assert.equal(convert(5500, "MMK", "INR", "INR", "MMK", 55), 100);
  assert.equal(convert(100, "USD", "MMK", "INR", "MMK", 55), null);
  assert.equal(convert(100, "INR", "MMK", "INR", "MMK", 0), null);
});
