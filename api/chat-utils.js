export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_HISTORY_LENGTH = 6;
export const MAX_HISTORY_ENTRY_LENGTH = 1000;

export function parseChatPayload(body) {
  let payload = body;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      throw new Error("Request body must be valid JSON.");
    }
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Request body must be a JSON object.");
  }

  if (typeof payload.message !== "string" || !payload.message.trim()) {
    throw new Error("Enter a message to continue.");
  }
  const message = payload.message.trim();
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
  }

  const history = payload.history ?? [];
  if (!Array.isArray(history) || history.length > MAX_HISTORY_LENGTH) {
    throw new Error(`Conversation history must contain at most ${MAX_HISTORY_LENGTH} messages.`);
  }

  const cleanHistory = history.map((entry, index) => {
    if (
      !entry ||
      typeof entry !== "object" ||
      !["user", "model"].includes(entry.role) ||
      entry.role !== (index % 2 === 0 ? "user" : "model") ||
      typeof entry.text !== "string" ||
      !entry.text.trim() ||
      entry.text.length > MAX_HISTORY_ENTRY_LENGTH
    ) {
      throw new Error("Conversation history is invalid. Clear the chat and try again.");
    }
    return { role: entry.role, text: entry.text.trim() };
  });

  if (cleanHistory.length % 2 !== 0) {
    throw new Error("Conversation history is incomplete. Clear the chat and try again.");
  }

  return { message, history: cleanHistory };
}

export function createRateLimiter({
  limit = 10,
  windowMs = 60_000,
  maxEntries = 10_000,
  now = Date.now,
  buckets = new Map(),
} = {}) {
  return (key) => {
    const time = now();
    const bucket = buckets.get(key);
    if (bucket && bucket.resetAt > time) {
      if (bucket.count >= limit) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - time) / 1000)),
        };
      }
      bucket.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    }

    for (const [entryKey, entry] of buckets) {
      if (entry.resetAt <= time) buckets.delete(entryKey);
    }
    while (buckets.size >= maxEntries) {
      buckets.delete(buckets.keys().next().value);
    }

    buckets.set(key, { count: 1, resetAt: time + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  };
}
