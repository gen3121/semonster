"""進捗報告 2026/12/11 — 研究の背景・目的・実験内容・今後の予定.

画面の図は src/shots/ の実際のアプリ・開発者ページを撮ったもの（2611_*・2612_*）。
背景の数値は修士論文 第1章（docs/OshiFit_第1章はじめに_まとめ_20261129.md）に合わせる。
"""
import os
from PIL import Image
from oshideck import Deck, L, R

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, "shots")
OUT = os.path.join(HERE, "..", "slides", "10_進捗報告_20261211_研究の背景・目的・実験内容と今後の予定.pptx")
d = Deck("2026/12/11", title="進捗報告 2026/12/11")
W = R - L


def shot(s, name, x, y, w=None, h=None, pad=0.06):
    """実際の画面の画像を、枠と影つきで置く。w か h の片方を渡すと、もう片方は縦横比から決める。"""
    p = os.path.join(SHOTS, name + ".png")
    iw, ih = Image.open(p).size
    if w is None:
        w = h * iw / ih
    if h is None:
        h = w * ih / iw
    d.box(s, x - pad, y - pad, w + 2 * pad, h + 2 * pad, fill="white", line="line", radius=0.1, shadow=True)
    s.shapes.add_picture(p, *[int(v * 914400) for v in (x, y, w, h)])
    return w, h


def phone(s, name, x, y, h):
    """スマートフォンの画面（縦長）を紺の枠で置く。"""
    p = os.path.join(SHOTS, name + ".png")
    iw, ih = Image.open(p).size
    w = h * iw / ih
    d.box(s, x - 0.05, y - 0.05, w + 0.1, h + 0.1, fill="navy", radius=0.12)
    s.shapes.add_picture(p, *[int(v * 914400) for v in (x, y, w, h)])
    return w


def caption(s, x, y, w, t):
    d.text(s, x, y, w, 0.3, t, size=10.5, color="muted", align="c", margin=(0, 0, 0, 0))


# 1 ---------------------------------------------------------------- title
s = d.title_slide("メディアインタラクション研究室　進捗報告", "推し活の持続を支える\nOshiFit の構築と検証", "今井元",
                  "大阪工業大学\nメディアインタラクション研究室",
                  subtitle=["研究の背景・目的・実験内容", dict(t="本実験の準備ができた（参加は LINE から）", size=18, bold=False),
                            dict(t="今後の予定", size=14, bold=False)],
                  art="ghost_d7", title_size=30)
d.notes(s, "OshiFit の研究について、背景、目的、実験の内容、今後の予定の順に報告します。")

# 2 ---------------------------------------------------------------- background 1
s = d.slide("背景①　ストレスを和らげる手段としての推し活")
d.bar(s, L, 1.5, 4.4, 4.0, ["平成14年", "平成29年"], [("患者数（万人）", [258, 419])], ["navy"], fmt="0", vmin=0,
      vmax=500, major=100, point_colors=["8FA3B8", "pink"], title="精神疾患の患者数（万人）", gap=70, legend=False)
caption(s, L, 5.55, 4.4, "出典：厚生労働省")
stats = [("6割以上", "Z世代で推しをもった経験がある人"), ("約半数", "推し活の経験者で、生活費への影響を感じる人"),
         ("+23.7%", "アイドル市場の前年度比")]
for i, (v, lab) in enumerate(stats):
    y = 1.5 + i * 1.38
    d.box(s, 5.2, y, R - 5.2, 1.22, fill="white", line="line", radius=0.12, shadow=True)
    d.text(s, 5.3, y, 1.75, 1.22, v, size=24, bold=True, color="pink", align="c", anchor="m", margin=(0, 0, 0, 0))
    d.text(s, 7.1, y, R - 7.25, 1.22, lab, size=12.5, color="text", anchor="m", margin=(0, 0, 0, 0))
d.box(s, L, 5.95, W, 0.8, fill="sky", radius=0.1,
      text="メンタル不調が増える中、日常でストレスを和らげる手段の一つとして「推し活」が広がっている",
      size=13, bold=True, color="navy", align="l", margin=(0.2, 0.03, 0.15, 0.03))
d.notes(s, "精神疾患の患者数は、平成14年の約258万人から平成29年には約419万人に増えており、日常でストレスを和らげる手段が大切になっています。"
           "その一つが趣味で、中でも推し活が広がっています。Z世代の6割以上が推しをもった経験があり、アイドル市場も伸びています。"
           "一方で、推し活の経験者の約半数が生活費への影響を感じています。")

