"""相互確認用（main_review.tex）の、第3章以降の「見出しだけ」のファイル overleaf/texparts/review_skeleton.tex を作る。
第3〜7章の \\chapter・\\section・\\subsection を本文と同じ順に写す（本文・図表・ラベルは写さない）。
章の見出しを変えたら、python3 make_review_skeleton.py を実行し直して、Overleaf に review_skeleton.tex を上げ直す。"""
import re
from pathlib import Path
D = Path(__file__).parent / "overleaf" / "texparts"
CH = ["chap3_survey", "chap4_system", "chap5_experiment", "chap6_discussion", "chap7_conclusion"]
out = ["% 自動で作るファイル（make_review_skeleton.py）。直接は直さない。第3章以降は見出しだけを出す（本文は相互確認では見せない）"]
for c in CH:
    for line in (D / f"{c}.tex").read_text(encoding="utf-8").splitlines():
        m = re.match(r"\\(chapter|section|subsection)\{(.*)\}", line.strip())
        if m:
            title = re.sub(r"\\label\{[^}]*\}", "", m.group(2))
            # 見出しの下に空の段落（\\mbox{}）を置く。本文のない見出しが続くと改ページが乱れて白いページができるため
            if m.group(1) == "chapter":
                out += ["", f"\\chapter{{{title}}}", "\\mbox{}"]
            else:
                out += [f"\\{m.group(1)}{{{title}}}", "\\mbox{}"]
(D / "review_skeleton.tex").write_text("\n".join(out) + "\n", encoding="utf-8")
print("書き出した：", D / "review_skeleton.tex", sum(1 for l in out if l.startswith("\\")), "見出し")
