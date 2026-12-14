#!/usr/bin/env bash
# 서버에서 한 번만 실행: 지원사업 공고용 인증키를 서버에만 저장하고, 바로 한 번 받아 봅니다.
# 사용법:  bash ~/portalmaker/deploy/set-support-key.sh
# 키는 ~/.config/portalmaker/env 에 저장되고(본인만 읽기 가능), 사이트나 GitHub 에는 올라가지 않습니다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$HOME/.config/portalmaker/env"
mkdir -p "$(dirname "$ENV_FILE")"
touch "$ENV_FILE"
chmod 600 "$ENV_FILE"

save() { # save 이름 값 : 같은 이름 줄은 바꾸고 없으면 추가
  local name="$1" value="$2"
  grep -v "^$name=" "$ENV_FILE" > "$ENV_FILE.tmp" || true
  echo "$name=$value" >> "$ENV_FILE.tmp"
  mv "$ENV_FILE.tmp" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
}

echo "공공데이터포털(K-Startup) 일반 인증키를 붙여넣고 Enter (없으면 그냥 Enter):"
read -r KS
[ -n "$KS" ] && save DATA_GO_KR_KEY "$KS"
echo "기업마당 인증키를 붙여넣고 Enter (없으면 그냥 Enter):"
read -r BI
[ -n "$BI" ] && save BIZINFO_KEY "$BI"

echo "==> 지금 한 번 받아 보기"
python3 "$HERE/support-fetch.py"
echo "완료. 결과: https://button.backtohome.kr/stats/support.json (이후 3시간마다 자동으로 새로 받음)"
