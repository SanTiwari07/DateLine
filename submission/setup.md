# Setup: from this repo to an installable app (owner steps)

These steps were run on a real Jira Cloud site on 22 December 2026 with Forge CLI 16.2.0 on Node 26.13.0; results are in `docs/verification.md`. CLI 16.2.0 refuses to run on Node 24.15.0 ("requires ^22.23.4 || ^24.22.1 || >=26.12.1"), so either pin 14.2.0 or upgrade Node.

Steps marked **OWNER** need your identity, credentials or an irreversible account action. They were deliberately not performed on your behalf.

## 0. Prerequisites

- Node 22 or 24, npm 11.
- An Atlassian account and a free developer site (Jira required; Confluence optional but recommended for the demo).
- Confluence on the same site is needed only to demo the cross-product comparison. Dateline works with Jira alone.

## 1. Install and check locally

```powershell
npm install
npm run verify
```

`verify` runs lint, typecheck, tests, the UI build and `forge lint`. The last step needs step 2 first.

## 2. Log in and register (OWNER)

```powershell
npm install -g @forge/cli@14.2.0
forge login
```

`forge login` takes your email and an Atlassian API token (`--email` / `--token`, or interactive). Create the token yourself in your Atlassian account security settings. Do not paste it into chat or into this repo.

```powershell
forge register "Dateline"
```

This asks you to accept the developer terms (there is a `--accept-terms` flag; do not use it unless you have read them). Check the name is acceptable and not a conflict with an existing app. Copy the printed app id into `manifest.yml`, replacing the placeholder `ari:cloud:ecosystem::app/00000000-0000-0000-0000-000000000000`.

## 3. Build, lint, deploy

```powershell
npm run ui:build
forge lint
forge deploy --environment production
```

`forge lint` may flag the manifest. Record anything it says in `docs/verification.md` and fix it. On 22 December 2026 it reported no issues.

Deploying to production is a release decision. For a trial run, deploy `--environment development` first.

## 4. Install on a site

```powershell
forge install --product jira --site your-site.atlassian.net --environment production
```

Approve the scopes listed in the consent screen. They are: read and write Jira work, read Jira users, Forge storage, and for the optional Confluence side, search and read pages.

If you want the Confluence comparison, run the same install for `--product confluence` on the same site.

## 5. First run in the app

1. Open Jira, then Apps, then Dateline.
2. A Jira site admin completes the 4-step setup: name the initiative, choose sources (Jira issues by JQL, optional Confluence pages), mark which sources hold the baseline date and which are gates, confirm.
3. Press Check now.

## 6. Distribution for judges (OWNER)

Judges must be able to install without help. In the Developer Console open the app, then Distribution, enable distribution and Sharing, and copy the install link. Test the link from a second account on a clean site before submitting. Record the exact link in `submission/devpost.md`. The current link is in `submission/INSTALL_LINK.txt`.

Per `submission/rules.md`, do not claim Marketplace listing. The compatibility model (Jira required, Confluence optional) is declared in the manifest. The deployed app runs in Jira; Confluence reads have not been tested on a real site.

## 7. Seed the demo data (optional)

Follow `demo/README.md` and `demo/orion-jira-records.md` / `demo/orion-confluence-page.md`. Expected results are in `demo/expected-results.md`.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `forge lint` not logged in | Step 2 |
| CLI "Unsupported Node.js version" | Pin `@forge/cli@14.2.0` or upgrade Node |
| App page blank | `npm run ui:build` must have run before `forge deploy` (resource path `static/dateline/dist`) |
| Confluence sources missing | Confluence not installed on the same site, or the viewer cannot read the page. Dateline shows incomplete coverage without naming the hidden source |
| Follow-up creation fails | The project needs a creatable issue type with no unsupported required fields. Dateline names the unsupported fields |
