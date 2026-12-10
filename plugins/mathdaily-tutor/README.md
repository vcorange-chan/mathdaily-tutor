# mathdaily-tutor (Pi / Oh My Pi extension)

One lesson workflow for Pi and Oh My Pi. English is the default. Chinese questions select Chinese automatically, and `--lang en` or `--lang zh` overrides the language. In Chinese explanations, key terms retain their English names.

For Codex, Antigravity, Gemini CLI and Grok Bot, see the [shared MCP entry point](MCP.md).

## Start

Open a terminal in the root of this repository (or point `--source` at your own notes directory). Select an authorized model using your host's usual settings. Load one of these extensions for the session.

```powershell
pi -e ./plugins/mathdaily-tutor/pi.ts
omp -e ./plugins/mathdaily-tutor/omp.ts
```

The package manifest at the repository root also declares both extension paths for local package installation. Start with explicit extension loading when testing a change.

```text
/math Why do we define a topology?
/math --source "examples/sample_notes.md" 先从邻域讲，为什么需要定义拓扑？
/math --lang zh --source "path/to/notes.pdf::3-5" 请按这个例子讲解定义
```

Put options before the question. Repeat `--source` to include a textbook and lecture excerpt together. PDF ranges are one-based physical pages. For Markdown, text, TeX or VTT, an optional range selects lines. PDF text extraction uses Python with `pypdf`. Use `MATHDAILY_PYTHON` to select a Python executable. Scanned pages can be supplied as text excerpts. The selected excerpts are sent to the active model.

## Continue studying

A bare `/math` question asks once whether you want a `lecture` or a `dialogue`, unless you explicitly request a complete proof, full lecture or handout. Choose with `/math lecture`, `/math explain` or `直接讲`, or with `/math dialogue`, `/math guide` or `一步步问我`. The pending question and its selected sources carry forward into that choice. `/math stitch` (`收线`) ties together the current concept. `/math consolidate` (`整理本节`) synthesizes covered material, usually after the section's final stitch. `/math continue`, `/math sentence`, `/math handoff` and `/math status` stay available. Shortcuts appear at opening, stitch, status and handoff, and when a reply leans on an earlier result.

`/math understood <your wording>` keeps your own explanation for the same main question. Use `/math continue` to carry it into the next step. Entering a different topic at the guide prompt starts a new dialogue with its own context. Use `/math resume` followed by the four handoff lines to resume in a new session. Keep the lesson Markdown for the full calculation and write formulas inline in the example line. Add sources explicitly if the next step needs them.

## How one lesson runs

MathDaily prepares full lectures and consolidations in the 《王后雄学案》 handout style. A narrowly scoped lecture, such as a definition-only request, uses the requested scope. The short dialogue beats `opening`, `turn` and `stitch` each end with one question. A stitch ends by asking the learner to restate the theme.

The terminal displays the draft when the first review is unavailable (`unavailable`) or when a defect remains (`draft_with_issues`). A review that omits a required motivation question gets one retry. A local repair supplies replacement Markdown and reuses the draft's handoff fields. A repair may cover a whole subsection of up to 4,000 characters when the review anchors it at a unique heading. Validated repairs require a passing second review. Draft failures and the overall deadline stop the run and preserve the last completed lesson. Formulas are checked by rendering them with KaTeX, and the review's notes are returned as separate fields instead of boxes inside the lesson text. See the [shared stage outcomes](MCP.md#what-is-returned).

`MATHDAILY_MAX_TOKENS` sets the token budget for all stages, from 256 to 200,000. Defaults are 6,000 for short dialogue drafts and repairs, and 12,000 for other calls. `MATHDAILY_TIMEOUT_SEC` sets the overall deadline for one lesson, including source loading and model calls. It accepts 1–1800 seconds and defaults to 300. Configure thinking through the Pi or Oh My Pi host. `MATHDAILY_THINKING` applies to the compatible model adapter used by MCP.

The terminal uses the selected host model for all stages by default. To route review and review after a repair to an OpenAI-compatible endpoint, set `MATHDAILY_REVIEW_MODEL`, `MATHDAILY_REVIEW_BASE_URL`, and `MATHDAILY_REVIEW_API_KEY` in the terminal environment as needed. For this override, unset review settings fall back to `MATHDAILY_MODEL`, `MATHDAILY_BASE_URL`, and `MATHDAILY_API_KEY` from the same environment. Supply a review key for a different endpoint origin if it requires one. Drafting and repair continue to use the selected host model. The lesson context, selected sources and draft are sent to the review endpoint.

Terminal status reports the last lesson and its four handoff lines, including learner-confirmed wording when available. The standalone skills maintain the full `Progress State`, page bar and recall checks in their native chats. Course progress is not stored by this tool.

Run `npm test` from the repository root to exercise the workflow, host registration contract, source ranges, and handoffs. Tests use controlled drafts for a topology case and two simulated cases, residual networks and Sobolev spaces. Source-loading tests read the synthetic files in `examples/`.

## 中文速用

在本仓库根目录启动 Pi 或 Oh My Pi 后，输入 `/math 拓扑的定义动机是什么？`。要引用课本，就用 `--source "文件路径.pdf::起页-末页"` 指定页段。中文提问自动启用中文讲解，英文提问默认用英文。

先选完整讲义还是短对话。快捷选项只在开场、收线、进度、接力和引用旧结论时出现。想保留自己的表述，可以输入 `/math 我懂了 <我的一句话>`。换聊天或换设备，输入「接力」，再在新会话输入 `/math resume` 并粘贴四行。
