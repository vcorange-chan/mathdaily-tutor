# mathdaily-tutor MCP server

The `prepare_lesson` MCP tool uses the same lesson runner as Pi and Oh My Pi. A full lecture uses the 《王后雄学案》 style. A scoped request, such as definition only, gets the requested material. The tool accepts a question, optional `mode` (`lecture` or `dialogue`), optional dialogue `beat`, course files or pasted excerpts, and an optional four-line handoff. Legacy `explain` and `guide` map to `lecture` and `dialogue` respectively.

In dialogue, the default is `opening`. A supplied beat implies dialogue when mode is omitted. `turn` answers the current question and takes one next step. `stitch` ends by asking the learner to restate the theme. `consolidate` synthesizes covered material in the handout format, normally after the final stitch or when the learner requests synthesis. For lecture, omit the input `beat`. The result reports `beat: "lecture"`. Shortcuts appear on opening, stitch and replies that lean on earlier results.

On `choose_mode`, ask the learner once, then call `prepare_lesson` again with the original question, course files, excerpts, handoff and other inputs plus the selected mode. MCP is stateless. Include that mode on later calls for the same topic.

A handoff is limited to 6,000 characters. The tool reuses it when the question matches the handoff's **Main question** or when a dialogue `turn` of up to 120 characters is supplied without `confirmed_main_question`. For other follow-ups, send the original Main question as `confirmed_main_question` after learner confirmation. A supplied handoff that is dropped is reported in `structuredContent.notices` without changing the lesson status. Start a new topic with its own opening and omit the handoff. The explicit `language` takes precedence, followed by the handoff language and then the language inferred from the question.

## Configure a model once per machine

Install Node.js 22 or later. Create a private `.mathdaily/model.env` file in your home directory or pass the settings in the server process environment. This is independent of the chat client's subscription or sign-in. Use an API endpoint and model that you are authorized to call.

```dotenv
MATHDAILY_BASE_URL=https://api.openai.com/v1
MATHDAILY_MODEL=your-model-id
MATHDAILY_API_KEY=your-api-key
MATHDAILY_TOKEN_FIELD=max_completion_tokens
MATHDAILY_MAX_TOKENS=12000
MATHDAILY_TIMEOUT_SEC=300
MATHDAILY_THINKING=off
MATHDAILY_WORKSPACE=/path/to/your/course-notes
```

Set `MATHDAILY_BASE_URL` to an OpenAI-compatible Chat Completions base or full endpoint. A query string such as Azure's `api-version` is kept. With an API key, use HTTPS or one of the HTTP loopback hosts `localhost`, `127.0.0.1` and `[::1]`. Omit the key for an endpoint that does not require one. Omit `MATHDAILY_TOKEN_FIELD` for endpoints using `max_tokens`. `MATHDAILY_MAX_TOKENS` overrides all stage limits within 256–200,000. Defaults are 6,000 for short dialogue drafts and repairs, and 12,000 for other calls. `MATHDAILY_THINKING=off` sends `thinking.type=disabled` through this compatible adapter when the provider uses that field. `MATHDAILY_CONFIG` can name a different private settings file. Keep credentials outside the repository and plugin bundle.

`MATHDAILY_TIMEOUT_SEC` sets the overall deadline for source loading and all model calls. It accepts whole seconds from 1 to 1800 and defaults to 300. Set the MCP client's tool timeout above the server deadline.

Initial review and review after a repair use the main model by default. Set `MATHDAILY_REVIEW_MODEL`, `MATHDAILY_REVIEW_BASE_URL`, or `MATHDAILY_REVIEW_API_KEY` to override those settings for review calls. The main key is inherited only for the same origin. For a different origin, supply its own key if needed. An explicitly empty review key selects keyless access. Drafts and repairs use the main model. A separately configured review endpoint receives the same draft and lesson context the main model would receive during review.

## What is returned

| Situation | Result |
| --- | --- |
| Invalid input | Source and handoff checks run before mode choice. The tool returns `status: error` and `isError: true` for input failures it handles. The MCP SDK reports schema violations as tool errors. |
| Mode still needed after input checks | `choose_mode` with a short selection prompt. No model call. |
| Unable to prepare the initial draft | `error` and `isError: true`. Covers missing model settings, network or HTTP errors, per-call timeouts, token cutoffs, malformed output and invalid source identifiers. |
| First review passes and the draft meets hard validation | `pass` with the draft and simulated questions. |
| First review fails to produce a usable result | `unavailable` with the draft and the reason. The reviewer gets one retry for a missing required motivation question. A known validation problem still produces `draft_with_issues`. |
| Review identifies a blocking issue and repair passes hard validation and the second review | `repaired` with the revised draft, original handoff fields and simulated questions. |
| A blocking defect remains after review or repair | `draft_with_issues` with the latest usable draft (including accepted repairs) and a nonempty issue list. Covers hard format errors, blocked reviews, or unresolved blocking defects after repair. |
| Overall deadline or client cancellation | The deadline gives `error` and `isError: true`. Client cancellation aborts the operation. Both bypass stage fallback. |

