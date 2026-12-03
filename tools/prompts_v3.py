"""2026-12-03 프롬프트 재평가 후 개선안 (v3).
tools/data/buttons.json(현재 시트1과 같은 내용)을 읽어 개선한 프롬프트를 만든다.
- 모든 버튼: [작성] 공통 문장에 '앞서 정한 조건 유지' 한 문장 추가 (레시피 연결성)
- 점수가 낮은 11개 버튼: 질문이나 작성 지시를 고침
"""
import json, re, sys, copy
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools/data/buttons.json"

KO_BASE = "제가 주지 않은 숫자·사실은 만들지 말고 [확인 필요]로 표시해 주세요."
KO_ADD = " 이 대화에서 앞서 정한 대상, 목적, 기한, 분량 같은 조건은 그대로 지켜 주세요."
EN_BASE = "Do not invent numbers or facts I did not give; mark them [TO CONFIRM]."
EN_ADD = " Keep any conditions already set in this chat, such as audience, purpose, deadline, and length."

# n: {"ko": {"q2"/"q3"/"w": text}, "en": {...}}
FIX = {
 27: {"ko": {"w": "주제를 정보형 / 사례형 / 트렌드형으로 나눠 표로 정리합니다. 컬럼: 제목 예시 / 핵심 내용 / 독자가 얻는 것 / 필요한 자료. 한 달 치를 고르면 주차별로 배치합니다. 트렌드형 주제는 확인할 자료를 붙이고 숫자는 [확인 필요]로 둡니다."},
      "en": {"w": "Group topics as Informative / Case study / Trend in a table: Sample title / Key content / What readers get / Material needed. If I chose a month's worth, arrange them by week. For trend topics, add where to check, and mark numbers [TO CONFIRM]."}},
 30: {"ko": {"w": "핵심 용어 풀이 / 지금 상황 / 왜 지금 중요한지 / 더 알아볼 것 순서로 씁니다. 붙여 넣은 자료가 있으면 그 안에서 쓰고, 일반 지식으로 보탠 내용은 [일반 지식]으로 구분합니다. 날짜, 숫자, 최신 상황처럼 바뀌었을 수 있는 내용은 [확인 필요]로 표시합니다."},
      "en": {"w": "Order: Key terms explained / Current situation / Why it matters now / What to look into next. If I pasted material, work from it, and label anything you add from general knowledge [GENERAL KNOWLEDGE]. Mark dates, numbers, and anything that may have changed recently [TO CONFIRM]."}},
 31: {"ko": {"q2": "2) 비교 대상은? (보기: 주요 경쟁사(알려 주기) / 비교 없이, 추천: 비교 없이)",
             "w": "SWOT을 표로 정리하고 항목마다 근거를 한 줄씩 붙입니다. 근거가 제가 준 정보가 아니면 [추정]으로 표시합니다. 그다음 강점·기회, 강점·위협, 약점·기회, 약점·위협을 묶은 실행 전략 4가지를 쓰고, 가장 먼저 할 1가지를 추천합니다."},
      "en": {"q2": "2) Compare against? (options: main competitors (tell me) / no comparison; default: no comparison)",
             "w": "Put the SWOT in a table with a one-line reason for each item. Mark any reason that is not from what I told you [ESTIMATE]. Then write 4 strategies pairing S-O, S-T, W-O, and W-T, and recommend the one to do first."}},
 33: {"ko": {"w": "제품 / 가격 / 유통 / 홍보를 표로 정리합니다. 컬럼: 항목 / 지금 상태(제가 준 정보) / 실행 방안 2~3개 / 고객에게 주는 이유. 가격은 제가 준 숫자가 없으면 정하는 방법(원가 기준, 경쟁 기준, 가치 기준)만 쓰고 금액은 [확인 필요]로 둡니다. 마지막에 네 가지가 서로 맞물리는지 3줄로 점검하고, 가장 먼저 할 1가지를 추천합니다."},
      "en": {"w": "Put Product / Price / Place / Promotion in a table: Element / Current state (from what I told you) / 2 or 3 actions / Why it matters to customers. If I gave no price figures, describe how to set the price (cost-based, competitor-based, value-based) and mark amounts [TO CONFIRM]. End with a 3-line check on whether the four fit together, and recommend the one action to do first."}},
 41: {"ko": {"w": "기술 / 수익성 / 시장 수용성 / 운영 기준별로 표를 만듭니다. 컬럼: 기준 / 판단(좋음·보통·약함) / 이유 / 근거가 제가 준 정보인지 추정인지 / 확인할 것. 근거가 부족한 기준은 판단 대신 '정보 부족'으로 두고 무엇을 확인하면 되는지 씁니다. 약한 항목에는 해결 조건을 붙이고, 마지막에 진행 / 보완 후 진행 / 보류 중 하나로 의견을 냅니다."},
      "en": {"w": "Make a table for technical, financial, market, and operational feasibility: Criterion / Rating (strong, fair, weak) / Reason / Based on what I told you or an estimate / What to verify. Where evidence is thin, write 'not enough information' instead of a rating and say what to check. Add conditions to resolve for weak items, and end with a verdict: go / go after fixes / hold."}},
 50: {"ko": {"q3": "3) 결과물은? (보기: 현지 언어로 번역+현지화 / 번역만 / 한국어로 수정 방향만, 추천: 현지 언어로 번역+현지화)",
             "w": "문화, 관습, 법·규제 차이 중 영향이 큰 것을 짚고, 고친 버전을 보여 줍니다. 단순 번역이 아니라 표현, 예시, 단위, 날짜 형식까지 맞춥니다. 법·규제는 일반적인 방향만 쓰고 [현지 확인 필요]로 표시합니다."},
      "en": {"q3": "3) Output? (options: translated and adapted in the local language / translation only / adaptation notes in my language; default: translated and adapted)",
             "w": "Point out the cultural, custom, and regulatory differences that matter most, then show the adapted version. Go beyond translation: adjust expressions, examples, units, and date formats. For laws and regulations, give only the general direction and mark them [CHECK LOCALLY]."}},
 56: {"ko": {"q3": "3) 어디에 쓰나요? (보기: 보고서 본문 / 발표 자료 / 블로그·외부 글, 추천: 보고서 본문)",
             "w": "먼저 내용이 얇은 곳을 2~5줄로 짚습니다(어디에 무엇이 빠졌는지). 그다음 항목마다 왜, 어떻게, 누가, 언제 중 빠진 것을 채웁니다. 분량을 맞추려고 같은 말을 되풀이하지 않고, 사실이나 숫자가 필요한 곳은 지어내지 말고 [확인 필요]로 둡니다. 보강한 글 전체를 보여 줍니다."},
      "en": {"q3": "3) Where will it be used? (options: report body / presentation / blog or public post; default: report body)",
             "w": "First point out the thin spots in 2 to 5 lines (what is missing where). Then fill in whichever of why, how, who, and when is missing for each item. Do not repeat yourself to add length, and where facts or numbers are needed, do not invent them; mark [TO CONFIRM]. Show the full expanded text."}},
 58: {"ko": {"w": "도입부에 관심을 끄는 첫 문장(질문, 장면, 원문에 있는 의외의 사실)을 넣고, 문단 사이를 자연스럽게 잇습니다. 원문에 없는 통계, 사례, 인용은 새로 만들지 않고, 필요하면 [예시]나 [확인 필요]로 표시합니다. 핵심 내용은 그대로 두고 고친 글 전체를 보여 준 뒤, 바꾼 점을 2~3줄로 적습니다."},
      "en": {"w": "Open with an attention-grabbing first line (a question, a scene, or a surprising fact already in the text) and smooth the transitions between paragraphs. Do not add statistics, cases, or quotes that are not in the text; if one would help, mark it [EXAMPLE] or [TO CONFIRM]. Keep the core content, show the full revised text, then note what you changed in 2 or 3 lines."}},
 77: {"ko": {"w": "구성: 열고 싶은 제목 후보 2개 / 짧은 인사 / 핵심 소식이나 인사이트 2~4개 / 바로 써먹을 팁 / 마무리 질문이나 안내. 본문은 휴대폰으로 2분 안에 읽히는 분량(1,000자 안팎)으로 쓰고, 제가 주지 않은 소식이나 통계는 넣지 않습니다."},
      "en": {"w": "Sections: 2 subject line options / Short greeting / 2 to 4 key updates or insights / A practical tip / Closing question or note. Keep the body readable on a phone in about 2 minutes (around 300 words), and do not add news or statistics I did not give."}},
 87: {"ko": {"w": "채용 면접이면 역량 / 상황 / 경험 질문으로 나누고, 질문마다 꼬리 질문과 좋은 답·아쉬운 답의 기준을 붙입니다. 나이, 결혼 여부처럼 법적으로 묻지 말아야 할 질문은 피합니다. 전문가·고객 인터뷰면 배경 / 지금 하는 방식과 어려움 / 기대와 우선순위 순서로 묻고, 질문마다 꼬리 질문과 왜 묻는지를 붙입니다. 질문 수는 시간에 맞춥니다."},
      "en": {"w": "For a job interview, group questions into Competency / Situational / Behavioral, each with a follow-up and criteria for strong and weak answers, and avoid legally off-limits questions (age, marital status, etc.). For an expert or customer interview, go from Background / How they do it now and what is hard / Expectations and priorities, each with a follow-up and why you ask it. Fit the number of questions to the time."}},
 90: {"ko": {"q3": "3) 결과 형태는? (보기: 글로 된 구조도만 / 그림으로 바꿀 수 있는 코드도 함께, 추천: 코드도 함께)",
             "w": "먼저 글로 된 구조도(들여쓰기 목록)를 씁니다. 코드도 원하면 그 아래에 그림을 그려 주는 Mermaid 코드 블록을 주고, 보는 방법을 한 줄로 안내합니다(mermaid.live에 붙여 넣기). 상자 이름은 짧게, 한 그림에 15개 이하로 씁니다."},
      "en": {"q3": "3) Output? (options: text outline only / also code that turns into a diagram; default: also code)",
             "w": "First write a plain-text outline (indented list). If code is wanted, add a Mermaid code block below it (code that draws the diagram) and one line on how to view it (paste it into mermaid.live). Keep box labels short and use 15 or fewer per diagram."}},
}

