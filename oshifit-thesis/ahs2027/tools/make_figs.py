# AHs 2027 の図を、figs.js・teaser.js で撮った画像から組み立てる（2026-12-24）
#   図1 figures/fig2_twofutures.png：提案カード＋2つのアバター｜見込み（レーダー）｜見込み（棒）
#   図2 figures/fig4_screens.png：(a) 質問 (b) 分析 (c) ホーム
# 使い方：node figs.js && node teaser.js && python3 make_figs.py（字体は BIZ UDPゴシック）
import os
from PIL import Image, ImageDraw, ImageFont
H0 = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H0, 'figs'); OUT = os.path.join(H0, '..', 'figures')
FONT = ImageFont.truetype(os.path.expanduser('~/.fonts/BIZUDPGothic-Regular.ttf'), 44)

pl = Image.open(f'{F}/t_plan.png').convert('RGB'); av = Image.open(f'{F}/t_av.png').convert('RGB'); pr = Image.open(f'{F}/t_pred.png').convert('RGB')
W, G, M = pl.width, 45, 24
radar = pr.crop((M, M, W - M, 1160)); bars = pr.crop((M, 1225, W - M, 2110))
H = max(pl.height + G + av.height, radar.height + 2 * M)
o = Image.new('RGB', (3 * W + 2 * G, H), (255, 255, 255)); d = ImageDraw.Draw(o)
o.paste(pl, (0, 0)); o.paste(av, (0, pl.height + G))
x0 = W + G; d.rounded_rectangle((x0, 0, o.width - 1, H - 1), radius=36, fill=(255, 255, 255), outline=(226, 229, 238), width=4)
o.paste(radar, (x0 + M, M + (H - 2 * M - radar.height) // 2)); o.paste(bars, (x0 + W + G // 2 + M // 2, (H - bars.height) // 2))
o.save(f'{OUT}/fig2_twofutures.png')

names = [('a_q', '(a) Questionnaire'), ('analysis', '(b) Analysis'), ('home', '(c) Home')]
W, H, G = 780, 1080, 36
o = Image.new('RGB', (3 * W + 4 * G, H + 2 * G + 80), 'white'); d = ImageDraw.Draw(o)
for k, (f, lab) in enumerate(names):
    x = G + k * (W + G); o.paste(Image.open(f'{F}/{f}.png').convert('RGB').crop((0, 0, W, H)), (x, G))
    d.rectangle((x - 2, G - 2, x + W + 1, G + H + 1), outline=(200, 204, 214), width=3)
    tw = d.textlength(lab, font=FONT); d.text((x + (W - tw) / 2, G + H + 20), lab, fill=(30, 30, 30), font=FONT)
o.save(f'{OUT}/fig4_screens.png')
print('ok')
