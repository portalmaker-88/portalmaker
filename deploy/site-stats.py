#!/usr/bin/env python3
"""서버에서 auto-update.sh 가 10분마다 실행: Nginx 접속 기록으로 날짜별 조회수와 AI 인용 횟수를 셉니다.

결과(공개, 숫자만 담김):
  /var/www/website/stats/daily.txt   date,pageviews,ai_cite,ai_ref,ai_crawl,bot_search,bot_other,top_ua_views,js_views,ad_views
  /var/www/website/stats/agents.txt  date,kind,agent,count
  /var/www/website/stats/meta.txt    key,value  (마지막 집계 시각, 오류 등)
  /var/www/website/stats/referrers.txt date,category,source,visits
      유입 경로: 조회수(사람 HTML 조회) 가운데 밖에서 들어온 첫 페이지만 셈 (사이트 안 이동은 뺌)
      category=검색|AI|SNS|블로그|기타|직접, source=도메인(www.·m. 뗌) 또는 utm_source 값
      referrer 가 없으면 직접/(direct). 전체 주소·검색어는 남기지 않음
  /var/www/website/stats/events.txt  date,event,type,item,value,count
      사이트 안 기록(js/feedback.js가 /e.txt?e=…로 보냄)
      event=open  value=chatgpt|claude|gemini|perplexity  (AI에서 바로 열기)
      event=fb    value=up|down|skip|q|generic|off|long   (써 본 뒤 피드백, q 등은 👎 이유)
      type=b(버튼)|r(레시피), item=번호
      event=req   type=직무 코드, item=0, value=결과물 종류 코드   (원하는 레시피 요청)
      event=draw  type=b, item=첫 버튼, value=reveal|copy           (오늘의 버튼 뽑기)
      event=persona type=b, item=버튼, value=인물 id               (인물 카드)
      event=sup   type=s, item=1(첫 화면)|2(공고 페이지), value=copy|orig  (지원사업 공고로 신청서 쓰기)
      event=copy  type=b, item=버튼, value=tile|preview|runner|page|other  (버튼 복사, 어디서)
                  type=r, item=레시피, value=all                       (레시피 한 번에 복사)
      event=srch  type=q, item=1, value=hit|zero   (검색 결과 있음/없음, 검색어는 남기지 않음)
      event=step  type=r, item=레시피, value=copy  (레시피 단계 첫 복사)
      event=done  type=r, item=레시피, value=done  (레시피 모든 단계 완료)
      event=pv    type=p, item=화면 종류(1~7), value=ad|adnone|noads  (화면 실행 + 광고 상태)
구글 시트 'BUTTON 방문 통계 DB' 가 IMPORTDATA 로 이 파일들을 읽고, 대시보드가 그 시트를 읽습니다.

Nginx 기록은 14일만 남으므로, 지난 날짜 숫자는 상태 파일(~/.local/share/portalmaker-stats/daily.json)에
쌓아 두고 지우지 않습니다. 같은 날짜는 더 큰 값을 남깁니다.

조회수: 사람(봇이 아닌 브라우저)이 페이지(HTML)를 연 횟수.
AI 인용(ai_cite): ChatGPT·Perplexity·Claude 같은 AI가 사용자 질문에 답하려고 페이지를 실제로 읽어 간 횟수.
AI 유입(ai_ref): AI 답변 속 링크를 눌러 사람이 들어온 횟수.
AI 수집(ai_crawl): AI 회사의 수집 봇(학습·검색 색인)이 다녀간 횟수. 인용 합계에는 넣지 않습니다.
검색 봇(bot_search): 구글·네이버·다음·빙 같은 검색엔진 봇이 페이지를 읽어 간 횟수. 봇 이름별 숫자는
  agents.txt 에 kind=search 로 남습니다. 네이버(Yeti)·다음 봇처럼 이름에 bot 이 없는 봇도 여기로 셉니다.
기타 봇(bot_other): 그 밖에 봇·수집 프로그램으로 보이는 접속이 페이지를 연 횟수 (이름은 남기지 않음).
조회수에는 둘 다 넣지 않습니다.
같은 브라우저 최다(top_ua_views): 그날 조회수 가운데 가장 많이 나온 브라우저 이름(User-Agent) 하나가 차지한 횟수.
  조회수와 거의 같으면 한 기기나 프로그램이 몰아서 연 것입니다. 브라우저 이름 자체는 남기지 않습니다.
화면 실행(js_views): 자바스크립트가 실제로 돈 화면 수 (js/ad-check.js 가 /e.txt?e=pv 로 보냄, 2026-12-27부터).
  자바스크립트를 안 돌리는 봇은 빠지므로 조회수보다 사람 수에 가깝고, 애드센스 페이지뷰와 견줄 수 있음.
광고 채워짐(ad_views): 그 가운데 광고가 하나 이상 채워진 화면 수. events.txt 의 pv 줄에 noads(광고 스크립트
  안 돎)·adnone(돌았지만 빈 광고)도 따로 남음.

세는 규칙을 바꾸면 RULES 숫자를 올립니다. 올린 뒤 첫 집계에서, 접속 기록이 하루 내내 남아 있는 날은
max 대신 새 규칙의 숫자로 바꿔 씁니다 (기록이 없는 지난 날짜는 그대로 둡니다).
"""
import glob
import gzip
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