def fix_one(text, lang, f):
    base, add = (KO_BASE, KO_ADD) if lang == "ko" else (EN_BASE, EN_ADD)
    assert base in text, "boilerplate missing"
    if add in text:  # 이미 적용된 내용이면 그대로 둠 (2026-12-03 시트1 반영 완료)
        return text
    text = text.replace(base, base + add, 1)
    if not f:
        return text
    lines = text.split("\n")
    for key, prefix in (("q2", "2)"), ("q3", "3)")):
        if key in f:
            idx = [i for i, l in enumerate(lines) if l.startswith(prefix)]
            assert len(idx) == 1
            lines[idx[0]] = f[key]
    if "w" in f:
        bi = [i for i, l in enumerate(lines) if base in l]
        assert len(bi) == 1
        # 공통 문장 다음 줄부터 끝까지가 버튼별 작성 지시
        rest = [l for l in lines[bi[0] + 1:] if l.strip()]
        assert len(rest) == 1, rest
        lines = lines[:bi[0] + 1] + [f["w"]]
    return "\n".join(lines).rstrip() + ("" if text.endswith("\n") is False else "")

def build():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    out = copy.deepcopy(data)
    for b in out:
        f = FIX.get(b["n"], {})
        b["promptKo"] = fix_one(b["promptKo"], "ko", f.get("ko"))
        b["promptEn"] = fix_one(b["promptEn"], "en", f.get("en"))
    return data, out

if __name__ == "__main__":
    old, new = build()
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if dst:
        dst.write_text(json.dumps(new, ensure_ascii=False, indent=1), encoding="utf-8")
    changed = [b["n"] for o, b in zip(old, new) if o["promptKo"] != b["promptKo"]]
    print("changed", len(changed), "specific", sorted(FIX))
