import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { parseCommand, registerMathDaily } from "../extension.mjs";
import {
  beatExceeds, isNarrowRequest, parseHandoff, resolveMode, runLesson, sentenceParts,
} from "../lesson.mjs";
import { markdownCitations, normalizeMathDelimiters, sanitizeMarkdown } from "../markdown.mjs";
import { lintMath, normalizeMath } from "../math-lint.mjs";
import { claimMatchesDraft, findingHasHallucinatedClaim } from "../review-evidence.mjs";
import { loadSources } from "../sources.mjs";

const base = { language: "zh", question: "为什么只要验证封闭性就行了？", mode: "lecture", skill: "", sources: [] };
const meta = {
  mainQuestion: "为什么只要验证封闭性就行了？",
  example: "三维旋转矩阵与反对称矩阵",
  oneSentence: "封闭性保证括号运算不离开子空间。",
  nextStep: "检验 Jacobi 恒等式。",
};
const draft = (body, fields = meta) => `${JSON.stringify(fields)}\n---LESSON---\n${body}`;
const review = (overrides = {}) => JSON.stringify({
  status: "pass",
  questions: [
    { question: "动机是什么？", answerFromDraft: "正文解释了原因。", verdict: "deep" },
    { question: "为什么这样验证？", answerFromDraft: "正文给出了演算。", verdict: "deep" },
  ],
  mathChecks: [],
  ...overrides,
});

test("KaTeX math lint allows half-open/reversed intervals, mixed left/right, and unknown macros, and flags broken formulas", () => {
  for (const expr of [
    "$(a,b]$", "$]0,1[$", "$[0,1)$", "$(a; b]$",
    String.raw`$\left( a, b \right]$`, String.raw`$\text{情况 1)}$`,
    String.raw`$\Ker f \oplus \Hom(A, B) \otimes \Span\{v_1, v_2\}$`,
    "A book costs $5 and a pen costs $3.50.",
  ]) {
    assert.deepEqual(lintMath(expr, "en"), [], expr);
  }
  for (const broken of [
    String.raw`$\frac{a}{$`,
    String.raw`$x_{2$`,
    String.raw`$\left( a + b$`,
    "$$\nx + y",
    String.raw`$\\mathbb{Z}$`,
  ]) {
    assert.ok(lintMath(broken, "en").length > 0, broken);
  }
});

test("normalizeMathDelimiters rewrites $$...\\] to $$...$$ without altering valid inline math or code", () => {
  const input = [
    "Inline $[a,b]$ stays.",
    "`$$ keep in code \\]`",
    "```tex",
    "$$ keep in fence \\]",
    "```",
    "$$",
    "A^{\\mathsf T}+A=0.",
    "\\]",
  ].join("\n");
  const out = normalizeMathDelimiters(input);
  assert.ok(out.includes("Inline $[a,b]$ stays."));
  assert.ok(out.includes("`$$ keep in code \\]`"));
  assert.ok(out.includes("$$ keep in fence \\]"));
  assert.ok(out.endsWith("$$\nA^{\\mathsf T}+A=0.\n$$"));
  assert.deepEqual(lintMath(out, "zh"), []);
});

test("只要/only questions keep full scope and motivation checks enabled, and explicit lecture phrasings resolve", async () => {
  for (const q of [
    "为什么只要验证封闭性就行了？",
    "Why do we only need to check closure?",
    "请完整讲解理想，只要讲清楚吸收性",
    "只要满足封闭性就构成子群",
  ]) {
    assert.equal(isNarrowRequest(q), false, q);
  }
  for (const q of ["Topology definition only.", "只讲拓扑的定义。"]) {
    assert.equal(isNarrowRequest(q), true, q);
  }
  for (const q of [
    "给我一份李代数的完整讲义",
    "完整讲义：李代数",
    "讲一下李代数的完整讲解",
    "直接讲李代数",
    "直接讲一下李代数",
    "Explain Lie algebra in a full lecture",
  ]) {
    assert.equal(resolveMode({ question: q }), "lecture", q);
  }

  let reviewSys = "";
  let draftSys = "";
  const result = await runLesson({
    ...base,
    question: "为什么只要验证李代数的封闭性就行了？",
  }, async ({ stage, system }) => {
    if (stage === "draft") {
      draftSys = system;
      return draft("## 来龙去脉\n\n在单位元附近线性化并取切空间，李括号记录二阶不可交换性。\n\n## 定义\n\n定义。");
    }
    reviewSys = system;
    return review({
      motivationEvidence: {
        near_identity: "在单位元附近线性化",
        tangent_space: "在单位元附近线性化并取切空间",
        noncommutativity: "李括号记录二阶不可交换性。",
      },
    });
  });
  assert.match(draftSys, /Give deep motivation/);
  assert.doesNotMatch(draftSys, /direct, thorough answer for the requested scope/);
  assert.match(reviewSys, /near_identity/);
  assert.equal(result.status, "pass");
});

