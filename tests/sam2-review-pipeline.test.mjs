import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("SAM2 review prompt template covers exactly the four production characters without fabricated prompts", async () => {
  const template = JSON.parse(await readFile("tools/sam2-prompts.example.json", "utf8"));
  assert.equal(template.schema_version, 1);
  assert.deepEqual(Object.keys(template.characters).sort(), ["milo", "nora", "orbi", "tiko"]);
  for (const prompt of Object.values(template.characters)) {
    assert.deepEqual(prompt.point_coords, []);
    assert.deepEqual(prompt.point_labels, []);
    assert.equal(prompt.box, null);
  }
});

test("SAM2 review runner preserves source assets and requires provenance plus human review", async () => {
  const source = await readFile("tools/run_sam2_character_review.py", "utf8");
  assert.match(source, /source_sha256/);
  assert.match(source, /checkpoint_sha256/);
  assert.match(source, /prompt_file_sha256/);
  assert.match(source, /human_decision.*PENDING/);
  assert.match(source, /REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED/);
  assert.match(source, /candidate-\{index\}-\{background\}\.png/);
  assert.match(source, /from sam2_prompt_validation import load_prompts/);
  const validator = await readFile("tools/sam2_prompt_validation.py", "utf8");
  assert.match(validator, /at least one positive point is required/);
  assert.match(validator, /math\.isfinite/);
  assert.ok(source.indexOf("validated_prompts = {}") < source.indexOf("build_sam2("),
    "all four prompts must validate before the SAM2 model is initialized");
});

test("SAM2 setup reuses the selected PyTorch stack and skips the optional CUDA extension build", async () => {
  const source = await readFile("tools/setup_sam2_environment.sh", "utf8");
  assert.match(source, /SAM2_BUILD_CUDA=0/);
  assert.match(source, /--no-deps --no-build-isolation -e/);
  assert.match(source, /setuptools>=61/);
});
