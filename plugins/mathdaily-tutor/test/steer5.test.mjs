import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { registerMathDaily } from "../extension.mjs";
import { findAnchor, formatIssues, lessonTimeoutSeconds, parseHandoff, replacementAllowed, runLesson } from "../lesson.mjs";
import { lintMath } from "../math-lint.mjs";
import { citationIds, citedSources } from "../sources.mjs";

const fixture = JSON.parse(await readFile(new URL("./fixtures/steer5-retest.json", import.meta.url), "utf8"));
const base = { question: "Why change this method?", language: "en", mode: "lecture", skill: "Teach with one running example." };
const fields = { mainQuestion: base.question, example: "The running example", oneSentence: "The theme.", nextStep: "Check the next case.", leansOnEarlier: true };
const draft = (body, meta = fields) => `${JSON.stringify(meta)}\n---LESSON---\n${body}`;
const enQuestions = [
  { question: "What is the motivation?", answerFromDraft: "It finds the missing step.", verdict: "deep" },
  { question: "Why does this work?", answerFromDraft: "The draft shows the calculation.", verdict: "deep" },
];
const zhQuestions = [
  { question: "动机是什么？", answerFromDraft: "正文说明了需要这一步的原因。", verdict: "deep" },
  { question: "这一步怎么做？", answerFromDraft: "正文给出了演算。", verdict: "deep" },
];
const review = (overrides) => JSON.stringify({ status: "pass", questions: enQuestions, mathChecks: [], ...overrides });
const propose = (anchor, overrides) => review({ status: "repair", anchor, issue: "A missing step.", repair: "Show the intermediate calculation.", ...overrides });
const contextFrom = (user) => JSON.parse(user.split("\n\n")[0]);

function terminal(generate) {
  let handle;
  const entries = [];
  const messages = [];
  const ctx = { cwd: process.cwd(), isIdle: () => true, model: {}, hasUI: false, sessionManager: { getBranch: () => entries } };
  registerMathDaily({
    registerCommand: (_name, command) => { handle = command.handler; },
    on() {},
    appendEntry: (customType, data) => entries.push({ type: "custom", customType, data }),
    sendMessage: (message) => messages.push(message.content),
  }, generate);
  return { handle, ctx, entries, messages };
}

test("terminal guide input starts new topics clean and continue keeps learner wording", async () => {
  const requests = [];
  const { handle, ctx, entries } = terminal(async (_ctx, { stage, user }) => {
    const context = contextFrom(user);
    requests.push({ stage, context });
    if (stage === "review") return review({ learnerAnswer: { verdict: "deep", quote: "Check this one case." } });
    return draft(context.beat === "turn" ? "Check this one case. The comparison holds. Which term changes?"
      : "Start with this case. Which term changes?", { ...fields, mainQuestion: context.task });
  });

  await handle("dialogue Old topic", ctx);
  await handle("understood My exact wording for the old topic", ctx);
  await handle("continue", ctx);
  assert.equal(entries.at(-1).data.understanding, "My exact wording for the old topic");
  assert.equal(requests.at(-2).context.continuation.establishedLearnerWording, entries.at(-1).data.understanding);
  await handle("guide", { ...ctx, hasUI: true, ui: { input: async () => "Different topic", setStatus() {} } });
  assert.deepEqual(requests.slice(-2).map(({ context }) => [context.task, context.beat, context.continuation]), [
    ["Different topic", "opening", null], ["Different topic", "opening", null],
  ]);
  assert.equal(entries.at(-1).data.mainQuestion, "Different topic");
  assert.equal(entries.at(-1).data.understanding, "");
});

