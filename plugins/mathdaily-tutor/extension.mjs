import { readFile } from "node:fs/promises";
import {
  formatHandoff, hasHan, isTimeout,
  labels, lessonLanguage, lessonTimeoutSeconds, parseHandoff, resolveMode, runLesson, showShortcuts,
} from "./lesson.mjs";
import { citedSources, formatSources, loadSources, sourceErrorMessage } from "./sources.mjs";
import { ModelCallError, modelErrorMessage, reviewModelFromEnvironment } from "./compatible-model.mjs";
import { sanitizeMarkdown } from "./markdown.mjs";

const STATE = "mathdaily-tutor-state-v1";
const OUTPUT = "mathdaily-tutor";
const skillFile = new URL("../../skills/textbook-tutor/TEACHING.md", import.meta.url);
const commands = [
  ["continue", "continue", "继续"],
  ["explain", "lecture", "直接讲"],
  ["guide", "guide me", "dialogue", "step by step", "一步步问我"],
  ["sentence", "one sentence", "一句话"],
  ["handoff", "handoff", "接力"],
  ["status", "status", "进度"],
  ["stitch", "stitch", "收线"],
  ["consolidate", "consolidate", "整理本节"],
  ["understood", "understood", "我懂了"],
  ["resume", "resume", "接着学"],
];

export function parseCommand(raw) {
  let text = raw.trim();
  let language;
  const sources = [];
  while (text.startsWith("--")) {
    if (text === "--" || text.startsWith("-- ")) {
      text = text.slice(2).trimStart();
      break;
    }
    const match = /^--(lang|source)\s+(?:"([^"]+)"|'([^']+)'|(\S+))(?=\s|$)/.exec(text);
    if (!match) throw new Error("Use --lang en|zh or --source file before the question.");
    const value = match[2] ?? match[3] ?? match[4];
    if (match[1] === "lang") {
      if (!Object.hasOwn(labels, value)) throw new Error("Use --lang en or --lang zh.");
      language = value;
    } else {
      sources.push(value);
    }
    text = text.slice(match[0].length).trimStart();
  }
  let action = text ? "learn" : "menu";
  for (const [id, ...aliases] of commands) {
    const lower = text.toLowerCase();
    const alias = [id, ...aliases].filter((name) =>
      lower.startsWith(name) && (lower.length === name.length || /[\s:：]/.test(lower[name.length])))
      .sort((left, right) => right.length - left.length)[0];
    if (!alias) continue;
    if (["sentence", "handoff", "status"].includes(id) && text.length !== alias.length) continue;
    action = id;
    text = text.slice(alias.length).replace(/^[\s:：]+/, "");
    break;
  }
  return { action, language, sources, question: text };
}

function latestState(ctx) {
  let pending;
  for (const entry of [...ctx.sessionManager.getBranch()].reverse()) {
    if (entry.type !== "custom" || entry.customType !== STATE) continue;
    if (entry.data.pendingQuestion) pending ??= entry.data;
    if (entry.data.mainQuestion) return { last: entry.data, pending: pending ?? entry.data.pendingMode };
  }
  return { pending };
}

