import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../design-preview-next/index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../design-preview-next/home.css", import.meta.url), "utf8");
const js = await readFile(new URL("../design-preview-next/home.js", import.meta.url), "utf8");
const readme = await readFile(new URL("../design-preview-next/README.md", import.meta.url), "utf8");

test("Home preview preserves the complete eight-tool inventory", () => {
  for (const tool of ["converter", "weight", "trade", "age", "calendar", "datetime", "history", "market"]) {
    assert.ok(html.includes(`data-tool="${tool}"`), `missing ${tool} entry point`);
    assert.ok(js.includes(`${tool}:`), `missing ${tool} localization`);
  }
});

test("Home preview reflects the three product areas and separates supporting capabilities", () => {
  for (const key of ['money-title', 'personal-title', 'time-title']) assert.ok(html.includes(`id="${key}"`));
  assert.ok(html.includes('id="support-title"'));
  assert.ok(html.includes('data-copy="datetime">Clock'));
  assert.ok(js.includes('support:"Records & references"'));
  for (const [key, label] of [["time", "Time"], ["support", "Records & references"], ["datetime", "Clock"]]) {
    for (const language of ["en", "my", "hi"]) {
      const block = js.match(new RegExp(`${language}:\\{([^}]+)\\}`))?.[1] || "";
      assert.match(block, new RegExp(`${key}:"[^"]+"`), `${language} is missing ${key}`);
    }
  }
  assert.equal((html.match(/data-tool="(?:converter|weight|trade|age|calendar|datetime)"/g) || []).length, 6);
  assert.equal((html.match(/data-tool="(?:history|market)"/g) || []).length, 2);
});

test("Home preview keeps navigation separate from tool actions", () => {
  assert.equal((html.match(/data-tab="/g) || []).length, 5);
  assert.ok(html.includes('<nav class="tab-bar"'));
  assert.ok(html.includes('aria-current="page"'));
  assert.ok(js.includes('querySelectorAll("[data-tab]")'));
});

test("Home preview includes three languages and Myanmar reading support", () => {
  for (const language of ["en", "my", "hi"]) assert.ok(js.includes(`${language}:{`), `missing ${language} copy`);
  assert.ok(css.includes('html[lang="my"]'));
  assert.ok(css.includes("--leading-script"));
});

test("Home preview includes accessible interaction and preference fallbacks", () => {
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(css.includes(":focus-visible"));
  assert.ok(css.includes("prefers-reduced-motion"));
  assert.ok(css.includes("prefers-reduced-transparency"));
  assert.ok(css.includes("forced-colors"));
});

test("Home preview is isolated from production runtime and dependencies", () => {
  assert.doesNotMatch(html, /src\/app\.js|\.\.\/src\//);
  assert.doesNotMatch(js, /localStorage|fetch\(|XMLHttpRequest/);
  assert.ok(readme.includes("does not connect to calculations, local storage, rates, or production navigation"));
});
