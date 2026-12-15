export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_HISTORY_LENGTH = 6;
export const MAX_HISTORY_ENTRY_LENGTH = 1000;
const MIN_GENERATION_TIMEOUT_MS = 10_000;
const MAX_GENERATION_TIMEOUT_MS = 12_000;
const RESPONSE_RESERVE_MS = 1000;

function getHeader(headers, name) {
  if (typeof headers?.get === "function") return headers.get(name);
  if (!headers || typeof headers !== "object") return null;
  const key = Object.keys(headers).find((header) => header.toLowerCase() === name);
  return key ? headers[key] : null;
}

function retryAfterValue(error) {
  return error?.retryAfterHeader ??
    getHeader(error?.headers ?? error?.response?.headers, "retry-after");
}

function retryAfterMillisecondsValue(error) {
  return error?.retryAfterMsHeader ??
    getHeader(error?.headers ?? error?.response?.headers, "retry-after-ms");
}

function parseRetryAfter(value, now) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  if (!text) return null;
  const seconds = Number(text);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds * 1000);
  const date = Date.parse(text);
  return Number.isFinite(date) ? Math.max(0, date - now) : null;
}

export function getRetryAfterMs(error, now = Date.now()) {
  const rawMilliseconds = retryAfterMillisecondsValue(error);
  if (rawMilliseconds !== null && rawMilliseconds !== undefined && String(rawMilliseconds).trim()) {
    const milliseconds = Number(rawMilliseconds);
    if (Number.isFinite(milliseconds) && milliseconds >= 0) return Math.ceil(milliseconds);
  }
  return parseRetryAfter(retryAfterValue(error), now);
}

export function getRetryAfterHeader(error, now = Date.now()) {
  const value = retryAfterValue(error);
  if (parseRetryAfter(value, now) !== null) return String(value).trim();
  const milliseconds = getRetryAfterMs(error, now);
  return milliseconds === null ? null : String(Math.ceil(milliseconds / 1000));
}

export function selectAvailableModels(primary, fallbacks, modelCatalog) {
  const available = new Set(
    modelCatalog
      .filter((model) =>
        typeof model?.name === "string" &&
        Array.isArray(model.supportedActions) &&
        model.supportedActions.includes("generateContent"),
      )
      .map((model) => model.name.replace(/^models\//, "")),
  );
  return [...new Set([primary, ...fallbacks])].filter((model) => available.has(model));
}

export async function generateWithModelFallback({
  modelCandidates,
  generate,
  deadline,
  now = Date.now,
  sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
  maxRetriesPerModel = 1,
  initialDelayMs = 250,
  maxBackoffMs = 1000,
  onError = () => {},
}) {
  let lastError;

  modelLoop: for (const model of modelCandidates) {
    for (let retry = 0; ; retry += 1) {
      const remainingMs = deadline - now();
      if (remainingMs <= MIN_GENERATION_TIMEOUT_MS + RESPONSE_RESERVE_MS) break modelLoop;

      try {
        const timeout = Math.min(MAX_GENERATION_TIMEOUT_MS, remainingMs - RESPONSE_RESERVE_MS);
        const result = await generate(model, timeout);
        return { model, result };
      } catch (error) {
        lastError = error;
        const status = Number(error?.status ?? error?.statusCode);
        onError({ model, attempt: retry + 1, status, error });

        if (status === 429) throw error;
        if (status === 404) break;
        if (status !== 503 && status !== 504) throw error;
        if (retry >= maxRetriesPerModel) break;

        const retryAfterMs = getRetryAfterMs(error, now());
        const delayMs = retryAfterMs ??
          Math.min(maxBackoffMs, initialDelayMs * (2 ** retry));
        if (delayMs + MIN_GENERATION_TIMEOUT_MS + RESPONSE_RESERVE_MS >= remainingMs) break;
        await sleep(delayMs);
      }
    }
  }

  if (lastError) throw lastError;
  const error = new Error("No available Gemini models could be tried within the request time limit.");
  error.status = 503;
  throw error;
}

export function sanitizeGeminiError(error, sensitiveValues = []) {
  let message = typeof error?.message === "string" ? error.message : "Gemini request failed.";
  const values = [...new Set(sensitiveValues)]
    .filter((value) => typeof value === "string" && value.length > 0)
    .sort((left, right) => right.length - left.length);

  for (const value of values) message = message.replaceAll(value, "[redacted]");

  return message
    .replace(/\bAIza[0-9A-Za-z_-]{30,}\b/g, "[redacted]")
    .replace(/\bBearer\s+[^\s,;)}]+/gi, "Bearer [redacted]")
    .replace(/\b(api[_-]?key|access[_-]?token|authorization|key)\s*[:=]\s*["']?[^,\s}"'&]+/gi, "$1=[redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 500);
}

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
