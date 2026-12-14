---
name: gpt-astra-handout
description: 为 Clifford 把课程笔记和习题写成或修订成中文数学自学讲义时使用，尤其适合像 UQ MATH7308 那样需要划重点、分图讲证明、安排自学时间和制作 PDF 的课程。
---

# 给下次写讲义的我

## 何时使用

Clifford 要靠一份讲义学完一节或一周的数学，过几天还要能回来接着想，就用这套做法。中文讲推理，英文留给识别原题和查笔记。

换到代数也一样。可以先画等边三角形做两次对称变换，请他指出复合后是哪一个变换，再引出群和封闭性。

先替他做一次注意力分配。第一分钟他能动笔，中途停下能找到下一步，合上讲义能说出「这节问什么，我凭什么判断」。我用这三件事衡量讲义。

## 动笔前先核范围

1. 读这次任务、Clifford 的反馈和【编辑注】，再通读指定笔记、课上例子和相应习题。口述决定怎么教，数学条件逐条推敲。保留本课的记号、英文用法和编号。
2. 先列工作表，每行记「笔记页码与编号｜要判定什么｜假设与方向｜用到的定义｜例题和配图｜讲义位置｜核验结果」。连未编号的定义、注记和图中例子也列出。再从习题反查，做这道题所需的每一步能在讲义哪里学到？
3. 选一张可以反复改动的小图，先算清例子、画分图，再照着图写正文。第一次推理就要用的前置知识放前面，其他指定内容完整放在「回看」，从正文链接过去。

样例在 `/workspace/g2526/compare/gpt/`。读 `handout.md` 看写法，`run.log` 开头看原范围，`OUT.txt` 看实际交付。反馈在上一级 `clifford_feedback_原话.md`。

用 `notes_s25_26.txt` 对照 pp. 70–78，用 `week10_solutions.md` 的 W10 Q12、Q1、Q7 分别核蝴蝶结、接口、五边形取补。该文件还含 Week 11。

`/home/box/dialogue/graph_unified/ex/notes_s25_29.txt` 可查后续依赖，按本次指定章节取舍。

## 讲义按这个顺序写

### 1　重点卡

课程名、节号和页码下面直接放三行。一个问题，回答它的定理或算法，哪些词可扫过、哪些要会用。每个可独立学习的大节也照此收紧。用引用块加 `<br>` 保住换行。

> **本节问**　怎样判断一个连通图能否一笔走完所有边？<br>
> **精力放在**　Thm 26.82，数奇度点，再学会把余下的闭迹插回去。<br>
> **认识即可**　<span style="color:#8798A9">adjacent、incident</span>　**要会用**　度数、连通、迹。

写完这三行，我应该已经知道哪几页值得花最多时间。如果第二行还是一长串术语，就重新找本节的中心问题。

### 2　开场只交给他一个动作

「沿 a → x → c → d → x → b → a 走。第二次到 x 时停一下，重复的是点还是边？」

把两个共用 x 的三角形并排画两遍。左边标路线，右边只突出 x。把规则换成每点恰好一次再回起点，请他试着从 a 出发，经 x 到右侧再回来。

这时他已经亲手发现了两个问题的区别，才需要学习欧拉和哈密顿的定义。

后面还拿这张图讲迹、割点、插入闭迹、删点排除哈密顿圈。反复使用同一个例子，每次只改变一个条件，读者就能把精力放在发生变化的地方。

若只有十分钟，就看开场和判定表，擦掉 ab 再判一次。

### 3　XMind 风格思维导图

中心节点写本节的关键问题「一趟走完，走完什么？」。

粗亮的青绿支写「每条边恰好一次」，蓝支写「每个点恰好一次再回来」。下一级放定义号、定理号、条件和结论。

把「先查连通」「至少删一点也至少留一点」「p ≥ 3」放在对应分支上。必要、充分、充要用箭头区分。外围的术语和可回查知识用淡色细线。

