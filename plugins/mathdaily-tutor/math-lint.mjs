import katex from "katex";
import { normalizeMathDelimiters, scanMarkdown } from "./markdown.mjs";

const corruptText = /\uFFFD|锟斤拷|[ÃÂ][\u0080-\u00bf]|(?:â€|ï¿½|ðŸ)|[\u0080-\u009f]/u;
const delimiterToken = /\$\$|\\[()[\]]|\$/g;
const doubleEscapedCommand = /(?:^|[^\\])\\\\([A-Za-z]{2,})/g;
const rowEnvironment = /\\{1,2}begin\s*\{/;
const knownKatexCommands = new Map();

const messages = {
  en: {
    comment: "The draft contains an unclosed HTML comment (<!--).",
    encoding: "The draft contains garbled text (a replacement character or likely mojibake).",
    render: "The draft contains a LaTeX formula that failed to render.",
    delimiters: "Unbalanced or mismatched LaTeX math delimiters ($, $$, \\(…\\), or \\[…\\]).",
    escaping: "A LaTeX command inside math is double-escaped. Use a single backslash before the command.",
  },
  zh: {
    comment: "初稿有未闭合的 HTML 注释（<!--）。",
    encoding: "初稿有乱码（替换字符或疑似编码错误）。",
    render: "初稿中有无法渲染的 LaTeX 公式。",
    delimiters: "LaTeX 公式定界符未闭合或不匹配（$、$$、\\(…\\) 或 \\[…\\]）。",
    escaping: "LaTeX 公式中的命令被重复转义。命令前只应有一个反斜杠。",
  },
};

function escapedAt(text, index) {
  let start = index;
  while (text[start - 1] === "\\") start -= 1;
  return (index - start) % 2 === 1;
}

function isKnownKatexCommand(name) {
  if (knownKatexCommands.has(name)) return knownKatexCommands.get(name);
  let known = false;
  for (const sample of [`\\${name}`, `\\text{\\${name}}`]) {
    try {
      katex.renderToString(sample, { displayMode: true, throwOnError: true, strict: "ignore" });
      known = true;
      break;
    } catch (error) {
      if (!/Undefined control sequence/.test(error?.message ?? "")) {
        known = true;
        break;
      }
    }
  }
  knownKatexCommands.set(name, known);
  return known;
}

function stripBlockquotePrefix(text) {
  return text.replace(/^(?: {0,3}>[ \t]?)+/gm, "").trim();
}

function spanBounds(raw) {
  const lead = raw.match(/^(?: {0,3}(?:>[ \t]?|[-+*][ \t]+|\d{1,9}[.)][ \t]+)|[ \t])*/)[0];
  const trail = raw.match(/\s*$/)[0];
  const core = raw.slice(lead.length, raw.length - trail.length);
  for (const [opener, closer, displayMode] of [["$$", "$$", true], ["\\[", "\\]", true], ["\\(", "\\)", false], ["$", "$", false]]) {
    if (core.startsWith(opener) && core.endsWith(closer)) {
      return {
        opener: lead + opener,
        closer: closer + trail,
        displayMode,
        inner: core.slice(opener.length, core.length - closer.length),
      };
    }
  }
  return { opener: lead + core.slice(0, 1), closer: core.slice(-1) + trail, displayMode: false, inner: core.slice(1, -1) };
}

function unwrapMathSpan(raw) {
  const text = stripBlockquotePrefix(raw);
  for (const [opener, closer, displayMode] of [["$$", "$$", true], ["\\[", "\\]", true], ["\\(", "\\)", false], ["$", "$", false]]) {
    if (text.startsWith(opener) && text.endsWith(closer)) {
      return { displayMode, tex: text.slice(opener.length, text.length - closer.length) };
    }
  }
  return { displayMode: false, tex: text.slice(1, -1) };
}

