# -*- coding: utf-8 -*-
"""102 年水利工程技師 水文學：解題過程、公式與結果圖（單張 PNG）"""
import sys
import math
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.gridspec import GridSpec, GridSpecFromSubplotSpec
from matplotlib.lines import Line2D
from matplotlib.patches import Rectangle
import numpy as np

OUT = sys.argv[1]

plt.rcParams.update({
    "font.family": "Microsoft JhengHei",
    "mathtext.fontset": "cm",
    "axes.unicode_minus": False,
})

INK, INK2 = "#191919", "#666666"
GRID, AXIS = "#e7e7e7", "#c2c2c2"
BLUE, ORANGE = "#257de0", "#f47230"
BLUE_L, GRAY = "#cce3fd", "#c2c2c2"

# ---------------- 計算 ----------------
# 第二題
P = [0, 18, 63, 84, 90, 102, 111, 117, 120]
inc = [P[i + 1] - P[i] for i in range(8)]
R = 7.35e6 / 100e6 * 1000            # mm
x_loss = (18 + 45 + 21 + 12 + 9 - R) / 5   # mm / 3 hr
phi = x_loss / 3

# 第三題
K, X, dt = 7.0, 0.15, 3.0
D = K - K * X + 0.5 * dt
C0, C1, C2 = (0.5 * dt - K * X) / D, (0.5 * dt + K * X) / D, (K - K * X - 0.5 * dt) / D
T3 = list(range(0, 31, 3))
I3 = [5, 10, 30, 60, 55, 45, 35, 25, 15, 10, 5]
O3 = [5.0]
rows3 = [["0", "5", "—", "—", "—", "5.00"]]
for j in range(1, len(I3)):
    a, b, c = C0 * I3[j], C1 * I3[j - 1], C2 * O3[-1]
    O3.append(a + b + c)
    rows3.append([str(T3[j]), str(I3[j]), f"{a:.2f}", f"{b:.2f}", f"{c:.2f}", f"{O3[-1]:.2f}"])

# 第四題
k10 = 1.54 + (1.50 - 1.54) * 0.6
k50 = 3.03 + (2.94 - 3.03) * 0.6
k100 = 3.65 + (3.55 - 3.65) * 0.6
sd = 2500 / (k100 - k10)
mu = 5000 - k10 * sd
q50 = mu + k50 * sd
p = 0.02
prob = 1 - (1 - p) ** 5 - 5 * p * (1 - p) ** 4

# 第五題
A5 = [12, 28, 48, 52, 50, 48, 42, 20]
Cc = 1 / (7.5 + 0.5)
I5 = [a * 1e6 * 0.01 / 3600 for a in A5] + [0, 0]
iuh = [0.0]
for j in range(10):
    iuh.append(Cc * I5[j] + (1 - Cc) * iuh[-1])
U2 = [0.5 * (iuh[t] + (iuh[t - 2] if t >= 2 else 0)) for t in range(11)]
rows5 = [["0", "—", "—", "0", "0"]]
for t in range(1, 11):
    rows5.append([str(t), str(A5[t - 1]) if t <= 8 else "0", f"{I5[t - 1]:.2f}",
                  f"{iuh[t]:.2f}", f"{U2[t]:.2f}"])

# ---------------- 版面 ----------------
FW, FH = 17, 31
fig = plt.figure(figsize=(FW, FH), facecolor="white")
outer = GridSpec(6, 1, figure=fig, height_ratios=[0.6, 4.3, 3.6, 6.6, 4.6, 6.6],
                 left=0.045, right=0.965, top=0.985, bottom=0.015, hspace=0.10)