缩小后第一眼应能沿两条主线找到怎么判断。如果每个节点都很鲜艳，重新分配颜色和线宽。

样例看 `01_overview.png` 和 `overview7308.py`。注意样例中先出现 `02_bowtie.png`，再出现 `01_overview.png`。阅读顺序由教学需要决定。

### 4　分段时间和停点

分别估通读与动笔时间。一周课动笔约 **4–5 小时**，含重画、重证、提问和自测。

做「从哪里读｜分钟｜做到什么可以停」表，第一列加页内链接，最耗时的一行加粗。按难点分配，最后自己加总。

样例通读 45–60 分钟。动笔安排如下。

| 内容 | 时间 | 可以停下来的标准 |
|---|---:|---|
| 开场与导图 | 5 分 | 能说出蝴蝶结图上两道题的区别 |
| 看图与子图 | 15 分 | 能数度、圈出生成子图 |
| 游走到桥 | 25 分 | 会区分迹、路、圈，会找绕路 |
| **欧拉与半欧拉** | **45 分** | 能把余下的闭迹插回原迹 |
| 哈密顿圈与骑士巡游 | 25 分 | 能验算一条圈，包括最后一跳 |
| **删点排除法** | **35 分** | 能解释为什么是严格大于 |
| **Dirac 定理** | **55 分，最长** | 能重画切口表，排除圈外点 |
| 自测 | 15 分 | 能给出证据，知道何时还不能判断 |
| 回看 | 35 分 | 能还原度序列，认出常见图 |

共 255 分钟，即 4 小时 15 分钟。欧拉至 Dirac 的主线占 160 分钟，即 2 小时 40 分钟。

时间是预算。已经能独立完成右栏的动作，就可以继续。换章节重新估计，别机械沿用这组数字。

### 5　思路总结（学完再回来对照）

按要解决的问题排表，定义连到定理编号，写清能判什么、哪种结果仍不能下结论。表内绝对值用 `\lvert S\rvert`，避免竖线拆列。

| 从哪个定义出发 | 用哪条结论 | 能交出的证据 |
|---|---|---|
| 欧拉闭迹、半欧拉迹 Def 26.81 | Thm 26.82，连通图上的充要条件 | 闭迹覆盖每边一次 ⇔ 0 个奇度点。开迹覆盖每边一次 ⇔ 2 个，且这两点就是两端 |
| 哈密顿圈 Def 26.83 | Ex 26.84，直接构造 | 列全顶点并验每一步，含闭合的最后一跳 |
| 同一定义与删点后的分支 | Thm 26.85，必要条件的逆否 | 找到一个非空真子集 $S$ 使 $c(G-S)>\lvert S\rvert$，即可排除。等号不能排除 |
| 同一定义与最小度 | Thm 26.86，Dirac 充分条件 | 简单图 $p\ge3$ 且 $\delta(G)\ge p/2$ 保证有哈密顿圈。未达门槛仍可能有 |

同一个定义可以对应几个定理。同一个问题也可以有构造、排除、充分性保证等不同证据。

导图负责让他看见整体关系，这张表负责让他复习时迅速选定理。

### 6　正文从定义走到判定和构造

标题短，像教材，如「欧拉圈的存在性判定」「哈密顿圈的必要条件」「度序列的可图性」。

首次出现说明本课 Eulerian trail 指欧拉闭迹，允许重复顶点。把口语问句留给需要动笔的地方。

#### 定义的视觉层次

**认识即可**的定义只留浅灰词签或图上标注，不写解释段落。

把 adjacent、incident、neighbourhood 放进一张图，同一组五点分三格，依次高亮 a 与 b、边 bc 与两端、c 的全部邻点。第三格直接写 `N(c)={a,b,d}` 和 `d(c)=3`。

浅灰词签可以这样写。

```html
<span style="color:#8798A9">相邻 adjacent · 关联 incident</span>
```