test("only visible Markdown prose counts toward source validation", async () => {
  const hidden = [
    "```md\n[S1] [S7]\n```", "~~~\n[S1] [S7]\n~~~~", "    [S1] [S7]", "\t[S1] [S7]",
    "- A list item.\n\n      [S1] [S7]", "-     [S1] [S7]", "> >     [S1] [S7]",
    "- > ```md\n  > [S1] [S7]\n  > ```",
    "`[S1] [S7]`", "``text ` [S1] [S7]` text``", "<!-- [S1]\n~~~\n[S7] -->",
    "[link](https://example.test/a([S1]) '[S7] (title')", "<https://example.test/[S1]/[S7]>",
    '[S1]: /[S7]\n  "[S7]"', "[S7]:\n  <path/[S1]>", "[label][S7]\n\n[S7]: /x/[S1]",
    '> [S1]:\n>   /[S7] "title [S7]\n>   more [S7]"',
    "![image [S1]](/img/[S7])", "![image [S1]][pic]\n\n[pic]: /img/[S7]",
    '[![image [S1]](/img/[S7])](https://example.test)',
    '<span title="[S1] > [S7]" data-citation=[S7]>visible</span>',
    String.raw`\[S1] \[S7]`,
  ];
  for (const snippet of hidden) assert.deepEqual([...citationIds(snippet)], [], snippet);
  const visible = [
    "# Heading [S1]", "Ordinary text [S2].", "- List [S3]", "  - Nested list [S4]",
    "> Quoted [S5]", "| Cell [S6] |", "| --- |", "| Another [S7] |",
    "<span title='[S99]'>Text [S8]</span>", "[label [S9]](/hidden/[S99])", String.raw`\\[S10]`,
  ].join("\n\n");
  assert.deepEqual([...citationIds(visible)], Array.from({ length: 10 }, (_, index) => `S${index + 1}`));
  assert.deepEqual([...citationIds("- ```\n  [S7]\nVisible [S1].")], ["S1"]);
  assert.deepEqual([...citationIds("[label](ordinary prose [S1])")], ["S1"]);
  assert.deepEqual([...citationIds('[link](/path/[S7] "<!-- [S7]") and [S1].')], ["S1"]);
  const body = hidden.join("\n\n");
  const sources = [{ id: "S1" }];
  const output = await runLesson({ ...base, sources }, async ({ stage }) => stage === "draft" ? draft(body) : review());
  assert.equal(output.status, "pass");
  assert.match(output.notices.join(" "), /did not cite/);
  assert.deepEqual(citedSources(body + "\n\nVisible [S1].", sources), sources);
  await assert.rejects(runLesson({ ...base, sources }, async () => draft("> Visible [S7].")), /Unknown source reference/);
});

test("Lie algebra fixture ends with exactly one newline", async () => {
  const fixtureText = await readFile(new URL("./fixtures/lecture_lie_algebra.md", import.meta.url), "utf8");
  assert.match(fixtureText, /[^\s]\r?\n$/u);
});

test("repair accepts replacement-only Markdown and DeepSeek JSON echoes", async () => {
  const { echo, replacement } = fixture.deepseekRepair;
  const before = "上一段。\n\n";
  const anchor = "这里省略了使用指标法的过渡步骤。";
  const after = "\n\n下一段。";
  for (const response of [
    replacement,
    `\`\`\` markdown\n${replacement}\n  \`\`\``,
    JSON.stringify({ ...echo, replacement }),
    `~~~json\n${JSON.stringify({ ...echo, text: replacement })}\n~~~`,
    `${JSON.stringify(echo)}\n---LESSON---\n${replacement}`,
    JSON.stringify(echo),
  ]) {
    const stages = [];
    const accepted = response !== JSON.stringify(echo);
    const result = await runLesson({ ...base, language: "zh" }, async ({ stage, system, user }) => {
      stages.push(stage);
      if (stage === "draft") return draft(before + anchor + after);
      if (stage === "review") return user.includes(anchor) ? propose(anchor, { questions: zhQuestions }) : review({ questions: zhQuestions });
      assert.match(system, /Return the replacement Markdown directly/);
      assert.doesNotMatch(user, /draftFields/);
      return response;
    });
    assert.deepEqual(stages, accepted ? ["draft", "review", "repair", "review"] : ["draft", "review", "repair"]);
    assert.equal(result.status, accepted ? "repaired" : "draft_with_issues");
    assert.equal(result.body, before + (accepted ? replacement : anchor) + after);
    for (const [key, value] of Object.entries(fields)) assert.equal(result[key], value);
  }
});

