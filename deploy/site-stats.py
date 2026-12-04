#!/usr/bin/env python3
"""서버에서 auto-update.sh 가 10분마다 실행: Nginx 접속 기록으로 날짜별 조회수와 AI 인용 횟수를 셉니다.

결과(공개, 숫자만 담김):
  /var/www/website/stats/daily.txt   date,pageviews,ai_cite,ai_ref,ai_crawl
  /var/www/website/stats/agents.txt  date,kind,agent,count
  /var/www/website/stats/meta.txt    key,value  (마지막 집계 시각, 오류 등)
구글 시트 'BUTTON 방문 통계 DB' 가 IMPORTDATA 로 이 파일들을 읽고, 대시보드가 그 시트를 읽습니다.

Nginx 기록은 14일만 남으므로, 지난 날짜 숫자는 상태 파일(~/.local/share/portalmaker-stats/daily.json)에
쌓아 두고 지우지 않습니다. 같은 날짜는 더 큰 값을 남깁니다.

조회수: 사람(봇이 아닌 브라우저)이 페이지(HTML)를 연 횟수.
AI 인용(ai_cite): ChatGPT·Perplexity·Claude 같은 AI가 사용자 질문에 답하려고 페이지를 실제로 읽어 간 횟수.
AI 유입(ai_ref): AI 답변 속 링크를 눌러 사람이 들어온 횟수.
AI 수집(ai_crawl): AI 회사의 수집 봇(학습·검색 색인)이 다녀간 횟수. 인용 합계에는 넣지 않습니다.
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
BOT_RE = re.compile(
    r"bot|crawl|spider|slurp|curl|wget|python|go-http|java/|httpclient|okhttp|"
    r"headless|lighthouse|monitor|uptime|preview|scan|axios|node-fetch|fetch|"
    r"facebookexternalhit|embedly|whatsapp|telegram|discord|feed|http\.rb|libwww",
    re.I,
)
ASSET_RE = re.compile(r"\.[A-Za-z0-9]{1,5}$")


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


def open_log(path):
    if path.endswith(".gz"):
        return gzip.open(path, "rt", encoding="utf-8", errors="replace")
    return open(path, "r", encoding="utf-8", errors="replace")


def scan(paths):
    days = {}  # date -> {"pageviews":n, ...}
    agents = {}  # (date, kind, agent) -> n

    def bump(d, key, kind=None, agent=None):
        row = days.setdefault(d, {"pageviews": 0, "ai_cite": 0, "ai_ref": 0, "ai_crawl": 0})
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
                if not ua or ua == "-" or BOT_RE.search(ua):
                    continue
                if method != "GET" or status not in (200, 304) or not is_page(req):
                    continue
                bump(d, "pageviews")
                src = ref_source(referer, req)
                if src:
                    bump(d, "ai_ref", "ref", src)
    return days, agents


def load_state():
    try:
        with open(STATE, encoding="utf-8") as f:
            data = json.load(f)
        return data.get("days", {}), data.get("agents", {})
    except (OSError, ValueError):
        return {}, {}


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
    readable = [p for p in paths if os.access(p, os.R_OK)]
    if not readable:
        meta.append(("error", "cannot read nginx logs: " + LOG_GLOB))

    days, agents = load_state()
    try:
        new_days, new_agents = scan(readable)
    except Exception as e:  # 기록 한 파일이 깨져도 지난 숫자는 그대로 둠
        meta.append(("error", "scan failed: %s" % e))
        new_days, new_agents = {}, {}

    for d, row in new_days.items():
        old = days.setdefault(d, {})
        for k, v in row.items():
            old[k] = max(int(old.get(k, 0)), v)
    for (d, kind, agent), v in new_agents.items():
        key = "%s|%s|%s" % (d, kind, agent)
        agents[key] = max(int(agents.get(key, 0)), v)

    if new_days:
        meta.append(("log_from", min(new_days)))
    meta.append(("first_day", min(days) if days else ""))

    write_atomic(STATE, json.dumps({"days": days, "agents": agents}, ensure_ascii=False))

    cols = ["pageviews", "ai_cite", "ai_ref", "ai_crawl"]
    lines = ["date," + ",".join(cols)]
    for d in sorted(days):
        lines.append(d + "," + ",".join(str(int(days[d].get(c, 0))) for c in cols))
    write_atomic(os.path.join(OUT_DIR, "daily.txt"), "\n".join(lines) + "\n")

    lines = ["date,kind,agent,count"]
    for key in sorted(agents):
        d, kind, agent = key.split("|", 2)
        lines.append("%s,%s,%s,%d" % (d, kind, agent.replace(",", " "), int(agents[key])))
    write_atomic(os.path.join(OUT_DIR, "agents.txt"), "\n".join(lines) + "\n")

    write_atomic(
        os.path.join(OUT_DIR, "meta.txt"),
        "key,value\n" + "\n".join("%s,%s" % (k, str(v).replace(",", " ")) for k, v in meta) + "\n",
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
