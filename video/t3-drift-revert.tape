# Tape 3: drift refusal, then one-command revert. Real run. Render: vhs video/t3-drift-revert.tape
Output video/out/t3.mp4
Set Shell bash
Set FontSize 20
Set Width 1280
Set Height 720
Set Padding 24
Set TypingSpeed 18ms
Set Theme "Catppuccin Mocha"

Hide
Type "cd ~/Desktop/flipside && export PS1='$ ' GH_NO_UPDATE_NOTIFIER=1 && clear" Enter
Sleep 1s
Show

Type "# PR #3 (opened by Claude Code) was merged, but someone then edited the flag in the dashboard:" Enter
Type "skills/flipside/scripts/apply.sh checkout-banner-20261129162510; echo exit=$?" Enter
Sleep 7s
Type `flagsmith flag get checkout-banner --jq '"value is still: \(.value)"'` Enter
Sleep 4s
Type "# and the earlier apply is undone with one command:" Enter
Type "skills/flipside/scripts/revert.sh new-checkout-20261129163245" Enter
Sleep 5s
Type `flagsmith flag get new-checkout --jq '"new-checkout enabled=\(.enabled) segment_overrides=\(.segment_overrides)"'` Enter
Sleep 4s