def text_block(ax, lines, top_pad=0.10):
    """lines: (字串, 行高[英吋], 樣式)；樣式 t=題目 a=答案 h=小標 n=內文 m=公式"""
    ax.axis("off")
    h_in = ax.get_position().height * FH
    y = 1 - top_pad / h_in
    for s, dy, kind in lines:
        y -= dy / h_in
        kw = dict(transform=ax.transAxes, va="center", ha="left", color=INK, fontsize=13.5)
        x = 0.0
        if kind == "t":
            kw.update(fontsize=19, fontweight="bold")
        elif kind == "a":
            kw.update(fontsize=14.5, fontweight="bold",
                      bbox=dict(boxstyle="round,pad=0.45", fc="#f1f6fd", ec="#b6d5f8", lw=1))
            x = 0.012
        elif kind == "A":
            kw.update(fontsize=19, fontweight="bold",
                      bbox=dict(boxstyle="round,pad=0.4", fc="#f1f6fd", ec="#b6d5f8", lw=1))
            x = 0.012
        elif kind == "h":
            kw.update(fontsize=13.5, fontweight="bold", color=INK2)
        elif kind == "m":
            kw.update(fontsize=16)
            x = 0.03
        ax.text(x, y, s, **kw)
    return y


def table(ax, cols, rows, fs=11.5):
    ax.axis("off")
    t = ax.table(cellText=rows, colLabels=cols, cellLoc="center", bbox=[0, 0.02, 0.97, 0.96])
    t.auto_set_font_size(False)
    t.set_fontsize(fs)
    for (r, c), cell in t.get_celld().items():
        cell.set_edgecolor(GRID)
        cell.set_linewidth(0.9)
        cell.get_text().set_color(INK)
        if r == 0:
            cell.set_facecolor("#f3f3f3")
            cell.get_text().set_fontweight("bold")
    return t


