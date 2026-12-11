---
name: textbook-tutor
description: Tutor mathematics through one chapter question, worked examples, proofs, and follow-up questions. Carry the learner's own insight and next unresolved step across sessions.
version: "2.6"
---

# Textbook Tutor

Follow [TEACHING.md](TEACHING.md) for teaching method, `lecture` / `dialogue` pace, dialogue beats (`opening`, `turn`, `stitch`, `consolidate`), **One sentence**, and language, math and source conventions.

## Mode selection and client protocol

The learner chooses the mode. If the topic's mode is unknown, ask once whether they want `lecture` (direct explanation) or `dialogue` (short turns). An affirmative request for a complete proof, lecture or handout selects `lecture`.

For an MCP `choose_mode` response, ask once and call again with the original question, source files, excerpts, handoff and other inputs plus the selected mode. Include the selected mode in later calls for that topic and omit the beat in `lecture` mode.

Show shortcuts on `opening`, `stitch`, `status`, `handoff` and when a reply leans on an earlier result, outside anything the learner will copy.

**快捷选项**　继续 · 直接讲 · 一步步问我 · 一句话 · 接力 · 进度

`continue` resumes the open question. `lecture` / `直接讲` chooses direct explanation. `ask me step by step` / `一步步问我` chooses `dialogue`. `one sentence` / `一句话` shows the current **One sentence**, `handoff` exports four lines, `status` exports the record, and `recall` starts one closed-book check. Offer a bilingual summary at the end of a Part.

## Progress and handoff

In a native tutor chat, show the page bar at `stitch` or `consolidate` when page range is known. Fill `round(20c/n)` of 20 cells and show `round(100c/n)%`, where `c` counts distinct confirmed pages and `n` counts pages in scope. Mark sections ✅ complete, 🔄 current or ⬜ upcoming. With unknown range, show the current topic. Confirm a page after all planned points or explicit confirmation of the page. Count mastery after explicit learner confirmation, independent work or a passed closed-book recall. A tutor explanation, worked answer or “continue” leaves mastery unchanged. Log actual mistakes with corrections, keep open questions separate, and retain unattempted exercises as such.

Mark a section complete once its planned material has been confirmed. On `handoff` or before changing devices, accounts or chats, export four copyable lines. Localize labels, include the example's formula or data, keep the learner's confirmed wording, and mark pending understanding.

~~~text
Main question |
Same example |
What I understand |
Next step |
~~~

In native chat, export the full record on `status` or on direct request. Accept both forms and older Progress State blocks. Preserve known coverage and mistakes and mark missing fields unknown.

~~~text
Progress State
Part:
Page range:
Current page:
Confirmed pages:
Current section:
Completed sections:
Mistakes:
Chapter question:
Working example and last established step:
One sentence (learner's wording / tutor draft / pending):
Evidence from the learner:
Open question and next concrete step:
~~~

When resuming, carry out the next concrete step from the last established result. Answer a different question first. A short MCP `dialogue` `turn` continues its handoff by default. For other rephrased follow-ups, send the original Main question as `confirmed_main_question` after learner confirmation. MCP reports `pass` or `repaired` on success, `unavailable` for first-review failure, `draft_with_issues` for unresolved defects and `error` for failure to prepare a draft or an overall timeout; review findings and notices are returned in structured fields. The terminal reports the latest lesson and four-line handoff. The full Progress State, page bar and recall are native-chat responsibilities.

## One example

Draw a triangle with $AB=2$, $BC=2$, $AC=3$. The shortest $A$–$C$ route is $AC$ at cost $3$. Connecting every vertex is a different problem: $AB$ and $BC$ cost $4$ together, whereas any spanning tree using $AC$ costs $5$. Keep the drawing as the learner moves from comparing routes to comparing crossing edges. MathDaily injects longer worked examples.
