# Architecture

```
Custom UI (React) --bridge invoke--> Forge resolver --> connectors (Jira REST v3, Confluence REST) as the user
        |                                  |-> domain engine (pure TS) -> findings, graph, preview, reconcile
        |                                  |-> storage (Forge KVS): config, finding records, follow-up intents, audit
        +-- sample mode: same domain engine in the browser, in-memory state, no network
```

- `src/domain`: pure, deterministic, no I/O. Names and IDs never drive a rule. Roles and gates come from configuration.
- Source adapters turn Jira issues, Confluence pages and sample inputs into `SourceDoc`. Everything after that is shared.
- Authorization: every resolver derives caller from the Forge context and reads with `api.asUser()`. A source the user cannot read is dropped before counting, and coverage is reported as incomplete without naming it.
- Preview: overlay on an immutable copy; zero writes. Only `check` (real re-read) changes finding state.
- Follow-up: intent stored under a token, Jira issue created once, outcome stored, uncertain outcome gets reconciliation by searching for the token marker.