def style(ax, xlabel, ylabel):
    ax.set_facecolor("white")
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color(AXIS)
    ax.tick_params(colors=INK2, labelsize=11.5, length=3, color=AXIS)
    ax.grid(axis="y", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    ax.set_xlabel(xlabel, color=INK2, fontsize=12.5, labelpad=6)
    ax.set_ylabel(ylabel, color=INK2, fontsize=12.5, labelpad=6)


def inset(ax, l=0.045, b=0.035, r=0.005, t=0.03):
    p0 = ax.get_position()
    ax.set_position([p0.x0 + l, p0.y0 + b, p0.width - l - r, p0.height - b - t])


def chart_title(ax, s):
    ax.set_title(s, loc="left", fontsize=13.5, fontweight="bold", color=INK, pad=10)


def row(i, split=None):
    g = GridSpecFromSubplotSpec(1, 2, subplot_spec=outer[i], width_ratios=[1.12, 1], wspace=0.06)
    if split:
        gl = GridSpecFromSubplotSpec(2, 1, subplot_spec=g[0], height_ratios=split, hspace=0.02)
        left = (fig.add_subplot(gl[0]), fig.add_subplot(gl[1]))
    else:
        left = fig.add_subplot(g[0])
    right = fig.add_subplot(g[1])
    # 題與題之間的分隔線
    y = outer[i].get_position(fig).y1 + 0.004
    fig.add_artist(Line2D([0.045, 0.965], [y, y], color=AXIS, lw=1.0))
    return left, right


# ---------------- 標題 ----------------
ax = fig.add_subplot(outer[0])
ax.axis("off")
ax.text(0, 0.72, "102 年水利工程技師　水文學　解題總覽", fontsize=27, fontweight="bold",
        color=INK, va="center", transform=ax.transAxes)
ax.text(0, 0.16, "來源：考選部 102 年專技高考試題（代號 00210），五題各 20 分　｜　"
        "狀態：草稿（單一模型撰寫，數值經程式重算，尚未人工核對）",
        fontsize=12.5, color=INK2, va="center", transform=ax.transAxes)

# ---------------- 第一題 ----------------
L, Rr = row(1)
text_block(L, [
    ("第一題　拘限含水層水井平衡公式", 0.30, "t"),
    ("必要假設", 0.50, "h"),
    (r"1. 含水層均質、等向，$k$ 為常數；厚度 $b$ 均勻、水平、向四周無限延伸", 0.34, "n"),
    (r"2. 抽水井完全貫穿含水層；抽水量 $Q$ 固定，且已達穩態（平衡）", 0.34, "n"),
    ("3. 抽水前壓力水面水平；水流為水平徑向流，對井軸對稱", 0.34, "n"),
    ("4. 層流，達西定律成立；全程保持拘限，無補注與越流", 0.34, "n"),
    ("推導", 0.46, "h"),
    (r"過水面積 $A=2\pi r b$，達西定律 $v=k\,\frac{dh}{dr}$，連續方程式 $Q=Av$：", 0.42, "n"),
    (r"$Q = 2\pi r\,b\,k\,\frac{dh}{dr}\quad\Rightarrow\quad"
     r"Q\int_{r_1}^{r_2}\frac{dr}{r} = 2\pi k b\int_{h_1}^{h_2}dh$", 0.56, "m"),
    (r"答：$Q=\frac{2\pi k b\,(h_2-h_1)}{\ln(r_2/r_1)}$　（Thiem 公式，$T=kb$ 為流通係數）", 0.78, "A"),
])

ax = Rr
inset(ax, l=0.02, b=0.01, r=0.0, t=0.03)
ax.axis("off")
chart_title(ax, "示意圖：拘限含水層穩態抽水（非按比例）")
ax.set_xlim(-10.5, 10.5)
ax.set_ylim(-1.6, 11.7)
ax.add_patch(Rectangle((-10.5, 2.0), 21, 0.7, fc=GRAY, ec="none"))        # 不透水層
ax.add_patch(Rectangle((-10.5, 0), 21, 2.0, fc=BLUE_L, ec="none"))        # 含水層
ax.add_patch(Rectangle((-10.5, -0.5), 21, 0.5, fc=GRAY, ec="none"))       # 底部不透水層
ax.plot([-10.5, 10.5], [10.4, 10.4], color=AXIS, lw=1.5)                    # 地面
ax.text(-10.3, 10.5, "地面", color=INK2, fontsize=11.5, va="bottom")
ax.text(-10.3, 2.35, "不透水層", color=INK, fontsize=11.5, va="center")
ax.text(-10.3, 1.0, "拘限含水層", color=INK, fontsize=11.5, va="center")
rw = 0.3
ax.add_patch(Rectangle((-rw, 0), 2 * rw, 10.7, fc="white", ec=INK, lw=1.3))   # 抽水井
rr = np.linspace(rw, 10.5, 200)
hh = 4.2 + 1.3 * np.log(rr / rw)
ax.plot(rr, hh, color=BLUE, lw=2.2)
ax.plot(-rr, hh, color=BLUE, lw=2.2)
ax.plot([-10.5, 10.5], [9.0, 9.0], color=INK2, lw=1, ls=(0, (5, 4)))
ax.text(-10.3, 9.12, "抽水前壓力水面", color=INK2, fontsize=11, va="bottom")
ax.text(-6.6, 6.9, "抽水後壓力水面", color=INK, fontsize=11.5, ha="center")
ax.annotate("", xy=(0, 11.5), xytext=(0, 10.7), arrowprops=dict(arrowstyle="-|>", color=INK, lw=1.6))
ax.text(0.45, 11.1, r"$Q$", fontsize=16, color=INK, va="center")
for r_, lab_r, lab_h in ((2.2, r"$r_1$", r"$h_1$"), (6.2, r"$r_2$", r"$h_2$")):
    h_ = 4.2 + 1.3 * math.log(r_ / rw)
    ax.add_patch(Rectangle((r_ - 0.12, 0), 0.24, 10.55, fc="white", ec=INK2, lw=1.0))  # 觀測井
    ax.plot([r_], [h_], marker="o", ms=8, color=BLUE, mec="white", mew=1.5, zorder=5)
    ax.annotate("", xy=(r_ + 0.55, h_), xytext=(r_ + 0.55, 0),
                arrowprops=dict(arrowstyle="<|-|>", color=INK, lw=1.1))
    ax.text(r_ + 0.75, h_ * 0.55 + 1.2, lab_h, fontsize=16, color=INK, va="center")
    yb = -0.95 if r_ < 4 else -1.4
    ax.annotate("", xy=(r_, yb), xytext=(0, yb), arrowprops=dict(arrowstyle="<|-|>", color=INK, lw=1.1))
    ax.text(r_ / 2, yb + 0.08, lab_r, fontsize=15, color=INK, ha="center", va="bottom")
ax.annotate("", xy=(-3.2, 2.0), xytext=(-3.2, 0), arrowprops=dict(arrowstyle="<|-|>", color=INK, lw=1.1))
ax.text(-2.95, 1.0, r"$b$", fontsize=16, color=INK, va="center")

# ---------------- 第二題 ----------------
L, Rr = row(2)
text_block(L, [
    ("第二題　$\\phi$ 入滲指數", 0.30, "t"),
    (r"答：$\phi = 2.1$ mm/hr", 0.56, "a"),
    (r"直接逕流深度　$R=\frac{7.35\times10^{6}}{100\times10^{6}}\ \mathrm{m}=73.5\ \mathrm{mm}$", 0.62, "n"),
    (r"令每 3 小時入滲量 $x=3\phi$，只有雨量大於 $x$ 的時段產生逕流，試誤：", 0.46, "n"),
    (r"8 個時段：$120-8x=73.5\ \Rightarrow\ x=5.81>3$　不合", 0.36, "n"),
    (r"7 個時段：$117-7x=73.5\ \Rightarrow\ x=6.21>6$　不合", 0.36, "n"),
    (r"5 個時段：$105-5x=73.5\ \Rightarrow\ x=6.30$，$6<x<9$　合", 0.36, "n"),
    (r"驗算：$11.7+38.7+14.7+5.7+2.7=73.5$ mm", 0.42, "n"),
])
ax = Rr
inset(ax)
style(ax, "時間 (hr)", "時段雨量 (mm / 3 hr)")
chart_title(ax, "降雨組體圖與 φ 指數")
xc = np.arange(1.5, 24, 3)
loss = [min(v, x_loss) for v in inc]
eff = [max(v - x_loss, 0) for v in inc]
ax.bar(xc, loss, width=2.5, color=GRAY, edgecolor="white", linewidth=2, label="入滲損失")
ax.bar(xc, eff, width=2.5, bottom=loss, color=BLUE, edgecolor="white", linewidth=2, label="有效雨量")
ax.axhline(x_loss, color=INK, lw=1.3, ls=(0, (5, 4)))
ax.text(24.3, x_loss + 1.0, r"$\phi\,\Delta t = 6.3$ mm", color=INK, fontsize=12.5, ha="right", va="bottom")
for xx, v, e in zip(xc, inc, eff):
    if e > 0:
        ax.text(xx, v + 0.8, f"{e:.1f}", ha="center", va="bottom", fontsize=11.5, color=INK)
ax.set_xticks(range(0, 25, 3))
ax.set_xlim(-0.3, 24.5)
ax.set_ylim(0, 52)
ax.legend(loc="upper right", frameon=False, fontsize=12, labelcolor=INK, title="柱頂數字為有效雨量 (mm)",
          title_fontsize=11)
ax.get_legend().get_title().set_color(INK2)

# ---------------- 第三題 ----------------
(Lt, Lb), Rr = row(3, split=[1, 1.05])
text_block(Lt, [
    ("第三題　馬斯金更法（Muskingum）", 0.30, "t"),
    ("答：出流尖峰 42.9 cms，發生在第 18 小時（入流尖峰 60 cms，第 9 小時）", 0.56, "a"),
    (r"$K=7$ hr，$X=0.15$，$\Delta t=3$ hr　$\Rightarrow$　$D=K-KX+0.5\Delta t=7.45$", 0.50, "n"),
    (r"$C_0=\frac{0.5\Delta t-KX}{D}=0.0604\qquad C_1=\frac{0.5\Delta t+KX}{D}=0.3423$", 0.52, "m"),
    (r"$C_2=\frac{K-KX-0.5\Delta t}{D}=0.5973\qquad C_0+C_1+C_2=1$", 0.56, "m"),
    (r"演算式　$O_2=C_0I_2+C_1I_1+C_2O_1$", 0.48, "n"),
])
table(Lb, ["時間 (hr)", r"$I$ (cms)", r"$C_0I_2$", r"$C_1I_1$", r"$C_2O_1$", r"$O$ (cms)"], rows3)
ax = Rr
inset(ax)
style(ax, "時間 (hr)", "流量 (cms)")
chart_title(ax, "入流與出流歷線")
ax.plot(T3, I3, color=BLUE, lw=2.2, marker="o", ms=8, mec="white", mew=1.5)
ax.plot(T3, O3, color=ORANGE, lw=2.2, marker="o", ms=8, mec="white", mew=1.5)
ax.text(30.8, I3[-1], "入流 I", color=INK, fontsize=12.5, va="center")
ax.text(30.8, O3[-1], "出流 O", color=INK, fontsize=12.5, va="center")
ax.plot([30.2, 30.6], [I3[-1]] * 2, color=BLUE, lw=2.2)
ax.plot([30.2, 30.6], [O3[-1]] * 2, color=ORANGE, lw=2.2)
ax.annotate("入流尖峰 60 cms\n（9 hr）", xy=(9, 60), xytext=(11.5, 63.5), fontsize=12, color=INK, va="center",
            arrowprops=dict(arrowstyle="-", color=INK2, lw=0.9))
ax.annotate(f"出流尖峰 {max(O3):.1f} cms\n（18 hr）", xy=(18, max(O3)), xytext=(20.5, 52), fontsize=12,
            color=INK, va="center", arrowprops=dict(arrowstyle="-", color=INK2, lw=0.9))
ax.set_xticks(T3)
ax.set_xlim(-0.8, 35.5)
ax.set_ylim(0, 70)

# ---------------- 第四題 ----------------
L, Rr = row(4)
text_block(L, [
    ("第四題　極端值第一類分布（Gumbel）", 0.30, "t"),
    (r"答：$Q_{50}\approx 6760$ cms；5 年內至少發生 2 次的機率 $\approx 0.0038$（0.38%）", 0.56, "a"),
    (r"紀錄 36 年，頻率因子在 30 與 40 年之間內插（比例 0.6）：", 0.50, "n"),
    (r"$K_{10}=1.516\qquad K_{50}=2.976\qquad K_{100}=3.590$", 0.40, "m"),
    (r"通式 $Q_T=\bar{Q}+K_T\,s$，代入兩個已知值：", 0.46, "n"),
    (r"$s=\frac{7500-5000}{3.590-1.516}=1205.4$ cms$\qquad\bar{Q}=5000-1.516\,s=3172.6$ cms", 0.56, "m"),
    (r"$Q_{50}=3172.6+2.976\times1205.4=6759.9\approx 6760$ cms", 0.50, "m"),
    (r"每年超越機率 $p=1/50=0.02$，二項分布：", 0.48, "n"),
    (r"$P(X\geq 2)=1-0.98^{5}-5(0.02)(0.98)^{4}=1-0.90392-0.09224=0.00384$", 0.44, "m"),
])
ax = Rr
inset(ax)
style(ax, r"頻率因子 $K_T$（紀錄年數 36 年）", "年最大洪水量 (cms)")
chart_title(ax, r"頻率分析直線　$Q_T=\bar{Q}+K_T\,s$")
kk = np.array([0, 4.2])
ax.plot(kk, mu + kk * sd, color=INK2, lw=1.6)
ax.plot([k10, k100], [5000, 7500], ls="none", marker="o", ms=10, color=BLUE, mec="white", mew=1.6, label="題目已知")
ax.plot([k50], [q50], ls="none", marker="o", ms=10, color=ORANGE, mec="white", mew=1.6, label="本題所求")
ax.text(k10 + 0.12, 5000 - 120, "T = 10 年\n5000 cms", fontsize=12, color=INK, va="top")
ax.text(k100 + 0.12, 7500 - 120, "T = 100 年\n7500 cms", fontsize=12, color=INK, va="top")
ax.text(k50 - 0.12, q50 + 120, f"T = 50 年\n{q50:.0f} cms", fontsize=12, color=INK, va="bottom", ha="right",
        fontweight="bold")
ax.text(0.08, mu + 150, r"$\bar{Q}=3172.6$", fontsize=13, color=INK, va="bottom")
ax.set_xlim(0, 4.6)
ax.set_ylim(2500, 8800)
ax.legend(loc="upper left", frameon=False, fontsize=12, labelcolor=INK)

# ---------------- 第五題 ----------------
(Lt, Lb), Rr = row(5, split=[1.2, 1])
text_block(Lt, [
    ("第五題　時間-面積法求單位歷線（Clark）", 0.30, "t"),
    (r"答：$U(2,t)$ 尖峰約 67.0 cms，發生在第 8 小時（演算至 10 hr）", 0.56, "a"),
    (r"有效降雨 1 cm 的時間-面積入流：$I_j=\frac{A_j\times10^{6}\times0.01}{3600}=2.778\,A_j$ (cms)", 0.58, "n"),
    (r"線性水庫 $S=KO$，$K=7.5$ hr，$\Delta t=1$ hr：$C=\frac{\Delta t}{K+0.5\Delta t}=0.125$", 0.54, "n"),
    (r"$\mathrm{IUH}_j=0.125\,I_j+0.875\,\mathrm{IUH}_{j-1}$", 0.46, "m"),
    (r"$U(2,t)=\frac{1}{2}\,[\,\mathrm{IUH}(t)+\mathrm{IUH}(t-2)\,]$", 0.50, "m"),
    (r"驗算：$\sum I\,\Delta t = 3.0\times10^{6}\ \mathrm{m^3} = 300\ \mathrm{km^2}\times 1$ cm", 0.48, "n"),
])
table(Lb, [r"$t$ (hr)", r"$A$ (km$^2$)", r"$I$ (cms)", "IUH (cms)", r"$U(2,t)$ (cms)"], rows5)
ax = Rr
inset(ax)
style(ax, "時間 (hr)", "流量 (cms)")
chart_title(ax, "瞬時單位歷線與 2 小時單位歷線")
tt = list(range(11))
ax.plot(tt, iuh, color=BLUE, lw=2.2, marker="o", ms=8, mec="white", mew=1.5)
ax.plot(tt, U2, color=ORANGE, lw=2.2, marker="o", ms=8, mec="white", mew=1.5)
ax.text(10.3, iuh[-1], "IUH", color=INK, fontsize=12.5, va="center")
ax.text(10.3, U2[-1], r"$U(2,t)$", color=INK, fontsize=13.5, va="center")
ax.annotate(f"尖峰 {max(U2):.1f} cms\n（8 hr）", xy=(8, max(U2)), xytext=(9.4, 46), fontsize=12, color=INK,
            va="center", ha="center", arrowprops=dict(arrowstyle="-", color=INK2, lw=0.9))
ax.annotate(f"尖峰 {max(iuh):.1f} cms（7 hr）", xy=(7, max(iuh)), xytext=(3.6, 78), fontsize=12, color=INK,
            va="center", arrowprops=dict(arrowstyle="-", color=INK2, lw=0.9))
ax.set_xticks(tt)
ax.set_xlim(-0.3, 11.6)
ax.set_ylim(0, 86)

fig.savefig(OUT, dpi=200, facecolor="white")
print("saved", OUT, fig.get_size_inches() * 200)