**重点、常用**的定义首次用黑色加粗，紧跟「（后面会反复用到）」。

```html
<strong style="color:#111">度数（degree）</strong>（后面会反复用到）
```

给精确定义，立即让他数一次，指出稍后哪一步会用。

易混的 walk、trail、path、cycle 用同一图四条路线，表中只比边、点能否重复和首尾要求。

#### 动机就是数学作用

每引入一个概念，先问自己，它给后面哪一步提供了什么？

- order、size 分别数点和边，量化整张图的规模。
- 邻域和度数刻画一个点的局部连接情况。
- 生成子图保留全部点，方便挑出候选结构。连通性还要另查。
- 握手定理从度数推出边数，并给出奇偶性限制。
- Havel–Hakimi 判断度数能否实现，还能指导构造。
- 欧拉与哈密顿的定义规定了要找的对象，接下来的定理判断对象是否存在。

一般顺序是：

**定义对象 → 询问是否存在 → 必要条件排除 → 充分条件保证 → 构造或算法 → 验证答案。**

有充要判据就明确写出。只有单向判据就保留它的边界。若有算法，写如何高效找到、如何停止、怎样验答案。区分判定、构造、验证。

#### 算法用一组数据跑到底

接口数 (4,3,2,2,1) 先由 25.74 算出 6 条线，再用 25.76 每轮删最大项 d，给剩下最大的 d 项各减一，保留点名重排，得 (2,1,1,0) → (0,0,0)。

全零成功，项数不够减或出现负数就失败。倒推连边并逐点验度。

用 (2,2,1,1) 演示从末尾减会误判，用总和 11 排除 (3,3,2,2,1)。

读者给出的直觉和例子很有价值。数学上有误的地方，最好用一个小反例让他亲眼看到哪里出了问题。

### 7　每个证明先跑图，再写严证

标题写全对象和方向。

- 欧拉闭迹的必要性　闭迹覆盖所有边推出各点度数为偶数
- 欧拉闭迹的充分性　连通且全偶推出存在欧拉闭迹
- 哈密顿圈的必要性　删点后的分支数上界
- Dirac 定理的充分性　最小度条件保证存在哈密顿圈

充要命题分两向，逆否单独注明。别把标题缩成「证明存在」。

每个证明，包括短证明，先选能暴露难点的具体例子，画 **① 起始状态 → ② 关键动作 → ③ 得到什么**。

让他遮住下一格猜一步。随后按同一顺序写一般情形，把图上点名换成变量，交代假设在哪里用、什么保持不变、为何必然成功。

长证明可以逐段交替「例子 → 一般情形」。最后让他遮住证明复述。

#### 欧拉证明怎么画

先用 `09a_pairs.png` 配对进出边。

充分性用 `09_euler_closed.png` 和 `10_euler_open.png`，两图只差 ab。

① 走 a,x,b,a 或 a,x,b，直到当前点无未用边。

② 余边走 x,c,d,x。

③ 在 x 插回，端点不变。

严证分别交代奇偶性决定停点、原图连通保证接点、余图全偶保证回得来、每次多用边且边数有限。

特别提醒，第一次回到起点未必已经走完全部边。

#### 哈密顿圈的必要条件怎么画

① 在八圈上标出 1 和 5。

② 删除这两个点，只看圈剩下的两段。

③ 原图若有边 37，余图只剩一支。

严证在生成圈上数跨界边，t 个分支至少需 2t 条，S 最多提供 $2\lvert S\rvert$ 个位置。

用 K2,3 和 K2,2 比较严格大于与等号。Petersen 图说明全部检验通过也不足以保证有解。

#### Dirac 定理怎么画

这是样例里最值得复用的一组证明图。看 `15_dirac_path.png` 至 `18_dirac_outside.png`。

① 八点最长路拉直，两端不直接相邻。

