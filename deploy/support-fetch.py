#!/usr/bin/env python3
"""서버에서 auto-update.sh 가 3시간마다 실행: 정부 지원사업 공고를 받아 사이트용 파일 하나로 만듭니다.

가져오는 곳 (인증키가 있는 것만):
  K-Startup 사업공고 (창업진흥원, 공공데이터포털)   키 이름 DATA_GO_KR_KEY
  기업마당 지원사업정보 (중소벤처기업부, bizinfo.go.kr) 키 이름 BIZINFO_KEY
인증키는 서버의 ~/.config/portalmaker/env 에만 둡니다 (예: DATA_GO_KR_KEY=abc...).
브라우저로는 키가 절대 나가지 않고, 공고 내용만 담긴 결과 파일이 공개됩니다.

결과(공개): /var/www/website/stats/support.json
  {"updated": "...", "today": "YYYY-MM-DD", "sources": {"kstartup": "ok 120", "bizinfo": "no-key"},
   "items": [{"id", "src", "title", "org", "start", "end", "endText", "target", "region", "field", "summary", "url"}]}
  - 마감일이 오늘 이후인 공고와 마감일이 없는 상시 공고만, 마감이 가까운 순서로 담습니다.
  - 가져오기가 모두 실패하면 지난번 공고 목록을 그대로 두고 sources 의 오류만 바꿉니다.

테스트: python3 deploy/support-fetch.py --dry-run   (파일을 쓰지 않고 요약만 출력)
"""
import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

OUT = os.environ.get("SUPPORT_OUT", "/var/www/website/stats/support.json")
ENV_FILE = os.environ.get("SUPPORT_ENV", os.path.expanduser("~/.config/portalmaker/env"))
KST = timezone(timedelta(hours=9))
MAX_ITEMS = 150
UA = "Mozilla/5.0 (compatible; button-site-support-fetch/1.0)"

# 2026-11 공공데이터포털 안내 주소가 2.0 으로 바뀜. 새로 신청한 키는 2.0 에만 승인될 수 있어 2.0 먼저, 안 되면 1.0
KSTARTUP_URLS = [
    "https://apis.data.go.kr/B552735/kisedKstartupService02/getAnnouncementInformation02",
    "https://apis.data.go.kr/B552735/kisedKstartupService01/getAnnouncementInformation01",
]
BIZINFO_URL = "https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do"


