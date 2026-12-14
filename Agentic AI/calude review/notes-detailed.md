# Claude Code Review, explained
*Claude (Anthropic) · 6:57 · [Watch](https://www.youtube.com/watch?v=ghg9q7ptPtg)*

> **In this video:** How Anthropic's Code Review team (Morgan and Qing) taught a multi-agent reviewer what a *good* review looks like, and how they made its findings trustworthy. You come away with three metrics you can use to tune any review system, human or AI.

**Contents:** 1. The problem · 2. Why it was built · 3. What a good review looks like · 4. Can you trust what it flags? · 5. Applying the lessons

## 1. The problem  ·  [0:00](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=0s)
Faced with a 1,000-line PR (and the fifth of the day), reviewers skim and approve. Agents now write more code than people can read line by line.

**Code Review** is a managed service in which several agents review each PR. They read the diff *and the code around it*, then report findings ranked by severity: bugs, nits, and pre-existing issues the PR didn't cause.

![Example review: 5 candidates found, 3 confirmed: a bug, a nit, a pre-existing issue](images/01-review-example.jpg)
*5 candidate findings, 3 confirmed (red = bug, yellow = nit, purple = pre-existing) — [0:26](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=26s)*

There are two hard problems: **how does an agent know what a good review looks like**, and **can you trust what it flags?**

## 2. Why they built it  ·  [1:00](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=60s)
- Changes landing per day in Anthropic's monorepo grew from **~2,500 (May)** to a peak of **30,000+ (September)**. Engineers were putting up 10 to 100 PRs a day and chasing each other for approvals.
- Teams wrote their own review bots. A single PR could get 6 to 10 bots that overlapped and contradicted each other.
- The fix was one properly designed reviewer, built to be extensible so customers could use it too.

## 3. What a good review looks like  ·  [1:55](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=115s)
A good review catches code that **breaks an existing feature**, **opens a security hole**, **doesn't do what the PR claims**, or **violates team standards**. It surfaces the findings you'd act on and doesn't bury them under minor ones.

The team tuned the reviewer against **three metrics**:

1. **Incident-bug catch rate.** They built an eval from past PRs whose bugs caused incidents and counted how many of those bugs the reviewer would have caught. They picked incidents because those are what change a team's behaviour: everyone scrambles, and the cost is high. The aim is to catch what you'd *act on*, not everything possible.
2. **What engineers did with each finding**: fixed it, marked it wrong, or decided it didn't matter. This guards against a reviewer that scores well on metric 1 by flagging everything and drowning the real bugs in noise. AI can produce endless nits, and nits rarely change outcomes.
3. **Rounds to pass.** When the PR author is also an agent, it fixes everything flagged, and every fix triggers another review.

![Author and reviewer agents looping fix → flag → fix → flag](images/02-fix-flag-loop.jpg)
*The author–reviewer loop — [3:33](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=213s)*

Some runs went **dozens of rounds, up to 50**, with severe **intent drift**: the merged code no longer matched what the PR set out to do. Most of the repeated flags were on code that had been there since round one. Two changes came out of this:

- After a fix, the reviewer **focuses on what changed**.
- When it finds a bug, it **looks for the same pattern elsewhere in the PR**, so the author can fix every instance in one go.

![One toCents fix in totals.ts leads to the same unit bug in shipping.ts, refund.ts and invoices.ts](images/03-hunt-same-pattern.jpg)
*One bug, hunted across the PR — [4:13](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=253s)*

![PRs passing after one round: 65% before, 78% after](images/04-one-round-pass-rate.jpg)
*Result: internal PRs passing after one round went from 65% to 78% — [4:20](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=260s)*

## 4. Can you trust what it flags?  ·  [4:20](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=260s)
Every review runs in **two stages**:

- **Finder agents** each look at the code through a different lens and propose candidate issues.
- **Verifier agents** check each candidate: is it real, does it matter, is it just a nit, and did it exist before this PR? A finding is kept only if **enough verifiers agree** it's correct.

![Candidate findings pass through a Verify step before being reported as Important](images/05-finder-verifier.jpg)
*Candidates are verified before they're reported — [4:51](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=291s)*

Results reported in the video:

- As of March, engineers had marked **<1%** of findings as incorrect.
- In Claude Code's codebase, June to September: **merged PRs more than doubled**, while the **share reverted fell by over 40%**.

![Over 2× merged PRs, down 40% share reverted](images/07-merged-reverted.jpg)
*[5:07](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=307s)*

**Avoiding overfitting:** the team kept Anthropic-specific rules out of the base reviewer and put them in per-repo **REVIEW.md** files instead.

## 5. Applying the lessons  ·  [5:44](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=344s)
**For your own review system:**

1. Build an eval from bugs that caused your past incidents and measure the catch rate.
2. Track the share of findings acted on, and the rounds a PR takes to pass.
3. Change one thing at a time and keep only what improves those numbers.

**Using Code Review:** enable it on one repo. By default it focuses on bugs that would break production. Steer it with a `REVIEW.md`, then add more repos once you trust the findings. It's available on Team and Enterprise plans.

![Example REVIEW.md rules](images/08-review-md.jpg)
*Example team rules — [6:39](https://www.youtube.com/watch?v=ghg9q7ptPtg&t=399s)*

```markdown
# REVIEW.md (example shown in the video)
- New API routes need an integration test
- Treat migrations and CLAUDE.md violations as Important
- Skip lockfiles and lint, CI covers those
```

## Summary
- Agent-written code has outgrown line-by-line human review; review bots without coordination made things worse.
- Good review = act-worthy findings (breakage, security, intent, standards), not exhaustive ones.
- Tune with three numbers: **incident-bug catch rate**, **share of findings acted on**, **rounds to pass**.
- Agent-to-agent loops cause intent drift. Re-review only the diff, and fix each bug pattern across the whole PR at once.
- Finder → verifier consensus keeps false positives under 1%.
- Put repo-specific rules in REVIEW.md, not in the general reviewer.

## Terms
| Term | Meaning |
|---|---|
| Nit | Minor style/preference comment; optional to fix |
| Pre-existing issue | Problem in the code that this PR didn't introduce |
| Intent drift | Code ends up straying from the PR's original purpose over many fix rounds |
| Finder / verifier agents | Agents that propose candidate issues / agents that confirm or reject them |
| REVIEW.md | Per-repo file of review rules that steers what gets flagged or skipped |