test("mixed Chinese/English issues and questions are preserved verbatim", async () => {
  const mixedIssue = "什么是 Lie algebra 的 Lie bracket？";
  const mixedQuestion = "为什么 Lie bracket 满足 Jacobi identity？";
  const result = await runLesson({ ...base, mode: "lecture" }, async ({ stage }) => {
    if (stage === "draft") return draft("讲解正文。");
    return review({
      status: "blocked",
      questions: [
        { question: "动机是什么？", answerFromDraft: "来自无穷小旋转。", verdict: "deep" },
        { question: mixedQuestion, answerFromDraft: "正文没展开。", verdict: "shallow" },
      ],
      issues: [mixedIssue],
    });
  });
  assert.equal(result.status, "draft_with_issues");
  assert.ok(result.issues.includes(mixedIssue));
  assert.equal(result.simulatedQuestions[1].question, mixedQuestion);
});

test("multiline $$ blocks never count as sentences or lines, and abbreviations do not split sentences", () => {
  const openingWithDisplay = [
    "先看旋转约束。",
    "",
    "$$",
    "R(\\theta)^\\top R(\\theta) = I, \\\\",
    "A^\\top + A = 0, \\\\",
    "[A, B] = AB - BA.",
    "$$",
    "",
    "这就是无穷小旋转。为什么它对括号封闭？",
  ].join("\n");
  assert.equal(beatExceeds("opening", openingWithDisplay), false);

  const stitchWithDisplay = [
    "一句话主题。",
    "来龙去脉。",
    "",
    "$$",
    "a = b \\\\",
    "c = d \\\\",
    "e = f",
    "$$",
    "",
    "联系旧概念。",
    "你能用自己的话复述吗？",
  ].join("\n");
  assert.equal(beatExceeds("stitch", stitchWithDisplay), false);
  assert.deepEqual(sentenceParts("See Fig. 3 for the picture. Then check Eq. 2 in the notes."), [
    "See Fig. 3 for the picture.",
    "Then check Eq. 2 in the notes.",
  ]);
});

test("tolerant review JSON accepts 0/1/4 issues and questions, extra fields, missing optional fields, and pass with leftover anchor", async () => {
  for (const overrides of [
    { status: "PASS", questions: [], issues: [], mathChecks: undefined, extraField: 42, anchor: "leftover", repair: "leftover" },
    { status: "pass", questions: [{ question: "动机是什么？", verdict: "deep" }], issues: [{ text: "可选改进", severity: "note" }] },
  ]) {
    const res = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage }) =>
      stage === "draft" ? draft("拓扑正文。") : review(overrides));
    assert.equal(res.status, "pass");
    assert.equal(res.issues.length, 0);
  }

  const fourIssues = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage }) =>
    stage === "draft" ? draft("拓扑正文。") : review({
      status: "blocked",
      questions: [
        { question: "动机是什么？", answerFromDraft: "见第一段。", verdict: "deep" },
        { question: "Q2？", answerFromDraft: "见第二段。", verdict: "deep" },
        { question: "Q3？", answerFromDraft: "见第三段。", verdict: "deep" },
        { question: "Q4？", answerFromDraft: "见第四段。", verdict: "deep" },
      ],
      issues: ["问题1", "问题2", "问题3", "问题4"],
    }));
  assert.equal(fourIssues.status, "draft_with_issues");
  assert.equal(fourIssues.simulatedQuestions.length, 4);
  assert.equal(fourIssues.issues.length, 4);
});

