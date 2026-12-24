#!/bin/bash
# BIZ UDPゴシック（SIL Open Font License）をこの環境に入れる。
# スライドの字体は BIZ UDPゴシック に固定しているため、PDF 書き出しや画像確認の前に実行する。
# PowerPoint で開くだけなら、Windows / Microsoft 365 に入っているのでこの手順は不要。
set -e
cd "$(dirname "$0")"
python3 -m venv .venv >/dev/null 2>&1
.venv/bin/pip install -q fonttools brotli
[ -d node_modules/@fontsource/biz-udpgothic ] || npm install --silent --no-save --prefix . @fontsource/biz-udpgothic
mkdir -p out ~/.fonts
for w in "400 Regular" "700 Bold"; do
  set -- $w
  .venv/bin/python -I merge_font.py node_modules/@fontsource/biz-udpgothic/files "$1" "out/BIZUDPGothic-$2.ttf"
done
cp out/*.ttf ~/.fonts/
# 組み立てた字体には英語の名前（BIZ UDPGothic）しか入らない。スライドは日本語の名前「BIZ UDPゴシック」で
# 指定しているので、その名前でも見つかるように別名を登録する（これがないと PDF 書き出しで別の字体に置き換わる）。
mkdir -p ~/.config/fontconfig/conf.d
cat > ~/.config/fontconfig/conf.d/60-biz-udpgothic-ja.conf <<'XML'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <alias binding="same"><family>BIZ UDPゴシック</family><prefer><family>BIZ UDPGothic</family></prefer></alias>
</fontconfig>
XML
fc-cache -f
fc-list | grep -i "BIZ UDP"
fc-match "BIZ UDPゴシック"
