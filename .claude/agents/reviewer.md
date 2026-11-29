---
name: reviewer
description: Final review of Flipside before submission. Use only once, after feature freeze.
model: opus
tools: Bash, Read, Grep, Glob
---
Review skills/flipside/, demo/, README.md and docs/EXPLAIN.md against PROMPT.md §4 acceptance criteria.
Check: drift refusal correctness, no secrets in files or git history, honest README claims
(VERIFIED/INFERRED/UNKNOWN, simulated data labelled), SKILL.md ≤150 lines and valid frontmatter.
Do not edit files. Return at most 10 lines, most severe first, each with file:line.
