# Implementation plan

Window: 20 Dec 2026 16:50 IST to 22 Dec 20:00 IST internal target (hard cutoff 23 Dec 01:30 IST).

1. Engine first (`src/domain`): dates, extraction, 8 rules, grouping, graph, preview, reconcile. Vitest, no Forge needed.
2. Forge shell: `manifest.yml` (Jira required, Confluence optional), resolvers, connectors, storage.
3. Custom UI (React, strict TS): runs sample mode in any browser via the same engine and live mode inside Forge via the bridge.
4. Follow-up creation with idempotency, history and verified closure.
5. Docs, demo data, judge quickstart, video package.
6. Owner-gated steps: `forge login`, `forge register`, deploy, install on a dev site, distribution link, recording, YouTube, Devpost.

Cut line if time is short: protect live Jira workflow, install proof, public video. Omit Rovo, issue panel and Confluence helper first.
