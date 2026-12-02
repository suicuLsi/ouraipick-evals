#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let errors = 0;

function fail(msg) {
  console.error('FAIL:', msg);
  errors++;
}

function checkUrl(url, ctx) {
  if (typeof url !== 'string' || !url.startsWith('https://')) {
    fail(`${ctx}: URL must start with https:// (${url})`);
  }
  if (String(url).includes('vertexaisearch.cloud.google.com')) {
    fail(`${ctx}: Redirect wrapper URLs are forbidden (${url})`);
  }
}

const evDir = join(ROOT, 'evidence/comparisons');
const seenIds = new Set();
for (const f of readdirSync(evDir).filter((x) => x.endsWith('.json'))) {
  const data = JSON.parse(readFileSync(join(evDir, f), 'utf8'));
  if (!data.comparisonId || !Array.isArray(data.sources) || data.sources.length === 0) {
    fail(`${f}: missing comparisonId or sources`);
    continue;
  }
  checkUrl(data.ouraipickUrl, f);
  for (const s of data.sources) {
    if (!s.id || seenIds.has(s.id)) fail(`${f}: duplicate or missing source id ${s.id}`);
    seenIds.add(s.id);
    checkUrl(s.sourceUrl, `${f}#${s.id}`);
    if (!['official', 'benchmark', 'field_analysis'].includes(s.kind)) fail(`${f}#${s.id}: invalid kind ${s.kind}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || '')) fail(`${f}#${s.id}: invalid ISO date ${s.date}`);
    if (!['published', 'verified'].includes(s.dateKind)) fail(`${f}#${s.id}: invalid dateKind ${s.dateKind}`);
    if (!s.finding?.en || !s.finding?.zh) fail(`${f}#${s.id}: missing bilingual finding`);
  }
}

const evalDir = join(ROOT, 'evals');
const evalFiles = readdirSync(evalDir).filter((x) => x.endsWith('.json'));
if (evalFiles.length < 5) fail(`Expected at least 5 eval cases, found ${evalFiles.length}`);
for (const f of evalFiles) {
  const c = JSON.parse(readFileSync(join(evalDir, f), 'utf8'));
  if (!c.id || !c.prompt || !c.checks?.description) fail(`evals/${f}: missing id, prompt, or checks.description`);
  checkUrl(c.ouraipickUrl, `evals/${f}`);
}

const presets = JSON.parse(readFileSync(join(ROOT, 'presets/router-presets.json'), 'utf8'));
if (!Array.isArray(presets.tasks) || presets.tasks.length < 22) {
  fail(`presets/router-presets.json: expected >= 22 tasks`);
}

if (errors > 0) {
  process.exit(1);
}
console.log(`Validation passed: ${seenIds.size} evidence entries, ${evalFiles.length} eval cases, ${presets.tasks.length} task router presets.`);