# 3 ---------------------------------------------------------------- background 2
s = d.slide("背景②　推し活には便益と負担（推し疲れ）がある")
cols = [("heart", "B", "BL", "便益", ["活力・生きがいになる", "つらいときの支えになる", "仲間ができる"]),
        ("warn", "red", "pinkL", "負担（推し疲れ）", ["睡眠不足（夜ふかし）", "出費がかさむ", "「行かなきゃ」という義務感", "SNS でのほかのファンとの比較"])]
cw = (W - 0.3) / 2
for i, (ic, col, bg, head, body) in enumerate(cols):
    x = L + i * (cw + 0.3)
    d.box(s, x, 1.5, cw, 2.75, fill=bg, radius=0.12)
    d.icon(s, ic, x + 0.25, 1.7, 0.62, bg=col)
    d.text(s, x + 1.05, 1.7, cw - 1.2, 0.62, head, size=17, bold=True, color=col, anchor="m", margin=(0, 0, 0, 0))
    d.text(s, x + 0.3, 2.5, cw - 0.5, 1.7, [dict(t=t, bullet=True, bcolor=col) for t in body], size=13.5,
           margin=(0, 0, 0, 0), after=4)
d.box(s, L, 4.5, W, 2.25, fill="white", line="line", radius=0.12, shadow=True)
d.icon(s, "scale", L + 0.25, 4.75, 0.7, bg="navy")
d.text(s, L + 1.2, 4.6, W - 1.4, 2.05, [
    dict(t="便益と負担は、同じ行動から生まれる", size=16, bold=True, color="navy", after=4),
    dict(t="例：ライブに行く → 元気が出る／出費と移動の疲れ", size=12.5, color="text", after=6),
    dict(t="一律に「減らそう」と言うと、楽しさまで奪ってしまう", bullet=True, bcolor="pink", size=12.5),
    dict(t="本人が選べる形で「何をどう変えるか」を示す支援が必要", bullet=True, bcolor="B", size=12.5, bold=True),
], margin=(0, 0, 0, 0), anchor="m")
d.notes(s, "推し活には、活力や支え、仲間といった便益がある一方で、睡眠不足や出費、義務感、SNS での比較といった負担、いわゆる推し疲れがあります。"
           "大切なのは、便益と負担が同じ行動から生まれることです。そのため一律に減らすよう助言すると楽しさまで奪ってしまいます。"
           "本人が選べる形で、何をどう変えるかを示す支援が必要だと考えました。")

# 4 ---------------------------------------------------------------- related work
s = d.slide("背景③　先行研究の課題")
gaps = [("1", "便益と負担を同時に扱う定量研究が少ない", "多くは便益か負担のどちらか一方だけを調べている"),
        ("2", "個人差の扱いが記述にとどまる", "性格などで、どう支援を変えればよいかまでは示されていない"),
        ("3", "個人を支援する仕組みがない", "記録を見せるだけでは、行動は変わりにくい（Li et al., 2010；Choe et al., 2014）")]
for i, (n, h, b) in enumerate(gaps):
    y = 1.5 + i * 1.3
    d.box(s, L, y, W, 1.12, fill="white", line="line", radius=0.12, shadow=True)
    d.circle(s, L + 0.25, y + 0.21, 0.7, "navy", text=n, size=22, bold=True, color="white", align="c", margin=(0, 0, 0, 0))
    d.text(s, L + 1.2, y + 0.06, W - 1.4, 1.0, [dict(t=h, size=15, bold=True, color="navy", after=3),
                                               dict(t=b, size=12, color="muted")], margin=(0, 0, 0, 0), anchor="m")
d.box(s, L, 5.5, W, 1.25, fill="sky", radius=0.1)
d.icon(s, "bulb", L + 0.25, 5.78, 0.7, bg="blue")
d.text(s, L + 1.2, 5.55, W - 1.4, 1.15, [
    dict(t="手がかり", size=12, bold=True, color="blue", after=2),
    dict(t="将来の自分をアバターで見せると行動が変わる（Hershfield et al., 2011）", size=12.5, after=2),
    dict(t="予測は、不確かさ（幅）とともに見せると正しく受け取られる（Kay et al., 2016）", size=12.5),
], margin=(0, 0, 0, 0), anchor="m")
d.notes(s, "先行研究には3つの課題があります。便益と負担を同時に扱った定量研究が少ないこと、個人差の扱いが記述にとどまること、"
           "そして個人を支援する仕組みがないことです。手がかりとして、将来の自分をアバターで見せる研究と、予測を幅とともに見せる研究を使いました。")