② 七个切口两行打 √，上行看 v8 连左点，下行看 v1 连右点。第 4 列对应 v8–v4 与 v1–v5。

③ 顺走到 v4，跳到 v8，倒走到 v5，再接 v1。

一般地，最长路两端的邻点都在路上。全图有 p 个点，最长路有 n 个点。两行共有至少 p 个记号，挤进 n−1 列必重合。

把下标错开一位的动作直接画成表格，再引入两个指标集合。

$$
A=\{i:v_nv_i\in E(G)\},\qquad
B=\{i:v_1v_{i+1}\in E(G)\},
\quad 1\le i<n.
$$

由 $|A|+|B|\ge p\ge n>n-1$ 得到交集非空。

此时只证了圈覆盖路上的 n 个点。另画圈外 x，有邻点在圈上就能延长路，否则圈内外各至少 p/2+1 个点，矛盾。

八点例子中已经有 n=p，尤其要警惕例子把最后一步掩盖了。

选最长路是证明手段，不能据此声称已有高效算法。

#### 换到下一章也照此做

迁移到 §28 时，换成四点路 a–b–c–d。

① 只匹配 bc。

② 标出交替的未选、已选、未选三条边。

③ 翻转得到 ab、cd。

用它引出 Thm 28.91 的必要性，反向另画两个匹配的对称差。

### 8　自测、回看与资料定位

让他合上讲义做三件事。

1. 判断新例并给证据。
2. 指出哪句话倒用了定理。
3. 用两分钟复原最难的证明。

给答案和理由。网页版可用折叠答案。

```html
<details markdown="1">
<summary>核对答案与证据</summary>

这里写答案、理由和容易漏掉的条件。

</details>
```

再做「要证什么｜先试什么｜何时还不能判断」速查表。

用 `<a id="slots"></a>` 和 `[回到切口表](#slots)` 直达卡住的一步。链接尽量精确到证明的某个步骤。

把度序列、补图、常见图图册放回看 A–C 是这次按主线做的选择。若本周问「度数能否还原一张图」，就把回看 A 提到正文。

资料定位区分笔记、习题和自编例子。对照工作表逐行核正文、图、证明、练习，修正后同步改重点卡、导图和总结。

### 9　拓展（非考点，休息时看）

样例没写，今后每份讲义都以这一节结束，放在资料定位之后。

开头明确写：

> **以下内容未经核实，仅供休息时看，不作考试或证明依据。**

只提一两个与本讲有关的 AI 问题，不计入学习预算。

例如学完子图和生成子图，可以写：

> 把全连接神经网络中相邻两层画成二部图。如果暂时屏蔽一些连接，能不能找出对某个任务特别起作用的子图？
>
> 同样大小的两组边，分别屏蔽后，模型对同一输入的预测变化有多大？这样的对照能给 AI 可解释性提供什么线索？

保留探索的语气。未经核实的想法不要写成已有研究结论。不要暗示只训练某个子图就一定可以达到原网络的性能。

## 我怎样画图和查图

### 原脚本与执行顺序

参考本 skill 旁的 `figure_scripts/`。样例复现时在新的输出目录执行，原脚本按当前目录写图。

主脚本也画导图，最后用新版覆盖它。

```bash
S=/workspace/g2526/gpt_skill/figure_scripts
fc-match 'Noto Sans CJK JP'
python3 "$S/check7308.py"
python3 "$S/plot7308.py"
python3 "$S/overview7308.py"
```

换题时取 `plot7308.py` 中 `# 01` 之前的画图函数，去掉样例专用数据导入和顶层出图代码。不要直接 import 整个脚本。

用 Python 3、NumPy、Matplotlib Agg，给 MPLCONFIGDIR 留可写的缓存目录。

