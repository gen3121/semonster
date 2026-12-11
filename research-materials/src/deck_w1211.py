"""進捗報告 2026/12/11 — 今週の進捗（LINE からの参加・AI の提案文 v6・分析計画の見直し）.

画面の図は src/shots/2612_*.png（実際のアプリ・開発者ページを撮ったもの）。
"""
import os
from PIL import Image
from oshideck import Deck, L, R

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, "shots")
OUT = os.path.join(HERE, "..", "slides", "10_進捗報告_20261211_LINEからの参加とAIの提案文v6.pptx")
d = Deck("2026/12/11", title="進捗報告 2026/12/11")


def shot(s, name, x, y, w=None, h=None, pad=0.06, frame=True):
    """実際の画面の画像を、枠と影つきで置く。w か h の片方を渡すと、もう片方は縦横比から決める。"""
    p = os.path.join(SHOTS, name + ".png")
    iw, ih = Image.open(p).size
    if w is None:
        w = h * iw / ih
    if h is None:
        h = w * ih / iw
    if frame:
        d.box(s, x - pad, y - pad, w + 2 * pad, h + 2 * pad, fill="white", line="line", radius=0.1, shadow=True)
    s.shapes.add_picture(p, *[int(v * 914400) for v in (x, y, w, h)])
    return w, h


def caption(s, x, y, w, t):
    d.text(s, x, y, w, 0.3, t, size=10.5, color="muted", align="c", margin=(0, 0, 0, 0))


# 1 ---------------------------------------------------------------- title
s = d.title_slide("メディアインタラクション研究室　進捗報告", "進捗報告 2026/12/11", "今井元",
                  "大阪工業大学\nメディアインタラクション研究室",
                  subtitle=["参加の入口を LINE にまとめた",
                            dict(t="AI の提案文 v6・プランの選び方の見直し", size=18, bold=False),
                            dict(t="主要な分析を群B の前後変化に", size=14, bold=False)],
                  art="ghost_d7")
d.notes(s, "今週の進捗を報告します。募集の入口を LINE にまとめたこと、アプリの提案文とプランの選び方の見直し、"
           "不具合の修正、分析計画の見直しの4つです。")

# 2 ---------------------------------------------------------------- summary
s = d.slide("今週やったこと")
items = [("send", "pink", "募集", "参加の入口を LINE にまとめた",
          ["LINE 公式アカウントを完成（アイコン・メニュー・配信）", "LINE → アプリの画面で同意して登録", "参加コードは残す（大井先生と確認）"]),
         ("sparkles", "blue", "アプリ", "提案文を AI の文 v6 に",
          ["アプリは「良くする軸」3つだけ決める", "中身は AI が一から考える", "プランA・B の選び方を中立に"]),
         ("gear", "A", "不具合", "Android で数字が打てない",
          ["キーボードの出入りで画面を描き直していた", "直して、毎日のアンケートでも試験した"]),
         ("chart", "B", "分析", "主要な分析を見直した",
          ["主要：群B の前後変化（WHO-5・PSS-J）", "副次：群B 対 群C の ANCOVA"])]
