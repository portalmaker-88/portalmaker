"""밝은 톤 CSS 만들기 (2026-12)

website/css/style.css, pages.css 를 읽어 어두운 색을 크림 톤으로 바꾼
website/css/light-style.css, light-pages.css 를 만듭니다.
js/theme.js 가 밝게를 고른 사람에게 이 파일로 바꿔 끼웁니다.

style.css 나 pages.css 를 고친 뒤에는 꼭 다시 실행하세요:
    python3 tools/build_light_css.py
"""
import re
from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / "website" / "css"

# 어두운 색 → 밝은 톤 (바탕은 크림, 글씨는 짙은 갈색, 빨강은 그대로)
HEX = {
    "#0b0b0a": "#e6dfd1", "#151513": "#efe9dd", "#201f1c": "#ddd5c5", "#1a1917": "#f1ece2",
    "#111110": "#e0d8c9", "#efe9de": "#1d1b18", "#c9c2b5": "#3f3a33", "#918b80": "#6f675b",
    "#5d5952": "#a39a8a", "#ffb4a8": "#9c3427", "#e8735f": "#b13c2c", "#2c1c1a": "#ecd2c7",
    "#90ca90": "#2f6b2f", "#ffaea7": "#a8322a", "#4a4740": "#bdb29d", "#6a655c": "#9a907e",
    "#050505": "#d8d0c0", "#24231f": "#e3dbcc", "#0a0a0b": "#e6dfd1", "#141413": "#efe9dd",
    "#1f1e1c": "#ddd5c5", "#3a3833": "#cbc1ad", "#2a2927": "#d8d0c0", "#ece6da": "#1d1b18",
    "#cfc8bb": "#3f3a33", "#8f897d": "#776f62", "#2a1d1b": "#ecd5cb", "#ffd9cf": "#8a2a1f",
    "#fff2d0": "#2a2620", "#ffeec8": "#5a4a2a", "#ffd796": "#8a5a10",
    # 버튼 타일 마우스 오버 (어두운 톤에선 살짝 밝아짐 → 밝은 톤에선 더 하얘짐)
    "#2a2924": "#f6f1e8", "#181816": "#fbf8f2",
}


def lighten(css: str) -> str:
    for a, b in HEX.items():
        css = re.sub(re.escape(a) + r"\b", b, css, flags=re.I)
    # 크림색 반투명(밝은 덧칠) → 짙은 반투명, 흰 반투명 → 검은 반투명
    css = re.sub(r"rgba\(\s*236\s*,\s*230\s*,\s*218\s*,", "rgba(29, 27, 24,", css)
    css = re.sub(r"rgba\(\s*255\s*,\s*255\s*,\s*255\s*,", "rgba(0, 0, 0,", css)
    # 검은 그림자·창 뒤 어둡게 → 옅은 갈색 그림자
    css = re.sub(r"rgba\(\s*(?:0|20)\s*,\s*(?:0|20)\s*,\s*(?:0|19)\s*,\s*([.\d]+)\)",
                 lambda m: f"rgba(70, 55, 35, {float(m.group(1)) * 0.35:.3f})", css)
    css = css.replace("color-scheme: dark", "color-scheme: light")
    # 어두운 톤에서 "가장 밝은 글씨"로 흰색(--color-on-accent)을 쓴 곳: 빨간 바탕이 아니면 밝은 톤에선 짙은 글씨로
    for sel in (".scroll-cue:hover", '.page-dots a[aria-current="true"]', ".howto strong", ".seo-list a:hover"):
        css = re.sub(r"(" + re.escape(sel) + r"\s*\{[^}]*?)var\(--color-on-accent\)", r"\1var(--color-text-primary)", css)
    head = "/* 자동 생성 파일: 직접 고치지 말고 style.css·pages.css를 고친 뒤 tools/build_light_css.py 실행 */\n"
    return head + css


for name in ("style.css", "pages.css"):
    src = (CSS / name).read_text(encoding="utf-8")
    (CSS / f"light-{name}").write_text(lighten(src), encoding="utf-8")
    print("만듦:", f"css/light-{name}")
