# Privacy and data flow

## Data flow
1. The signed-in user opens Dateline in Jira. The Custom UI calls Forge resolvers through the Forge bridge.
2. The resolver reads each selected Jira issue (REST v3) and Confluence page (REST v2) **as that user** (`api.asUser()`). A record the user cannot read is dropped before anything is computed.
3. The domain engine runs inside the resolver. No external service, model or key is involved.
4. The response contains only what the viewer may read: evidence excerpts from readable sources, findings computed from them, and history records whose every source is readable by the viewer.

## What is stored (Forge hosted storage, per installation)
| Key | Content | Raw source text? |
| --- | --- | --- |
| `config` | Initiatives: names, region, milestone, gate labels, source ids, team and role mapping | No |
| `records:<initiative>` | Finding id, rule, title, state, fingerprint, involved source ids, short evidence lines such as "Marketing: 15 Jan 2027", timeline events | Only short normalized lines |
| `followups:<initiative>` and `intent:<token>` | Idempotency token, Jira issue key, status, time | No |
| `scan:<initiative>` | Timestamp of the last persisted scan | No |

Never stored: Jira or Confluence document bodies, credentials, tokens, or Atlassian account ids. Every storage write replaces who-did-it fields with the text "site user" (`src/storage/store.ts`). Nothing is written to browser storage in live mode. In the sample workspace only the last-selected sample id is kept in `localStorage`.

## Access rules
- Global configuration changes need Jira administrator permission, checked on the server each time.
- Findings, history, follow-up links, graph, preview and totals are computed from, or filtered by, the sources the viewer can read. If a configured source is unreadable the check is reported as incomplete without naming it, nothing is persisted from that scan, and gate and baseline configuration tied to the unreadable record is withheld from that viewer.
- Dismiss and reopen first prove the viewer can read every source behind the finding.
- Follow-up text is built on the server. The client chooses only project, issue type and assignee. No source quotation, team name or date is copied into the task unless the destination audience was established (same project as every selected Jira source) and the initiative name was marked safe.

## Logging
Resolvers log a trace id and an error class. They never log issue keys, titles, document text or account ids.

## Deletion
Removing an initiative in Settings (administrators, with a separate confirmation) deletes its configuration, records, follow-up list, their request tokens and scan marker. Created Jira issues stay in Jira. Uninstalling the app removes hosted storage per Forge's data lifecycle.

## External calls
None. Model use is off by design, and the app declares no egress.

## Limits
See `docs/verification.md` for what has been tested. Access removal was tested against a faked site, not a real two-user site.
