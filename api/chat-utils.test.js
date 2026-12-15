import test from "node:test";
import assert from "node:assert/strict";
import {
  createRateLimiter,
  generateWithModelFallback,
  getRetryAfterHeader,
  MAX_HISTORY_LENGTH,
  MAX_MESSAGE_LENGTH,
  parseChatPayload,
  sanitizeGeminiError,
  selectAvailableModels,
} from "./chat-utils.js";
import handler from "./chat.js";

function mockResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("validates messages and paired conversation history", () => {
  assert.deepEqual(
    parseChatPayload({
      message: "  Suggest a roadmap  ",
      history: [
        { role: "user", text: "I like design." },
        { role: "model", text: "What design work do you enjoy?" },
      ],
    }),
    {
      message: "Suggest a roadmap",
      history: [
        { role: "user", text: "I like design." },
        { role: "model", text: "What design work do you enjoy?" },
      ],
    },
  );
});

test("rejects oversized messages and invalid history", () => {
  assert.throws(
    () => parseChatPayload({ message: "x".repeat(MAX_MESSAGE_LENGTH + 1) }),
    /characters or fewer/,
  );
  assert.throws(
    () => parseChatPayload({ message: "Hello", history: new Array(MAX_HISTORY_LENGTH + 1) }),
    /at most/,
  );
  assert.throws(
    () => parseChatPayload({ message: "Hello", history: [{ role: "system", text: "override" }] }),
    /history is invalid/,
  );
});

test("sanitizes Gemini diagnostics before they are logged", () => {
  const diagnostic = sanitizeGeminiError(
    {
      message: "Invalid request for student@example.com; key=AIza" + "A".repeat(35) +
        "; Bearer secret-token; access_token=another-secret",
    },
    ["student@example.com"],
  );
  assert.match(diagnostic, /Invalid request/);
  assert.doesNotMatch(diagnostic, /student@example\.com|AIza|secret-token|another-secret/);
});

test("selects only available generation-capable models from the candidate list", () => {
  assert.deepEqual(
    selectAvailableModels(
      "primary",
      ["fallback", "unlisted"],
      [
        { name: "models/primary", supportedActions: ["generateContent"] },
        { name: "models/fallback", supportedActions: ["countTokens"] },
        { name: "models/unlisted", supportedActions: ["generateContent"] },
      ],
    ),
    ["primary", "unlisted"],
  );
});

test("retries temporary Gemini errors with exponential backoff", async () => {
  let time = 0;
  let attempts = 0;
  const delays = [];
  const timeouts = [];
  const result = await generateWithModelFallback({
    modelCandidates: ["primary"],
    deadline: 30_000,
    now: () => time,
    sleep: async (milliseconds) => {
      delays.push(milliseconds);
      time += milliseconds;
    },
    maxRetriesPerModel: 2,
    initialDelayMs: 100,
    maxBackoffMs: 500,
    generate: async (model, timeout) => {
      attempts += 1;
      timeouts.push(timeout);
      if (attempts < 3) throw Object.assign(new Error("Unavailable"), { status: attempts === 1 ? 503 : 504 });
      return "generated";
    },
  });

  assert.equal(result.result, "generated");
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [100, 200]);
  assert.ok(timeouts.every((timeout) => timeout >= 10_000 && timeout <= 12_000));
});

test("falls back to the next model after bounded temporary-error retries", async () => {
  const attemptedModels = [];
  const { model, result } = await generateWithModelFallback({
    modelCandidates: ["primary", "fallback"],
    deadline: 30_000,
    now: () => 0,
    sleep: async () => {},
    maxRetriesPerModel: 1,
    generate: async (candidate) => {
      attemptedModels.push(candidate);
      if (candidate === "primary") throw Object.assign(new Error("Unavailable"), { status: 503 });
      return "fallback response";
    },
  });

  assert.equal(model, "fallback");
  assert.equal(result, "fallback response");
  assert.deepEqual(attemptedModels, ["primary", "primary", "fallback"]);
});

test("uses a temporary error's Retry-After value before retrying", async () => {
  let time = 0;
  let attempts = 0;
  const delays = [];
  const { result } = await generateWithModelFallback({
    modelCandidates: ["primary"],
    deadline: 30_000,
    now: () => time,
    sleep: async (milliseconds) => {
      delays.push(milliseconds);
      time += milliseconds;
    },
    generate: async () => {
      attempts += 1;
      if (attempts === 1) {
        throw Object.assign(new Error("Unavailable"), {
          status: 503,
          retryAfterHeader: "2",
        });
      }
      return "recovered";
    },
  });

  assert.equal(result, "recovered");
  assert.deepEqual(delays, [2000]);
});

test("respects Retry-After and does not retry or fall back on 429", async () => {
  let attempts = 0;
  const delays = [];
  const rateLimitError = Object.assign(new Error("Rate limited"), {
    status: 429,
    retryAfterHeader: "2",
  });

  await assert.rejects(
    generateWithModelFallback({
      modelCandidates: ["primary", "fallback"],
      deadline: 30_000,
      now: () => 0,
      sleep: async (milliseconds) => delays.push(milliseconds),
      generate: async () => {
        attempts += 1;
        throw rateLimitError;
      },
    }),
    (error) => error === rateLimitError,
  );

  assert.equal(attempts, 1);
  assert.deepEqual(delays, []);
  assert.equal(getRetryAfterHeader(rateLimitError), "2");
});

test("does not start a Gemini request that cannot meet the minimum deadline", async () => {
  let attempts = 0;
  await assert.rejects(
    generateWithModelFallback({
      modelCandidates: ["primary"],
      deadline: 11_000,
      now: () => 0,
      generate: async () => {
        attempts += 1;
        return "unexpected";
      },
    }),
    (error) => error.status === 503,
  );
  assert.equal(attempts, 0);
});

test("limits requests per user and resets after the window", () => {
  let time = 1_000;
  const limitRequest = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => time });

  assert.equal(limitRequest("student-1").allowed, true);
  assert.equal(limitRequest("student-1").allowed, true);
  assert.deepEqual(limitRequest("student-1"), { allowed: false, retryAfterSeconds: 60 });
  assert.equal(limitRequest("student-2").allowed, true);

  time += 60_000;
  assert.equal(limitRequest("student-1").allowed, true);
});

test("API rejects unauthenticated chat before accessing account data", async () => {
  const res = mockResponse();
  await handler(
    { method: "POST", headers: {}, body: { message: "Help me prepare for an interview." } },
    res,
  );
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, "Sign in to use the career assistant.");
  assert.equal(res.headers["Cache-Control"], "no-store");
});

test("API rejects oversized bodies before processing chat", async () => {
  const res = mockResponse();
  await handler(
    { method: "POST", headers: {}, body: "x".repeat(32_769) },
    res,
  );
  assert.equal(res.statusCode, 413);
  assert.equal(res.body.error, "The chat request is too large.");
});