test("Kimi heading anchor replaces one bounded Markdown subsection", async () => {
  const { anchor, replacement } = fixture.kimiHeading;
  const before = "# 典例\n\n思路。\n\n";
  const after = "## 点评\n\n保留本节点评。\n\n# 下一部分\n\n继续。";
  const old = `${anchor}\n\n错行。\n\n~~~md\n# A heading inside code\n~~~\n\n### 补算\n\n另一个错行。\n\n`;
  const body = before + old + after;
  const selection = findAnchor(body, anchor);
  assert.deepEqual(selection, { start: before.length, end: before.length + old.length, headingLevel: 2 });
  const result = await runLesson({ ...base, language: "zh" }, async ({ stage, user }) => {
    if (stage === "draft") return draft(body);
    if (stage === "review") return user.includes("错行。") ? propose(anchor, { questions: zhQuestions }) : review({ questions: zhQuestions });
    assert.equal(/<anchor>\n([\s\S]*?)\n<\/anchor>/u.exec(user)[1], old);
    return replacement;
  });
  assert.equal(result.status, "repaired");
  assert.equal(result.body, before + replacement + "\n\n" + after);
  assert.equal(findAnchor(body + "\n\n" + anchor, anchor), null);
  assert.equal(findAnchor(`${anchor}\n\n${"字".repeat(4_001)}`, anchor), null);
  assert.equal(findAnchor(`~~~md\n${anchor}\n~~~`, anchor), null);
  assert.ok(replacementAllowed(anchor, replacement));
  const setext = "A section\n---------\n\nKeep this subsection.\n\n";
  assert.deepEqual(findAnchor(`${setext}# A parent heading`, "A section\n---------"), { start: 0, end: setext.length, headingLevel: 2 });
  assert.equal(replacementAllowed(old, replacement + "\n\n## 相邻节", selection.headingLevel), false);
  assert.equal(replacementAllowed(old, replacement + "字".repeat(4_001), selection.headingLevel), false);
  assert.equal(replacementAllowed("字句", replacement), false);
});

test("short DeepSeek motivation turn continues the ideal handoff with a topic-free format example", async () => {
  const { question, handoff } = fixture.idealTurn;
  const previous = parseHandoff(handoff);
  const input = { ...base, question, language: "zh", mode: "dialogue", beat: "turn", previous };
  const answer = "为了让商环的乘法不依赖代表元。";
  for (const [overrides, continues] of [[{}, true], [{ confirmedMainQuestion: "新主题" }, false], [{ question: "问".repeat(121) }, false]]) {
    const result = await runLesson({ ...input, ...overrides }, async ({ stage, user }) => {
      const context = contextFrom(user);
      assert.equal(context.task, overrides.question ?? question);
      assert.equal(context.continuation?.mainQuestion ?? null, continues ? previous.mainQuestion : null);
      if (stage === "review") return review({ questions: zhQuestions, learnerAnswer: { verdict: "deep", quote: answer } });
      if (continues) assert.equal(context.continuation.sameExample, previous.example);
      const template = /<FORMAT EXAMPLE>\n([\s\S]+?)\n<\/FORMAT EXAMPLE>/.exec(user)?.[1];
      assert.match(template, /Layout pattern for response structure/);
      assert.doesNotMatch(template, /Prim|MST|Graph theory/);
      return draft(`${answer}整数环仍是贯穿例子。你会替换哪个代表元？`);
    });
    assert.equal(result.status, "pass");
    assert.equal(result.mainQuestion, continues ? previous.mainQuestion : fields.mainQuestion);
    assert.equal(result.issues.length, 0);
    assert.equal(result.notices.some((note) => /未沿用提供的接力记录/.test(note)), !continues);
  }
});

test("lesson lint catches open HTML comments and double-escaped LaTeX", async () => {
  assert.deepEqual(lintMath("`<!--`\n\n~~~\n<!--\n~~~\n\n<!-- closed -->"), []);
  assert.deepEqual(lintMath('[A link](/path/ "$ <!--")'), []);
  assert.deepEqual(lintMath(String.raw`$\mathbb{Z}$ and $\begin{matrix}a\\ b\end{matrix}$`), []);
  assert.match(lintMath(String.raw`$\\mathbb{Z}$`).join(" "), /double-escaped/);
  const body = String.raw`Consider $\\unknowncmd$. <!-- This comment hides the rest.`;
  const result = await runLesson(base, async ({ stage }) => stage === "draft" ? draft(body) : review());
  assert.equal(result.status, "draft_with_issues");
  assert.match(result.issues.join(" "), /unclosed HTML comment/);
  assert.match(result.issues.join(" "), /double-escaped/);
});

test("self-negated review findings neither block a pass nor trigger repair", async () => {
  for (const primary of ["语序可换但不算缺陷。", "This is not a defect.", "这里无需修改。", "No corrections are needed.", "It isn’t an actual issue."]) {
    for (const real of [[], ["Not a defect in the notation, but the worked calculation is incomplete."]]) {
      const stages = [];
      const result = await runLesson(base, async ({ stage }) => {
        stages.push(stage);
        return stage === "draft" ? draft("Gap.") : propose("Gap.", { issue: primary, issues: ["不构成问题", ...real] });
      });
      assert.deepEqual(stages, ["draft", "review"]);
      assert.equal(result.status, real.length ? "draft_with_issues" : "pass");
      assert.deepEqual(result.issues, real);
    }
  }
});

