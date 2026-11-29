# Tape 2: human merge, then apply. Real run. Render: vhs video/t2-apply.tape
Output video/out/t2.mp4
Set Shell bash
Set FontSize 20
Set Width 1280
Set Height 720
Set Padding 24
Set TypingSpeed 18ms
Set Theme "Catppuccin Mocha"

Hide
Type "cd ~/Desktop/flipside && export PS1='$ ' GH_NO_UPDATE_NOTIFIER=1 && git pull -q && clear" Enter
Sleep 2s
Show

Type "# a human reviewed and merged the PR on GitHub:" Enter
Type `gh pr view 5 --json state,mergedBy,mergedAt --jq '"\(.state) by \(.mergedBy.login) at \(.mergedAt)"'` Enter
Sleep 3s
Type "# only now does Flipside touch Flagsmith:" Enter
Type "skills/flipside/scripts/apply.sh new-checkout-20261129163245" Enter
Sleep 9s
Type `flagsmith flag get new-checkout --segment pro-users --jq '"pro-users override: enabled=\(.enabled)"'` Enter
Sleep 4s