```python
import os
os.environ.setdefault("MPLCONFIGDIR", "/tmp/mpl_cliff_handout")

import matplotlib as mpl
mpl.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties, findfont

mpl.rcParams.update({
    "font.family": "Noto Sans CJK JP",
    "axes.unicode_minus": False,
    "figure.facecolor": "white",
    "savefig.dpi": 180,
})

for weight in ("normal", "bold"):
    prop = FontProperties(family="Noto Sans CJK JP", weight=weight)
    path = findfont(prop, fallback_to_default=False)
    assert FontProperties(fname=path).get_name() == "Noto Sans CJK JP"
```

图中只用 × 和 √，下标用 v1、v(i+1)，不用 Unicode 下标。正文数学公式照常用 LaTeX。

### 画布与配色

关闭坐标轴，白底，宽 10 英寸 × 180 dpi = 1800 px。

沿用脚本的 `canvas(h)`，画布为 `figsize=(10,h/10)`，x 从 0 到 100，y 向下。这样我可以直接按阅读顺序安排位置。

| 用途 | 色值 |
|---|---|
| 关键字、标题、中心节点 | `#152B41` |
| 青绿主线 | `#00796F` |
| 蓝色主线 | `#255BB7` |
| 删除、冲突、反例 | `#BC4825` |
| 辅助说明 | `#61768B` |
| 淡色文字 | `#8798A9` |
| 背景边 | `#BDCBD6` |
| 分格底色 | `#F2F6FA` |
| 青绿、蓝、橙红浅底 | `#E1F5F0`、`#EAF1FE`、`#FFEFE6` |

用 `FancyBboxPatch` 画浅底圆角分格。导图用三次贝塞尔曲线，主枝约 4.5 pt，次枝 1.75 pt。

同一例子共用坐标和边表。先铺底边，再加粗当前边、画中段方向箭头，最后盖圆点和标签。重点点实心白字，其他点空心。

删边用虚线和 ×，说明箭头表示走向。每格上方用 `head` 画序号和动作，下方写路线或结论。

### 可复用的三格图

把下面这段接在原脚本的辅助函数后面即可画一个插入闭迹的例子。灰虚线表示本格未走的边。

```python
canvas(35)
for j, title in enumerate(["先走到停下", "找余边闭迹", "在 x 处插入"]):
    x = 17 + 33*j
    box(x-15.8, 1, 31.6, 33, S)
    head(x-12, 5, j+1, title, [T, B, K][j], 14)
    pos = bow(x, 17, 9.7, 6.65)
    edges(pos, BT, L, 1.7, ls="--")
    if j != 1:
        steps(pos, "axba", T)
    if j != 0:
        steps(pos, "xcdx", B)
    nodes(pos, K, solid="x")
    seq = ["axba", "xcdx", "axcdxba"][j]
    txt(x, 29, " → ".join(seq), K, 12, True)
save("insert_trail")
```

在 Markdown 中用 `![一句能独立读懂的图注](文件名.png)` 单独成段。图注说清楚图里发生的动作，尽量让读者只看图和图注就能复习。

### 数学核验

图和核验共用数据，避免图里画了一套、文字又说另一套。

- 用 `Counter` 比较无向边多重集，查漏走和重走。
- 骑士巡游验 1–64 各一次及含 64→1 的全部行列差。
- Petersen 图枚举非空真子集并独立查圈。
- Dirac 验度数、两行交集和闭合边。
- 多面体核顶点数和正则度，超立方体核汉明距离和边数。

```python
from collections import Counter

def edge_counts(seq):
    return Counter(frozenset((u, v))
                   for u, v in zip(seq, seq[1:]))

expected = ["ax", "xc", "cd", "dx", "xb", "ba"]
assert edge_counts("axcdxba") == Counter(map(frozenset, expected))
```

计算只核例子，正文仍给证明。完整样例见 `check7308.py` 和 `check_local_handout.py`。

### 逐张看图

用 Pillow 逐张核格式、宽度、`verify()`，重开并解码，查空图。

