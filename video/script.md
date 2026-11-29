# Demo video script

Voice: ElevenLabs premade voice Brian, model eleven_multilingual_v2, free tier (about 1,913 of 10,000 monthly credits).
Visuals: Remotion (`video/remotion`), wrapping the real vhs recordings and dashboard screenshots; the PR card shows the real body of PR #5.
Motion law: only what flips moves; everything else holds still. Hero moment: the three users' OFF→ON flip in the PR table.

Render: `cd video/remotion && npm install && npx remotion render src/index.ts Demo out/flipside-demo.mp4 --concurrency=2`
(recordings and screenshots are copied into `video/remotion/public/` from `video/out/`, which is not committed).

## Hook
Self-hosted Flagsmith is free. Change requests and audit logs are not. So any agent holding your key can flip production, and nobody sees who it hits. This is Flipside.

## How it works (diagram)
Flipside is an Agent Skill. Your agent proposes a flag change. Flipside turns it into a pull request that shows who flips. A human merges. Only then does the change go live. And every change can be undone.

## Propose (t1.mp4)
Here's Claude Code. I ask it to turn on new checkout for pro users. It doesn't touch the flag. It runs the Flipside preview instead. Flagsmith evaluates ten simulated users as they are now, then again inside a throwaway clone of the environment, with the change applied. Three of ten flip. That table becomes the pull request. And nothing in Flagsmith has changed yet.

## PR #5 table (hero: only the flipping users change)
On GitHub, the pull request carries the table. The reviewer sees exactly who flips, before anyone approves.

## Approve + apply (t2.mp4)
A teammate reviews it, and merges. That merge is the approval. Only now does apply run. It confirms the merge, checks that nothing drifted, flips the flag, and re-checks all ten users against the table.

## Dashboard (d2)
In the dashboard, the pro users override is now live.

## Drift + revert (d3, t3.mp4)
Now someone edits a different flag by hand, after its pull request was already approved. When that change is applied, Flipside spots the drift, names the exact field, and refuses. And the earlier change? One command rolls it back to the exact snapshot.

## Dashboard (d5)
The dashboard agrees. Back to exactly how it was.

## Outro (Track 4 spec sheet)
Built for Track Four: Flagsmith Agent Skills. Every step runs through the Flagsmith CLI, with no LLM inside the scripts. A full headless run opened its pull request in about two thousand output tokens. Flipside. See who's on the flip side, before you flip.

