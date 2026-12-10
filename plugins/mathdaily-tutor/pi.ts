import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { completionText, registerMathDaily } from "./extension.mjs";

export default function mathDaily(pi: ExtensionAPI) {
  registerMathDaily(pi, async (ctx, request) => {
    const stream = ctx.modelRegistry.streamSimple(ctx.model, {
      systemPrompt: request.system,
      messages: [{ role: "user", content: request.user, timestamp: Date.now() }],
    }, { maxTokens: request.maxTokens, signal: request.signal });
    return completionText(await stream.result());
  });
}
