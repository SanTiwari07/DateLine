# Expected results (Orion Plus, India)

| Step | Expected |
| --- | --- |
| Initial check | 2 open findings: "Customer launch dates disagree" (affects Marketing and Sales, counted once each) and "Legal sign-off is still pending" (mandatory). Support date and archived plan create nothing |
| Preview baseline 15 Jan | Would agree: Marketing, Sales. Still required: Legal sign-off (pending). Date finding would clear. Nothing persisted |
| Preview baseline 18 Jan | Still disagree: both. Legal pending |
| Preview revise Marketing to 22 Jan only | Would agree: Marketing. Still disagree: Sales. Date finding stays open |
| Create follow-up | One linked issue, finding still open, state "In progress" |
| Edit Operations to 15 Jan, check again | Date finding Verified with before (22 Jan) and after (15 Jan). One finding remains |
| Record Legal approval, check again | "All configured checks passed" with coverage and time. Not permission to launch |
| Change Sales to 18 Jan, check again | Date finding reopens, history keeps the earlier verification |

These are asserted by `tests/orion.test.ts` (engine), `tests/resolvers.test.ts` (live resolvers on a faked site) and `tests/ui.test.tsx` (sample UI).
