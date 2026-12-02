#!/usr/bin/env bash
# 서버에서 한 번만 실행: GitHub에 합쳐진 변경이 2분 안에 자동으로 사이트에 반영되게 크론을 등록
# 사용법:  bash ~/portalmaker/deploy/install-auto-update.sh
# 끄기:    crontab -l | grep -v auto-update.sh | crontab -
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LINE="*/2 * * * * bash $HERE/auto-update.sh >> \$HOME/portalmaker-deploy.log 2>&1"

( crontab -l 2>/dev/null | grep -v 'auto-update.sh' || true; echo "$LINE" ) | crontab -
echo "==> 자동 반영 등록 완료 (2분마다 확인)"
crontab -l | grep auto-update.sh

echo "==> 지금 한 번 반영"
bash "$HERE/update.sh"
