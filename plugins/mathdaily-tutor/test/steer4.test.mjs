import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { beatExceeds, findAnchor, readLesson, replacementAllowed, runLesson } from "../lesson.mjs";
import { lintMath } from "../math-lint.mjs";

const input = { language: "zh", question: "为什么要定义拓扑？", mode: "lecture", skill: "Use a running example." };
const fields = { mainQuestion: input.question, example: "一个例子", oneSentence: "一句话。", nextStep: "再算一步。" };
const draft = (body, handoff = fields) => `${JSON.stringify(handoff)}\n---LESSON---\n${body}`;
const review = (overrides) => JSON.stringify({
  status: "pass",
  questions: [
    { question: "动机是什么？", answerFromDraft: "The review claims the question is answered.", verdict: "deep" },
    { question: "怎么计算？", answerFromDraft: "The review claims the calculation is shown.", verdict: "deep" },
  ],
  mathChecks: [],
  ...overrides,
});
const localRepair = (anchor) => review({ status: "repair", issue: "Missing bridge.", anchor, repair: "Show the calculation." });
const [lie, ideal] = await Promise.all(["lie_algebra", "ideal"].map((kind) =>
  readFile(new URL(`./fixtures/lecture_${kind}.md`, import.meta.url), "utf8")));

test("Chinese semicolons, line breaks, and multiline math do not bloat dialogue counts", async () => {
  assert.equal(beatExceeds("opening", "第一句；第二句；第三句；你看见了吗？"), false);
  assert.equal(beatExceeds("turn", "第一句\n第二句\n\n$$\na=b\nc=d\n$$\n\n第三句\n第四句\n你看见了吗？"), false);
  const body = "第一句\n第二句\n\n第三句\n第四句\n你看见了吗？";
  const stages = [];
  const result = await runLesson({ ...input, mode: "dialogue", beat: "turn" }, async ({ stage }) => {
    stages.push(stage);
    return stage === "draft" ? draft(body) : review({ learnerAnswer: { verdict: "deep", quote: "第一句" } });
  });
  assert.deepEqual(stages, ["draft", "review"]);
  assert.equal(result.status, "pass");
  assert.equal(result.body, body);
});

test("draft separator accepts glued marker, whitespace, and Markdown fences", () => {
  const header = JSON.stringify({ ...fields, example: "the literal ---LESSON--- marker" });
  const body = "## 讲解\n正文。";
  for (const response of [
    header + "---LESSON---" + body,
    header + " \r\n ---LESSON---  \r\n" + body,
    "```markdown\n" + header + "\n---LESSON---\n" + body + "\n```",
    "```json\n" + header + "\n```\n---LESSON---\n" + body,
  ]) {
    assert.equal(readLesson(response).body, body);
    assert.match(readLesson(response).example, /---LESSON---/);
  }
});

test("unparseable draft gets exactly one retry", async () => {
  let calls = 0;
  const result = await runLesson(input, async ({ stage, user }) => {
    if (stage === "review") return review();
    if (++calls === 1) return JSON.stringify(fields) + "Missing separator";
    assert.match(user, /previous output did not parse/);
    return draft("已修正的正文。");
  });
  assert.equal(result.status, "pass");
  assert.equal(calls, 2);
  calls = 0;
  await assert.rejects(runLesson(input, async () => {
    calls += 1;
    return "bad output";
  }), /没有返回 JSON 对象/);
  assert.equal(calls, 2);
});

test("only lecture, consolidate, and stitch require a one-sentence takeaway", async () => {
  const handoff = { ...fields, oneSentence: "" };
  for (const beat of ["lecture", "consolidate", "stitch"]) {
    assert.throws(() => readLesson(draft("正文。", handoff), beat), /incomplete/);
  }
  for (const beat of ["opening", "turn"]) {
    const result = await runLesson({ ...input, mode: "dialogue", beat }, async ({ stage }) => stage === "draft"
      ? draft("先看局部。地图可以保留邻近关系。你看到哪一处？", handoff)
      : review({ learnerAnswer: { verdict: "deep", quote: "地图可以保留邻近关系。" } }));
    assert.equal(result.status, "pass");
    assert.equal(result.oneSentence, "");
  }
});

test("missing closing question becomes a soft notice without blocking unavailable review", async () => {
  const stages = [];
  const result = await runLesson({ ...input, mode: "dialogue" }, async ({ stage }) => {
    stages.push(stage);
    return stage === "draft" ? draft("One. Two.") : "No JSON";
  });
  assert.deepEqual(stages, ["draft", "review", "review"]);
  assert.equal(result.status, "unavailable");
  assert.ok(result.notices.some((note) => /提示：这轮对话/.test(note)));
});

test("a repaired sourced lecture records an uncited notice without failing", async () => {
  const stages = [];
  const result = await runLesson({ ...input, sources: [{ id: "S1", text: "Course material" }] }, async ({ stage }) => {
    stages.push(stage);
    return stage === "draft" ? draft("Gap.") : stage === "review" ? localRepair("Gap.") : draft("A bridge.");
  });
  assert.equal(result.status, "repaired");
  assert.ok(result.notices.some((note) => /未引用提供的资料/.test(note)));
  assert.deepEqual(stages, ["draft", "review", "repair", "review"]);
});

