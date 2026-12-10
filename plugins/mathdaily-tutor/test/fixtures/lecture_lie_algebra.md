## 断点图（学习者容易卡住的地方）

4. **$[\,[,[\ ]]\]$ 记号迷路。**　三层括号的展开需要慢慢算一次才可信。

## 知识点一：从旋转群到“无穷小旋转”（来龙去脉）

在矩阵代数中我们早已习惯：乘法是矩阵乘，结合律 $(AB)C=A(BC)$ 是免费的。现在换一个问题。

**老方法遇到困难的地方。**　考虑三维旋转。绕 $z$ 轴转角 $\theta$ 的矩阵是

$$
R_z(\theta)=\begin{pmatrix}\cos\theta&-\sin\theta&0\\ \sin\theta&\cos\theta&0\\ 0&0&1\end{pmatrix}.
$$

两个旋转 $R_z(\theta)R_x(\phi)$ 与 $R_x(\phi)R_z(\theta)$ 一般不相等：**旋转不可交换**。于是想看“差异到底有多大”：

$$
R_z(\theta)R_x(\phi)-R_x(\phi)R_z(\theta)\neq 0.
$$

取 $\theta,\phi$ 极小，用 $\sin t\approx t,\ \cos t\approx 1$ 展开到一阶，差的**主导项**（二阶）恰好是

$$
\theta\phi\,(A B-B A),
$$

其中 $A,B$ 是两个“无穷小旋转”矩阵。也就是说：**交换子差 $AB-BA$ 度量了旋转不可交换的程度**。这就提示：在无穷小世界里，基本对象不再是旋转本身，而是无穷小旋转，基本运算不再是矩阵乘，而是括号。

顺带一句：这正是线性代数里“固定算子、换向量”的对照——那里我们固定 $T$ 换多项式，这里我们固定群、换它的切方向。切方向（无穷小旋转）才是新世界的主语。

**定义（李代数，tutor-built 顺序，与教材等价）。**　数域 $F$ 上的向量空间 $\mathfrak g$，配一个二元运算 $[\ ,\ ]:\mathfrak g\times\mathfrak g\to\mathfrak g$，满足：

## 知识点二：$\mathfrak{so}(3)$ 与三维叉积是同一个李代数

**动 3（来龙去脉）。**　三维斜对称矩阵（$A^\top=-A$）的全体记作 $\mathfrak{so}(3)$。每个无穷小旋转都是斜对称的（对 $R(\theta)\approx I+\theta A$ 求 $\theta=0$ 处的导数即得）。关键计算：若 $A^\top=-A,\ B^\top=-B$，则

$$
(AB-BA)^\top=B^\top A^\top-A^\top B^\top=BA-AB=-(AB-BA),
$$

**所以 $\mathfrak{so}(3)$ 对括号封闭**——交换子差没有把我们带出这个空间。这是它可以成为李代数的第一道关卡，而且是可验证的具体计算，不是规定。

取标准基（单位无穷小旋转）：

$$
L_x=\begin{pmatrix}0&0&0\\0&0&-1\\0&1&0\end{pmatrix},\quad
L_y=\begin{pmatrix}0&0&1\\0&0&0\\-1&0&0\end{pmatrix},\quad
L_z=\begin{pmatrix}0&-1&0\\1&0&0\\0&0&1\cdot0\end{pmatrix}
\text{（右上角修正为 }0\text{，仅取左上 }2\times2\text{）}.
$$
