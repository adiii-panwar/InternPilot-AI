import test from "node:test";
import assert from "node:assert/strict";
import {
  createRateLimiter,
  MAX_HISTORY_LENGTH,
  MAX_MESSAGE_LENGTH,
  parseChatPayload,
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
