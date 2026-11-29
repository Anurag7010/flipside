# VIDEO.md: demo video pipeline (free tools only)

Read this at 17:15, while drafting the script, and again at 17:30 when production starts. Test steps 1–2 during the workspace setup.

## Tools (all free or OSS; check each is installed)
- `vhs` (charmbracelet, MIT): turns a `.tape` script into a terminal recording (MP4). Install with `brew install vhs`. It may also need `ttyd` and `ffmpeg`, which brew pulls in.
- macOS `say`: local text-to-speech, writes `.aiff`. The user's own voice is an alternative: `ffmpeg -f avfoundation -i ":0" voice.wav`.
- `ffmpeg`: cutting, concatenation, audio mixing, and burning in subtitles (`subtitles=` filter, needs libass; the Homebrew ffmpeg includes it. Check with `ffmpeg -filters | grep subtitles`).
- Dashboard shots: `ffmpeg -f avfoundation -i "1:none" -t 15 dash.mp4`. The user must grant Screen Recording permission to the terminal. If they can't, record the browser with Playwright (`npx playwright`, free, `recordVideo`) against http://localhost:8000.

## Draft script (about 2:20 at roughly 150 words per minute; revise to match the real output)
1. **(0:00–0:20) Problem.** "Self-hosted Flagsmith is free, but change requests and audit logs are paid. Give a coding agent your API key, and it can flip production with no review. Flipside fixes that."
2. **(0:20–0:50) Propose.** Terminal: Claude Code is asked to turn on new-checkout for pro users. The agent runs preview and opens a PR. Show the PR body: "3 of 10 simulated users flip." Nothing in Flagsmith has changed yet; show `flag get` returning OFF.
3. **(0:50–1:20) Approve and apply.** The PR is merged in GitHub, `apply.sh` runs, and the dashboard shows ON. The re-check matches the table.
4. **(1:20–1:45) Drift.** Someone edits the flag in the dashboard. The next apply prints "DRIFT … Refusing."
5. **(1:45–2:00) Revert.** One command, and the flag is back.
6. **(2:00–2:20) Flagsmith's role and the numbers.** "Every step uses Flagsmith CLI v2 against self-hosted Flagsmith. The whole demo run used N tokens." Then list the tracks entered (4, 3, 2) and the repo link.

Captions: one SRT cue per sentence. Mark sample users as **SIMULATED** on screen.

## Assembly
```
say -v Samantha -o vo.aiff -f script.txt
ffmpeg -i seg1.mp4 -i seg2.mp4 ... -filter_complex concat=n=K:v=1:a=0 v.mp4
ffmpeg -i v.mp4 -i vo.aiff -vf "subtitles=captions.srt" -c:v libx264 -preset veryfast -crf 23 -c:a aac -shortest flipside-demo.mp4
```
Pad or trim each segment so it matches the length of its voice-over line.

## QA (required)
- `ffprobe` duration must be under 179 s.
- There must be an audio stream.
- Pull five frames (`-ss` at 10 s, 40 s, 80 s, 110 s, 140 s) and look at each: no keys, `.env` contents or tokens visible.
- Captions must line up with the voice.
