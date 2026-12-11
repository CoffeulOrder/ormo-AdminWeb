#!/bin/zsh
# 쓰는 법: Figma 데스크톱에 tools/figma-export-plugin 을 개발 플러그인으로 가져온 뒤 실행(맥 전용 자동 클릭).
#   PLUGIN 환경변수로 플러그인 메뉴 이름을 바꿀 수 있어요.
PLUGIN="${PLUGIN:-ORMO 관리자 웹 · Figma 내보내기}"
# UIUX Design 창이 앞에 있고 사용자가 10초 이상 입력이 없을 때만 'ORMO 관리자 웹 · Figma 내보내기' 플러그인을 실행(최대 60분 대기).
for i in $(seq 1 360); do
  idle=$(ioreg -c IOHIDSystem | awk '/HIDIdleTime/ {print int($NF/1000000000); exit}')
  w=$(osascript -e 'tell application "System Events" to tell process "Figma" to get name of front window' 2>/dev/null)
  if [ "$idle" -ge 10 ] && [ "$w" = "UIUX Design" ]; then break; fi
  sleep 10
done
echo idle=$idle window=$w
if [ "$w" != "UIUX Design" ] || [ "$idle" -lt 10 ]; then echo "not run"; exit 2; fi
osascript <<OSA
tell application "System Events"
  tell process "Figma"
    set frontmost to true
    delay 0.6
    set w to name of front window
    if w is not "UIUX Design" then error "front window is " & w
    click menu item "$PLUGIN" of menu 1 of menu item "Development" of menu 1 of menu bar item "Plugins" of menu bar 1
    log "clicked"
  end tell
end tell
OSA
date