LOG_GLOB = os.environ.get("STATS_LOG_GLOB", "/var/log/nginx/access.log*")
OUT_DIR = os.environ.get("STATS_OUT_DIR", "/var/www/website/stats")
STATE = os.environ.get(
    "STATS_STATE", os.path.expanduser("~/.local/share/portalmaker-stats/daily.json")
)
KST = timezone(timedelta(hours=9))
RULES = 2  # 세는 규칙 버전 (2: 검색 봇·기타 봇 칸 추가, 네이버·다음 봇을 조회수에서 뺌)

LINE_RE = re.compile(
    r'^\S+ \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) \S+ "([^"]*)" "([^"]*)"'
)

# AI가 사용자 질문에 답하려고 직접 페이지를 가져갈 때 쓰는 이름 (인용)
AI_USER = [
    ("ChatGPT-User", "ChatGPT"),
    ("Perplexity-User", "Perplexity"),
    ("Claude-User", "Claude"),
    ("MistralAI-User", "Mistral"),
    ("DuckAssistBot", "DuckDuckGo AI"),
    ("meta-externalfetcher", "Meta AI"),
    ("Google-NotebookLM", "NotebookLM"),
    ("Gemini-Deep-Research", "Gemini"),
]
# AI 회사의 수집 봇 (학습·검색 색인)
AI_CRAWL = [
    ("GPTBot", "GPTBot (OpenAI)"),
    ("OAI-SearchBot", "OAI-SearchBot (OpenAI)"),
    ("ClaudeBot", "ClaudeBot (Anthropic)"),
    ("Claude-SearchBot", "Claude-SearchBot (Anthropic)"),
    ("anthropic-ai", "anthropic-ai"),
    ("PerplexityBot", "PerplexityBot"),
    ("Google-CloudVertexBot", "Google-CloudVertexBot"),
    ("Bytespider", "Bytespider (ByteDance)"),
    ("CCBot", "CCBot (Common Crawl)"),
    ("Amazonbot", "Amazonbot"),
    ("Applebot-Extended", "Applebot-Extended"),
    ("meta-externalagent", "Meta-ExternalAgent"),
    ("cohere-ai", "Cohere"),
    ("DeepSeekBot", "DeepSeekBot"),
    ("MistralAI", "MistralAI"),
    ("YouBot", "YouBot"),
    ("Diffbot", "Diffbot"),
]
# 검색엔진 봇 (AI_CRAWL 다음에 봄: Applebot-Extended 등은 위에서 먼저 걸림)
SEARCH_BOTS = [
    ("Googlebot", "Googlebot (구글)"),
    ("Google-InspectionTool", "구글 기타 봇"),
    ("GoogleOther", "구글 기타 봇"),
    ("AdsBot-Google", "구글 기타 봇"),
    ("Mediapartners-Google", "구글 기타 봇"),
    ("Storebot-Google", "구글 기타 봇"),
    ("Google-Site-Verification", "구글 기타 봇"),
    ("Yeti", "Yeti (네이버)"),
    ("Daumoa", "다음 봇"),
    ("Daum/", "다음 봇"),
    ("bingbot", "Bingbot (빙)"),
    ("BingPreview", "Bingbot (빙)"),
    ("Applebot", "Applebot (애플)"),
    ("DuckDuckBot", "DuckDuckBot"),
    ("YandexBot", "Yandex"),
    ("Baiduspider", "Baidu"),
    ("Sogou", "Sogou"),
    ("SeznamBot", "Seznam"),
    ("PetalBot", "PetalBot (화웨이)"),
    ("Slurp", "Yahoo"),
]
# AI 답변에서 링크를 눌렀을 때의 출처 (유입)
AI_REF_HOSTS = [
    ("chatgpt.com", "ChatGPT"),
    ("chat.openai.com", "ChatGPT"),
    ("perplexity.ai", "Perplexity"),
    ("claude.ai", "Claude"),
    ("gemini.google.com", "Gemini"),
    ("bard.google.com", "Gemini"),
    ("copilot.microsoft.com", "Copilot"),
    ("chat.deepseek.com", "DeepSeek"),
    ("grok.com", "Grok"),
    ("chat.mistral.ai", "Mistral"),
    ("meta.ai", "Meta AI"),
    ("you.com", "You.com"),
    ("phind.com", "Phind"),
    ("wrtn.ai", "뤼튼"),
    ("kimi.com", "Kimi"),
    ("kimi.moonshot.cn", "Kimi"),
]
UTM_TOKENS = [
    ("chatgpt", "ChatGPT"), ("openai", "ChatGPT"), ("perplexity", "Perplexity"),
    ("claude", "Claude"), ("gemini", "Gemini"), ("copilot", "Copilot"),
    ("deepseek", "DeepSeek"), ("grok", "Grok"), ("mistral", "Mistral"),
    ("phind", "Phind"), ("wrtn", "뤼튼"), ("kimi", "Kimi"),
]
SELF_HOST = "button.backtohome.kr"
# 유입 경로 분류: 위에서부터 먼저 맞는 것 (블로그를 검색보다 먼저: blog.naver.com, AI를 먼저: gemini.google.com)
REF_HOSTS = [("AI", [h for h, _ in AI_REF_HOSTS])] + [
    ("블로그", ["backtohome.kr", "blog.naver.com", "blog.daum.net", "tistory.com", "brunch.co.kr",
              "velog.io", "medium.com", "wordpress.com", "blogspot.com", "substack.com", "notion.site"]),
    ("SNS", ["threads.net", "threads.com", "instagram.com", "facebook.com", "fb.com", "x.com",
             "twitter.com", "t.co", "reddit.com", "youtube.com", "youtu.be", "kakao.com", "band.us",
             "linkedin.com", "lnkd.in", "tiktok.com", "pinterest.com", "discord.com", "t.me",
             "line.me", "cafe.naver.com", "cafe.daum.net", "news.ycombinator.com", "clien.net",
             "dcinside.com", "fmkorea.com", "okky.kr", "disquiet.io"]),
    ("검색", ["naver.com", "daum.net", "bing.com", "duckduckgo.com", "yahoo.com", "yahoo.co.jp",
            "baidu.com", "ecosia.org", "zum.com", "nate.com", "search.brave.com", "yandex.ru",
            "yandex.com"]),
]
# utm_source 값 안의 낱말로 분류 (짧은 이름은 값 전체가 같을 때만)
REF_TOKENS = [("AI", [t for t, _ in UTM_TOKENS])] + [
    ("블로그", ["backtohome", "blog", "tistory", "brunch", "velog", "medium", "substack"]),
    ("SNS", ["threads", "instagram", "facebook", "twitter", "kakao", "band", "youtube", "reddit",
             "linkedin", "tiktok", "discord", "telegram"]),
    ("검색", ["google", "naver", "daum", "bing", "duckduckgo", "yahoo"]),
]
REF_EXACT = {"x": "SNS", "ig": "SNS", "fb": "SNS", "t.co": "SNS"}
# 앱에서 열 때의 referrer (android-app://패키지)
REF_APPS = {"com.google.android.googlequicksearchbox": ("검색", "google.com"),
            "com.nhn.android.search": ("검색", "naver.com"),
            "com.kakao.talk": ("SNS", "kakao.com")}