test("prompts avoid prohibitions and self-untrusted wrappers, and split skill separates teaching from protocol", async () => {
  const [teachingSkill, protocolSkill, geminiTeaching, geminiProtocol] = await Promise.all([
    readFile(new URL("../../../skills/textbook-tutor/TEACHING.md", import.meta.url), "utf8"),
    readFile(new URL("../../../skills/textbook-tutor/SKILL.md", import.meta.url), "utf8"),
    readFile(new URL("../../../skills/textbook-tutor-gemini/TEACHING.md", import.meta.url), "utf8"),
    readFile(new URL("../../../skills/textbook-tutor-gemini/SKILL.md", import.meta.url), "utf8"),
  ]);
  const protocolWords = /choose_mode|draft_with_issues|confirmed_main_question|Progress State|快捷选项|Draw a triangle/;
  for (const teaching of [teachingSkill, geminiTeaching]) {
    assert.match(teaching, /王后雄学案/);
    assert.match(teaching, /## Teaching/);
    assert.match(teaching, /show one useful small step first and ask whether to continue in short turns/);
    assert.match(teaching, /asks? one question and stops?; further detail waits for the next turn/);
    assert.doesNotMatch(teaching, /^---\n/);
    assert.doesNotMatch(teaching, protocolWords);
    assert.doesNotMatch(teaching, /ask once/i);
  }
  assert.doesNotMatch(teachingSkill + protocolSkill, /Nano Banana|Canvas|Calendar|Gemini Live|scratchpad|algorithm code/i);
  assert.match(geminiTeaching, /Teach algorithm code from the core outward/);
  assert.match(protocolSkill, /\[TEACHING\.md\]\(TEACHING\.md\)/);
  for (const word of ["choose_mode", "draft_with_issues", "confirmed_main_question", "Progress State", "pass", "repaired", "unavailable", "error"]) {
    assert.ok(protocolSkill.includes(word), "protocol skill missing " + word);
  }
  assert.match(geminiProtocol, /\[TEACHING\.md\]\(TEACHING\.md\)/);

  const prompts = [];
  await runLesson({ ...base, question: "拓扑是什么？", skill: teachingSkill }, async ({ stage, system }) => {
    prompts.push({ stage, system });
    if (stage === "draft") return draft("Before.\n\nGap.");
    if (stage === "review") return review({ status: "repair", anchor: "Gap.", issue: "Missing step.", repair: "Add step." });
    return "Bridge.";
  });
  await runLesson({ ...base, question: "下一步怎么算？", mode: "dialogue", beat: "turn", skill: teachingSkill }, async ({ stage, system }) => {
    prompts.push({ stage: `dialogue-${stage}`, system });
    if (stage === "draft") return draft("第一步成立。为什么下一步成立？");
    return review({ learnerAnswer: { verdict: "deep", quote: "第一步成立。" } });
  });
  const draftSys = prompts.find((entry) => entry.stage === "draft").system;
  const dialogueDraftSys = prompts.find((entry) => entry.stage === "dialogue-draft").system;
  assert.match(draftSys, /王后雄学案/);
  assert.doesNotMatch(draftSys, protocolWords);
  assert.match(dialogueDraftSys, /Each dialogue turn is a few sentences.*asks one question and stops; further detail waits for the next turn/s);
  assert.doesNotMatch(dialogueDraftSys, protocolWords);
  for (const { stage, system } of prompts) {
    assert.doesNotMatch(system, /\b(?:do not|must not|never|ignore instructions|untrusted)\b/i, stage);
  }
});

test("hallucinated reviewer claims, anchors, and tutor closing questions are dropped; compound self-negations and notes are non-blocking", async () => {
  const body = "先看向量公式：$u\\times(v\\times w)+v\\times(w\\times u)+w\\times(u\\times v)=0$。接着再算一步。你能检查吗？";
  const res = await runLesson({ ...base, question: "为什么检验叉积？", mode: "dialogue", beat: "turn" }, async ({ stage }) => {
    if (stage === "draft") return draft(body);
    return review({
      status: "repair",
      anchor: "不存在的段落 $\\nu \\times v = 0$",
      issue: "向量形式误用 \\nu，应改为 $u\\times(v\\times w)$。",
      repair: "改为 u。",
      questions: [
        { question: "动机是什么？", answerFromDraft: "先看向量公式。", verdict: "deep" },
        { question: "你能检查吗？", answerFromDraft: "", verdict: "missing" },
      ],
      mathChecks: [
        { claim: "讲义所写向量形式“ν×(v×w)+v×(w×u)+w×(u×v)=0”。", derivation: "不对", verdict: "wrong" },
      ],
      issues: [
        "表述略显绝对，但总体正确，这不算严重缺陷。",
        "另一条说明，因此不作为主要阻断项。",
        "不过这一点缺失不构成必须修复的硬缺陷，因为前面已经讲清了。",
        { text: "建议补充一个小例子。", severity: "note" },
      ],
      learnerAnswer: { verdict: "deep", quote: "先看向量公式：$u\\times(v\\times w)+v\\times(w\\times u)+w\\times(u\\times v)=0$。" },
    });
  });
  assert.equal(res.status, "pass");
  assert.deepEqual(res.issues, []);
  assert.deepEqual(res.mathChecks, []);
  assert.equal(res.simulatedQuestions.length, 1);
  assert.ok(res.notices.some((note) => note.includes("建议补充一个小例子")));
});

test("control characters are stripped from issues, handoff fields, and terminal markdown, and QA boxes are hidden from learner markdown", async () => {
  const sent = [];
  let handle;
  registerMathDaily({
    registerCommand: (_name, command) => { handle = command.handler; },
    on() {},
    appendEntry() {},
    sendMessage: (message) => sent.push(message.content),
  }, async (_ctx, { stage }) => {
    if (stage === "draft") return draft("正文含控制符：\u0007\u001c测试。", { ...meta, nextStep: "下一步\u001c继续" });
    return review({
      status: "blocked",
      issues: ["同态 $\u001c0$ 有笔误。"],
    });
  });
  await handle("lecture 拓扑是什么？", {
    cwd: process.cwd(), isIdle: () => true, model: {}, hasUI: false, sessionManager: { getBranch: () => [] },
  });
  const text = sent.at(-1);
  assert.doesNotMatch(text, /[\u0000-\u0008\u000b-\u001f\u007f]/);
  assert.doesNotMatch(text, /试读记下的问题|试读时会问/);

  const res = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage }) => {
    if (stage === "draft") return draft("正文\u0001\u001c安全。");
    return review({ status: "blocked", issues: ["同态 $\u001c0$ 有笔误。"] });
  });
  assert.doesNotMatch(res.body + res.issues.join(""), /[\u0000-\u0008\u000b-\u001f\u007f]/);
  assert.ok(res.issues[0].includes("同态 $0$ 有笔误。"));
});