cw, ch = (R - L - 0.3) / 2, 2.45
for i, (ic, col, tag, head, body) in enumerate(items):
    x, y = L + (i % 2) * (cw + 0.3), 1.55 + (i // 2) * (ch + 0.3)
    d.box(s, x, y, cw, ch, fill="white", line="line", radius=0.12, shadow=True)
    d.icon(s, ic, x + 0.2, y + 0.2, 0.62, bg=col)
    d.pill(s, x + 0.98, y + 0.22, 0.85, 0.28, tag, fill=col, size=10.5)
    d.text(s, x + 0.98, y + 0.52, cw - 1.1, 0.4, head, size=15, bold=True, color="navy", margin=(0, 0, 0, 0))
    d.text(s, x + 0.25, y + 1.05, cw - 0.4, ch - 1.15, [dict(t=t, bullet=True, bcolor=col) for t in body],
           size=12.5, margin=(0, 0, 0, 0), after=4)
d.notes(s, "今週やったことは4つです。募集では、参加の入口を LINE にまとめました。アプリでは、提案文を AI の文 v6 にし、"
           "プランの選び方を中立にしました。Android で数字が打てない不具合を直し、分析計画も見直しました。")

# 3 ---------------------------------------------------------------- LINE account
s = d.slide("募集①　LINE 公式アカウントを作った")
rw, rh = shot(s, "2612_line_richmenu", L + 0.06, 1.62, w=5.5)
caption(s, L, 1.62 + rh + 0.12, 5.62, "リッチメニュー（トーク画面の下に出る6つのボタン）")
x0 = L + 5.62 + 0.35
shot(s, "2612_line_icon", x0 + 0.06, 1.62, w=1.45)
d.text(s, x0 + 1.75, 1.62, R - x0 - 1.75, 1.45, [dict(t="アイコン", size=13, bold=True, color="navy", after=2),
       dict(t="赤いうちわに水色の「推」。ハートときらきらで推し活らしさを出した", size=11.5, color="text")],
       margin=(0, 0, 0, 0), anchor="m")
d.card(s, x0, 3.35, R - x0, 3.4, "用意したもの", [
    dict(t="設定・あいさつ文・メニュー・アイコン・ステップ配信まで、すぐ公開できる形にした", bullet=True),
    dict(t="お知らせは LINE から届くが、[[LINE と研究の回答は結びつけない]]", bullet=True, bcolor="pink"),
], icon="comments", color="pink", bsize=12)
d.box(s, L, 1.62 + rh + 0.55, 5.62, 6.75 - (1.62 + rh + 0.55), fill="pinkL", radius=0.1,
      text="友だち追加のあいさつで、アプリの URL と参加コードを送る", size=12.5, bold=True, color="pink",
      align="l", margin=(0.2, 0.05, 0.15, 0.05))
d.notes(s, "LINE 公式アカウント「OshiFit（推し活の研究）」を作りました。設定、あいさつ文、リッチメニュー、アイコン、"
           "ステップ配信まで用意してあり、すぐ公開できます。LINE ではお知らせを送るだけで、研究の回答とは結びつけません。")

# 4 ---------------------------------------------------------------- flow
s = d.slide("募集②　参加の流れを LINE からに変えた")
steps = [("globe", "ポータルで\n募集を見る"), ("comments", "LINE で\n友だち追加"), ("send", "あいさつで\nURL と参加コード"),
         ("book", "アプリで説明を\n読んで同意"), ("check", "参加コードを\n入れて登録")]
sw = (R - L - 0.2 * 4) / 5
for i, (ic, t) in enumerate(steps):
    x = L + i * (sw + 0.2)
    col = "pink" if i in (1, 2) else "blue"
    d.box(s, x, 1.55, sw, 1.35, fill="white", line="line", radius=0.12, shadow=True)
    d.icon(s, ic, x + (sw - 0.55) / 2, 1.65, 0.55, bg=col)
    d.text(s, x, 2.25, sw, 0.6, t, size=11.5, bold=True, color="navy", align="c", margin=(0, 0, 0, 0), after=0)
    if i < 4:
        d.arrow(s, x + sw + 0.03, 2.1, 0.14, 0.24, fill="gray")
shot(s, "2612_signup", L + 0.06, 3.2, h=3.3)
caption(s, L, 6.6, 3.2, "登録の画面（参加コードと同意）")
d.box(s, 4.25, 3.15, R - 4.25, 1.55, fill="panel", radius=0.1)
d.text(s, 4.4, 3.2, R - 4.55, 1.45, [
    dict(t="これまで", size=12, bold=True, color="muted", after=2),
    dict(t="予約フォーム → 対面で説明 → 紙の同意書", size=13.5, color="text", after=8),
    dict(t="これから", size=12, bold=True, color="pink", after=2),
    dict(t="LINE → アプリの画面で同意して登録", size=13.5, bold=True, color="navy"),
], margin=(0, 0, 0, 0), anchor="m")
d.card(s, 4.25, 4.9, R - 4.25, 1.9, "決めたこと（12/3 大井先生と確認）", [
    dict(t="参加は [[LINE からだけ]]（LINE を使わない人の案内は外した）", bullet=True),
    dict(t="参加コードは一度なくしたが、残すことにした", bullet=True),
    dict(t="先生への報告文・ポータルの掲載文も新しい流れに合わせた", bullet=True),
], icon="handshake", color="navy", bsize=12)
d.notes(s, "参加の流れを変えました。これまでは予約フォームから対面で説明し、紙の同意書をもらう形でした。"
           "これからは、ポータルで募集を見て LINE で友だち追加すると、あいさつでアプリの URL と参加コードが届きます。"
           "アプリで研究の説明を読んで同意し、参加コードを入れて登録します。参加は LINE からだけにし、参加コードは残すことを大井先生と確認しました。")

# 5 ---------------------------------------------------------------- consent text
s = d.slide("募集③　画面で読む「研究の説明」")
shot(s, "2612_consent", L + 0.06, 1.55, h=5.2)
x0 = L + 0.06 + 5.2 * 780 / 1558 + 0.4
d.card(s, x0, 1.55, R - x0, 2.35, "紙の同意書の項目を画面に移した", [
    dict(t="AI に送る内容と、名前・メールは送らないこと", bullet=True),
    dict(t="LINE と研究の回答は結びつけないこと", bullet=True),
    dict(t="同意の撤回は研究用の番号をメールで（2027/2/1 まで）", bullet=True),
], icon="clip", color="blue", bsize=12)
d.card(s, x0, 4.1, R - x0, 2.65, "文の見直し", [
    dict(t="見出しを「参加後、体験してもらうこと」に変えた", bullet=True),
    dict(t="「参加は自由です」は一度消したが、[[倫理審査で求められる内容]]なので戻した", bullet=True, bcolor="pink"),
], icon="pen", color="pink", bsize=12)
d.notes(s, "登録の画面から開ける研究の説明です。紙の同意書にあった項目を、画面で読める形に移しました。"
           "「参加は自由です」の欄は一度消しましたが、倫理審査で求められる内容なので戻しています。")

# 6 ---------------------------------------------------------------- AI v6
s = d.slide("アプリ①　提案文を AI の文 v6 にした")
cw_ = 4.95 * 740 / 1307
_, chh = shot(s, "2612_ai_card", R - cw_ - 0.06, 1.55, h=4.95)
caption(s, R - 3.4, 6.6, 3.4, "提案のカード（中身は AI の見本の文）")
lw = R - cw_ - 0.5 - L
# 型 → 軸3つ → AI
flow = [("sliders", "navy", "アプリの式", "15の型から「良くする軸」を3つ決めるだけ"),
        ("sparkles", "pink", "AI", "題名・やり方・合う理由・相性の悪い組み合わせを、型にとらわれず一から考える"),
        ("shield", "B", "根拠欄", "「この形での効果はまだ確かめられていない」と書き、もとにした型の根拠はたたむ")]
for i, (ic, col, h, t) in enumerate(flow):
    y = 1.55 + i * 1.12
    d.box(s, L, y, lw, 0.95, fill="white", line="line", radius=0.1, shadow=True)
    d.icon(s, ic, L + 0.15, y + 0.2, 0.55, bg=col)
    d.text(s, L + 0.85, y + 0.06, lw - 0.95, 0.85, [dict(t=h, size=13, bold=True, color="navy", after=1),
                                                    dict(t=t, size=11.5, color="text")], margin=(0, 0, 0, 0), anchor="m")
    if i < 2:
        d.arrow(s, L + 0.3, y + 0.96, 0.25, 0.15, fill="gray", direction="d")
d.box(s, L, 4.95, lw, 1.85, fill="panel", radius=0.1)
d.text(s, L + 0.15, 5.0, lw - 0.3, 1.75, [
    dict(t="そのほか", size=12.5, bold=True, color="navy", after=3),
    dict(t="ほかのファンとつながる場は、URL ではなく探し方で示す", bullet=True),
    dict(t="Gemini を先に使い、止まったら別のモデルで頼み直す（1回 22 秒・全体 60 秒まで。v6 は約 16 秒）", bullet=True),
], size=11.5, margin=(0, 0, 0, 0), anchor="m")
d.notes(s, "提案文を AI の文 v6 にしました。アプリの式は、15の型から良くする軸を3つ決めるだけにし、"
           "題名ややり方などの中身は、AI がその人と推しに合わせて一から考えます。"
           "AI の案は効果がまだ確かめられていないので、根拠欄にそう書き、もとにした型の根拠はたたんで見せます。"
           "右の画面の提案の文は、試験用の見本の文です。")

# 7 ---------------------------------------------------------------- plan choice
s = d.slide("アプリ②　プランA・B の選び方を中立にした")
pw = 4.6
_, ph = shot(s, "2612_choice", L + 0.06, 1.65, w=pw)
caption(s, L, 1.65 + ph + 0.12, pw + 0.12, "2つの未来の画面の下にある選ぶボタン")
x0 = L + pw + 0.5
d.card(s, x0, 1.55, R - x0, 2.6, "変えたこと", [
    dict(t="2つのボタンを[[同じ見た目]]にした", bullet=True),
    dict(t="並び順は人ごとにくじで決めて記録する（choiceOrder）", bullet=True),
    dict(t="「どちらを選んでも研究に役立ちます」と添えた", bullet=True),
], icon="scale", color="blue", bsize=12)
d.card(s, x0, 4.35, R - x0, 2.45, "ねらい", [
    dict(t="ボタンの目立ち方や位置で、選ぶプランが偏らないようにする", bullet=True),
    dict(t="並び順と選んだプランの表を分析の手順4に足した", bullet=True),
], icon="target", color="navy", bsize=12)
yb = 1.65 + ph + 0.55
d.box(s, L, yb, pw + 0.12, 6.8 - yb, fill="BL", radius=0.1,
      text="「今のままで続ける」も大切な選び方として、同じ重さで見せる", size=12.5, bold=True, color="B",
      align="l", margin=(0.2, 0.05, 0.15, 0.05))
d.notes(s, "プランA・B の選び方を中立にしました。2つのボタンを同じ見た目にし、並び順は人ごとにくじで決めて記録します。"
           "ボタンの目立ち方や位置で選ぶプランが偏らないようにするためです。")

# 8 ---------------------------------------------------------------- admin pilot
s = d.slide("アプリ③　開発者ページでプレ実験の参加者を管理")
_, ah = shot(s, "2612_admin_pilot", L + (R - L - 7.6) / 2, 1.6, w=7.6)
caption(s, L, 1.6 + ah + 0.12, R - L, "開発者ページの参加者の表（見本のデータ）")
y0 = 1.6 + ah + 0.5
cw2 = (R - L - 0.3) / 2
d.card(s, L, y0, cw2, 6.75 - y0, "できるようになったこと", [
    dict(t="今いる参加者をまとめてプレ実験にする", bullet=True),
    dict(t="表の「プレ実験」の欄で1人ずつ入れる・外す", bullet=True),
], icon="userGroup", color="blue", bsize=12)
d.card(s, L + cw2 + 0.3, y0, cw2, 6.75 - y0, "データの扱い", [
    dict(t="プレ実験の人は分析から外す（pilot 列が 1）", bullet=True),
    dict(t="一覧を読み書きできるのは研究者だけ", bullet=True),
], icon="lock", color="navy", bsize=12)
d.notes(s, "開発者ページから、プレ実験の参加者を入れたり外したりできるようにしました。プレ実験の人は CSV の pilot 列が1になり、"
           "本実験の分析から外せます。画面の参加者は見本のデータです。")

# 9 ---------------------------------------------------------------- Android bug
s = d.slide("不具合　Android で数字が打てなかった")
cols = [("warn", "red", "起きたこと", ["Pixel・Chrome・Gboard で、年齢の欄に数字が入らない", "12/3 に報告を受けた"]),
        ("search", "A", "原因", ["キーボードが出入りすると画面の高さが変わる", "そのたびに画面を描き直し、入力中の欄が消えていた"]),
        ("check", "B", "直したこと", ["高さが変わっても描き直さないようにした", "毎日のアンケートの「お金」の欄でも確かめた"])]
cw3 = (R - L - 0.6) / 3
for i, (ic, col, h, body) in enumerate(cols):
    x = L + i * (cw3 + 0.3)
    d.box(s, x, 1.6, cw3, 3.0, fill="white", line="line", radius=0.12, shadow=True)
    d.icon(s, ic, x + (cw3 - 0.7) / 2, 1.8, 0.7, bg=col)
    d.text(s, x, 2.62, cw3, 0.4, h, size=15, bold=True, color="navy", align="c", margin=(0, 0, 0, 0))
    d.text(s, x + 0.2, 3.1, cw3 - 0.4, 1.45, [dict(t=t, bullet=True, bcolor=col) for t in body], size=12,
           margin=(0, 0, 0, 0))
    if i < 2:
        d.arrow(s, x + cw3 + 0.06, 2.95, 0.18, 0.3, fill="gray")
d.box(s, L, 4.85, R - L, 1.9, fill="panel", radius=0.1)
d.icon(s, "code", L + 0.2, 5.4, 0.7, bg="navy")
d.text(s, L + 1.1, 4.9, R - L - 1.3, 1.8, [
    dict(t="自動試験に足した", size=14, bold=True, color="navy", after=4),
    dict(t="スマートフォンの画面で、数字を打つたびに画面の高さを変えても、順に打てて Backspace で消せることを確かめる", bullet=True),
    dict(t="年齢の欄（開始時の質問）と、お金の欄（毎日のアンケート）の2か所", bullet=True),
], size=12, margin=(0, 0, 0, 0), anchor="m")
d.notes(s, "Android で数字が打てない不具合がありました。キーボードが出入りするたびに画面を描き直していたのが原因です。"
           "描き直さないように直し、年齢の欄と毎日のアンケートのお金の欄で、自動試験でも確かめるようにしました。")

# 10 --------------------------------------------------------------- analysis plan
s = d.slide("分析　主要な分析を見直した")
d.table(s, L, 1.6, R - L, [
    ["", "これまで", "これから"],
    ["主要な分析", "群B 対 群C の比較（ANCOVA）", "群B の前後変化（WHO-5・PSS-J）"],
    ["副次的な分析", "—", "群B 対 群C の ANCOVA"],
    ["報告のしかた", "有意差の検定", "実現可能性の研究として、効果量と信頼区間"],
], colw=[1.9, 3.3, 3.9], rowh=0.6, size=12.5, align=["l", "l", "l"], first_col_bold=True,
    fills={(1, 2): "BL", (2, 2): "BL", (3, 2): "BL"})
d.card(s, L, 4.3, (R - L - 0.3) / 2, 2.5, "見直した理由", [
    dict(t="群C（プランA を選んだ人）は集まらない見込み", bullet=True),
    dict(t="人数の少ない比較を主要にすると、結論が出しにくい", bullet=True),
], icon="question", color="A", bsize=12)
d.card(s, L + (R - L) / 2 + 0.15, 4.3, (R - L - 0.3) / 2, 2.5, "分析の手順に足したもの", [
    dict(t="手順4：ボタンの並び順と選んだプランの表", bullet=True),
    dict(t="手順7：軸ごとの効果のまとめ（s7_axis_effects.csv）", bullet=True),
], icon="chart", color="B", bsize=12)
d.notes(s, "分析計画を見直しました。群C は集まらない見込みのため、群B の前後変化を主要な分析にし、"
           "群B 対 群C の ANCOVA は副次的な分析にします。実現可能性の研究として、効果量と信頼区間で報告します。")

# 11 --------------------------------------------------------------- next
s = d.slide("来週やること")
nxt = [("rocket", "pink", "LINE 公式アカウントを公開し、募集を始める"),
       ("flask", "blue", "プレ実験の参加者を登録して、登録から振り返りまで通しで確かめる"),
       ("bell", "navy", "研究版を最新の仕様で公開する（倫理の変更届を確かめてから）")]
for i, (ic, col, t) in enumerate(nxt):
    y = 1.65 + i * 1.15
    d.box(s, L, y, R - L, 0.95, fill="white", line="line", radius=0.12, shadow=True)
    d.icon(s, ic, L + 0.2, y + 0.17, 0.62, bg=col)
    d.text(s, L + 1.05, y, R - L - 1.2, 0.95, t, size=15, bold=True, color="navy", anchor="m", margin=(0, 0, 0, 0))
d.box(s, L, 5.25, R - L, 1.5, fill="AL", radius=0.12)
d.text(s, L + 0.25, 5.3, R - L - 0.5, 1.4, [
    dict(t="相談したいこと", size=14, bold=True, color="A", after=4),
    dict(t="募集を始める日と、プレ実験に入ってもらう人数", bullet=True, bcolor="A"),
    dict(t="受付の締め切り（2027/1/20）までに必要な人数が集まるか", bullet=True, bcolor="A"),
], size=12.5, margin=(0, 0, 0, 0), anchor="m")
d.notes(s, "来週は、LINE 公式アカウントを公開して募集を始め、プレ実験の参加者で通しの確認をします。"
           "募集を始める日とプレ実験の人数について相談させてください。")

d.save(OUT)
print("saved", OUT)
