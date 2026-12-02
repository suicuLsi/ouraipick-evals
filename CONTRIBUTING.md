# Contributing to OurAIPick Evals

Thank you for helping keep model & thinking-effort recommendations grounded in reproducible proof rather than hype.

## Evidence Submission Checklist

1. **Direct primary URLs only**: Link directly to the original benchmark, engineering post, or official doc (`https://...`). Never submit search redirect wrappers or link shorteners.
2. **Explicit model + thinking level + date**: Every entry must name the exact models/efforts tested and provide an ISO date (`YYYY-MM-DD`) with `dateKind` (`published` or `verified`).
3. **Concrete finding, zero fluff**: State the exact condition, benchmark score, token/cost tradeoff, or failure mode observed.
4. **No paid or affiliate spam**: Promotional directories and unverified vendor marketing claims will be closed.
5. **Pass automated validation**:
   ```sh
   node scripts/validate.mjs
   node evals/run.mjs --list
   ```