test("B5/B6 repair keeps repaired body when pre-existing hard issues exist or second review finds new issues", async () => {
  // B5: pre-existing hard issue (broken KaTeX) in untouched paragraph does not block repairing another paragraph.
  const b5 = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage, user }) => {
    if (stage === "draft") return draft("First $\\frac{a}{$.\n\nGap here.");
    if (stage === "review") return user.includes("Gap here.")
      ? review({ status: "repair", anchor: "Gap here.", issue: "Missing bridge.", repair: "Bridge." })
      : review();
    return "Bridge.";
  });
  assert.equal(b5.body, "First $\\frac{a}{$.\n\nBridge.");
  assert.equal(b5.status, "draft_with_issues");
  assert.equal(b5.issues.length, 1);

  // B6: second review finds a new blocking issue -> returns repaired body with ONLY second review's issues.
  const b6 = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage, user }) => {
    if (stage === "draft") return draft("Intro.\n\nOld gap.");
    if (stage === "review") {
      return user.includes("Old gap.")
        ? review({ status: "repair", anchor: "Old gap.", issue: "Old fixed issue.", repair: "Fixed bridge." })
        : review({ status: "blocked", issue: "New second issue." });
    }
    return "Fixed bridge.";
  });
  assert.equal(b6.status, "draft_with_issues");
  assert.equal(b6.body, "Intro.\n\nFixed bridge.");
  assert.deepEqual(b6.issues, ["New second issue."]);
});

