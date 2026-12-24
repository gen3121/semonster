"""今ある Overleaf のプロジェクトに上書きするための一式を作る（新しいプロジェクトを作ると共有が切れるため）。
Overleaf のプロジェクトはファイルを一番上の階層に置いているので、overleaf/ の texparts/・figs/ の中身も一番上に並べ、
\\input{texparts/…}・\\includegraphics{figs/…} の参照を直す。リポジトリの overleaf/ は変えない。
使い方：python3 make_overleaf_flat.py 日付（例 20261224）
→ OshiFit_Overleaf上書き用_日付/（このフォルダの中のファイルを全部選んで Overleaf にアップロードし、「上書き」を選ぶ）と、同じ中身の zip"""
import re, sys, shutil, zipfile
from pathlib import Path
H = Path(__file__).parent; O = H / "overleaf"
day = sys.argv[1] if len(sys.argv) > 1 else "latest"
out = H / f"OshiFit_Overleaf上書き用_{day}"
shutil.rmtree(out, ignore_errors=True); out.mkdir()
files = [p for p in O.iterdir() if p.is_file() and p.name != ".gitignore"] + sorted((O / "texparts").glob("*.tex")) + sorted((O / "figs").glob("*"))
names = [p.name for p in files]
assert len(names) == len(set(names)), "同じ名前のファイルがある"
for p in files:
    if p.suffix in (".tex", ".sty"):
        s = p.read_text(encoding="utf-8")
        s = re.sub(r"\\input\{texparts/", r"\\input{", s)
        s = re.sub(r"\{figs/", "{", s)
        (out / p.name).write_text(s, encoding="utf-8")
    else:
        shutil.copy2(p, out / p.name)
z = H / f"{out.name}.zip"
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
    for p in sorted(out.iterdir()): f.write(p, p.name)
print(out.name, len(files), "ファイル")