BOT_RE = re.compile(
    r"bot|crawl|spider|slurp|curl|wget|python|go-http|java/|httpclient|okhttp|"
    r"headless|lighthouse|monitor|uptime|preview|scan|axios|node-fetch|fetch|"
    r"facebookexternalhit|embedly|whatsapp|telegram|discord|feed|http\.rb|libwww",
    re.I,
)
ASSET_RE = re.compile(r"\.[A-Za-z0-9]{1,5}$")
EVENT_OK = {
    "open": {"chatgpt", "claude", "gemini", "perplexity"},
    "fb": {"up", "down", "skip", "q", "generic", "off", "long"},
    "req": {"report", "plan", "email", "slides", "content", "analysis", "sheet", "etc"},
    "draw": {"reveal", "copy"},  # 오늘의 버튼 뽑기 (js/daily.js), item = 뽑힌 첫 버튼
    "persona": {"boss", "kid", "investor", "customer", "rival", "newbie", "ceo", "legal"},  # 인물 카드 고름 (js/personas.js)
    "sup": {"copy", "orig"},  # 지원사업 공고 (js/support.js): 신청서 프롬프트 복사 / 공고 원문 열기. item 1=첫 화면 2=공고 페이지
    # 2026-12-23 정기 개선 1회차: 핵심 행동도 서버에서 셈 (GA4 이벤트는 그대로 둠)
    "copy": {"tile", "preview", "runner", "page", "all", "other"},  # 버튼 복사(t=b, 어디서) / 레시피 한 번에 복사(t=r, v=all)
    "srch": {"hit", "zero"},  # 검색: 결과가 있었는지 없었는지만 (검색어는 보내지 않음). t=q, n=1
    "step": {"copy"},  # 레시피 단계 첫 복사 (t=r, n=레시피)
    "done": {"done"},  # 레시피 완주 (t=r, n=레시피)
    # 2026-12-27 수익화 점검: 자바스크립트가 실제로 돈 화면 + 광고 상태 (js/ad-check.js)
    "pv": {"ad", "adnone", "noads"},  # t=p, n=화면 종류 1홈 2프롬프트 3레시피 4예시 5지원사업 6사용법 7그밖
}
COLS = ["pageviews", "ai_cite", "ai_ref", "ai_crawl", "bot_search", "bot_other", "top_ua_views",
        "js_views", "ad_views"]