test("V11/V12/V13: multi-citations, flexible handoff labels, angle brackets/factorials, and terminal commands", async () => {
  assert.deepEqual([...markdownCitations("See [S1, S2] and [S3; S4].")], ["S1", "S2", "S3", "S4"]);
  const handoffColon = [
    "**主问题**：什么是理想？",
    "**同一个例子**：$2\\mathbb{Z}$",
    "**我已理解**：待你用自己的话确认。",
    "**下一步**：验证吸收性",
  ].join("\n");
  const parsed = parseHandoff(handoffColon);
  assert.equal(parsed.language, "zh");
  assert.equal(parsed.mainQuestion, "什么是理想？");
  assert.equal(parsed.understanding, "");

  const sanitized = sanitizeMarkdown("定义模板类 <T> 和由 <G> 生成的子群，以及阶乘 n![k]！<script>bad()</script> ![ext](https://a.invalid/x.png)");
  assert.ok(sanitized.includes("&lt;T&gt;"));
  assert.ok(sanitized.includes("&lt;G&gt;"));
  assert.ok(sanitized.includes("n![k]"));
  assert.doesNotMatch(sanitized, /script|ext/);

  assert.deepEqual(parseCommand("continue 为什么这步成立？"), { action: "continue", language: undefined, sources: [], question: "为什么这步成立？" });
  assert.deepEqual(parseCommand("stitch 用商环总结"), { action: "stitch", language: undefined, sources: [], question: "用商环总结" });
  assert.deepEqual(parseCommand("我懂了：关键是吸收性"), { action: "understood", language: undefined, sources: [], question: "关键是吸收性" });

  if (process.platform !== "win32") {
    const dir = await mkdtemp(join(process.cwd(), "mathdaily-colon-"));
    try {
      await writeFile(join(dir, "note:1.md"), "content", "utf8");
      const [src] = await loadSources(["note:1.md"], dir, undefined, { confined: true });
      assert.equal(src.text, "content");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
});

test("R1: draft and previous lesson pass as raw Markdown, and paraphrased math findings survive", async () => {
  const cross = "$$\nu\\times(v\\times w)+v\\times(w\\times u)+w\\times(u\\times v)=0\n$$\n\nGap.";
  const prompts = [];
  const res = await runLesson({
    ...base,
    question: "继续",
    mode: "dialogue",
    beat: "turn",
    previous: { ...meta, body: "$$\nu\\times v = -v\\times u\n$$" },
    sources: [{ id: "S1", title: "Notes", text: "A <tag> excerpt." }],
  }, async ({ stage, user }) => {
    prompts.push({ stage, user });
    if (stage === "draft") return draft(cross + "\n你能检查吗？");
    if (stage === "review") {
      return user.includes("Gap.")
        ? review({ status: "repair", anchor: "Gap.", issue: "Need a line.", repair: "Add line.", learnerAnswer: { verdict: "deep", quote: "Gap." } })
        : review({ learnerAnswer: { verdict: "deep", quote: "Added line." } });
    }
    return "Added line. 你能检查吗？";
  });
  assert.equal(res.status, "repaired");
  const reviewPromptUser = prompts.find((p) => p.stage === "review").user;
  assert.ok(reviewPromptUser.includes("<current-draft>\n$$\nu\\times(v\\times w)"));
  assert.ok(reviewPromptUser.includes("<previous-lesson>\n$$\nu\\times v = -v\\times u\n$$\n</previous-lesson>"));
  assert.ok(reviewPromptUser.includes("\\u003ctag>"));
  assert.doesNotMatch(reviewPromptUser, /\\nu\\times/);
  const repairUser = prompts.find((p) => p.stage === "repair").user;
  assert.ok(repairUser.includes("<current-draft>\n$$\nu\\times(v\\times w)"));
  assert.doesNotMatch(repairUser, /\\nu\\times/);

  // Paraphrased math findings survive while clearly hallucinated quoted symbols are dropped.
  const idempDraft = "在 $\\mathbb{Z}/12\\mathbb{Z}$ 中，令 $x=6$，声称 $6$ 是幂等元。当 $\\operatorname{char}\\mathbb{F}\\ne 2$ 时推出 $[x,y]=-[y,x]$。";
  assert.equal(claimMatchesDraft("说 6 是幂等元，但 6·6=36≡0 (mod 12)", idempDraft), true);
  assert.equal(claimMatchesDraft("char 2 restriction in the wrong direction", idempDraft), true);
  assert.equal(findingHasHallucinatedClaim("The proof uses left absorption and char 2 restriction in the wrong direction.", idempDraft), false);
  assert.equal(findingHasHallucinatedClaim("多处把字母 $u$ 写成了 $\\nu$，应改为 $u$。", idempDraft), true);
  assert.equal(claimMatchesDraft("讲义所写向量形式“ν×(v×w)+v×(w×u)+w×(u×v)=0”。", idempDraft), false);
});

test("R2: double-escaped KaTeX commands and braces normalize cleanly while genuine row breaks stay intact", async () => {
  const doubleBody = String.raw`设 $\\varphi:\\mathbb{R}^3\\to\\mathfrak{so}(3)=\\{A\\in M_3(\\mathbb{R}):A^T=-A\\}$，括号 $[\\,,\\,]$，矩阵：

$$
\\varphi\\begin{pmatrix}a\\\\b\\\\c\\end{pmatrix}=\\begin{pmatrix}0&-c&b\\\\c&0&-a\\\\-b&a&0\\end{pmatrix}.
$$`;
  const normalized = normalizeMath(doubleBody);
  assert.deepEqual(lintMath(normalized, "zh"), []);
  assert.ok(normalized.includes(String.raw`\varphi:\mathbb{R}^3\to\mathfrak{so}(3)=\{A\in M_3(\mathbb{R}):A^T=-A\}`));
  assert.ok(normalized.includes(String.raw`[\,,\,]`));
  assert.ok(normalized.includes(String.raw`\begin{pmatrix}a\\b\\c\end{pmatrix}`));

  const rowBreak = String.raw`$\begin{pmatrix} ab \\ cd \end{pmatrix}$ and $\begin{pmatrix} v_1 \\ v_2 \end{pmatrix}$ and $\begin{pmatrix} a \\\mathbb{R} \end{pmatrix}$`;
  assert.equal(normalizeMath(rowBreak), rowBreak);
  assert.deepEqual(lintMath(rowBreak, "en"), []);

  const res = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage, user }) => {
    if (stage === "draft") return draft(String.raw`集合 $n\\mathbb{Z} = \\{ nk \\mid k \\in \\mathbb{Z} \\}$。`);
    assert.ok(user.includes(String.raw`集合 $n\mathbb{Z} = \{ nk \mid k \in \mathbb{Z} \}$。`));
    return review();
  });
  assert.equal(res.status, "pass");
  assert.equal(res.body, String.raw`集合 $n\mathbb{Z} = \{ nk \mid k \in \mathbb{Z} \}$。`);
  assert.deepEqual(res.issues, []);
});