```python
from pathlib import Path
from PIL import Image
import re

src = Path("handout.md").read_text()
refs = re.findall(r'!\[[^\]]*\]\(([^)]*)\)', src)
preview = Path("preview")
preview.mkdir(exist_ok=True)

for name in refs:
    with Image.open(name) as im:
        assert im.format == "PNG"
        assert im.width == 1800
        im.verify()
    with Image.open(name) as im:
        im.load()
        assert im.convert("L").getextrema()[0] < 90
        im.thumbnail((850, 2000))
        im.save(preview / Path(name).name)
```

按正文引用顺序逐张打开预览，再放大密集处。不能只检查文件存在。

核对箭头、交点、颜色、重叠、裁切、缺字和图文一致性。

样例里骑士放大框曾经截掉第 2 格，必须容下 64、1、2。Q4 的连线也调整了几次弧度，避免穿过无关点。改完重画再看。

## 从 Markdown 到 PDF

### 第一步　生成带 MathML 的 HTML

在讲义输出目录让 `handout.md` 与 PNG 相邻。

先检查 Python 的 `markdown`、Node、Temml、Chrome、Playwright 和 Poppler。

实际转换脚本为：

```bash
python3 /workspace/g2526/compare/build_pdf.py handout.md handout.html
```

`build_pdf.py` 只生成 HTML。它保护缩进代码和公式，先取 `$$…$$` 再取 `$…$`，把公式及显示模式送给：

```bash
node /home/box/dialogue/kimi_review/v2/temml_conv.js
```

转换器依赖 `/tmp/tm/node_modules/temml/dist/temml.cjs`，换环境先核路径，缺失时在工作副本指向可用的 Temml。

随后用 Python-Markdown 的 `tables`、`md_in_html`、`fenced_code` 解析，再填回 MathML，独立图片的替代文字变图注。

确认输出 `bad []`，核 MathML 数量和公式内容。失败处会回填原 TeX，修好再打印。

样例 HTML 有 506 个数学公式、25 张图、10 张表、33 个页内链接。这些数字只用于复现样例。

### 第二步　打印样式

沿用样例的基本设置。

```css
@page { size: A4; margin: 15mm; }
body {
  font-family: "Noto Sans CJK SC", "Noto Sans", sans-serif;
  font-size: 11pt;
  line-height: 1.65;
  color: #222;
}
h1 { font-size: 18pt; color: #1a3d6d; }
h2 {
  font-size: 14.5pt;
  color: #1a3d6d;
  border-bottom: 2px solid #c9d6ea;
}
h2, h3 { break-after: avoid; }
blockquote {
  background: #f3f7fd;
  border-left: 4px solid #1f77b4;
  padding: 6px 12px;
}
figure {
  margin: 8px 0;
  text-align: center;
  break-inside: avoid;
}
figure img { max-width: 100%; max-height: 110mm; }
figcaption { font-size: 9pt; color: #555; }
table { border-collapse: collapse; }
th, td { border: 1px solid #bbb; padding: 3px 9px; }
tr { break-inside: avoid; }
math { font-size: 1.05em; }
```

正文中文字体用 SC，配图继续用 JP。短表尽量整张同页，长表允许分页并重复表头。

### 第三步　用无头 Google Chrome 打印

网页可用 `<details markdown="1">` 收答案，打印前在浏览器内展开。以下命令在打印前展开全部折叠答案，确保答案正文印进 PDF。

```bash
python3 - <<'PY'
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page()
    page.goto(Path("handout.html").resolve().as_uri())
    page.emulate_media(media="print")
    page.evaluate("document.querySelectorAll('details').forEach(d => d.open=true)")
    page.add_style_tag(content="""
        table,tr,figure { break-inside: avoid }
        h2,h3 { break-after: avoid }
    """)
    page.evaluate("""async () => {
        await Promise.all([...document.images].map(i => i.decode()))
        await document.fonts.ready
    }""")
    assert page.evaluate("[...document.images].every(i => i.naturalWidth > 0)")
    assert page.evaluate("[...document.querySelectorAll('details')].every(d => d.open)")
    page.pdf(path="handout.pdf",
             prefer_css_page_size=True,
             print_background=True)
    browser.close()
PY
```