test("repair preserves paragraph breaks inside a whitespace-bearing anchor", async () => {
  const anchor = "\n\nGap here.\n\n";
  const result = await runLesson(input, async ({ stage, user }) => {
    if (stage === "draft") return draft(`Before.${anchor}After.`);
    if (stage === "repair") return draft("Fixed.");
    return user.includes("Gap here.") ? localRepair(anchor) : review();
  });
  assert.equal(result.status, "repaired");
  assert.equal(result.body, "Before.\n\nFixed.\n\nAfter.");
});

test("balanced JSON review accepts trailing braces and escaped quotes", async () => {
  const comments = ["", "Note: {not JSON}", "A loose brace } in a note"];
  const issue = 'Checked \\{x\\} and the string "a } b".';
  for (const comment of comments) {
    const value = review({ mathChecks: [{ claim: "Brace notation", derivation: issue, verdict: "correct" }] });
    const result = await runLesson(input, async ({ stage }) => stage === "draft" ? draft("A calculation.")
      : `\`\`\`json\n${value}\n\`\`\`\n${comment}`);
    assert.equal(result.status, "pass");
    assert.equal(result.mathChecks[0].derivation, issue);
  }
  const unfenced = await runLesson(input, async ({ stage }) => stage === "draft" ? draft("A calculation.")
    : review() + "\nA loose brace } in a note");
  assert.equal(unfenced.status, "pass");
});

test("a consequential issue defeats a claimed pass in either review", async () => {
  for (const issue of [{ issue: "符号有误。" }, { issues: ["符号有误。"] }]) {
    for (const afterRepair of [false, true]) {
      const result = await runLesson(input, async ({ stage, user }) => {
        if (stage === "draft") return draft("Gap.");
        if (stage === "repair") return draft("Bridge.");
        return afterRepair && user.includes("Gap.") ? localRepair("Gap.") : review(issue);
      });
      assert.equal(result.status, "draft_with_issues");
      assert.ok(result.issues.includes("符号有误。"));
    }
  }
});

test("decimal and ellipsis repairs fit short anchors, which must be unique", () => {
  assert.ok(replacementAllowed("Check bounds.", "Since 3.14 < x < 3.15, done."));
  assert.ok(replacementAllowed("Check bounds.", "Let x = 1, 2, ..."));
  assert.ok(replacementAllowed("Check bounds.", "Start with 1, 2, ... and then continue. Does that work?"));
  assert.equal(replacementAllowed("Check bounds.", "One. Two. Three."), false);
  assert.equal(findAnchor("ab ab ab ab", "ab ab ab"), null);
  assert.equal(findAnchor("abc  abc  abc  abc", "abc abc abc"), null);
});

test("motivation evidence matches across subheadings, retries missing fields, accepts fallback, and flags empty quotes", async () => {
  const idealInput = { ...input, question: "环的理想有什么动机？" };
  const kernels = "**理想 ↔ 某同态的核**";
  assert.match(ideal, /理想 ↔ 某同态的核/);
  let missingCalls = 0;
  const missing = await runLesson(idealInput, async ({ stage, system }) => {
    if (stage === "draft") return draft(ideal);
    missingCalls += 1;
    assert.match(system, /"zero".*"kernels".*"quotient"/);
    return review({ motivationEvidence: { kernels, zero: "", quotient: "加法没问题" } });
  });
  assert.equal(missingCalls, 2);
  assert.equal(missing.status, "draft_with_issues");
  assert.match(missing.issues.join(" "), /来龙去脉还没有讲到：.*与零等价/);
  assert.doesNotMatch(missing.issues.join(" "), /同一个等价类/);
  assert.match(missing.notices.join(" "), /同一个等价类/);

  const motive = {
    zero: "在商映射中，理想中的元素都被送到零类，所以理想决定了新环里的零。",
    kernels: "环同态的核总是理想；每个理想都可以作为相应商映射的核。",
    quotient: "要保留乘法，我们把差落在理想中的元素视为同一个类。",
  };
  const body = "## 1. 来龙去脉\n\n" + motive.zero + "\n\n### 核与同态\n\n" + motive.kernels + "\n\n" + motive.quotient + "\n\n## 定义\n\n定义在这里。";
  const complete = await runLesson(idealInput, async ({ stage }) => stage === "draft" ? draft(body)
    : review({ motivationEvidence: motive }));
  assert.equal(complete.status, "pass");
  assert.deepEqual(complete.motivationEvidence, motive);
  const wholeDraftFallback = await runLesson(idealInput, async ({ stage }) => stage === "draft"
    ? draft(body.replace(motive.kernels, "") + "\n\n" + motive.kernels)
    : review({ motivationEvidence: motive }));
  assert.equal(wholeDraftFallback.status, "pass");
  assert.deepEqual(wholeDraftFallback.motivationEvidence, motive);

  const fabricated = await runLesson(idealInput, async ({ stage }) => stage === "draft"
    ? draft(body)
    : review({ motivationEvidence: { ...motive, kernels: "不存在于初稿中的长句证明了同态核的性质。" } }));
  assert.equal(fabricated.status, "pass");
  assert.equal(fabricated.motivationEvidence.kernels, undefined);
  assert.match(fabricated.notices.join(" "), /环同态的核/);
});