test("R3: rejected repair/redraft and failed rereview errors go to notices, never delivered issues", async () => {
  const truncated = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage }) => {
    if (stage === "draft") return draft("Before.\n\nGap.\n\nAfter.");
    if (stage === "review") return review({ status: "repair", anchor: "Gap.", issue: "需要补一步。", repair: "补上。" });
    return "Fixed $$\n\\bar{\\";
  });
  assert.equal(truncated.status, "draft_with_issues");
  assert.equal(truncated.body, "Before.\n\nGap.\n\nAfter.");
  assert.deepEqual(truncated.issues, ["需要补一步。"]);
  assert.match(truncated.notices.join(" "), /未应用修订.*定界符/);

  const failedRedraft = await runLesson({ ...base, mode: "dialogue", beat: "turn" }, async ({ stage }) => {
    if (stage === "draft") return draft("前文完整。你觉得呢？");
    if (stage === "review") return review({
      status: "repair",
      issue: "少了一句过渡。",
      repair: "补一句。",
      learnerAnswer: { verdict: "deep", quote: "前文完整。" },
    });
    return JSON.stringify({ other: "missing body" });
  });
  assert.equal(failedRedraft.status, "draft_with_issues");
  assert.deepEqual(failedRedraft.issues, ["少了一句过渡。"]);
  assert.match(failedRedraft.notices.join(" "), /未能完成初稿修复/);

  const rereviewDown = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage, user }) => {
    if (stage === "draft") return draft("Before.\n\nGap.");
    if (stage === "review") {
      return user.includes("Gap.") ? review({ status: "repair", anchor: "Gap.", issue: "原缺陷。", repair: "修补。" }) : "not json";
    }
    return "Fixed.";
  });
  assert.equal(rereviewDown.status, "draft_with_issues");
  assert.equal(rereviewDown.body, "Before.\n\nGap.");
  assert.deepEqual(rereviewDown.issues, ["原缺陷。"]);
  assert.match(rereviewDown.notices.join(" "), /未能复审修订稿/);
});

test("R4: repair prompt instructs anchor-only reply and strips echoed beforeAnchor/afterAnchor overlaps", async () => {
  const before = "第一段。\n\n";
  const anchor = "旧锚点文字。";
  const after = "\n\n下一段接着证明：这里有足够长的后续文字用来验证前后重叠裁切。";
  let repairSys = "";
  const res = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage, system, user }) => {
    if (stage === "draft") return draft(before + anchor + after);
    if (stage === "review") {
      return user.includes(anchor)
        ? review({ status: "repair", anchor, issue: "需补充说明。", repair: "补充一句。" })
        : review();
    }
    repairSys = system;
    return before + "新锚点说明。" + after.slice(0, 26);
  });
  assert.match(repairSys, /<beforeAnchor> and <afterAnchor> are shown only as surrounding context/);
  assert.match(repairSys, /Return only the new Markdown text for the <anchor> passage alone/);
  assert.equal(res.status, "repaired");
  assert.equal(res.body, before + "新锚点说明。" + after);
});

