export class ModelCallError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ModelCallError";
    this.code = code;
  }
}

const modelMessagesZh = {
  request: "模型请求失败。",
  review_config: "试读模型配置无效。",
  timeout: "模型请求超时。",
  network: "无法连接配置的模型服务。",
  http: "配置的模型服务返回 HTTP 错误。",
  invalid_json: "配置的模型服务返回了无效的 JSON。",
  length: "模型用完了令牌预算。可提高 MATHDAILY_MAX_TOKENS，或在推理消耗此预算时设置 MATHDAILY_THINKING=off。",
  incomplete: "模型没有返回完整的文本回复。",
};

export function modelErrorMessage(error, language) {
  return language === "zh" ? modelMessagesZh[error.code] ?? modelMessagesZh.request : error.message;
}

export function thinkingSetting(env = process.env) {
  const raw = env.MATHDAILY_THINKING?.trim().toLowerCase();
  if (!raw) return undefined;
  if (["off", "disabled", "false", "0"].includes(raw)) return { type: "disabled" };
  if (["on", "enabled", "true", "1"].includes(raw)) return { type: "enabled" };
  throw new Error("MATHDAILY_THINKING must be off or on.");
}

export function reviewModelFromEnvironment(env = process.env, fetcher = fetch) {
  const model = env.MATHDAILY_REVIEW_MODEL?.trim();
  const base = env.MATHDAILY_REVIEW_BASE_URL?.trim();
  const key = env.MATHDAILY_REVIEW_API_KEY;
  if (!model && !base && key === undefined) return undefined;

  const mainBase = env.MATHDAILY_BASE_URL?.trim();
  // Reuse a credential only within the main endpoint's origin unless the review key is explicit.
  const sameOrigin = !base || (URL.canParse(mainBase) && URL.canParse(base)
    && new URL(mainBase).origin === new URL(base).origin);
  const settings = {
    ...env,
    MATHDAILY_MODEL: model || env.MATHDAILY_MODEL,
    MATHDAILY_BASE_URL: base || mainBase,
    MATHDAILY_API_KEY: key ?? (sameOrigin ? env.MATHDAILY_API_KEY : undefined),
  };
  let complete;
  return async (request) => {
    try {
      complete ??= modelFromEnvironment(settings, fetcher);
    } catch (error) {
      throw new ModelCallError("review_config", "Invalid review model settings. " + error.message);
    }
    return complete(request);
  };
}

export function modelFromEnvironment(env = process.env, fetcher = fetch) {
  const model = env.MATHDAILY_MODEL?.trim();
  const base = env.MATHDAILY_BASE_URL?.trim();
  const tokenField = env.MATHDAILY_TOKEN_FIELD?.trim() || "max_tokens";
  if (!base || !model) throw new Error("Configure MATHDAILY_BASE_URL and MATHDAILY_MODEL on the MCP server.");
  const endpoint = URL.canParse(base) ? new URL(base) : null;
  if (!endpoint || !["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.hash) {
    throw new Error("MATHDAILY_BASE_URL must be an HTTP(S) API base URL without credentials.");
  }
  if (endpoint.protocol === "http:" && env.MATHDAILY_API_KEY
    && !["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname)) {
    throw new Error("Use HTTPS for a model endpoint carrying an API key, except on localhost, 127.0.0.1 or ::1.");
  }
  if (!["max_tokens", "max_completion_tokens"].includes(tokenField)) {
    throw new Error("MATHDAILY_TOKEN_FIELD must be max_tokens or max_completion_tokens.");
  }
  const path = endpoint.pathname.replace(/\/+$/, "");
  endpoint.pathname = path.endsWith("/chat/completions") ? path : path + "/chat/completions";
  const thinking = thinkingSetting(env);
  const headers = { "Content-Type": "application/json" };
  if (env.MATHDAILY_API_KEY) headers.Authorization = "Bearer " + env.MATHDAILY_API_KEY;

  return async ({ system, user, maxTokens, signal }) => {
    let response;
    try {
      response = await fetcher(endpoint, {
        method: "POST", redirect: "error", headers, signal,
        body: JSON.stringify({
          model, [tokenField]: maxTokens, stream: false,
          ...(thinking ? { thinking } : {}),
          messages: [{ role: "system", content: system }, { role: "user", content: user }],
        }),
      });
    } catch (error) {
      signal?.throwIfAborted();
      if (error?.name === "TimeoutError") throw new ModelCallError("timeout", "The model request timed out.");
      throw new ModelCallError("network", "Could not reach the configured model endpoint.");
    }
    if (!response.ok) throw new ModelCallError("http", "The configured model endpoint returned HTTP " + response.status + ".");
    let payload;
    try {
      payload = await response.json();
    } catch {
      signal?.throwIfAborted();
      throw new ModelCallError("invalid_json", "The configured model endpoint returned invalid JSON.");
    }
    const choice = payload?.choices?.[0];
    const content = choice?.message?.content;
    if (choice?.finish_reason === "length") {
      throw new ModelCallError("length", "The model stopped because the token budget was used up. Raise MATHDAILY_MAX_TOKENS, or set MATHDAILY_THINKING=off when thinking spends that budget.");
    }
    if (typeof content !== "string" || !content.trim()
      || ["content_filter", "tool_calls", "function_call"].includes(choice?.finish_reason)) {
      throw new ModelCallError("incomplete", "The model did not return a complete text response.");
    }
    return content;
  };
}
