import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { completeSimple } from "@oh-my-pi/pi-ai";
import { completionText, registerMathDaily } from "./extension.mjs";

export default function mathDaily(pi: ExtensionAPI) {
  registerMathDaily(pi, async (ctx, request) => {
    const auth = await ctx.modelRegistry.getApiKeyAndHeaders(ctx.model);
    if (!auth.ok) throw new Error("Could not resolve credentials for the current model.");
    const result = await completeSimple(ctx.model, {
      systemPrompt: request.system,
      messages: [{ role: "user", content: request.user, timestamp: Date.now() }],
    }, {
      apiKey: auth.apiKey, headers: auth.headers, env: auth.env,
      maxTokens: request.maxTokens, signal: request.signal,
    });
    return completionText(result);
  });
}