REQ_JOBS = {"biz", "mkt", "pm", "sales", "hr", "ops", "data", "office", "etc"}


def parse_event(req):
    """'/e.txt?e=fb&t=b&n=12&v=up&…' → ('fb', 'b', 12, 'up'), 모르는 값이면 None"""
    if not req.startswith("/e.txt?"):
        return None
    q = {}
    for part in req.split("?", 1)[1].split("&"):
        k, _, v = part.partition("=")
        q[k] = v
    ev, typ, val = q.get("e", ""), q.get("t", ""), q.get("v", "")
    if ev not in EVENT_OK or val not in EVENT_OK[ev]:
        return None
    if ev == "req":
        return (ev, typ, 0, val) if typ in REQ_JOBS else None
    if ev == "srch":
        return (ev, "q", 1, val) if typ == "q" else None
    if ev == "pv":
        n = q.get("n", "")
        return (ev, "p", int(n), val) if typ == "p" and n in tuple("1234567") else None
    if typ not in ("b", "r", "s"):  # s = 지원사업 공고 (open, fb 도 s 로 옴)
        return None
    try:
        n = int(q.get("n", ""))
    except ValueError:
        return None
    if not 1 <= n <= 999:
        return None
    return ev, typ, n, val


def is_page(path):
    p = path.split("?", 1)[0].split("#", 1)[0]
    if p.startswith("/stats/"):
        return False
    if p.endswith("/") or p.endswith(".html"):
        return True
    return not ASSET_RE.search(p)


def match(ua, table):
    low = ua.lower()
    for key, name in table:
        if key.lower() in low:
            return name
    return None


def ref_source(referer, path):
    host = ""
    m = re.match(r"https?://([^/:]+)", referer or "")
    if m:
        host = m.group(1).lower()
    for h, name in AI_REF_HOSTS:
        if host == h or host.endswith("." + h):
            return name
    q = path.split("?", 1)[1].lower() if "?" in path else ""
    m = re.search(r"utm_source=([^&]+)", q)
    if m:
        src = m.group(1)
        for token, name in UTM_TOKENS:
            if token in src:
                return name
    return None


def referrer(referer, path):
    """밖에서 들어온 조회면 (분류, 출처), 사이트 안 이동이면 None"""
    m = re.match(r"([a-z][a-z0-9+.-]*)://([^/:?#]+)", (referer or "").strip().lower())
    host = m.group(2) if m else ""
    if host == SELF_HOST:
        return None
    q = path.split("?", 1)[1] if "?" in path else ""
    utm = re.search(r"(?:^|&)utm_source=([^&#]*)", q)
    utm = re.sub(r"[^a-z0-9._-]", "", (utm.group(1) if utm else "").lower())[:40]
    if m and m.group(1) == "android-app":
        cat, src = REF_APPS.get(host, ("기타", host))
        return cat, utm or src
    host = re.sub(r"^(www\d*|m|l|lm)\.", "", host)
    for cat, hosts in REF_HOSTS:
        if any(host == h or host.endswith("." + h) for h in hosts):
            return cat, utm or host
    if re.search(r"(^|\.)google\.[a-z.]+$", host):
        return "검색", utm or host
    if host:
        return "기타", utm or host
    if utm:
        if utm in REF_EXACT:
            return REF_EXACT[utm], utm
        for cat, tokens in REF_TOKENS:
            if any(t in utm for t in tokens):
                return cat, utm
        return "기타", utm
    return "직접", "(direct)"