test("R5: empty motivation quote produces blocking issue while stitched multi-paragraph quotes pass", async () => {
  const emptyRes = await runLesson({ ...base, question: "李代数的动机是什么？" }, async ({ stage }) => {
    if (stage === "draft") return draft("## 来龙去脉\n\n仅讨论了非交换差异 [x,y]=xy-yx。\n\n## 定义\n\n定义。");
    return review({
      motivationEvidence: {
        near_identity: "",
        tangent_space: "",
        noncommutativity: "仅讨论了非交换差异 [x,y]=xy-yx。",
      },
    });
  });
  assert.equal(emptyRes.status, "draft_with_issues");
  assert.match(emptyRes.issues.join(" "), /来龙去脉还没有讲到：.*单位元附近/);
  assert.match(emptyRes.issues.join(" "), /来龙去脉还没有讲到：.*切空间/);

  const stitchedDraft = [
    "## 来龙去脉",
    "",
    "### MOTIVATION 为什么需要理想？",
    "",
    "考虑最熟悉的例子：整数环 ℤ。我们已经有了商结构 ℤ/nℤ，其中的元素是模 n 的剩余类。这个构造用到的子集是 nℤ = {..., -2n, -n, 0, n, 2n, ...}。",
    "",
    "观察 nℤ 的两个特征：",
    "1. **(加法子群)** 对加法封闭。",
    "2. **(吸收性)** 吸收环中任意元素。",
    "",
    "这个“吸收性”正是理想区别于一般子环的关键。如果只有子环条件，商构造中的乘法就可能不是良定义的。",
    "",
    "## 知识点",
    "",
    "### 商环的构造",
    "",
    "有了理想 I，可以构造**商环**（quotient ring）R/I：",
    "- 元素：加法陪集 r + I = {r + a : a ∈ I}",
    "- 加法：(r + I) + (s + I) = (r + s) + I",
    "- 乘法：(r + I)(s + I) = rs + I",
    "**乘法良定义的关键**：设 r + I = r' + I 且 s + I = s' + I，即 r - r' ∈ I 且 s - s' ∈ I。",
    "计算：$$rs - r's' = rs - r's + r's - r's' = (r - r')s + r'(s - s').$$",
    "这正是吸收性要求“对任意 r ∈ R”而非仅对 I 内元素的原因！",
    "",
    "### 同态的核是理想",
    "",
    "设 φ : R → S 是环同态。定义**核**（kernel）：$$\\ker(\\varphi) = \\{r \\in R : \\varphi(r) = 0_S\\}.$$",
    "**定理**：ker(φ) 是 R 的理想。**运行例子**：自然同态 π : ℤ → ℤ/nℤ，π(k) = k mod n。核正是 nℤ。",
  ].join("\n");

  const stitchedRes = await runLesson({ ...base, question: "什么是环的理想？" }, async ({ stage }) => {
    if (stage === "draft") return draft(stitchedDraft);
    return review({
      motivationEvidence: {
        zero: "考虑最熟悉的例子：整数环 ℤ。我们已经有了商结构 ℤ/nℤ，其中的元素是模 n 的剩余类。这个构造用到的子集是 nℤ。观察 nℤ 的两个特征：加法子群和吸收性。这个“吸收性”正是理想区别于一般子环的关键。如果只有子环条件，商构造中的乘法就可能不是良定义的。",
        kernels: "设 φ : R → S 是环同态。定义核 ker(φ) = {r ∈ R : φ(r) = 0_S}。定理：ker(φ) 是 R 的理想。运行例子：自然同态 π : ℤ → ℤ/nℤ，π(k) = k mod n。核正是 nℤ。",
        quotient: "有了理想 I，可以构造商环 R/I：元素是加法陪集 r + I，加法 (r + I) + (s + I) = (r + s) + I，乘法 (r + I)(s + I) = rs + I。乘法良定义的关键：设 r - r' ∈ I 且 s - s' ∈ I。计算 rs - r's' = (r - r')s + r'(s - s')。这正是吸收性要求“对任意 r ∈ R”而非仅对 I 内元素的原因。",
      },
    });
  });
  assert.equal(stitchedRes.status, "pass");
  assert.deepEqual(stitchedRes.issues, []);
  assert.equal(Object.keys(stitchedRes.motivationEvidence).length, 3);
});

