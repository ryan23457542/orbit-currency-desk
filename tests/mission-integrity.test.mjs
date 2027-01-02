import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('foundational conversation record remains byte-for-byte unchanged', async () => {
  const record = await read('docs/conversation-records/2026-12-30-formula-and-human-understanding.txt');
  const blob = Buffer.from(record, 'utf8');
  const gitBlob = Buffer.concat([Buffer.from(`blob ${blob.length}\\0`), blob]);
  const sha = createHash('sha1').update(gitBlob).digest('hex');

  assert.equal(
    sha,
    'a1b2fa9b5e3dc703358840a46eaa8f9693ecb3b5',
    'The founder-designated source record changed. Preserve it verbatim; add context in a separate file.'
  );
  assert.ok(record.includes('dark Hummor ဆန်ဆန်ထည့်ရေးလိုက်တာ'));
  assert.ok(record.includes('ရိုးရှင်းအောင်လုပ်ပါ။ ဒါပေမဲ့ အသုံးပြုသူကို ရိုးရှင်းတဲ့လူတစ်ယောက်လို မဆက်ဆံပါနဲ့။'));
  assert.ok(record.endsWith('--------'));
});

test('foundational human-purpose standard is linked from the product entry points', async () => {
  const [readme, governing, policy] = await Promise.all([
    read('README.md'),
    read('docs/PRODUCT_PHILOSOPHY_AND_MOBILE_PREVIEW_STANDARD.md'),
    read('docs/FOUNDATIONAL_HUMAN_PURPOSE_AND_ENGINEERING_GUARDRAILS.md')
  ]);

  assert.match(readme, /FOUNDATIONAL_HUMAN_PURPOSE_AND_ENGINEERING_GUARDRAILS\\.md/);
  assert.match(governing, /FOUNDATIONAL_HUMAN_PURPOSE_AND_ENGINEERING_GUARDRAILS\\.md/);
  assert.match(policy, /conversation-records\\/2026-12-30-formula-and-human-understanding\\.txt/);
  assert.match(policy, /Architecture and code/);
  assert.match(policy, /Logic and behavior/);
  assert.match(policy, /Review, preview, and release/);
  assert.match(policy, /technical convenience, speed, polish, feature growth, or metrics must never outrank ORBIT's human purpose/i);
});

test('pull requests require explicit mission review', async () => {
  const template = await read('.github/PULL_REQUEST_TEMPLATE.md');
  for (const phrase of [
    'Foundational human purpose',
    'preserves dignity, clarity, autonomy, and independence.',
    'Simplicity does not become childish, patronizing, or condescending.',
    'architecture, code, logic, defaults, data behavior, and failure paths',
    'Relevant evidence, assumptions, limitations, and trade-offs are recorded.',
    'real-phone or community validation'
  ]) {
    assert.ok(template.includes(phrase), `Missing required PR review prompt: ${phrase}`);
  }
});

test('quality workflow includes the mission-integrity gate in the standard regression suite', async () => {
  const [workflow, packageJson] = await Promise.all([
    read('.github/workflows/quality.yml'),
    read('package.json')
  ]);
  const pkg = JSON.parse(packageJson);

  // Node's default test discovery includes this *.test.mjs file under tests/.
  // Running npm test therefore executes this gate once without a separate invocation.
  assert.equal(pkg.scripts.test, 'node --test');
  assert.match(workflow, /Run regression tests \\(includes the foundational mission-integrity gate\\)/);
  assert.match(workflow, /run: npm test/);
  assert.doesNotMatch(workflow, /node --test tests\\/mission-integrity\\.test\\.mjs/);
});