# 5 ---------------------------------------------------------------- purpose
s = d.slide("研究の目的とリサーチクエスチョン")
d.box(s, L, 1.5, W, 1.5, fill="navy", radius=0.12)
d.text(s, L + 0.3, 1.55, W - 0.6, 1.4, [
    dict(t="目的", size=12.5, bold=True, color="sky2", after=3),
    dict(t="本人が選べる推し活の整え方と、「今のまま」と「整えた」場合の28日後の見込みを、アバターで見せる OshiFit を作り、有用性を確かめる",
         size=15, bold=True, color="white"),
], margin=(0, 0, 0, 0), anchor="m")
rqs = [("RQ1", "blue", "性格と推し活の行動は、幸福度・推し疲れとどう関係し、どの程度予測できるか", "予備調査（215名）"),
       ("RQ2", "pink", "約28日間使うと、幸福度と推し疲れはどう変わるか", "本実験（群A・B・C）"),
       ("RQ3", "B", "推し疲れの原因に気づき、行動を変えた人は、システムを役に立つと評価するか", "本実験（最後の調査）")]
for i, (rq, col, q, src) in enumerate(rqs):
    y = 3.25 + i * 1.18
    d.box(s, L, y, W, 1.0, fill="white", line="line", radius=0.12, shadow=True)
    d.pill(s, L + 0.2, y + 0.3, 0.9, 0.4, rq, fill=col, size=14)
    d.text(s, L + 1.3, y, 5.6, 1.0, q, size=13.5, bold=True, color="navy", anchor="m", margin=(0, 0, 0, 0))
    d.text(s, L + 7.0, y, W - 7.1, 1.0, src, size=11.5, color="muted", anchor="m", margin=(0, 0, 0, 0))
d.notes(s, "目的は、本人が選べる推し活の整え方と、今のままの場合と整えた場合の28日後の見込みをアバターで見せる OshiFit を作り、"
           "有用性を確かめることです。リサーチクエスチョンは3つで、RQ1は予備調査、RQ2とRQ3は本実験で確かめます。")

# 6 ---------------------------------------------------------------- system
s = d.slide("システム：OshiFit の画面の流れ")
screens = [("2611_avatar", "① アバターを作る", "写真は使わず部品で"), ("2611_analysis", "② 分析", "5つの要素と幸福度・ストレス"),
           ("2612_future", "③ 2つの未来", "AI が推しに合わせた提案"), ("2611_home", "④ 約28日間の記録", "毎日と4日ごとの振り返り")]
ph = 3.75
for i, (n, t, sub) in enumerate(screens):
    x = L + 0.12 + i * 2.3
    w = phone(s, n, x, 1.5, ph)
    d.text(s, x - 0.2, 5.35, w + 0.4, 0.3, t, size=12.5, bold=True, color="navy", align="c", margin=(0, 0, 0, 0))
    d.text(s, x - 0.3, 5.65, w + 0.6, 0.3, sub, size=10.5, color="muted", align="c", margin=(0, 0, 0, 0))
d.box(s, L, 6.05, W, 0.7, fill="panel", radius=0.1,
      text="設計の決まり：「今のまま」を常に選べる／利点と負担を一緒に見せる／見込みは幅とともに示す",
      size=11.5, bold=True, color="navy", align="l", margin=(0.2, 0.03, 0.15, 0.03))
d.notes(s, "OshiFit はスマートフォンで動くウェブアプリです。アバターを作り、推し活の状態を5つの要素と幸福度・ストレスで見せたあと、"
           "今のままのプランAと、提案を取り入れたプランBの28日後を並べて見せます。提案の文は AI がその人の推しに合わせて書きます。"
           "選んだあとは約28日間、毎日のアンケートと4日ごとの振り返りで記録します。")

# 7 ---------------------------------------------------------------- experiment: flow & groups
s = d.slide("実験内容①　参加の流れと3つの群")
flow = [("comments", "pink", "LINE で\n友だち追加"), ("book", "blue", "画面で説明を\n読んで同意"), ("list", "blue", "質問に答える\n（約12分）"),
        ("user", "blue", "アバター→\n分析")]