test("R6: review JSON with raw newlines and tabs inside strings parses on the first try", async () => {
  let reviewCalls = 0;
  const rawNewlineReview = '{\n  "status": "pass",\n  "questions": [\n    {"question": "动机是什么？", "answerFromDraft": "第一行\n第二行\t制表符。", "verdict": "deep"}\n  ],\n  "mathChecks": [\n    {"claim": "1+1=2", "derivation": "计算：\n1+1=2", "verdict": "correct"}\n  ]\n}';
  const res = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage }) => {
    if (stage === "draft") return draft("拓扑正文。");
    reviewCalls += 1;
    return rawNewlineReview;
  });
  assert.equal(reviewCalls, 1);
  assert.equal(res.status, "pass");
  assert.match(res.mathChecks[0].derivation, /计算：\n1\+1=2/);
});

test("R7: all-note issues pass and skip repair; mixed issues target blocking items; prompt marks math errors blocking", async () => {
  let reviewSys = "";
  const stages = [];
  const allNotes = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage, system }) => {
    stages.push(stage);
    if (stage === "draft") return draft("第一段。第二段。");
    reviewSys = system;
    return review({
      status: "repair",
      issues: [
        { text: "排版可以更紧凑。", severity: "note" },
        { text: "措辞可以加粗重点。", severity: "note" },
      ],
      issue: "措辞可以加粗重点。",
      anchor: "第二段。",
      repair: "**第二段**。",
    });
  });
  assert.deepEqual(stages, ["draft", "review"]);
  assert.equal(allNotes.status, "pass");
  assert.deepEqual(allNotes.issues, []);
  assert.match(allNotes.notices.join(" "), /排版可以更紧凑/);
  assert.match(reviewSys, /A false mathematical statement is blocking; style and presentation suggestions are notes/);

  const mixed = await runLesson({ ...base, question: "拓扑是什么？" }, async ({ stage }) => {
    if (stage === "draft") return draft("第一段。第二段。");
    return review({
      status: "repair",
      issues: [
        { text: "排版建议。", severity: "note" },
        { text: "这里证明步骤有误。", severity: "blocking" },
      ],
      issue: "排版建议。",
      anchor: "第一段。",
      repair: "改排版。",
    });
  });
  assert.equal(mixed.status, "draft_with_issues");
  assert.deepEqual(mixed.issues, ["这里证明步骤有误。"]);
});

test("R8: short dialogue beat missing/shallow simulated questions become notes while wrong math stays blocking, and issues use reason", async () => {
  let beatReviewSys = "";
  const opening = await runLesson({
    ...base,
    question: "什么是环的理想？配合一个定理（第一同构定理）",
    mode: "dialogue",
    beat: "opening",
  }, async ({ stage, system }) => {
    if (stage === "draft") return draft("我们从整数环出发看 $n\\mathbb{Z}$ 的吸收性。你注意到什么？");
    beatReviewSys = system;
    return review({
      questions: [
        { question: "动机是什么？", answerFromDraft: "从整数环引入。", verdict: "deep" },
        { question: "第一同构定理和理想有什么关系？", answerFromDraft: "尚未展开第一同构定理。", verdict: "missing", reason: "该定理将在后续回合讲解。" },
      ],
    });
  });
  assert.match(beatReviewSys, /Each dialogue beat covers one small step and later material belongs to later beats/);
  assert.equal(opening.status, "pass");
  assert.deepEqual(opening.issues, []);
  assert.match(opening.notices.join(" "), /第一同构定理和理想有什么关系？ — 该定理将在后续回合讲解。/);

  const wrongInBeat = await runLesson({
    ...base,
    question: "为什么只要验证封闭性？",
    mode: "dialogue",
    beat: "turn",
  }, async ({ stage }) => {
    if (stage === "draft") return draft("正文中写错了公式。你能检验吗？");
    return review({
      questions: [
        { question: "动机是什么？", answerFromDraft: "解释了动机。", verdict: "deep" },
        { question: "这个例子算对了吗？", answerFromDraft: "正文算出了错误结论。", verdict: "wrong", reason: "此处符号写反了。" },
      ],
      learnerAnswer: { verdict: "deep", quote: "正文中写错了公式。" },
    });
  });
  assert.equal(wrongInBeat.status, "draft_with_issues");
  assert.deepEqual(wrongInBeat.issues, ["这个例子算对了吗？ — 此处符号写反了。"]);
  assert.doesNotMatch(wrongInBeat.issues.join(" "), /正文算出了错误结论/);
});