def open_log(path):
    if path.endswith(".gz"):
        return gzip.open(path, "rt", encoding="utf-8", errors="replace")
    return open(path, "r", encoding="utf-8", errors="replace")


def scan(paths):
    days = {}  # date -> {"pageviews":n, ...}
    agents = {}  # (date, kind, agent) -> n
    events = {}  # (date, event, type, item, value) -> n
    refs = {}  # (date, category, source) -> n
    uas = {}  # date -> {user-agent: 조회수} (메모리에서만 쓰고 저장하지 않음)

    def bump(d, key, kind=None, agent=None):
        row = days.setdefault(d, {c: 0 for c in COLS})
        row[key] += 1
        if agent:
            k = (d, kind, agent)
            agents[k] = agents.get(k, 0) + 1

    for path in paths:
        with open_log(path) as f:
            for line in f:
                m = LINE_RE.match(line)
                if not m:
                    continue
                ts, method, req, status, referer, ua = m.groups()
                try:
                    when = datetime.strptime(ts, "%d/%b/%Y:%H:%M:%S %z")
                except ValueError:
                    continue
                d = when.astimezone(KST).strftime("%Y-%m-%d")
                status = int(status)
                if method not in ("GET", "HEAD"):
                    continue

                crawler = match(ua, AI_CRAWL)
                if crawler:
                    bump(d, "ai_crawl", "crawl", crawler)
                    continue
                fetcher = match(ua, AI_USER)
                if fetcher:
                    if status < 400 and is_page(req):
                        bump(d, "ai_cite", "cite", fetcher)
                    continue
                searcher = match(ua, SEARCH_BOTS)
                if searcher:
                    if status < 400 and is_page(req):
                        bump(d, "bot_search", "search", searcher)
                    continue
                if not ua or ua == "-" or BOT_RE.search(ua):
                    if status < 400 and is_page(req):
                        bump(d, "bot_other")
                    continue
                if method == "GET" and status in (200, 304):
                    ev = parse_event(req)
                    if ev:
                        k = (d,) + ev
                        events[k] = events.get(k, 0) + 1
                        continue
                if method != "GET" or status not in (200, 304) or not is_page(req):
                    continue
                bump(d, "pageviews")
                per = uas.setdefault(d, {})
                per[ua] = per.get(ua, 0) + 1
                r = referrer(referer, req)
                if r:
                    k = (d,) + r
                    refs[k] = refs.get(k, 0) + 1
                src = ref_source(referer, req)
                if src:
                    bump(d, "ai_ref", "ref", src)
    for d, per in uas.items():
        days[d]["top_ua_views"] = max(per.values())
    for (d, ev, typ, n, val), v in events.items():
        if ev == "pv":
            row = days.setdefault(d, {c: 0 for c in COLS})
            row["js_views"] += v
            if val == "ad":
                row["ad_views"] += v
    return days, agents, events, refs


def load_state():
    try:
        with open(STATE, encoding="utf-8") as f:
            data = json.load(f)
        return (data.get("days", {}), data.get("agents", {}), data.get("events", {}),
                data.get("refs", {}), int(data.get("rules", 1)))
    except (OSError, ValueError):
        return {}, {}, {}, {}, RULES


