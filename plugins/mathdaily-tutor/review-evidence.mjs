import { sanitizeMarkdown, scanMarkdown, stripControlChars } from "./markdown.mjs";

const lie = {
  near_identity: "Explain how looking near the identity of a Lie group leads to a linear approximation.",
  tangent_space: "Identify the tangent space at the identity as the space of infinitesimal directions in that approximation.",
  noncommutativity: "Explain how the bracket records the first nontrivial difference between the two orders of composing small motions.",
};
const ideal = {
  zero: "Explain why every element of the ideal plays the role of zero in the quotient.",
  kernels: "Motivate ideals as exactly the kernels of ring homomorphisms, in both directions.",
  quotient: "Explain how quotienting groups elements whose difference is in the ideal into one class.",
};

const criteriaZh = {
  near_identity: "说明为什么在李群单位元附近看运动会得到线性近似。",
  tangent_space: "把单位元处的切空间解释为线性近似中所有无穷小方向组成的空间。",
  noncommutativity: "说明李括号如何记录两种微小运动复合顺序的首个非平凡差别。",
  zero: "说明为什么理想中的每个元素在商环中都与零等价。",
  kernels: "从两个方向说明理想恰好是环同态的核。",
  quotient: "说明在商环中，为什么差属于理想的元素归入同一个等价类。",
};

const messages = {
  en: {
    missingMotivation: (criterion) => `The motivation section does not yet cover: ${criterion}`,
    missingEvidence: (id, criterion) => `Reviewer note: MOTIVATION evidence for ${id} could not be matched to the draft (${criterion}).`,
    missingChecks: "The review did not list its mathematical checks.",
    incompleteCheck: "A mathematical check is missing its claim, derivation, or verdict.",
    noAnswer: "The turn did not demonstrate an answer to the learner's actual question.",
    missingLearnerAnswer: "Reviewer note: learnerAnswer could not be verified from the draft.",
    droppedHallucination: "Reviewer note: dropped an ungrounded claim not found in the draft.",
  },
  zh: {
    missingMotivation: (id) => `来龙去脉还没有讲到：${criteriaZh[id]}`,
    missingEvidence: (id) => `试读备注：来龙去脉一节未能匹配到「${criteriaZh[id]}」的原句证据（不视为讲义缺陷）。`,
    missingChecks: "试读没有列出数学核验。",
    incompleteCheck: "一项数学核验缺少待核验的说法、推导或结论。",
    noAnswer: "这轮对话未能展示对学习者实际问题的回答。",
    missingLearnerAnswer: "试读备注：未能从初稿中核对对学习者问题的直接回应（不视为讲义缺陷）。",
    droppedHallucination: "试读备注：已过滤一条未在初稿中出现的疑似幻觉指正。",
  },
};

