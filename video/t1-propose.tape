# Tape 1: propose. Real run against self-hosted Flagsmith. Render: vhs video/t1-propose.tape
Output video/out/t1.mp4
Set Shell bash
Set FontSize 20
Set Width 1280
Set Height 720
Set Padding 24
Set TypingSpeed 18ms
Set Theme "Catppuccin Mocha"

Hide
Type "cd ~/Desktop/flipside && export PS1='$ ' GH_NO_UPDATE_NOTIFIER=1 && clear" Enter
Sleep 500ms
Show

Type "# Claude Code, following skills/flipside/SKILL.md: turn on new-checkout for pro users" Enter
Sleep 1s
Type "skills/flipside/scripts/preview.sh new-checkout Development segment:pro-users=on" Enter
Sleep 7s

Hide
Type `ID=$(ls -t flagchanges/new-checkout-2*[0-9].json | head -1 | xargs basename -s .json); git switch -qc flipside/$ID && git add flagchanges/$ID.json && git commit -qm "flipside: $ID" && git push -qu origin flipside/$ID 2>/dev/null; clear` Enter
Sleep 4s
Show

Type "# the change file is committed on branch flipside/<id>; open the PR with the table as its body" Enter
Type "jq -r .pr_body flagchanges/$ID.json | gh pr create --title 'flipside: new-checkout -> segment:pro-users=on (Development)' --body-file -" Enter
Sleep 7s
Type "gh pr view --json body --jq .body   # the table, as GitHub shows it" Enter
Sleep 6s
Type "clear" Enter
Type "# nothing changed in Flagsmith yet:" Enter
Type `flagsmith flag get new-checkout --jq '"enabled=\(.enabled) segment_overrides=\(.segment_overrides)"'` Enter
Sleep 3s
Type `gh pr list --json number,title --jq '.[] | "#\(.number) \(.title)"'` Enter
Sleep 4s

Hide
Type "git switch -q main" Enter
Sleep 500ms