def write_atomic(path, text):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    now = datetime.now(KST).strftime("%Y-%m-%d %H:%M")
    meta = [("updated_kst", now)]

    paths = sorted(glob.glob(LOG_GLOB))
    # 기록 회전 중에는 access.log.2 와 압축 중인 access.log.2.gz 가 함께 있어 같은 줄을 두 번 셀 수 있음:
    # 압축 안 된 쪽만 읽음
    paths = [p for p in paths if not (p.endswith(".gz") and p[:-3] in paths)]
    readable = [p for p in paths if os.access(p, os.R_OK)]
    if not readable:
        meta.append(("error", "cannot read nginx logs: " + LOG_GLOB))

    days, agents, events, refs, rules = load_state()
    try:
        new_days, new_agents, new_events, new_refs = scan(readable)
    except Exception as e:  # 기록 한 파일이 깨져도 지난 숫자는 그대로 둠
        meta.append(("error", "scan failed: %s" % e))
        new_days, new_agents, new_events, new_refs = {}, {}, {}, {}

    # 규칙이 바뀐 뒤 첫 집계: 기록이 하루 내내 남은 날(가장 이른 날 빼고)은 새 규칙 숫자로 바꿔 씀
    redo = set()
    if rules != RULES and new_days:
        redo = {d for d in new_days if d > min(new_days)}
        for d in redo:
            days[d] = {}
        for key in list(agents):
            if key.split("|", 1)[0] in redo:
                del agents[key]
        rules = RULES

    # 기록이 하루 내내 남은 날(가장 이른 날 빼고)은 매번 새로 센 숫자로 덮어씀. 한 번 잘못 센 숫자
    # (예: 회전 중 두 번 읽음)가 '큰 값 남기기' 때문에 굳어 버리지 않게 함. 가장 이른 날만 큰 값을 남김
    full = {d for d in new_days if d > min(new_days)} if new_days else set()
    if full:
        for d in full:
            days[d] = {}
        agents = {k: v for k, v in agents.items() if k.split("|", 1)[0] not in full}
        events = {k: v for k, v in events.items() if k.split("|", 1)[0] not in full}

    for d, row in new_days.items():
        old = days.setdefault(d, {})
        for k, v in row.items():
            old[k] = max(int(old.get(k, 0)), v)
    for (d, kind, agent), v in new_agents.items():
        key = "%s|%s|%s" % (d, kind, agent)
        agents[key] = max(int(agents.get(key, 0)), v)
    for (d, ev, typ, n, val), v in new_events.items():
        key = "%s|%s|%s|%d|%s" % (d, ev, typ, n, val)
        events[key] = max(int(events.get(key, 0)), v)
    # 유입 경로: 기록이 하루 내내 남은 날은 새로 센 숫자로 덮어씀, 기록이 중간부터인 가장 이른 날은 큰 값
    if full:
        refs = {k: v for k, v in refs.items() if k.split("|", 1)[0] not in full}
    for (d, cat, src), v in new_refs.items():
        key = "%s|%s|%s" % (d, cat, src)
        refs[key] = max(int(refs.get(key, 0)), v)

    if new_days:
        meta.append(("log_from", min(new_days)))
    meta.append(("first_day", min(days) if days else ""))

    write_atomic(
        STATE,
        json.dumps({"rules": rules, "days": days, "agents": agents, "events": events, "refs": refs},
                   ensure_ascii=False),
    )

    lines = ["date," + ",".join(COLS)]
    for d in sorted(days):
        # 새 칸이 생기기 전 날짜(기록이 지워진 날)는 0 이 아니라 빈칸으로 둠: 센 적이 없다는 뜻
        lines.append(d + "," + ",".join(str(int(days[d][c])) if c in days[d] else "" for c in COLS))
    write_atomic(os.path.join(OUT_DIR, "daily.txt"), "\n".join(lines) + "\n")

    lines = ["date,kind,agent,count"]
    for key in sorted(agents):
        d, kind, agent = key.split("|", 2)
        lines.append("%s,%s,%s,%d" % (d, kind, agent.replace(",", " "), int(agents[key])))
    write_atomic(os.path.join(OUT_DIR, "agents.txt"), "\n".join(lines) + "\n")

    lines = ["date,event,type,item,value,count"]
    for key in sorted(events):
        d, ev, typ, n, val = key.split("|")
        lines.append("%s,%s,%s,%s,%s,%d" % (d, ev, typ, n, val, int(events[key])))
    write_atomic(os.path.join(OUT_DIR, "events.txt"), "\n".join(lines) + "\n")

    lines = ["date,category,source,visits"]
    for key in sorted(refs):
        d, cat, src = key.split("|", 2)
        lines.append("%s,%s,%s,%d" % (d, cat, src.replace(",", " "), int(refs[key])))
    write_atomic(os.path.join(OUT_DIR, "referrers.txt"), "\n".join(lines) + "\n")

    write_atomic(
        os.path.join(OUT_DIR, "meta.txt"),
        "key,value\n" + "\n".join("%s,%s" % (k, str(v).replace(",", " ")) for k, v in meta) + "\n",
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