const abbrevBeforeDot = /(?:^|[\s(（“"'\[])(?:Fig|Eq|Thm|Def|Prop|Lem|Cor|Ex|Sec|Ch|No|Vol|vs|etc|cf|resp|e\.g|i\.e|pp?|v\d+|[A-Za-z])$/iu;

export function motivationBenchmark(topic) {
  if (/李代数|李群|李括号|\bLie (?:algebras?|groups?|brackets?)\b|\bso\s*\(3\)/iu.test(topic)) return lie;
  if (/理想|商环|\b(?:ideals?|quotient rings?)\b/iu.test(topic)) return ideal;
  return {};
}

export function sentenceParts(text) {
  const prose = String(text ?? "").trim();
  const endings = /[。！？!?]+["'”’」』）)\]*_]*|(?<!\.)\.(?!\.)["'”’」』）)\]*_]*(?=\s|$|[\p{Script=Han}\p{Lu}])/gu;
  const parts = [];
  let start = 0;
  for (const ending of prose.matchAll(endings)) {
    if (ending[0].startsWith(".") && abbrevBeforeDot.test(prose.slice(start, ending.index))) continue;
    const end = ending.index + ending[0].length;
    parts.push(prose.slice(start, end).trim());
    start = end;
  }
  if (start < prose.length) parts.push(prose.slice(start).trim());
  return parts.filter(Boolean);
}

function normalize(text, max = Infinity) {
  return typeof text === "string" ? stripControlChars(text).trim().replace(/\s+/gu, " ").slice(0, max) : "";
}

export function normalizeMathAndMarkup(text, { stripDisplay = false, stripWhitespace = true } = {}) {
  let out = stripControlChars(text);
  if (stripDisplay) {
    out = out.replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]/g, "");
  }
  out = out
    .replace(/\\(?:mathbb|mathfrak|mathcal|mathbf|mathsf|mathrm|text|operatorname)\s*\{([^}]*)\}/g, "$1")
    .replace(/\\(?:mathbb|mathfrak|mathcal|mathbf|mathsf|mathrm)\s+([A-Za-z])/g, "$1")
    .replace(/\\(?:widehat|hat)\s*\{([^}]*)\}/g, "hat($1)")
    .replace(/\\(?:widehat|hat)\s+([A-Za-z0-9_]+)/g, "hat($1)")
    .replace(/\\(?:bar|overline)\s*\{([^}]*)\}/g, "$1")
    .replace(/\\(?:bar|overline)\s+([A-Za-z0-9]+)/g, "$1")
    .replace(/\\(?:ker|im|det|dim|sin|cos|tan|log|ln|exp|char|deg|ord|gcd)\b/g, (match) => match.slice(1))
    .replace(/\\(?:bmod|pmod)\b/g, "mod")
    .replace(/\\(?:varphi|phi)\b/g, "φ")
    .replace(/\\(?:varepsilon|epsilon)\b/g, "ε")
    .replace(/\\nu\b/g, "ν")
    .replace(/\\alpha\b/g, "α")
    .replace(/\\beta\b/g, "β")
    .replace(/\\gamma\b/g, "γ")
    .replace(/\\delta\b/g, "δ")
    .replace(/\\zeta\b/g, "ζ")
    .replace(/\\eta\b/g, "η")
    .replace(/\\theta\b/g, "θ")
    .replace(/\\kappa\b/g, "κ")
    .replace(/\\lambda\b/g, "λ")
    .replace(/\\mu\b/g, "μ")
    .replace(/\\xi\b/g, "ξ")
    .replace(/\\pi\b/g, "π")
    .replace(/\\rho\b/g, "ρ")
    .replace(/\\sigma\b/g, "σ")
    .replace(/\\tau\b/g, "τ")
    .replace(/\\chi\b/g, "χ")
    .replace(/\\psi\b/g, "ψ")
    .replace(/\\omega\b/g, "ω")
    .replace(/\\times\b/g, "×")
    .replace(/\\cdot\b/g, "·")
    .replace(/\\equiv\b/g, "≡")
    .replace(/\\(?:neq|ne)\b/g, "≠")
    .replace(/\\(?:leq|le)\b/g, "≤")
    .replace(/\\(?:geq|ge)\b/g, "≥")
    .replace(/\\cong\b/g, "≅")
    .replace(/\\approx\b/g, "≈")
    .replace(/\\notin\b/g, "∉")
    .replace(/\\in\b/g, "∈")
    .replace(/\\subseteq\b/g, "⊆")
    .replace(/\\subset\b/g, "⊂")
    .replace(/\\(?:to|rightarrow)\b/g, "→")
    .replace(/\\mapsto\b/g, "↦")
    .replace(/\\langle\b/g, "⟨")
    .replace(/\\rangle\b/g, "⟩")
    .replace(/\\(?:left|right)\b/g, "")
    .replace(/\\\|/g, "||")
    .replace(/\\[,;! ]|\\q?quad\b/g, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[−–]/g, "-")
    .replace(/′/g, "'")
    .replace(/\^\s*\{([^}]*)\}/g, "^$1")
    .replace(/\$\$?|\\\(|\\\)|\\\[|\\\]|\*\*|__|`/g, "")
    .replace(/[{}]/g, "")
    .replace(/_/g, "");
  return stripWhitespace ? out.replace(/\s+/gu, "") : out.replace(/\s+/gu, " ").trim();
}

function motivationSectionText({ headings, lines, prose }) {
  const sections = [];
  const sectionHeadings = new Map(headings.filter(({ depth }) => depth === 0).map((heading) => [heading.start, heading]));
  let headingEnd = -1;
  let current = null;
  let motLevel = 99;
  for (const { start, end } of lines) {
    if (start <= headingEnd) continue;
    const line = prose.slice(start, end);
    const heading = sectionHeadings.get(start);
    const inline = !heading && /^\s*\*\*[^*\n]*(?:motivation|来龙去脉|动机)[^*\n]*\*\*[:：。.]?\s*/iu.exec(line);
    if (heading || inline) {
      if (heading) headingEnd = heading.end;
      const name = heading?.title.replaceAll("*", "") ?? "";
      const isMotHeading = /motivation|来龙去脉|动机/iu.test(name);
      if (heading && current && heading.level > motLevel && !isMotHeading) continue;
      current = inline || isMotHeading ? [] : null;
      if (heading && current) motLevel = heading.level;
      else if (inline) motLevel = 99;
      else if (!current) motLevel = 99;
      if (current) {
        sections.push(current);
        if (inline) current.push(line.slice(inline[0].length));
      }
    } else if (motLevel === 99 && /^\s*(?:---+\s*$|\*\*(?:定义|定理|definition\b|theorem\b))/iu.test(line)) {
      current = null;
    } else if (current) {
      current.push(line.replace(/^\s*(?:[-+*]|\d+[.)])\s+/, ""));
    }
  }
  return sections.map((linesList) => linesList.join("\n")).join("\n");
}

function stripProsePunct(text) {
  return normalizeMathAndMarkup(text)
    .replace(/（[A-Za-z][A-Za-z\s-]{1,40}）/g, "")
    .replace(/[。！？!?.,，；;：:、“”"‘’「」『』]/gu, "");
}

function exactOrTolerantQuoteMatch(target, quote) {
  if (!target.trim()) return false;
  const noDispQuote = normalizeMathAndMarkup(quote, { stripDisplay: true });
  const noDispTarget = normalizeMathAndMarkup(target, { stripDisplay: true });
  if (noDispQuote.length >= 8 && noDispTarget.includes(noDispQuote)) return true;
  const fullQuote = normalizeMathAndMarkup(quote, { stripDisplay: false });
  const fullTarget = normalizeMathAndMarkup(target, { stripDisplay: false });
  if (fullQuote.length >= 8 && fullTarget.includes(fullQuote)) return true;

  const cleanTarget = stripProsePunct(target);
  const cleanFull = stripProsePunct(quote);
  if (cleanFull.length >= 8 && cleanTarget.includes(cleanFull)) return true;

  const segments = [];
  for (const line of String(quote).split(/\r?\n|…|\.{3}/)) {
    for (const part of sentenceParts(line)) {
      if (part) segments.push(part);
    }
  }
  let total = 0;
  let matched = 0;
  for (const segment of segments) {
    const clean = stripProsePunct(segment);
    if (!clean) continue;
    total += clean.length;
    if (clean.length >= 5 && cleanTarget.includes(clean)) {
      matched += clean.length;
      continue;
    }
    const subParts = segment.split(/[：:；;，,=]/u).map(stripProsePunct).filter(Boolean);
    if (subParts.length > 1) {
      let subHit = 0;
      for (const sub of subParts) {
        if (sub.length >= 5 && cleanTarget.includes(sub)) subHit += sub.length;
      }
      matched += Math.min(clean.length, subHit);
    }
  }
  return total >= 8 && matched * 3 >= total * 2;
}

function motivationQuoteMatches(sectionText, fullDraft, quote) {
  return exactOrTolerantQuoteMatch(sectionText, quote) || exactOrTolerantQuoteMatch(fullDraft, quote);
}

const mathRelation = /[=≠≡≅≈∈∉⊆⊂×·^<>≤≥]|\\[A-Za-z]+/;
const greekToken = /[\u0370-\u03FF]|\\(?:alpha|beta|gamma|delta|varepsilon|epsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|varphi|phi|chi|psi|omega)\b/g;

function quotedMathAbsent(quote, normDraft) {
  if (!mathRelation.test(quote) && !/[\u0370-\u03FF]/.test(quote) && !/\$|\\[A-Za-z]+/.test(quote)) return false;
  const normQuote = normalizeMathAndMarkup(quote);
  if (normQuote.length >= 2 && normDraft.includes(normQuote)) return false;
  for (const greek of quote.matchAll(greekToken)) {
    const sym = normalizeMathAndMarkup(greek[0]);
    if (sym && !normDraft.includes(sym)) return true;
  }
  const parts = quote.split(/…|\.{3}/).map((part) => normalizeMathAndMarkup(part)).filter((part) => part.length >= 4);
  if (parts.length && parts.some((part) => !normDraft.includes(part))) return true;
  return normQuote.length >= 4 && !normDraft.includes(normQuote);
}

export function claimMatchesDraft(claim, draftBody) {
  const raw = stripControlChars(claim).trim();
  if (!raw) return false;
  const citedPart = raw.split(/(?:[，,；;]\s*(?:但|然而|不过|其实|而)|(?:\s+|,\s*)(?:but|however|whereas|yet)\b)/iu)[0];
  if (findingHasHallucinatedClaim(citedPart, draftBody)) return false;
  const normDraft = normalizeMathAndMarkup(draftBody);
  const quotes = [...citedPart.matchAll(/[“「『"]([^”」』"]{1,})[”」』"]/g)].map((match) => match[1]);
  for (const quote of quotes) {
    if (quotedMathAbsent(quote, normDraft)) return false;
  }
  const mathSpans = [...citedPart.matchAll(/\$\$?([^$]+)\$\$?|\\\(([^)]+)\\\)|\\\[([^\]]+)\\\]/g)]
    .map((match) => match[1] ?? match[2] ?? match[3]);
  for (const span of mathSpans) {
    for (const greek of span.matchAll(greekToken)) {
      const sym = normalizeMathAndMarkup(greek[0]);
      if (sym && !normDraft.includes(sym)) return false;
    }
  }
  return true;
}

export function findingHasHallucinatedClaim(issueText, draftBody) {
  const text = stripControlChars(issueText);
  const beforeFix = text.split(/(?:应改为|改为|应写作|应当是|应是|should be|instead of)/iu)[0];
  const normDraft = normalizeMathAndMarkup(draftBody);
  const accused = [...beforeFix.matchAll(/(?:误用|误写为|错写成|错写为|误写成|写成了?|miswrote|mistakenly used)\s*(?:了\s*)?(?:\$([^$]+)\$|\\\(([^)]+)\\\)|\\\[([^\]]+)\\\]|`([^`]+)`|[“「『"]([^”」』"]+)[”」』"]|(\\[A-Za-z]+)|([A-Za-z0-9\u0370-\u03FF×·=^_+\-()[\]|]{1,40}))/giu)];
  for (const match of accused) {
    const token = match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5] ?? match[6] ?? match[7];
    if (!token) continue;
    const delimited = Boolean(match[1] || match[2] || match[3] || match[4] || match[5] || match[6]);
    if (!delimited && /^[A-Za-z]{2,}$/.test(token)) continue;
    if (/^(?:符号|公式|记号|条件|字母|变量|位置|方向|notation|symbol|formula|variable)$/iu.test(token)) continue;
    const normToken = normalizeMathAndMarkup(token);
    if (!normToken || normDraft.includes(normToken)) continue;
    if (match[6] || /[\u0370-\u03FF]/.test(normToken)) return true;
    if (delimited && (mathRelation.test(token) || normToken.length >= 2)) return true;
  }
  const quotes = [...beforeFix.matchAll(/[“「『"]([^”」』"]{2,})[”」』"]/g)].map((match) => match[1]);
  for (const quote of quotes) {
    if (quotedMathAbsent(quote, normDraft)) return true;
  }
  return false;
}

export function extractClosingQuestion(body) {
  const scan = scanMarkdown(stripControlChars(body));
  const prose = scan.prose.trim();
  if (!/[?？]["'”’」』）)\]*_]*\s*$/u.test(prose)) return "";
  const paragraphs = prose.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const lastParagraph = paragraphs.at(-1) ?? "";
  const lastParaParts = sentenceParts(lastParagraph);
  if (paragraphs.length > 1 && lastParaParts.length && lastParaParts.every((part) => /[?？]["'”’」』）)\]*_]*\s*$/u.test(part))) {
    return lastParagraph;
  }
  return lastParaParts.at(-1) ?? "";
}

function answerBeforeClosingQuestion(body, scan = scanMarkdown(stripControlChars(body))) {
  const closing = extractClosingQuestion(body);
  const full = scan.prose.trim();
  if (!closing) return full;
  const idx = full.lastIndexOf(closing);
  return idx >= 0 ? full.slice(0, idx).trim() : sentenceParts(full).slice(0, -1).join(" ");
}

export function checkReviewEvidence(value, benchmark, beat, body, language = "en") {
  const issues = [];
  const notices = [];
  const ui = messages[language] ?? messages.en;
  const scan = scanMarkdown(stripControlChars(body));
  const motivationEvidence = {};
  const missingMotivationIds = [];
  const elements = Object.entries(benchmark);
  const rawMot = value.motivationEvidence;
  const missingMotObject = Boolean(elements.length && (!rawMot || typeof rawMot !== "object" || Array.isArray(rawMot)));

  if (elements.length) {
    const sectionText = motivationSectionText(scan);
    for (const [id, criterion] of elements) {
      const rawQuote = typeof rawMot?.[id] === "string" ? rawMot[id].trim() : "";
      if (!rawQuote) {
        missingMotivationIds.push(id);
        issues.push(ui.missingMotivation(language === "zh" ? id : criterion));
      } else if (motivationQuoteMatches(sectionText, body, rawQuote)) {
        motivationEvidence[id] = sanitizeMarkdown(rawQuote).trim();
      } else {
        missingMotivationIds.push(id);
        notices.push(ui.missingEvidence(id, criterion));
      }
    }
  }

  const mathChecks = [];
  if (Array.isArray(value.mathChecks)) {
    for (const item of value.mathChecks) {
      const claim = typeof item?.claim === "string" ? stripControlChars(item.claim).trim().slice(0, 800) : "";
      const derivation = typeof item?.derivation === "string" ? stripControlChars(item.derivation).trim().slice(0, 1600) : "";
      const verdict = item?.verdict;
      if (!claim || !derivation || !["correct", "wrong"].includes(verdict)) {
        issues.push(ui.incompleteCheck);
        continue;
      }
      if (verdict === "wrong" && !claimMatchesDraft(claim, body)) {
        notices.push(ui.droppedHallucination);
        continue;
      }
      mathChecks.push({ claim: sanitizeMarkdown(claim).trim(), derivation: sanitizeMarkdown(derivation).trim(), verdict });
      if (verdict === "wrong") issues.push(sanitizeMarkdown(`${claim} — ${derivation}`).trim());
    }
  } else if (!["pass", "ok", "passed"].includes(String(value.status ?? "").trim().toLowerCase())) {
    issues.push(ui.missingChecks);
  } else {
    notices.push(ui.missingChecks);
  }

  let learnerAnswer;
  let missingLearnerAnswer = false;
  if (beat === "turn") {
    if (!value.learnerAnswer || typeof value.learnerAnswer !== "object") {
      missingLearnerAnswer = true;
      notices.push(ui.missingLearnerAnswer);
    } else {
      const quoteRaw = typeof value.learnerAnswer.quote === "string" ? stripControlChars(value.learnerAnswer.quote).trim() : "";
      const verdict = value.learnerAnswer.verdict;
      const reason = sanitizeMarkdown(normalize(value.learnerAnswer.reason, 800)).trim();
      const answer = normalizeMathAndMarkup(answerBeforeClosingQuestion(body, scan));
      const normQuote = normalizeMathAndMarkup(quoteRaw);
      const quoteMatched = Boolean(normQuote && answer.includes(normQuote));
      learnerAnswer = { quote: quoteMatched ? sanitizeMarkdown(quoteRaw).trim() : "", verdict, reason };
      if (["shallow", "missing", "wrong"].includes(verdict)) {
        issues.push(ui.noAnswer + (reason ? ` ${reason}` : ""));
      } else if (verdict === "deep" && !quoteMatched) {
        missingLearnerAnswer = true;
        notices.push(ui.missingLearnerAnswer);
      }
    }
  }

  return {
    issues,
    notices,
    missingMotObject,
    missingMotivationIds,
    missingLearnerAnswer,
    mathChecks,
    motivationEvidence,
    learnerAnswer,
  };
}