`MATHDAILY_WORKSPACE` authorizes visible course files in that directory. Leave it unset to work with pasted excerpts. Use a directory controlled by trusted local users. Optional ranges use `notes.pdf::3-5` for physical pages (PDFs of up to 12 pages can also be read whole without a range) or `notes.md::12-24` for lines. PDF extraction requires Python and `pypdf`. The drafter receives the question, selected excerpts, teaching instructions, a format template and any retained continuation context. Review calls add the draft, calibration examples and applicable motivation benchmarks. Lecture repair receives the anchor, adjacent text and repair instructions, and returns replacement Markdown; dialogue beat repair redrafts the beat from the review feedback. A unique heading can anchor a subsection of up to 4,000 characters. The runner retains the draft's handoff fields and sends the revised draft for review.

MCP returns clean learner-facing Markdown (lesson body, cited sources, and shortcuts when applicable) plus structured QA and metadata fields (`review_issues`, `review_questions`, `notices`, `handoff`, `math_checks`, `motivation_evidence`, `learner_answer`, `one_sentence_draft`). Standalone tutor chats handle the full `Progress State`, page bar and closed-book recall. Learner evidence and course progress stay separate from model-authored lesson output.

The runner reports unclosed HTML comments, double-escaped LaTeX commands, unbalanced math delimiters, KaTeX render failures, and suspected text corruption in `review_issues` in the lesson language. Unknown source identifiers throw a validation error. Source markers count in visible prose.

## Build or use the package

From the root of this repository, run:

```powershell
npm ci
npm run build:mcp -- ../mathdaily-tutor-mcp
```

Use a new output folder. The result contains the compiled runtime, the shared teaching rules, and manifests for the supported clients. The bundle itself needs Node; its JavaScript dependencies are already included.

### Codex desktop and CLI

Add a local **STDIO** MCP server named `mathdaily`. Use command `node` and argument `/path/to/mathdaily-tutor-mcp/runtime/mathdaily.mjs`. The same bundle can be registered in a local Codex plugin marketplace via its root `plugin.json`. For a direct config connection:

```toml
[mcp_servers.mathdaily]
command = "node"
args = ["/path/to/mathdaily-tutor-mcp/runtime/mathdaily.mjs"]
tool_timeout_sec = 310
```

Open a chat with the server enabled, then ask “Use mathdaily to explain …”. For the installed plugin, use its MathDaily skill. See the [Codex MCP guide](https://learn.chatgpt.com/docs/extend/mcp?surface=cli).

### Google Antigravity

Install the built directory as a local plugin with `agy plugin install <path-to-mathdaily-tutor-mcp>`, or use the App's documented local plugin location. The bundle has an Antigravity manifest and local MCP configuration. Invoke `/mathdaily` or ask the agent to use MathDaily. Run it on a machine where the model settings and relevant course files are available. See the [Antigravity plugin guide](https://antigravity.google/docs/plugins/).

### Gemini CLI and Gemini Apps

For Gemini CLI, install the built directory as a local extension with `gemini extensions install <path-to-mathdaily-tutor-mcp>`. The extension includes `/math` and the MCP configuration.

For the Gemini website or app, import the separate Gemini-native skill. It is at `gemini-app/` (`SKILL.md` and `TEACHING.md`) in the built package and `skills/textbook-tutor-gemini/` in the source repository. This preserves the image, animation and Canvas workflow. The local MCP bundle targets Gemini CLI. See the [extension reference](https://geminicli.com/docs/extensions/reference/) and [Gemini Apps skills](https://support.google.com/gemini/answer/17094296).

### Grok Bot

Place the built bundle on the Bot's cloud computer, and configure the model there. In **Connect apps → Add a custom connector**, choose **Command**. Use command `node` and pass the absolute path on that computer to `runtime/mathdaily.mjs`. The Bot can send excerpts directly, or use files from a separately configured course directory there. Put the portable textbook-tutor instructions or `skills/mathdaily/SKILL.md` into the Bot's skill for the desired teaching entry point. This repository does not deploy a public HTTP service. See [Grok Bot custom connectors](https://docs.grok.com/grok-bot/computer-and-apps).

## 中文速用

同一个本地 MCP 工具给 Codex、Antigravity 和 Gemini CLI 备课：教案、断点地图和王后雄学案式讲义。`lecture` 是完整讲义，`dialogue` 一次只返回一个节拍。未指定时先问一次。配置好模型后，告诉聊天「用 MathDaily 讲解这一步」，并附相关页或课本原文。Grok Bot 的命令运行在它自己的电脑上。Gemini 网页继续用独立的多模态 skill。
