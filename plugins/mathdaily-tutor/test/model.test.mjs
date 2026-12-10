import assert from "node:assert/strict";
import test from "node:test";
import { modelFromEnvironment, reviewModelFromEnvironment, thinkingSetting } from "../compatible-model.mjs";
import { DEFAULT_MAX_TOKENS, tokenBudget } from "../lesson.mjs";

test("token budget defaults above the old 4800 cap and thinking can be disabled", () => {
  assert.equal(tokenBudget({}), DEFAULT_MAX_TOKENS);
  assert.ok(DEFAULT_MAX_TOKENS > 4800);
  assert.equal(tokenBudget({ MATHDAILY_MAX_TOKENS: "16000" }), 16000);
  assert.deepEqual(thinkingSetting({ MATHDAILY_THINKING: "off" }), { type: "disabled" });
  assert.equal(thinkingSetting({}), undefined);
  assert.throws(() => tokenBudget({ MATHDAILY_MAX_TOKENS: "nope" }), /MATHDAILY_MAX_TOKENS/);
  assert.throws(() => tokenBudget({ MATHDAILY_MAX_TOKENS: "200001" }), /MATHDAILY_MAX_TOKENS/);
});

test("keyed HTTP requires a loopback host, while keyless remote HTTP still works", async () => {
  const env = { MATHDAILY_MODEL: "fixture", MATHDAILY_API_KEY: "fixture-only" };
  const fetcher = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: "ok" } }] }) });
  for (const host of ["example.test", "localhost.example.test", "127.0.0.2"]) {
    assert.throws(() => modelFromEnvironment({ ...env, MATHDAILY_BASE_URL: "http://" + host }, fetcher), /Use HTTPS/);
  }
  for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
    const complete = modelFromEnvironment({ ...env, MATHDAILY_BASE_URL: "http://" + host }, fetcher);
    assert.equal(await complete({}), "ok");
  }
  const keyless = modelFromEnvironment({ MATHDAILY_MODEL: "fixture", MATHDAILY_BASE_URL: "http://example.test" }, fetcher);
  assert.equal(await keyless({}), "ok");
});

test("trailing slashes on a base or full completion URL are normalized", async () => {
  for (const path of ["/v1///", "/v1/chat/completions///", "/v1/chat/completions"]) {
    let called = false;
    await modelFromEnvironment({ MATHDAILY_BASE_URL: "https://example.test" + path, MATHDAILY_MODEL: "fixture" }, async (url) => {
      called = true;
      assert.equal(url.pathname, "/v1/chat/completions");
      return { ok: true, json: async () => ({ choices: [{ message: { content: "ok" } }] }) };
    })({});
    assert.ok(called);
  }
});

test("a query string is kept and thinking off is sent to the provider", async () => {
  let body;
  let url;
  const complete = modelFromEnvironment({
    MATHDAILY_BASE_URL: "https://example.openai.azure.com/openai/deployments/glm/chat/completions?api-version=2024-10-21",
    MATHDAILY_MODEL: "glm-5.3",
    MATHDAILY_API_KEY: "secret",
    MATHDAILY_THINKING: "off",
  }, async (endpoint, options) => {
    url = endpoint;
    body = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: "ok" } }] }) };
  });
  assert.equal(await complete({ system: "s", user: "u", maxTokens: 12000 }), "ok");
  assert.equal(url.search, "?api-version=2024-10-21");
  assert.match(url.pathname, /\/chat\/completions$/);
  assert.equal(body.thinking.type, "disabled");
  assert.equal(body.max_tokens, 12000);
});

test("a length cutoff is a distinct error, not a generic failure", async () => {
  const complete = modelFromEnvironment({
    MATHDAILY_BASE_URL: "https://example.test/v1",
    MATHDAILY_MODEL: "glm-5.3",
  }, async () => ({
    ok: true,
    json: async () => ({ choices: [{ finish_reason: "length", message: { content: "partial" } }] }),
  }));
  await assert.rejects(complete({ system: "s", user: "u", maxTokens: 12000 }), /token budget/);
});

test("review model inherits settings and uses its own credentials for a different origin", async () => {
  const main = { MATHDAILY_BASE_URL: "https://main.test/v1", MATHDAILY_MODEL: "draft", MATHDAILY_API_KEY: "test-main" };
  assert.equal(reviewModelFromEnvironment(main), undefined);
  for (const [overrides, model, host, key] of [
    [{ MATHDAILY_REVIEW_MODEL: "review" }, "review", "main.test", "test-main"],
    [{ MATHDAILY_REVIEW_BASE_URL: "https://main.test/v2" }, "draft", "main.test", "test-main"],
    [{ MATHDAILY_REVIEW_API_KEY: "" }, "draft", "main.test", undefined],
    [{ MATHDAILY_REVIEW_BASE_URL: "https://review.test" }, "draft", "review.test", undefined],
    [{ MATHDAILY_REVIEW_BASE_URL: "https://review.test", MATHDAILY_REVIEW_API_KEY: "test-review" }, "draft", "review.test", "test-review"],
  ]) {
    let request;
    const review = reviewModelFromEnvironment({ ...main, ...overrides }, async (url, options) => {
      request = { host: url.hostname, model: JSON.parse(options.body).model,
        hasExpectedAuth: options.headers.Authorization === (key ? "Bearer " + key : undefined) };
      return { ok: true, json: async () => ({ choices: [{ message: { content: "ok" } }] }) };
    });
    assert.equal(await review({}), "ok");
    assert.deepEqual(request, { model, host, hasExpectedAuth: true });
  }
  const invalid = reviewModelFromEnvironment({ ...main, MATHDAILY_REVIEW_BASE_URL: "invalid" }, () => assert.fail("no request"));
  await assert.rejects(invalid({}), /Invalid review model settings/);
});
