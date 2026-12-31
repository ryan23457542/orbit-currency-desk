import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const script = "tools/package_sam2_review.py";
const characters = ["orbi", "milo", "tiko", "nora"];
const backgrounds = ["checker", "light", "dark"];
const hash = value => createHash("sha256").update(value).digest("hex");

async function fixture(root) {
  const manifest = {
    schema_version: 1,
    status: "REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED",
    checkpoint_sha256: hash("checkpoint"),
    prompt_file_sha256: hash("prompts"),
    characters: {}
  };
  for (const id of characters) {
    const dir = join(root, id);
    await mkdir(dir, { recursive: true });
    const candidates = [];
    for (let index = 0; index < 3; index++) {
      const maskPath = join(dir, `candidate-${index}.png`);
      const mask = Buffer.from(`mask-${id}-${index}`);
      await writeFile(maskPath, mask);
      const overlays = {};
      for (const background of backgrounds) {
        const overlayPath = join(dir, `candidate-${index}-${background}.png`);
        await writeFile(overlayPath, Buffer.from(`overlay-${id}-${index}-${background}`));
        overlays[background] = overlayPath;
      }
      candidates.push({
        candidate: index,
        mask_path: maskPath,
        mask_sha256: hash(mask),
        overlays,
        human_decision: "PENDING"
      });
    }
    manifest.characters[id] = {
      source_sha256: hash(`source-${id}`),
      review_status: "PENDING_HUMAN_REVIEW",
      candidates
    };
  }
  await writeFile(join(root, "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

function run(input, output) {
  return spawnSync("python3", [script, "--input", input, "--output", output], { encoding: "utf8" });
}

test("SAM2 review packager validates all 12 candidates and writes a portable review ZIP", async () => {
  const temp = await mkdtemp(join(tmpdir(), "orbit-sam2-package-"));
  try {
    const input = join(temp, "review");
    const output = join(temp, "review.zip");
    await mkdir(input);
    await fixture(input);
    const result = run(input, output);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /4 characters and 12 pending candidates/);
    assert.match(result.stdout, /No candidate was approved/);
    const { execFileSync } = await import("node:child_process");
    const listing = execFileSync("python3", ["-c", "import sys,zipfile; print('\\n'.join(zipfile.ZipFile(sys.argv[1]).namelist()))", output], { encoding: "utf8" });
    assert.match(listing, /manifest.json/);
    assert.match(listing, /REVIEW-INSTRUCTIONS.txt/);
    assert.ok(listing.includes("orbi/candidate-0-checker.png"));
    assert.ok(listing.includes("nora/candidate-2-dark.png"));
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("SAM2 review packager rejects modified masks and any approval-like manifest status", async () => {
  const temp = await mkdtemp(join(tmpdir(), "orbit-sam2-reject-"));
  try {
    const input = join(temp, "review");
    await mkdir(input);
    const manifest = await fixture(input);
    await writeFile(manifest.characters.orbi.candidates[0].mask_path, "tampered");
    await writeFile(join(input, "manifest.json"), JSON.stringify(manifest));
    let result = run(input, join(temp, "tampered.zip"));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /mask SHA-256 mismatch/);

    await writeFile(manifest.characters.orbi.candidates[0].mask_path, "mask-orbi-0");
    manifest.characters.orbi.candidates[0].human_decision = "APPROVED";
    await writeFile(join(input, "manifest.json"), JSON.stringify(manifest));
    result = run(input, join(temp, "approved.zip"));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /decision must remain PENDING/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("SAM2 mobile review tools resolve project-relative production assets", async () => {
  const [author, reviewer] = await Promise.all([
    readFile("tools/sam2-prompt-author.html", "utf8"),
    readFile("tools/character-mask-reviewer.html", "utf8")
  ]);
  const expected = 'new URL("../"+profile.assetPath,document.baseURI).href';
  assert.ok(author.includes(expected), "prompt author must retain the GitHub Pages project prefix");
  assert.ok(reviewer.includes(expected), "reviewer must retain the GitHub Pages project prefix");
});

test("SAM2 review packager rejects files that escape the review output directory", async () => {
  const temp = await mkdtemp(join(tmpdir(), "orbit-sam2-path-escape-"));
  try {
    const input = join(temp, "review");
    await mkdir(input);
    const manifest = await fixture(input);
    const outside = join(temp, "outside-mask.png");
    await writeFile(outside, "outside-mask");
    manifest.characters.orbi.candidates[0].mask_path = outside;
    manifest.characters.orbi.candidates[0].mask_sha256 = hash("outside-mask");
    await writeFile(join(input, "manifest.json"), JSON.stringify(manifest));
    const result = run(input, join(temp, "escaped.zip"));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /path escapes the package directory/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
