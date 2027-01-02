import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../design-preview-next/index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../design-preview-next/home.css", import.meta.url), "utf8");
const js = await readFile(new URL("../design-preview-next/home.js", import.meta.url), "utf8");
const readme = await readFile(new URL("../design-preview-next/README.md", import.meta.url), "utf8");

test("Home preview preserves the complete eight-tool inventory", () => {
  for (const tool of ["converter", "weight", "trade", "age", "calendar", "datetime", "history", "market"]) {
    assert.match(html, new RegExp(`data-tool="${tool}"`), `missing ${tool} entry point`);
    assert.match(js, new RegExp(`\\b${tool}:`), `missing ${tool} localization`);
  }
});

test("Home preview keeps navigation separate from tool actions", () => {
  assert.equal((html.match(/data-tab="/g) || []).length, 5);
  assert.match(html, /<nav class="tab-bar"/);
  assert.match(html, /aria-current="page"/);
  assert.match(js, /querySelectorAll\("\[data-tab\]"\)/);
});

test("Home preview includes three languages and Myanmar reading support", () => {
  for (const language of ["en", "my", "hi"]) assert.match(js, new RegExp(`^\\s*${language}:`, "m"));
  assert.match(css, /html\[lang="my"\]/);
  assert.match(css, /--leading-script/);
});

test("Home preview includes accessible interaction and preference fallbacks", () => {
  assert.match(html, /aria-live="polite"/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /prefers-reduced-transparency/);
  assert.match(css, /forced-colors/);
});

test("Home preview is isolated from production runtime and dependencies", () => {
  assert.doesNotMatch(html, /src\/app\.js|\.\.\/src\//);
  assert.doesNotMatch(js, /localStorage|fetch\(|XMLHttpRequest/);
  assert.match(readme, /does not connect to calculations, local storage, rates, or production navigation/);
});