test("Chinese lesson issues localize validation, review evidence and verdict fallback", async () => {
  const result = await runLesson({ ...base, question: "为什么定义理想？", language: "zh", sources: [{ id: "S1" }] }, async ({ stage, system }) => {
    if (stage === "draft") return draft(String.raw`公式是 $\\unknowncmd$。<!--`);
    assert.match(system, /findings and repair instructions in the lesson's specified language/);
    return review({
      questions: [zhQuestions[0], { question: "为什么成立？", verdict: "missing" }],
      mathChecks: undefined,
      issues: [{}],
      motivationEvidence: { zero: "不存在的长句证据。", kernels: "", quotient: "" },
    });
  });
  assert.equal(result.status, "draft_with_issues");
  for (const expected of [/缺少解释/, /没有说明/, /重复转义/, /未闭合/, /来龙去脉还没有讲到/]) {
    assert.match(result.issues.join(" "), expected);
  }
  assert.match(result.notices.join(" "), /没有列出数学核验/);
  assert.match(result.notices.join(" "), /试读备注：来龙去脉/);
  assert.match(result.notices.join(" "), /未引用提供的资料/);
  assert.ok(result.issues.every((issue) => /\p{Script=Han}/u.test(issue)));
  assert.doesNotMatch(result.issues.join(" "), /The draft|The review|MOTIVATION|missing/);
});

test("review retries one missing motivation question on the same draft", async () => {
  for (const succeeds of [true, false]) {
    const calls = [];
    const result = await runLesson(base, async ({ stage, user }) => {
      if (stage === "draft") return draft("The original draft.");
      calls.push(user);
      return succeeds && calls.length === 2 ? review() : review({ questions: succeeds ? enQuestions.slice(1) : undefined });
    });
    assert.equal(calls.length, 2);
    assert.ok(calls[1].startsWith(calls[0]));
    assert.match(calls[1], /previous review omitted a motivation question/);
    assert.equal(result.status, "pass");
  }
});

test("motivation benchmarks stay in reviewer prompts only", async () => {
  for (const [question, criteria, motEv] of [
    ["Why introduce Lie algebras?", /near_identity.*tangent_space.*noncommutativity/, { near_identity: "", tangent_space: "", noncommutativity: "" }],
    ["Why introduce ideals?", /zero.*kernels.*quotient/, { zero: "", kernels: "", quotient: "" }],
  ]) {
    const stages = [];
    await runLesson({ ...base, question }, async ({ stage, system, user }) => {
      stages.push(stage);
      if (stage === "draft") {
        assert.match(system, /Give deep motivation/);
        assert.doesNotMatch(system + user, /near_identity|tangent_space|noncommutativity|Motivate ideals as exactly the kernels|first nontrivial difference/);
        return draft("A short draft without evidence.");
      }
      assert.match(system, criteria);
      assert.match(system, /Return motivationEvidence/);
      return review({ motivationEvidence: motEv });
    });
    assert.deepEqual(stages, ["draft", "review"]);
  }
});

test("terminal uses the configurable deadline and reports its actual duration", async (t) => {
  assert.equal(lessonTimeoutSeconds({}), 300);
  for (const seconds of [1, 450, 1800]) assert.equal(lessonTimeoutSeconds({ MATHDAILY_TIMEOUT_SEC: String(seconds) }), seconds);
  for (const value of ["0", "-8", "1801", "15.5", "Infinity", "later"]) {
    assert.throws(() => lessonTimeoutSeconds({ MATHDAILY_TIMEOUT_SEC: value }), /1 to 1800/);
  }
  const previous = process.env.MATHDAILY_TIMEOUT_SEC;
  process.env.MATHDAILY_TIMEOUT_SEC = "450";
  const timeout = t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort(new DOMException("deadline", "TimeoutError")));
  try {
    const { handle, ctx, messages } = terminal(async () => assert.fail("Expired deadline must prevent model calls"));
    await handle("lecture A topic", ctx);
    assert.equal(timeout.mock.calls.length, 1);
    assert.deepEqual(timeout.mock.calls[0].arguments, [450_000]);
    assert.match(messages.at(-1), /450-second deadline/);
  } finally {
    if (previous === undefined) delete process.env.MATHDAILY_TIMEOUT_SEC;
    else process.env.MATHDAILY_TIMEOUT_SEC = previous;
  }
});
