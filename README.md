# mathdaily-tutor

Tools for tutoring mathematics with an AI model: two teaching skills, one multi-model editor skill, and a lesson-preparation tool that drafts a lesson with one model, reviews it with another, checks the formulas by rendering them with KaTeX, and hands back a lesson plus a four-line handoff for the next session.

This repository contains no personal study records and no course material. Everything under `examples/` and `plugins/mathdaily-tutor/test/fixtures/` is synthetic.

## What is here

| Path | What it is |
| --- | --- |
| [`skills/textbook-tutor/`](skills/textbook-tutor/SKILL.md) | General tutoring skill for any chat AI. `SKILL.md` holds the protocol and progress state; `TEACHING.md` holds the teaching method. |
| [`skills/textbook-tutor-gemini/`](skills/textbook-tutor-gemini/SKILL.md) | The same skill adapted for Gemini (multimodal, Canvas). |
| [`skills/multi-model-dialogue-editor/`](skills/multi-model-dialogue-editor/SKILL.md) | Skill for the chief editor that merges several models' draft replies to one tutoring question into a single final reply. |
| [`plugins/mathdaily-tutor/`](plugins/mathdaily-tutor/README.md) | The lesson runner, with a Pi / Oh My Pi terminal extension and an MCP server exposing the `prepare_lesson` tool. |
| [`plugins/mathdaily-tutor/test/`](plugins/mathdaily-tutor/test) | Test suite and synthetic fixtures. |
| [`examples/`](examples) | A small synthetic Markdown note and PDF to try `--source` with. |

## Install

Requirements: Node.js 22 or later. Python with `pypdf` is optional and only needed to read PDF sources.

```sh
git clone <this repository>
cd mathdaily-tutor
npm ci
npm test
```

### Use the skills

Paste `skills/textbook-tutor/SKILL.md` (and `TEACHING.md`, which it links to) into your AI's instructions or skill folder. For Gemini, use `skills/textbook-tutor-gemini/` instead. When several models draft and one editor combines their replies, give the editor `skills/multi-model-dialogue-editor/`. See [`skills/README.md`](skills/README.md).

### Use the MCP tool

1. Create `~/.mathdaily/model.env` with the OpenAI-compatible endpoint, model id and API key you are authorized to use. Keep this file private and never commit it. The variables are listed in [`plugins/mathdaily-tutor/MCP.md`](plugins/mathdaily-tutor/MCP.md).
2. Build the bundle into a new folder: `npm run build:mcp -- ../mathdaily-tutor-mcp`.
3. Register `runtime/mathdaily.mjs` as a local STDIO MCP server in Codex, Antigravity, Gemini CLI or another MCP client. Client-specific steps are in `MCP.md`.

### Use the terminal extension

```sh
pi -e ./plugins/mathdaily-tutor/pi.ts
omp -e ./plugins/mathdaily-tutor/omp.ts
```

Then ask, for example, `/math --source "examples/sample_notes.md" Why define a topology?`. Details are in [`plugins/mathdaily-tutor/README.md`](plugins/mathdaily-tutor/README.md).

## Privacy

Source files you pass with `--source` and the lesson context are sent to the model endpoint you configure. Review the endpoint's data policy before using private or licensed course material.

## License

No license file has been chosen yet, so by default all rights are reserved. Add a `LICENSE` (for example MIT) before publishing if you want others to reuse the code.