export function registerMathDaily(pi, generate) {
  let running = false;

  function show(text, language, shortcuts = false) {
    const line = shortcuts ? "\n\n" + labels[language].shortcuts : "";
    pi.sendMessage({
      customType: OUTPUT,
      content: text + line,
      display: true,
    }, { triggerTurn: false });
  }

  async function handle(raw, ctx) {
    const { last, pending } = latestState(ctx);
    let language = hasHan(raw) ? "zh" : pending?.language ?? last?.language ?? "en";
    let ui = labels[language];
    let ownsRun = false;
    let timeoutSeconds;
    try {
      const parsed = parseCommand(raw);
      let { action, question } = parsed;
      language = parsed.language ?? (question ? lessonLanguage(question) : language);
      ui = labels[language];
      if (action === "menu") {
        if (ctx.hasUI && (last || pending)) {
          const picked = await ctx.ui.select(ui.shortcuts, ui.aliases);
          const index = ui.aliases.indexOf(picked);
          if (index < 0) return;
          action = commands[index][0];
        } else if (ctx.hasUI) {
          question = (await ctx.ui.input(ui.noLesson, language === "zh" ? "例如：拓扑的定义动机" : "e.g. Why define a topology?"))?.trim();
          if (!question) return;
          language = parsed.language ?? lessonLanguage(question);
          ui = labels[language];
          action = "learn";
        } else {
          show(ui.noLesson, language);
          return;
        }
      }

      if (["sentence", "handoff", "status", "understood"].includes(action)) {
        if (!last) {
          show(ui.noLesson, language);
          return;
        }
        if (action === "sentence") show(last.understanding || "**" + ui.summaryDraft + "** " + last.oneSentence, language);
        if (action === "handoff") show(formatHandoff(last, language), language, true);
        if (action === "status") show("**" + ui.lastRun + "** " + last.mainQuestion + "\n\n"
          + (ui.runs[last.status] ?? last.status ?? ui.summaryDraft) + "\n\n" + formatHandoff(last, language), language, true);
        if (action === "understood") {
          if (!question) {
            show(ui.noEvidence, language);
            return;
          }
          pi.appendEntry(STATE, { ...last, understanding: question, pendingMode: pending });
          show(ui.saved, language);
        }
        return;
      }

      if (running || !ctx.isIdle()) {
        show(ui.busy, language);
        return;
      }
      if (action === "continue" && !last) {
        if (!question) {
          show(ui.noLesson, language);
          return;
        }
        action = "learn";
      }
      const choosing = ["explain", "guide"].includes(action) && !question ? pending : undefined;
      if (choosing) {
        question = choosing.pendingQuestion;
        language = parsed.language ?? choosing.language;
        ui = labels[language];
      }
      if (["explain", "guide"].includes(action) && !question && ctx.hasUI) {
        question = (await ctx.ui.input(
          language === "zh" ? "想看哪一步？" : "Which step would you like to work on?",
          last?.nextStep ?? "",
        ))?.trim();
        if (!question) return;
      }
      const imported = action === "resume" ? parseHandoff(question) : undefined;
      if (imported) {
        language = parsed.language ?? imported.language;
        ui = labels[language];
        question = imported.nextStep;
      }
      const lesson = last;
      const continuing = ["continue", "stitch", "consolidate"].includes(action)
        || (action === "guide" && lesson?.mode === "dialogue" && !parsed.question && !choosing
          && (!question || question === lesson.nextStep || question === lesson.mainQuestion));
      if (question && !continuing && !imported && !choosing) {
        language = parsed.language ?? lessonLanguage(question);
        ui = labels[language];
      }
      if ((action === "continue" || action === "stitch" || action === "consolidate") && !lesson) {
        show(ui.noLesson, language);
        return;
      }
      if (!question && !continuing) {
        show(ui.noLesson, language);
        return;
      }
      const mode = action === "guide" || action === "stitch" || action === "consolidate" ? "dialogue"
        : action === "explain" || action === "resume" ? "lecture"
        : action === "continue" ? (lesson?.mode === "dialogue" ? "dialogue" : "lecture")
        : resolveMode({ question });
      if (!mode) {
        pi.appendEntry(STATE, {
          status: "choose_mode", pendingQuestion: question, language,
          sourceSpecs: parsed.sources, sourceCwd: ctx.cwd,
        });
        show(ui.modeQuestion, language, true);
        return;
      }
      const beat = mode === "lecture" ? "lecture"
        : action === "stitch" ? "stitch"
        : action === "consolidate" ? "consolidate"
        : action === "continue" && lesson?.mode === "dialogue" ? "turn"
        : action === "guide" && continuing ? "turn"
        : "opening";
      if (!ctx.model) {
        show(ui.noModel, language);
        return;
      }

      running = ownsRun = true;
      timeoutSeconds = lessonTimeoutSeconds();
      const timeout = AbortSignal.timeout(timeoutSeconds * 1000);
      const signal = ctx.signal ? AbortSignal.any([ctx.signal, timeout]) : timeout;
      const previous = imported ?? (continuing ? lesson : undefined);
      const sourceState = choosing ?? previous;
      const specs = parsed.sources.length ? parsed.sources : sourceState?.sourceSpecs ?? [];
      const sourceCwd = parsed.sources.length ? ctx.cwd : sourceState?.sourceCwd ?? ctx.cwd;
      const [sources, skill] = await Promise.all([
        loadSources(specs, sourceCwd, signal),
        readFile(skillFile, { encoding: "utf8", signal }),
      ]);

      const result = await runLesson({
        language, question: question || previous?.nextStep, sources, skill, previous,
        mode, beat, confirmedMainQuestion: previous?.mainQuestion,
      }, (request) => generate(ctx, request), {
        signal,
        reviewComplete: reviewModelFromEnvironment(),
        onStage: (stage) => { if (ctx.hasUI) ctx.ui.setStatus("mathdaily", ui.stages[stage]); },
      });

      const record = {
        ...result, language, sourceSpecs: specs, sourceCwd,
      };
      pi.appendEntry(STATE, record);
      const notice = result.status === "unavailable" ? "> " + ui.reviewUnavailable + "\n\n" : "";
      const footer = formatSources(citedSources(result.body, sources), language);
      const parts = [notice + result.body, footer].filter(Boolean);
      show(sanitizeMarkdown(parts.join("\n\n")), language, showShortcuts(result));
    } catch (error) {
      const timedOut = isTimeout(error);
      const message = sourceErrorMessage(error, language) ?? (timedOut && timeoutSeconds ? ui.timeout(timeoutSeconds)
        : error instanceof ModelCallError ? modelErrorMessage(error, language)
          : error instanceof Error ? error.message : String(error));
      show("**" + ui.badCommand + "** " + message, language);
    } finally {
      if (ownsRun) {
        running = false;
        if (ctx.hasUI) ctx.ui.setStatus("mathdaily", undefined);
      }
    }
  }

  pi.registerCommand("math", { description: "Learn mathematics with a draft-and-review tutor", handler: handle });
  pi.on("input", async (event, ctx) => {
    const { last, pending } = latestState(ctx);
    if (event.source !== "interactive" || event.images?.length || (!last && !pending)) return;
    const text = event.text.trim();
    if (!commands.some((aliases) => aliases.some((alias) =>
      text.toLowerCase() === alias || (alias === "我懂了" && /^我懂了[\s:：]/u.test(text))))) return;
    await handle(text, ctx);
    return { action: "handled" };
  });
}

export function completionText(message) {
  if (["error", "aborted", "length"].includes(message.stopReason)) {
    throw new Error("The model did not finish the response. Check the selected model or use a smaller excerpt.");
  }
  return message.content.filter((part) => part.type === "text").map((part) => part.text).join("");
}
