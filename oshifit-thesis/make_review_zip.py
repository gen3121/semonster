"""相互確認用の LaTeX 一式（Overleaf の新しいプロジェクト用 zip）を作る。
本体の overleaf/ から、表紙・概要・目次・第1・2章・第3章以降の見出しだけ・参考文献（第1・2章で引用したものだけ）を集める。
使い方：python3 make_review_zip.py 日付（例 20261130）"""
import re, sys, zipfile, subprocess
from pathlib import Path
H = Path(__file__).parent; O = H / "overleaf"
day = sys.argv[1] if len(sys.argv) > 1 else "latest"
subprocess.run([sys.executable, str(H / "make_review_skeleton.py")], check=True)
T = O / "texparts"
src = (T / "chap1_intro.tex").read_text() + (T / "chap2_related.tex").read_text()
keys = {k.strip() for m in re.findall(r"\\cite\{([^}]*)\}", src) for k in m.split(",")}
ents = re.split(r"(?m)^(?=@)", (O / "references.bib").read_text())
keep = [e for e in ents if (m := re.match(r"@\w+\{([^,]+),", e)) and m.group(1).strip() in keys]
got = {re.match(r"@\w+\{([^,]+),", e).group(1).strip() for e in keep}
assert got == keys, f"bib にない引用：{sorted(keys - got)}"
main = (O / "main_review.tex").read_text().replace("(本文のファイルは main.tex と同じ)", "(Overleaf の新しいプロジェクト用．本文は修士論文のプロジェクトと同じ)", 1)
figs = sorted(set(re.findall(r"figs/[\w.]+\.(?:png|jpg)", src)))
out = H / f"OshiFit_修士論文_相互確認用_第1章第2章_LaTeX_{day}.zip"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("main.tex", main)
    for f in ["preamble.tex", "masterthesis.sty", "latexmkrc"] + [f"texparts/{x}.tex" for x in ["abstract_review_ja", "abstract_review_en", "chap1_intro", "chap2_related", "review_skeleton", "achievement_review"]] + figs:
        z.write(O / f, f)
    z.writestr("references.bib", "% 相互確認用：第1・2章で引用している文献だけ\n" + "".join(keep))
print(out.name, "引用", len(keys), "件・図", figs)
