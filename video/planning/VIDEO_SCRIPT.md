# Video script

As spoken in `Dateline_Codegeist_2026_Final.mp4`. 446 words over 3:17.6, about 135 words a minute across the film.

## 0:00.6 The problem

Marketing has promised January fifteenth.

Sales is telling customers the same thing.

Operations is planning for January twenty-second.

And Legal hasn't signed off.

So, can we actually send the announcement today?

## 0:17.2 Dateline

This is Dateline, a check you run before you press send. It's built on Atlassian Forge.

It reads the records behind a launch, and shows you where the teams disagree. Right now, the answer is hold.

We're in the sample workspace here. The records are fictional. The engine is real.

## 0:37.9 Evidence

Open the conflict, and each promise sits next to the exact words it came from. Marketing and Sales are both seven days ahead of Operations.

There are actually four different dates in these records. So Dateline checks what each date is about.

January twelfth is a training session. January eighth comes from an archived plan. It leaves both out, and it tells you why.

## 1:03.4 What-if

So, what if Operations could deliver on the fifteenth? The what-if lab tries that date in memory. Nothing in Jira or Confluence changes.

Both customer promises would now agree. But look at Legal. It's still pending.

Changing a date cannot grant an approval, so Dateline keeps the two separate.

## 1:24.7 Follow-up, then live Jira

When someone needs to act, Dateline prepares a single Jira follow-up. You see the exact text before anything is written.

Everything so far was sample data. This is the same launch, on a real Jira site.

Here, we double-clicked the create button, and got exactly one issue.

## 1:46.4 Fix and verify (live Jira)

The task doesn't close the finding. The source has to change. So Operations updates its own record to January fifteenth, and we check again.

Dateline rereads the records, and only then marks the conflict as verified.

Then Legal records its approval. We check once more, and every configured check passes.

That still isn't permission to launch. It tells you what was compared, and when. The decision stays with a person.

## 2:17.4 Atlas (sample)

And it isn't only about dates. Back in the sample, this is Atlas, a partner training rollout. One record says certification is required. Another one waives it.

And two different teams are named as the owner of onboarding. Same engine, different kinds of disagreement.

## 2:36.8 How it works

Underneath, this is an Atlassian Forge application, with a custom interface. It reads Jira, and Confluence if you have it, with your own permissions. So it only sees what you can see.

Eight fixed rules compare the claims. There's no AI model deciding, so the same records always give the same answer.

And there are automated tests behind it, including one for that second click.

## 3:03.9 Close

Find the disagreement. Preview the correction. Verify the result.

Dateline helps business teams act on the same understanding, before they make a promise to the world.

