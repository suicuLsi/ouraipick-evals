#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const opts = { list: false, dryRun: false, task: '', provider: '', model: '', effort: 'medium' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') opts.list = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--task') opts.task = argv[++i] || '';
    else if (a === '--provider') opts.provider = argv[++i] || '';
    else if (a === '--model') opts.model = argv[++i] || '';
    else if (a === '--effort') opts.effort = argv[++i] || 'medium';
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node evals/run.mjs [--list | --task <id> --dry-run | --task <id> --provider openai|anthropic|gemini --model <id> --effort low|medium|high|xhigh|max]');
      process.exit(0);
    }
  }
  return opts;
}

function loadCases() {
  return readdirSync(__dirname)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(__dirname, f), 'utf8')));
}

export function evaluateOutput(evalCase, output) {
  const text = String(output || '').trim();
  const failures = [];
  const c = evalCase.checks || {};
  if (c.maxChars && [...text].length > c.maxChars) {
    failures.push(`Length ${[...text].length} > maxChars ${c.maxChars}`);
  }
  for (const needle of c.mustContainAll || []) {
    if (!text.includes(needle)) failures.push(`Missing required token: ${needle}`);
  }
  for (const pat of c.mustContainRegex || []) {
    if (!new RegExp(pat, 'i').test(text)) failures.push(`Failed pattern: /${pat}/i`);
  }
  for (const pat of c.mustNotContainRegex || []) {
    if (new RegExp(pat, 'i').test(text)) failures.push(`Matched forbidden pattern: /${pat}/i`);
  }
  return { pass: failures.length === 0, failures };
}

async function runProvider({ provider, model, effort, prompt }) {
  if (provider === 'openai') {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error('OPENAI_API_KEY is not set');
    const res = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, reasoning: { effort }, input: prompt }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));
    return data.output_text || '';
  }
  if (provider === 'anthropic') {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('ANTHROPIC_API_KEY is not set');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        thinking: { type: 'adaptive' },
        output_config: { effort },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));
    return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  }
  if (provider === 'gemini') {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not set');
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { thinkingConfig: { thinkingLevel: effort } },
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));
    return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  }
  throw new Error(`Unsupported provider: ${provider} (expected openai, anthropic, or gemini)`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const cases = loadCases();
  if (opts.list || (!opts.task && !opts.provider)) {
    for (const c of cases) {
      console.log(`- ${c.id} [${c.category}] — ${c.failureMode}`);
    }
    return;
  }
  const target = cases.find((c) => c.id === opts.task);
  if (!target) {
    console.error(`Unknown task: ${opts.task}`);
    process.exit(1);
  }
  if (opts.dryRun || !opts.provider) {
    console.log(JSON.stringify({ id: target.id, ouraipickUrl: target.ouraipickUrl, prompt: target.prompt, checks: target.checks }, null, 2));
    return;
  }
  if (!opts.model) {
    console.error('--model is required when running against a provider');
    process.exit(1);
  }
  const t0 = Date.now();
  const output = await runProvider({ provider: opts.provider, model: opts.model, effort: opts.effort, prompt: target.prompt });
  const elapsedMs = Date.now() - t0;
  const verdict = evaluateOutput(target, output);
  console.log(JSON.stringify({ task: target.id, provider: opts.provider, model: opts.model, effort: opts.effort, elapsedMs, ...verdict, output }, null, 2));
  if (!verdict.pass) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