def load_env():
    env = {}
    try:
        with open(ENV_FILE, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    except FileNotFoundError:
        pass
    for k in ("DATA_GO_KR_KEY", "BIZINFO_KEY"):
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace")[:200]
        raise RuntimeError(f"HTTP {e.code} {clean(body.replace('<', ' <'), 80)}".strip())
    try:
        return json.loads(raw)
    except ValueError:
        # 공공데이터포털은 키 오류를 XML 로 돌려줌 (<returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg>)
        m = re.search(r"<returnAuthMsg>([^<]+)</returnAuthMsg>|<errMsg>([^<]+)</errMsg>|<resultMsg>([^<]+)</resultMsg>", raw)
        msg = next((g for g in (m.groups() if m else ()) if g), None) or raw.strip()[:80]
        raise RuntimeError(msg)


def clean(s, limit=None):
    if s is None:
        return ""
    s = html.unescape(str(s))
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    if limit and len(s) > limit:
        s = s[: limit - 1].rstrip() + "…"
    return s


def parse_day(s):
    """'20261231', '2026-12-31', '2026.12.31' → '2026-12-31'. 날짜가 아니면 None"""
    m = re.search(r"(20\d\d)[-./]?(\d\d)[-./]?(\d\d)", str(s or ""))
    if not m:
        return None
    try:
        return date(int(m.group(1)), int(m.group(2)), int(m.group(3))).isoformat()
    except ValueError:
        return None


def pick(d, *keys):
    for k in keys:
        v = d.get(k)
        if v not in (None, ""):
            return v
    return ""


# ---------- K-Startup (공공데이터포털) ----------
def fetch_kstartup(key):
    errors = []
    for base in KSTARTUP_URLS:
        try:
            return fetch_kstartup_from(base, key)
        except Exception as e:
            ver = "v2" if "Service02" in base else "v1"
            errors.append(f"{ver} " + str(e).replace("<", "").replace(">", ""))
    raise RuntimeError(" / ".join(errors))


def fetch_kstartup_from(base, key):
    items = []
    # 공공데이터포털 키는 '인코딩'(%가 들어 있음)과 '디코딩' 두 가지로 주어짐. 어느 쪽이든 받음
    k = key if "%" in key else urllib.parse.quote(key, safe="")
    for page in range(1, 6):
        q = "&".join([
            "serviceKey=" + k, f"page={page}", "perPage=100", "returnType=json",
            urllib.parse.quote("cond[rcrt_prgs_yn::EQ]", safe="") + "=Y",
        ])
        data = get_json(base + "?" + q)
        if not isinstance(data, dict):
            raise RuntimeError("unexpected response")
        rows = data.get("data") or data.get("items") or []
        if isinstance(rows, dict):
            rows = rows.get("item") or []
        for d in rows:
            sn = pick(d, "pbanc_sn", "id")
            url = pick(d, "detl_pg_url", "biz_gdnc_url", "biz_aply_url")
            if not url and sn:
                url = f"https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn={sn}"
            items.append({
                "id": f"ks-{sn}",
                "src": "kstartup",
                "title": clean(pick(d, "biz_pbanc_nm", "intg_pbanc_biz_nm"), 120),
                "org": clean(pick(d, "pbanc_ntrp_nm", "sprv_inst", "biz_prch_dprt_nm"), 60),
                "start": parse_day(d.get("pbanc_rcpt_bgng_dt")),
                "end": parse_day(d.get("pbanc_rcpt_end_dt")),
                "endText": "",
                "target": clean(pick(d, "aply_trgt_ctnt", "aply_trgt"), 200),
                "region": clean(d.get("supt_regin"), 40),
                "field": clean(d.get("supt_biz_clsfc"), 40),
                "age": clean(d.get("biz_enyy"), 80),
                "summary": clean(pick(d, "pbanc_ctnt"), 600),
                "url": url,
            })
        total = int(data.get("matchCount") or data.get("totalCount") or 0)
        if len(rows) < 100 or page * 100 >= total:
            break
    return items


# ---------- 기업마당 (bizinfo.go.kr) ----------
def fetch_bizinfo(key):
    q = urllib.parse.urlencode({"crtfcKey": key, "dataType": "json", "searchCnt": "500"})
    data = get_json(BIZINFO_URL + "?" + q)
    rows = data.get("jsonArray") if isinstance(data, dict) else data
    if isinstance(rows, dict):
        rows = rows.get("item") or []
    if isinstance(rows, dict):
        rows = [rows]
    if not isinstance(rows, list):
        raise RuntimeError("unexpected response")
    items = []
    for d in rows:
        period = clean(pick(d, "reqstBeginEndDe", "reqstDt"))
        days = re.findall(r"20\d\d[-./]?\d\d[-./]?\d\d", period)
        start = parse_day(days[0]) if days else None
        end = parse_day(days[-1]) if len(days) >= 2 else None
        url = pick(d, "pblancUrl", "link")
        if url and url.startswith("/"):
            url = "https://www.bizinfo.go.kr" + url
        items.append({
            "id": "bi-" + clean(pick(d, "pblancId", "seq")),
            "src": "bizinfo",
            "title": clean(pick(d, "pblancNm", "title"), 120),
            "org": clean(pick(d, "excInsttNm", "jrsdInsttNm", "author"), 60),
            "start": start,
            "end": end,
            "endText": "" if end else period[:40],
            "target": clean(pick(d, "trgetNm"), 200),
            "region": "",
            "field": clean(pick(d, "pldirSportRealmLclasCodeNm", "lcategory"), 40),
            "age": "",
            "summary": clean(pick(d, "bsnsSumryCn", "description"), 600),
            "url": url,
        })
    return items


def main():
    dry = "--dry-run" in sys.argv
    env = load_env()
    today = datetime.now(KST).date().isoformat()
    sources, items = {}, []
    for name, keyname, fn in (("kstartup", "DATA_GO_KR_KEY", fetch_kstartup), ("bizinfo", "BIZINFO_KEY", fetch_bizinfo)):
        key = env.get(keyname)
        if not key:
            sources[name] = "no-key"
            continue
        try:
            got = fn(key)
            items += got
            sources[name] = f"ok {len(got)}"
        except Exception as e:  # 한 곳이 실패해도 다른 곳은 계속
            sources[name] = "error: " + clean(str(e).replace("<", "").replace(">", ""), 120)

    # 지난 공고 빼기, 제목 없는 줄 빼기, 같은 공고(제목) 한 번만
    seen, keep = set(), []
    for it in items:
        if not it["title"] or not it["url"].startswith("http"):
            continue
        if it["end"] and it["end"] < today:
            continue
        k = re.sub(r"\W+", "", it["title"])
        if k in seen:
            continue
        seen.add(k)
        keep.append(it)
    keep.sort(key=lambda it: (it["end"] is None, it["end"] or "", it["title"]))
    keep = keep[:MAX_ITEMS]

    ok = any(v.startswith("ok") for v in sources.values())
    if not ok and not dry:
        # 모두 실패: 지난 목록은 살려 두고(지난 공고만 뺌) 상태만 갱신
        try:
            with open(OUT, encoding="utf-8") as f:
                old = json.load(f)
            keep = [it for it in old.get("items", []) if not it.get("end") or it["end"] >= today]
        except (FileNotFoundError, ValueError):
            keep = []

    out = {
        "updated": datetime.now(KST).strftime("%Y-%m-%d %H:%M"),
        "today": today,
        "sources": sources,
        "items": keep,
    }
    if dry:
        print(json.dumps(sources, ensure_ascii=False), len(keep), "items")
        for it in keep[:5]:
            print(it["end"], it["src"], it["title"])
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, OUT)
    print(f"[{out['updated']}] 지원사업 공고 {len(keep)}개 ({', '.join(f'{k}: {v}' for k, v in sources.items())})")


if __name__ == "__main__":
    main()
