#!/usr/bin/env bash
# 서버에서 2분마다 자동 실행(크론): GitHub main 에 새 내용이 있을 때만 update.sh 로 사이트에 반영
# 설치는 install-auto-update.sh 가 한 번만 해 줍니다. 기록: ~/portalmaker-deploy.log
set -euo pipefail

# 전체를 { } 로 감싸 두면 git pull 이 이 파일을 바꿔도 실행 중인 스크립트가 꼬이지 않습니다
{
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"

# 앞의 실행이 아직 끝나지 않았으면 이번 차례는 건너뜀
exec 9>/tmp/portalmaker-deploy.lock
flock -n 9 || exit 0

# 10분마다 방문 통계 집계 (조회수·AI 인용). 실패해도 사이트 반영은 계속함
STATS_OUT=/var/www/website/stats/daily.txt
if [ ! -f "$STATS_OUT" ] || [ -n "$(find "$STATS_OUT" -mmin +9 2>/dev/null)" ]; then
  timeout 120 nice python3 "$REPO/deploy/site-stats.py" \
    || echo "[$(date '+%F %T')] 방문 통계 집계 실패"
fi

# 3시간마다 정부 지원사업 공고 받기 (인증키가 있을 때만 실제로 받음). 실패해도 사이트 반영은 계속함
SUPPORT_OUT=/var/www/website/stats/support.json
if [ ! -f "$SUPPORT_OUT" ] || [ -n "$(find "$SUPPORT_OUT" -mmin +179 2>/dev/null)" ]; then
  timeout 150 nice python3 "$REPO/deploy/support-fetch.py" \
    || echo "[$(date '+%F %T')] 지원사업 공고 받기 실패"
fi

git -C "$REPO" fetch -q origin main
LOCAL="$(git -C "$REPO" rev-parse HEAD)"
REMOTE="$(git -C "$REPO" rev-parse origin/main)"
[ "$LOCAL" = "$REMOTE" ] && exit 0

echo "[$(date '+%F %T')] 새 버전 발견: ${LOCAL:0:7} -> ${REMOTE:0:7}"
bash "$REPO/deploy/update.sh"
exit
}