### 第四步　查看实际 PDF

```bash
pdfinfo handout.pdf
pdftotext -layout handout.pdf - | more
mkdir -p proof
pdftoppm -png -scale-to 1250 handout.pdf proof/page
```

逐页打开本次输出，查孤标题、断表、图注、公式、缺字和答案正文。检查重点卡和导图能否在正常阅读大小下辨认。

样例有 23 页，实际复查发现两个需要避免的问题。

- 第 14 页的 δ 变成方框。给 MathML 配支持相应字形的数学字体，重印后放大复查。
- Petersen 补证与第 17 页自测答案只印了折叠标题。打印前展开全部 details，再用 pdftotext 查找答案中的实际句子。

页数可以随内容调整。不要为了保持 23 页缩小字体。

浏览器受限时先完成本地解析、验图和数学检查，明确说清哪一步未完成。没有实际打开 PDF 就不能声称已经检查过打印效果。

## 交付前自检

### 教学结构

- [ ] 开头有三行重点卡，一个中心问题、回答它的定理或算法、定义的主次。
- [ ] 第一分钟有可以立刻执行的具体动作。
- [ ] 导图中心是问题，重点分支粗亮，其余分支淡。
- [ ] 各段时间相加正确，最费时处、停点和重读入口清楚。
- [ ] 思路总结注明「学完再回来对照」，定义能查到定理编号及作用。
- [ ] 灰字只认词，黑体定义有提示且马上用。
- [ ] 每个重要概念都能说出它的数学作用。
- [ ] 每个证明先分图后严证，标题写清对象、方向。
- [ ] 自测有答案和理由，也有识别错误推理方向的题。
- [ ] 最后一节是「拓展（非考点，休息时看）」且明示未经核实。

### 数学内容

- [ ] 按笔记逐项核对，再从习题倒查。样例核 Def 25.72 到 Thm 26.86，含 Ex 25.73 图册、Ex 26.84 棋盘、两条注记和未编号定义。换课重列清单。
- [ ] 核对假设、量词、必要与充分的方向、边界、反例和「尚不能判定」。
- [ ] 区分存在性证明、具体构造和高效算法。
- [ ] 所有数字、边表、路线、图上标号经过独立验算。
- [ ] 参考 `revise7308.py` 查含糊措辞。例如把「u 只与 y 相邻」改为「u 与 y 相邻、与 x 不相邻」。旧稿的逐字替换不要直接跑在新稿上。

### 文件与显示

- [ ] 逐张打开 PNG 检查，修正后重新查看。
- [ ] 核图片顺序、相对路径、锚点唯一、链接可达、表格列数、公式和粗体无残留标记。
- [ ] 参考 `validate_handout.py` 和 `check_local_handout.py`，把硬编码的 `/tmp/plot7308.py`、编号和数量换成本次数据。
- [ ] 预览脚本用的是公式占位文本，另查最终 MathML 和 PDF。
- [ ] PDF 逐页检查，补证和答案印得出来，数学符号无缺字。
- [ ] 按实际引用打包，重开做 `testzip()`、比文件清单和原始字节，不混入校样、日志或私密信息。
- [ ] 检查交付文件是否符合本次要求。样例 ZIP 只装 `handout.md` 和引用的 25 张 PNG。需要 PDF 时同时交付检查过的 PDF。
- [ ] 最终回复给文件位置、时间预算、已做检查和未完成项。

最后再替 Clifford 看一次。假如他今天只剩十分钟，打开第一页就该知道从哪里开始。假如他明天忘了证明，翻到那张分图就该知道第一笔怎么画。