test("review lists independent mathematical checks and rejects real lecture errors", async () => {
  const homomorphism = {
    claim: "φ(k)=2k mod 6 is a ring homomorphism.",
    derivation: "φ(1·1)=2 but φ(1)φ(1)=4 mod 6, so multiplication is not preserved.",
    verdict: "wrong",
  };
  const absorption = {
    claim: "The proof uses left absorption for (a−a′)b.",
    derivation: "The element in I is a−a′ and b is to its right, so the proof needs Ib ⊆ I.",
    verdict: "wrong",
  };
  const matrix = {
    claim: "The displayed L_z and its correction note describe the standard infinitesimal rotation.",
    derivation: "Differentiating R_z at zero gives rows (0,−1,0), (1,0,0), (0,0,0); the garbled correction note has no place in the matrix.",
    verdict: "wrong",
  };
  const typo = "标题「动 3」有乱码。";
  const analogy = "「固定算子、换向量」的类比来自无关的格式示例。";
  for (const [body, mathChecks, issues] of [[ideal, [homomorphism, absorption], []], [lie, [matrix], [typo, analogy]]]) {
    const result = await runLesson(input, async ({ stage, system, user }) => {
      if (stage === "draft") {
        assert.match(user, /<FORMAT EXAMPLE>\nLayout pattern for response structure/);
        return draft(body);
      }
      assert.match(system, /independently re-derive every claimed worked example, homomorphism, and sign-sensitive calculation/);
      assert.match(system, /side of each multiplication.*nested notation/);
      assert.match(system, /corrupted words.*mismatched example/);
      assert.equal(/<current-draft>\n([\s\S]*)\n<\/current-draft>/u.exec(user)[1], body.trim());
      return review({ mathChecks, issues });
    });
    assert.equal(result.status, "draft_with_issues");
    assert.deepEqual(result.mathChecks, mathChecks);
    assert.ok(result.issues.some((item) => item.includes(mathChecks[0].claim)));
    for (const issue of issues) assert.ok(result.issues.includes(issue));
  }
  const malformed = await runLesson(input, async ({ stage }) => stage === "draft" ? draft("A worked sign result.")
    : review({ mathChecks: [{ claim: "Sign", verdict: "correct" }] }));
  assert.equal(malformed.status, "draft_with_issues");
  assert.match(malformed.issues.join(" "), /缺少待核验的说法、推导或结论/);
});

test("LaTeX lint uses KaTeX without bracket pairing rules and catches genuine render failures", async () => {
  assert.match(lintMath(lie).join(" "), /render/);
  assert.deepEqual(lintMath(String.raw`\$5 and $[A,[B,C]]$, $(a,b]$, $]0,1[$, $[0,1)$, $\left(\frac{1}{2}\right]$, \(x^2\), plus example ` + "`$broken`"), []);
  const broken = "Replacement � and mojibake Ã©. $\\frac{a}{$. Unclosed $y";
  const result = await runLesson(input, async ({ stage }) => stage === "draft" ? draft(broken) : review());
  assert.equal(result.status, "draft_with_issues");
  for (const finding of [/乱码/, /无法渲染/, /公式定界符/]) assert.match(result.issues.join(" "), finding);
  assert.match(lintMath(String.raw`$x_{2$`).join(" "), /render/);
  assert.deepEqual(lintMath(String.raw`$\{1,2$`), []);
  assert.match(lintMath("â€™").join(" "), /mojibake/);
});

test("dialogue review checks the actual motivation question before the closing question", async () => {
  const question = "动机是什么？";
  const body = "先记定义。理想是满足吸收性的加法子群。你能复述定义吗？";
  const wrong = await runLesson({ ...input, question, mode: "dialogue", beat: "turn" }, async ({ stage, system, user }) => {
    if (stage === "draft") return draft(body);
    assert.match(system, /learner’s actual task/);
    assert.equal(JSON.parse(user.split("\n\n")[0]).task, question);
    return review({ learnerAnswer: { verdict: "wrong", quote: "理想是满足吸收性的加法子群。", reason: "只给了定义。" } });
  });
  assert.equal(wrong.status, "draft_with_issues");
  assert.match(wrong.issues.join(" "), /实际问题.*只给了定义/);
  for (const quote of ["", "你能复述定义吗？", "把这些元素变成零就能做商环。"]) {
    let reviews = 0;
    const unsupported = await runLesson({ ...input, question, mode: "dialogue", beat: "turn" }, async ({ stage }) => {
      if (stage === "draft") return draft(body);
      reviews += 1;
      return review({ learnerAnswer: { verdict: "deep", quote } });
    });
    assert.equal(reviews, 2);
    assert.equal(unsupported.status, "pass");
    assert.equal(unsupported.learnerAnswer.quote, "");
    assert.ok(unsupported.notices.some((note) => /试读备注/.test(note)));
  }
});
