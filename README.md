# OurAIPick Evals & Open Evidence Ledger

Open-source empirical evidence ledger, failure-mode eval harness, and model × thinking-effort router presets powering **[OurAIPick](https://ouraipick.com)**.

Most AI leaderboards only track single-number aggregate scores. In daily engineering and knowledge work, the harder question is **when turning up reasoning effort on an everyday model (`Sol High`, `Sonnet Max`, `Neon High`) beats upgrading to a flagship tier (`Astra Medium`, `Opus High`, `Carbon High`)**—and where low-effort modes reliably fail.

## Why contribute?

1. **Attributed backlinks on OurAIPick**: Verified external benchmarks and field analyses merged into `evidence/` are cited directly on the corresponding [ouraipick.com](https://ouraipick.com/compare) pages with author/publication attribution, publication date, and direct link.
2. **60-second failure-mode evals**: When a new model or thinking mode ships, run `evals/run.mjs` against our edge-case prompts to see where `Low` hallucinates or drops constraints and where `Medium`/`High` stabilizes.
3. **Copy-paste `presets/router-presets.json`**: Machine-readable `budget` / `default` / `upgrade` mappings across 22 real tasks for OpenAI, Anthropic, and Google—built for multi-model routers, LiteLLM/OpenRouter setups, and coding agents.

## Repository map

```text
ouraipick-evals/
├── evidence/comparisons/    # Cited external benchmarks & official specs per matchup
├── evals/                   # 5 golden failure-mode eval cases + zero-dependency CLI runner
├── presets/                 # 22-task router presets (budget / default / upgrade)
├── schema/                  # JSON Schemas for evidence & eval cases
├── scripts/validate.mjs     # Zero-dependency schema & link validator
└── .github/                 # CI validation + structured evidence submission Issue form
```

## Quick start (Node 22, zero dependencies)

```sh
# Validate all JSON ledgers, direct HTTPS links, and eval cases
node scripts/validate.mjs

# List the 5 golden failure-mode eval tasks
node evals/run.mjs --list

# Preview a prompt and deterministic checks offline (no API key needed)
node evals/run.mjs --task resume-tailoring --dry-run

# Run an eval against an API provider (example: OpenAI)
OPENAI_API_KEY=... node evals/run.mjs --task sql-analytics --provider openai --model gpt-6-2-sol --effort medium
```

## Submitting new evidence

- **No-code path**: Open a [Submit Cited Benchmark or Effort Finding](https://github.com/suicuLsi/ouraipick-evals/issues/new?template=submit-evidence.yml) issue.
- **PR path**: Read [CONTRIBUTING.md](./CONTRIBUTING.md), add a verified entry using a direct primary `https://` URL, and run `node scripts/validate.mjs` before opening your PR.