fw = 1.55
for i, (ic, col, t) in enumerate(flow):
    y = 1.5 + i * 1.32
    d.box(s, L, y, fw + 0.55, 1.1, fill="white", line="line", radius=0.12, shadow=True)
    d.icon(s, ic, L + 0.15, y + 0.27, 0.55, bg=col)
    d.text(s, L + 0.8, y, fw - 0.15, 1.1, t, size=11.5, bold=True, color="navy", anchor="m", margin=(0, 0, 0, 0), after=0)
    if i < 3:
        d.arrow(s, L + 0.97, y + 1.12, 0.22, 0.18, fill="gray", direction="d")
gx = L + fw + 0.95
d.arrow(s, gx - 0.35, 3.3, 0.25, 0.4, fill="gray")
groups = [("群A", "8FA3B8", "すでに良好", "提案はなし。記録だけ続ける"),
          ("群B", "blue", "プランB を選んだ人", "提案を取り入れて推し活を整える"),
          ("群C", "B", "プランA を選んだ人", "今のままの推し活を続ける")]
gw = R - gx - 2.35
for i, (g, col, h, b) in enumerate(groups):
    y = 1.5 + i * 1.18
    d.box(s, gx, y, gw, 1.02, fill="white", line="line", radius=0.12, shadow=True)
    d.circle(s, gx + 0.15, y + 0.16, 0.7, col, text=g, size=13, bold=True, color="white", align="c", margin=(0, 0, 0, 0))
    d.text(s, gx + 1.0, y + 0.05, gw - 1.1, 0.95, [dict(t=h, size=13, bold=True, color="navy", after=2),
                                                   dict(t=b, size=11, color="muted")], margin=(0, 0, 0, 0), anchor="m")
shot(s, "2612_choice", R - 2.15, 1.55, w=2.1)
caption(s, R - 2.2, 1.55 + 2.1 * 566 / 780 + 0.12, 2.2, "選ぶボタン（同じ見た目）")
d.box(s, gx, 5.15, R - gx, 1.6, fill="sky", radius=0.1)
d.text(s, gx + 0.2, 5.2, R - gx - 0.4, 1.5, [
    dict(t="群は本人が選ぶ（くじで割り付けない）", size=13, bold=True, color="navy", after=3),
    dict(t="プランA・B のボタンは同じ見た目。並び順は人ごとにくじで決める", bullet=True),
    dict(t="選んだ群は途中で変えられない", bullet=True),
], size=11.5, margin=(0, 0, 0, 0), anchor="m")
d.notes(s, "参加者は LINE で友だち追加し、アプリで説明を読んで同意してから、約12分の質問に答えます。"
           "すでに良好な人は群Aとして提案はなく、記録だけを続けます。それ以外の人は2つの未来を見て、プランBを選べば群B、プランAを選べば群Cになります。"
           "群は本人が選ぶので、選び方が偏らないよう、2つのボタンを同じ見た目にし、並び順をくじで決めています。")

# 8 ---------------------------------------------------------------- experiment: schedule & measures
s = d.slide("実験内容②　約28日間の記録と測るもの")
x0, x1, yb = L + 0.3, R - 0.3, 2.35
d.line(s, x0, yb, x1, yb, color="navy", width=2.5)
dx = (x1 - x0) / 28
marks = [(0, "開始", "質問・アバター・群", "navy")] + [(4 * k, f"{k}回目", "WHO-5 も" if k == 3 else "", "blue") for k in range(1, 7)] + \
        [(28, "最後の調査", "28日目から", "pink")]
for day, lab, sub, col in marks:
    x = x0 + day * dx
    d.circle(s, x - 0.13, yb - 0.13, 0.26, col)
    d.text(s, x - 0.6, 1.5, 1.2, 0.3, f"{day}日目", size=10.5, color="muted", align="c", margin=(0, 0, 0, 0))
    d.text(s, x - 0.62, yb + 0.22, 1.24, 0.3, lab, size=11.5, bold=True, color=col, align="c", margin=(0, 0, 0, 0))
    if sub:
        d.text(s, x - 0.7, yb + 0.5, 1.4, 0.3, sub, size=10, color="muted", align="c", margin=(0, 0, 0, 0))
d.pill(s, x0 + 4 * dx - 0.45, 1.82, 3 * 4 * dx + 0.9, 0.3, "振り返り：4日ごとに全6回（約1分）", fill="sky2", color="navy", size=11)
d.box(s, L, 3.25, W, 0.5, fill="BL", radius=0.1,
      text="毎日：今日のアンケート（約1分）— 気分・推し活に使ったお金と時間・負担・提案を行ったか", size=12, bold=True,
      color="B", align="l", margin=(0.2, 0.03, 0.15, 0.03))
