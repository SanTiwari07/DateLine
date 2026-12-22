# Orion Plus, India: Jira records

Create these in a Jira Cloud **test site**, in one project (for example key `ORN`). Use the issue type Task. Put the description text in the **Description** field. Do not rely on the due date: Dateline never reads it as a launch date.

| # | Summary | Team to enter in Dateline | Role | Description (copy exactly) |
| --- | --- | --- | --- | --- |
| 1 | Orion Plus India delivery record | Operations | Planning baseline | `Orion Plus will be available in India on 22 January 2027.` then a new paragraph `Confirmed general availability date.` |
| 2 | Orion Plus India campaign brief | Marketing | Customer promise | `Orion Plus launches in India on 15 January 2027.` then `Campaign marked ready to send.` |
| 3 | Sales playbook: Orion Plus India | Sales | Customer promise | `Tell customers in India that Orion Plus launches on 15 January 2027.` |
| 4 | Legal sign-off: India announcement | Legal | Approval record | `Legal sign-off is required before the India announcement.` then `Decision pending.` |
| 5 | Support readiness: Orion Plus | Support | Reference | `Support training is on 12 January 2027.` |

In the setup wizard:
- Name `Orion`, full release name `Orion Plus`, region `India`, milestone `general availability`, date locale `Day first`.
- Add the five issues. Mark #1 as the baseline. For #4 enter the approval name `Legal sign-off` and leave "Required before sending" ticked.

## Alternate inputs (try a different value)
- Change issue 1 to `15 January 2027`, then **Check again**: the date finding becomes verified, one finding remains.
- Change issue 4 to `Decision approved.`, then **Check again**: "All configured checks passed".
- Change issue 3 to `18 January 2027`: the date finding reopens and history keeps the earlier resolution.

## Jira-only note
Issue 2 stands in for the Confluence campaign brief. Coverage reads "5 of 5 sources" and Confluence is described as not connected, never as scanned.