function renderKatexStrict(tex, displayMode) {
  try {
    katex.renderToString(tex, { displayMode, throwOnError: true, strict: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function renderKatexLenient(tex, displayMode) {
  const macros = {};
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      katex.renderToString(tex, { displayMode, throwOnError: true, strict: "ignore", macros });
      return true;
    } catch (error) {
      const match = /Undefined control sequence:\s*(\\[A-Za-z@]+)/.exec(error?.message ?? "");
      if (!match || Object.hasOwn(macros, match[1])) return false;
      macros[match[1]] = "";
    }
  }
  return true;
}

function normalizeMathInner(inner, displayMode) {
  const hasRowEnv = rowEnvironment.test(inner);
  let out = inner;
  let unescapedCommand = false;

  // Unescape double-escaped KaTeX commands while leaving genuine matrix/cases row breaks intact.
  out = out.replace(/(\\+)([A-Za-z]{2,})/g, (match, slashes, name) => {
    if (slashes.length !== 2 || !isKnownKatexCommand(name)) return match;
    unescapedCommand = true;
    return "\\" + name;
  });

  // Fallback for unknown commands when unescaping fixes an otherwise unrenderable span.
  if (!hasRowEnv && doubleEscapedCommand.test(out)) {
    doubleEscapedCommand.lastIndex = 0;
    const beforeStrict = renderKatexStrict(stripBlockquotePrefix(out), displayMode);
    if (!beforeStrict) {
      const candidate = out.replace(/(\\+)([A-Za-z]{2,})/g, (match, slashes, name) =>
        slashes.length === 2 ? "\\" + name : match);
      if (candidate !== out && renderKatexLenient(stripBlockquotePrefix(candidate), displayMode)) {
        out = candidate;
        unescapedCommand = true;
      }
    }
  }

  // Unescape \\{ and \\} into \{ and \} unless doing so breaks an environment row break.
  if (/(?:^|[^\\])\\\\(?=[{}])/.test(out)) {
    const candidate = out.replace(/(\\+)([{}])/g, (match, slashes, brace) =>
      slashes.length === 2 ? "\\" + brace : match);
    if (candidate !== out && (!hasRowEnv || !renderKatexLenient(stripBlockquotePrefix(out), displayMode)
      || renderKatexLenient(stripBlockquotePrefix(candidate), displayMode))) {
      out = candidate;
    }
  }

  if (!hasRowEnv && /(?:^|[^\\])\\\\(?=[,;!:])/.test(out)) {
    out = out.replace(/(\\+)([,;!:])/g, (match, slashes, punct) =>
      slashes.length === 2 ? "\\" + punct : match);
  }
  if (unescapedCommand && hasRowEnv) {
    out = out.replace(/\\{4}(?!\\)/g, "\\\\");
  }
  return out;
}

export function normalizeEscapedMath(body) {
  const scan = scanMarkdown(body);
  if (!scan.math.length) return scan.text;
  let out = "";
  let cursor = 0;
  for (const [start, end] of scan.math) {
    const raw = scan.text.slice(start, end);
    const { opener, closer, displayMode, inner } = spanBounds(raw);
    const fixed = normalizeMathInner(inner, displayMode);
    out += scan.text.slice(cursor, start) + opener + fixed + closer;
    cursor = end;
  }
  return out + scan.text.slice(cursor);
}

export function normalizeMath(body) {
  return normalizeEscapedMath(normalizeMathDelimiters(body));
}

function hasDoubleEscapedCommand(tex) {
  const hasRowEnv = rowEnvironment.test(tex);
  doubleEscapedCommand.lastIndex = 0;
  for (const match of tex.matchAll(doubleEscapedCommand)) {
    if (!hasRowEnv || isKnownKatexCommand(match[1])) return true;
  }
  return false;
}

export function lintMath(body, language = "en", scan = scanMarkdown(body)) {
  const issues = new Set();
  const ui = messages[language] ?? messages.en;
  if (scan.unclosedComment) issues.add(ui.comment);
  if (corruptText.test(body)) issues.add(ui.encoding);

  const outside = scan.prose.split("");
  for (const [start, end] of scan.math) {
    for (let index = start; index < end; index += 1) {
      if (outside[index] !== "\n") outside[index] = " ";
    }
    const { displayMode, tex } = unwrapMathSpan(scan.text.slice(start, end));
    if (hasDoubleEscapedCommand(tex)) issues.add(ui.escaping);
    if (!renderKatexLenient(tex, displayMode)) issues.add(ui.render);
  }

  const remaining = outside.join("");
  for (const { 0: token, index } of remaining.matchAll(delimiterToken)) {
    if (escapedAt(scan.text, index)) continue;
    if (token === "\\[" && /^\\\[[^\]\\\n]*\]/.test(scan.text.slice(index))) {
      continue;
    }
    if (token === "$" && (index === 0 || /\s/.test(scan.text[index - 1]))
      && /^\d+(?:[.,]\d+)*(?![A-Za-z\\])/.test(scan.text.slice(index + 1))) {
      continue;
    }
    issues.add(ui.delimiters);
  }
  return [...issues];
}