d.table(s, L, 4.0, W, [
    ["測るもの", "尺度", "いつ"],
    ["幸福度", "WHO-5（6段階・5項目）", "開始・3回目の振り返り・最後"],
    ["ストレス", "PSS-J（14項目）", "開始・最後"],
    ["推し疲れ", "推し活の負担の質問（8項目）", "開始・振り返りごと・最後"],
    ["性格", "TIPI-J（5件法）", "開始"],
], colw=[1.6, 3.6, 3.9], rowh=0.5, size=12, first_col_bold=True)
d.notes(s, "開始してから約28日間、毎日1分のアンケートに答えてもらい、4日ごとに6回振り返ります。3回目の振り返りでは WHO-5 も聞きます。"
           "28日目からは最後の調査を開き、開始時と比べます。幸福度は WHO-5、ストレスは PSS-J で測ります。")

# 9 ---------------------------------------------------------------- experiment: analysis
s = d.slide("実験内容③　分析の計画")
rows = [("主要", "pink", "群B の前後変化", "WHO-5・PSS-J を開始と最後で比べる。効果量と信頼区間で報告"),
        ("副次", "blue", "群B 対 群C", "開始時の値をそろえて比べる（共分散分析）"),
        ("そのほか", "navy", "毎日の記録・見込みの当たり方", "途中までの人の記録も混合モデルで使う。28日後の見込みを実際の値と比べる")]
for i, (tag, col, h, b) in enumerate(rows):
    y = 1.5 + i * 1.2
    d.box(s, L, y, W, 1.02, fill="white", line="line", radius=0.12, shadow=True)
    d.pill(s, L + 0.2, y + 0.33, 1.1, 0.36, tag, fill=col, size=12)
    d.text(s, L + 1.5, y + 0.05, W - 1.7, 0.95, [dict(t=h, size=14.5, bold=True, color="navy", after=2),
                                                dict(t=b, size=11.5, color="muted")], margin=(0, 0, 0, 0), anchor="m")
cw2 = (W - 0.3) / 2
d.card(s, L, 5.2, cw2, 1.55, "群B を主要にした理由", [
    dict(t="群C（今のまま）を選ぶ人は少ない見込み", bullet=True),
    dict(t="実現可能性の研究として位置づける", bullet=True),
], icon="question", color="A", bsize=11.5)
d.card(s, L + cw2 + 0.3, 5.2, cw2, 1.55, "データの扱い", [
    dict(t="プレ実験の人は本実験の分析から外す", bullet=True),
    dict(t="外さない場合も感度分析として出す", bullet=True),
], icon="db", color="navy", bsize=11.5)
d.notes(s, "主要な分析は、群Bの開始時と最後の WHO-5・PSS-J の変化です。群Cを選ぶ人は少ない見込みなので、群B対群Cの比較は副次的な分析にし、"
           "実現可能性の研究として効果量と信頼区間で報告します。プレ実験の参加者は本実験の分析から外します。")

# 10 --------------------------------------------------------------- schedule
s = d.slide("今後の予定")
items = [("12月中旬", "pink", "募集を始める", "LINE 公式アカウントを公開し、ポータルで募集。プレ実験で通しの確認"),
         ("12/15", "navy", "CHIIR 2027 の採否の通知", "Short Paper（投稿済み）"),
         ("〜1/20", "pink", "参加の受付", "最後に始めた人の最後の調査は2月中旬〜下旬"),
         ("1/29", "blue", "修士論文の提出", "結果と考察を書き足す（それまでに集まった分で分析）"),
         ("2/1", "gray", "同意の撤回の期限", ""),
         ("2/17", "blue", "口頭試問", "")]
for i, (dt, col, h, b) in enumerate(items):
    y = 1.5 + i * 0.86
    d.pill(s, L, y + 0.2, 1.35, 0.38, dt, fill=col, size=12)
    d.text(s, L + 1.55, y, 3.3, 0.78, h, size=14, bold=True, color="navy", anchor="m", margin=(0, 0, 0, 0))
    d.text(s, L + 4.9, y, W - 4.9, 0.78, b, size=11.5, color="muted", anchor="m", margin=(0, 0, 0, 0))
    if i < len(items) - 1:
        d.line(s, L + 0.1, y + 0.82, R, y + 0.82, color="line", width=1)
d.notes(s, "今後は、12月中旬に LINE 公式アカウントを公開して募集を始めます。参加の受付は1月20日までです。"
           "修士論文は1月29日に提出し、それまでに集まった分で分析します。口頭試問は2月17日です。")

d.save(OUT)
print("saved", OUT)
