"""図の PNG(figures_src/png/)から、論文で使う JPEG(overleaf/figs/)を作る。
Overleaf の無料版はコンパイルの時間が短く、大きな PNG だと PDF を作る段階(dvipdfmx)で時間切れになるため、
本文の幅(約150mm)で約300dpiになる幅1800pxに縮め、JPEG(品質92・色の間引きなし)にする。JPEG は dvipdfmx がそのまま埋め込むので速い。
使い方：python3 make_jpg.py（図を描き直したら、render.js で png/ に書き出してから実行する）"""
from pathlib import Path
from PIL import Image
H = Path(__file__).parent; SRC = H / "png"; OUT = H.parent / "overleaf" / "figs"
USED = ["fig1_flow", "fig1_overview", "fig2_twofutures", "fig3_paths_ppt", "fig4_screens"]
OUT.mkdir(exist_ok=True)
for f in USED:
    im = Image.open(SRC / f"{f}.png").convert("RGB"); w, h = im.size; W = min(w, 1800)
    im = im.resize((W, round(h * W / w)), Image.LANCZOS)
    im.save(OUT / f"{f}.jpg", quality=92, subsampling=0, dpi=(300, 300))
    print(f, (w, h), "->", im.size)
