// server.ts
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { getApp, getApps, initializeApp as initializeAdminApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";

// src/utils/constants.ts
var MAX_ACCOUNTS = 100;
var MAX_COPILOT_QUESTION_LENGTH = 500;
var AI_MAX_PAYLOAD_BYTES = 16 * 1024;

// src/utils/aiPrivacy.ts
var PREDEFINED_QUESTION_INTENTS = [
  {
    id: "score-low",
    label: "Why is my account security score low?",
    prompt: "Why is my account security score low?"
  },
  {
    id: "fix-first",
    label: "What should I fix first?",
    prompt: "What should I fix first?"
  },
  {
    id: "reuse-risk",
    label: "Why is password reuse dangerous?",
    prompt: "Why is password reuse dangerous?"
  },
  {
    id: "protect-email",
    label: "How can I improve my email account security?",
    prompt: "How can I improve my email account security?"
  },
  {
    id: "mfa-vs-passkey",
    label: "What is the difference between MFA and a passkey?",
    prompt: "What is the difference between MFA and a passkey?"
  },
  {
    id: "breach-steps",
    label: "What should I do if my password appears in a breach?",
    prompt: "What should I do if my password appears in a breach?"
  },
  {
    id: "protect-banking",
    label: "How can I protect my banking account?",
    prompt: "How can I protect my banking account?"
  }
];
var PRESET_PROMPT_SET = new Set(PREDEFINED_QUESTION_INTENTS.map((item) => item.prompt));
var SENSITIVE_PATTERN_RULES = [
  {
    id: "private-key",
    label: "private key block",
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$)/gi,
    replacement: "[REDACTED_PRIVATE_KEY]"
  },
  {
    id: "jwt",
    label: "authentication token (JWT)",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    replacement: "[REDACTED_TOKEN]"
  },
  {
    id: "bearer",
    label: "Bearer authorization token",
    regex: /\bBearer\s+[A-Za-z0-9._\-~+/]+=*\b/gi,
    replacement: "Bearer [REDACTED_TOKEN]"
  },
  {
    id: "api-key",
    label: "API key or credential token",
    regex: /\b(?:AIza[0-9A-Za-z\-_]{20,}|sk-[A-Za-z0-9\-_]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{16,})\b/g,
    replacement: "[REDACTED_API_KEY]"
  },
  {
    id: "sha256",
    label: "SHA-256 hash string",
    regex: /\b[a-fA-F0-9]{64}\b/g,
    replacement: "[REDACTED_HASH]"
  },
  {
    id: "sha1",
    label: "SHA-1 hash string",
    regex: /\b[a-fA-F0-9]{40}\b/g,
    replacement: "[REDACTED_HASH]"
  },
  {
    id: "email",
    label: "email address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: "[REDACTED_EMAIL]"
  },
  {
    id: "phone",
    label: "phone number",
    regex: /(?<!\w)(?:\+?\d[\d\s().-]{7,}\d)(?!\w)/g,
    replacement: "[REDACTED_PHONE]"
  },
  {
    id: "password-assignment",
    label: "potential password or passcode literal",
    regex: /\b(?:password|passwd|pwd|passcode|pin|secret|recovery\s*code)\s*[:=]\s*\S+/gi,
    replacement: "[REDACTED_CREDENTIAL]"
  },
  {
    id: "recovery-code-cluster",
    label: "recovery code pattern",
    regex: /\b[A-Z0-9]{4,6}-[A-Z0-9]{4,6}-[A-Z0-9]{4,6}\b/gi,
    replacement: "[REDACTED_RECOVERY_CODE]"
  }
];
function cleanQuestionText(raw) {
  return raw.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_COPILOT_QUESTION_LENGTH);
}
function inspectAndRedactQuestion(raw) {
  const original = cleanQuestionText(raw);
  let sanitized = original;
  const detected = /* @__PURE__ */ new Set();
  for (const rule of SENSITIVE_PATTERN_RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(sanitized)) {
      detected.add(rule.label);
      rule.regex.lastIndex = 0;
      sanitized = sanitized.replace(rule.regex, rule.replacement);
    }
  }
  return {
    original,
    sanitized,
    hasSensitivePatterns: detected.size > 0,
    detectedLabels: [...detected]
  };
}
function isPresetQuestion(question) {
  return PRESET_PROMPT_SET.has(cleanQuestionText(question));
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT || 3e3);
var isProduction = process.env.NODE_ENV === "production";
var GEMINI_MODEL = "gemini-helium";
var REQUEST_TIMEOUT_MS = 2e4;
var RATE_LIMIT_WINDOW_MS = 6e4;
var RATE_LIMIT_MAX_PER_USER = 12;
var RATE_LIMIT_MAX_PER_IP = 24;
var ALLOWED_CATEGORIES = /* @__PURE__ */ new Set([
  "Email",
  "Banking",
  "Social Media",
  "Education",
  "Cloud Storage",
  "Shopping",
  "Entertainment",
  "Other"
]);
var ALLOWED_CRITICALITY = /* @__PURE__ */ new Set(["Low", "Medium", "High", "Critical"]);
var ALLOWED_PASSWORD_STATUS = /* @__PURE__ */ new Set([
  "Unique Strong",
  "Unique Average",
  "Reused",
  "Breached"
]);
var ALLOWED_BREACH_STATUS = /* @__PURE__ */ new Set([
  "Unchecked",
  "No match found",
  "Compromised",
  "Check unavailable"
]);
var ALLOWED_MFA_METHODS = /* @__PURE__ */ new Set([
  "None",
  "SMS",
  "Authenticator App",
  "Hardware Key / Passkey"
]);
var ALLOWED_RISK_LEVELS = /* @__PURE__ */ new Set(["Low", "Moderate", "High", "Critical"]);
function loadFirebaseProjectId() {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv && fromEnv !== "remixed-project-id") return fromEnv;
  const candidatePaths = [
    path.resolve(__dirname, "firebase-applet-config.json"),
    path.resolve(__dirname, "..", "firebase-applet-config.json")
  ];
  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
        if (typeof cfg.projectId === "string" && cfg.projectId.trim() && cfg.projectId.trim() !== "remixed-project-id") {
          return cfg.projectId.trim();
        }
      }
    } catch {
    }
  }
  return null;
}
var FIREBASE_PROJECT_ID = loadFirebaseProjectId();
var adminAuthInstance = null;
function getVerifiedAdminAuth() {
  if (!FIREBASE_PROJECT_ID) return null;
  if (adminAuthInstance) return adminAuthInstance;
  const adminApp = getApps().length ? getApp() : initializeAdminApp({ projectId: FIREBASE_PROJECT_ID });
  adminAuthInstance = getAdminAuth(adminApp);
  return adminAuthInstance;
}
function buildAllowedOrigins() {
  const origins = /* @__PURE__ */ new Set();
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl !== "MY_APP_URL") {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
    }
  }
  const extra = process.env.ALLOWED_ORIGINS?.trim();
  if (extra) {
    for (const candidate of extra.split(",")) {
      const cleaned = candidate.trim();
      if (!cleaned) continue;
      try {
        origins.add(new URL(cleaned).origin);
      } catch {
      }
    }
  }
  if (!isProduction) {
    origins.add(`http://localhost:${PORT}`);
    origins.add(`http://127.0.0.1:${PORT}`);
  }
  return origins;
}
var ALLOWED_ORIGINS = buildAllowedOrigins();
var rateLimitStore = /* @__PURE__ */ new Map();
function checkRateLimit(bucketKey, maxRequests) {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitStore.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
  if (rateLimitStore.size > 1e3) {
    for (const [key, timestamps] of rateLimitStore.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, active);
      }
    }
  }
  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1e3));
    rateLimitStore.set(bucketKey, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  rateLimitStore.set(bucketKey, recent);
  return { allowed: true, retryAfterSec: 0 };
}
function clampNumber(value, min, max, fallback) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
function cleanText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLength);
}
function validateAdviceRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, code: "INVALID_INPUT", error: "Request body must be a JSON object." };
  }
  const raw = body;
  const rawQuestion = typeof raw.question === "string" ? raw.question : "";
  const inspection = inspectAndRedactQuestion(rawQuestion);
  const question = inspection.original.slice(0, MAX_COPILOT_QUESTION_LENGTH);
  if (question.length < 3) {
    return {
      valid: false,
      code: "INVALID_INPUT",
      error: "Please enter a question of at least 3 characters."
    };
  }
  const preset = isPresetQuestion(question);
  const questionKind = preset ? "preset" : "custom";
  const customQuestionConsent = preset ? true : Boolean(raw.customQuestionConsent);
  if (questionKind === "custom" && !customQuestionConsent) {
    return {
      valid: false,
      code: "CONSENT_REQUIRED",
      error: "Explicit consent is required before sending a custom question to the AI service. Select a predefined prompt or use Local Advisor mode."
    };
  }
  if (inspection.hasSensitivePatterns) {
    return {
      valid: false,
      error: `For your privacy, remove recognizable sensitive data (${inspection.detectedLabels.join(", ")}) before sending to the AI service, or switch to Local Advisor mode.`
    };
  }
  const rawAccounts = Array.isArray(raw.accounts) ? raw.accounts.slice(0, MAX_ACCOUNTS) : [];
  const accounts = rawAccounts.map((item, idx) => {
    const entry = item && typeof item === "object" ? item : {};
    const category = typeof entry.category === "string" && ALLOWED_CATEGORIES.has(entry.category) ? entry.category : "Other";
    const criticality = typeof entry.criticality === "string" && ALLOWED_CRITICALITY.has(entry.criticality) ? entry.criticality : "Medium";
    const passwordStatus = typeof entry.passwordStatus === "string" && ALLOWED_PASSWORD_STATUS.has(entry.passwordStatus) ? entry.passwordStatus : "Unique Average";
    const breachStatus = typeof entry.breachStatus === "string" && ALLOWED_BREACH_STATUS.has(entry.breachStatus) ? entry.breachStatus : passwordStatus === "Breached" ? "Compromised" : "Unchecked";
    const mfaMethod = typeof entry.mfaMethod === "string" && ALLOWED_MFA_METHODS.has(entry.mfaMethod) ? entry.mfaMethod : "None";
    const riskLevel = typeof entry.riskLevel === "string" && ALLOWED_RISK_LEVELS.has(entry.riskLevel) ? entry.riskLevel : "Moderate";
    return {
      label: `Account ${idx + 1}`,
      category,
      criticality,
      passwordStatus,
      breachStatus,
      mfaEnabled: Boolean(entry.mfaEnabled),
      mfaMethod: Boolean(entry.mfaEnabled) ? mfaMethod : "None",
      recoveryReviewed: Boolean(entry.recoveryReviewed),
      unknownDevicesReviewed: Boolean(entry.unknownDevicesReviewed),
      suspiciousActivity: Boolean(entry.suspiciousActivity),
      activeSessionsReviewed: Boolean(entry.activeSessionsReviewed),
      riskScore: clampNumber(entry.riskScore, 0, 100, 50),
      riskLevel
    };
  });
  return {
    valid: true,
    data: {
      question,
      questionKind,
      customQuestionConsent,
      overallScore: clampNumber(raw.overallScore, 0, 100, 0),
      totalAccounts: clampNumber(raw.totalAccounts, 0, MAX_ACCOUNTS, accounts.length),
      mfaAdoptionPercent: clampNumber(raw.mfaAdoptionPercent, 0, 100, 0),
      breachedCount: clampNumber(raw.breachedCount, 0, MAX_ACCOUNTS, 0),
      reusedCount: clampNumber(raw.reusedCount, 0, MAX_ACCOUNTS, 0),
      suspiciousCount: clampNumber(raw.suspiciousCount, 0, MAX_ACCOUNTS, 0),
      accounts
    }
  };
}
function validateAIResponsePayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw;
  const securitySummary = cleanText(obj.securitySummary, 900);
  if (!securitySummary) return null;
  const mainRiskFactors = Array.isArray(obj.mainRiskFactors) ? obj.mainRiskFactors.map((item) => cleanText(item, 240)).filter(Boolean).slice(0, 6) : [];
  const allowedPriorities = /* @__PURE__ */ new Set(["Critical", "High", "Medium", "Low"]);
  const topPriorityActions = Array.isArray(obj.topPriorityActions) ? obj.topPriorityActions.slice(0, 3).map((item) => {
    if (!item || typeof item !== "object") return null;
    const action = item;
    const title = cleanText(action.title, 140);
    const explanation = cleanText(action.explanation, 420);
    const priority = typeof action.priority === "string" && allowedPriorities.has(action.priority) ? action.priority : "High";
    const steps = Array.isArray(action.steps) ? action.steps.map((s) => cleanText(s, 200)).filter(Boolean).slice(0, 4) : [];
    if (!title || !explanation) return null;
    return { title, priority, explanation, steps };
  }).filter((x) => x !== null) : [];
  if (topPriorityActions.length === 0) return null;
  const protectionImprovements = Array.isArray(obj.protectionImprovements) ? obj.protectionImprovements.map((item) => cleanText(item, 240)).filter(Boolean).slice(0, 6) : [];
  const securityReferences = Array.isArray(obj.securityReferences) ? obj.securityReferences.slice(0, 5).map((item) => {
    if (!item || typeof item !== "object") return null;
    const ref = item;
    const title = cleanText(ref.title, 120);
    const detail = cleanText(ref.detail, 240);
    if (!title || !detail) return null;
    return { title, detail };
  }).filter((x) => x !== null) : [];
  return {
    securitySummary,
    mainRiskFactors,
    topPriorityActions,
    protectionImprovements,
    securityReferences
  };
}
var adviceResponseSchema = {
  type: "object",
  properties: {
    securitySummary: {
      type: "string",
      description: "Plain-language summary of the user security posture and direct answer to their question."
    },
    mainRiskFactors: {
      type: "array",
      items: { type: "string" },
      description: "Concise list of the primary weaknesses identified in the anonymized snapshot."
    },
    topPriorityActions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          priority: { type: "string", enum: ["Critical", "High", "Medium", "Low"] },
          explanation: { type: "string" },
          steps: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["title", "priority", "explanation", "steps"]
      },
      description: "Exactly three prioritized, actionable security steps."
    },
    protectionImprovements: {
      type: "array",
      items: { type: "string" },
      description: "Additional long-term hygiene improvements such as password managers or passkeys."
    },
    securityReferences: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          detail: { type: "string" }
        },
        required: ["title", "detail"]
      },
      description: "Relevant authoritative standards such as NIST SP 800-63B or OWASP ASVS."
    }
  },
  required: [
    "securitySummary",
    "mainRiskFactors",
    "topPriorityActions",
    "protectionImprovements",
    "securityReferences"
  ]
};
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
}
async function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("AI_REQUEST_TIMEOUT"));
    }, timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
async function requireFirebaseAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Authentication required. Sign in with a verified account to use live AI recommendations.",
      code: "AUTH_REQUIRED"
    });
    return;
  }
  const idToken = authHeader.slice("Bearer ".length).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({
      error: "Invalid authorization token format.",
      code: "INVALID_TOKEN"
    });
    return;
  }
  const adminAuth = getVerifiedAdminAuth();
  if (!adminAuth) {
    res.status(503).json({
      error: "Server authentication verification is not configured.",
      code: "AUTH_UNAVAILABLE"
    });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.uid) {
      res.status(401).json({
        error: "Authentication token is missing required identity claims.",
        code: "INVALID_TOKEN"
      });
      return;
    }
    if (decoded.email_verified !== true) {
      res.status(403).json({
        error: "Please verify your email address before calling the live AI endpoint.",
        code: "EMAIL_NOT_VERIFIED"
      });
      return;
    }
    req.authUid = decoded.uid;
    req.authEmailVerified = true;
    next();
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
    const isExpired = code === "auth/id-token-expired";
    res.status(401).json({
      error: isExpired ? "Your session token has expired. Please refresh or sign in again." : "Invalid authentication token.",
      code: isExpired ? "TOKEN_EXPIRED" : "INVALID_TOKEN"
    });
  }
}
function corsGuard(req, res, next) {
  const origin = req.headers.origin;
  if (typeof origin === "string" && origin.length > 0) {
    const reqHost = req.headers["x-forwarded-host"] || req.headers.host;
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      res.status(403).json({ error: "Invalid request origin.", code: "INVALID_ORIGIN" });
      return;
    }
    const isSameOrigin = typeof reqHost === "string" && originHost === reqHost.split(",")[0].trim();
    const isAllowed = isSameOrigin || ALLOWED_ORIGINS.has(origin);
    if (!isAllowed) {
      res.status(403).json({ error: "Cross-origin request blocked by CORS policy.", code: "CORS_DENIED" });
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
}
function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    if (isProduction) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });
  app.use("/api", corsGuard);
  app.use("/api/ai-advice", express.json({ limit: `${AI_MAX_PAYLOAD_BYTES}b` }));
  app.get("/api/health", (_req, res) => {
    const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
    res.json({
      ok: true,
      aiConfigured,
      provider: aiConfigured ? "Gemini API" : "Local Advisor",
      model: aiConfigured ? GEMINI_MODEL : null,
      authVerificationEnabled: Boolean(FIREBASE_PROJECT_ID),
      firebaseConfigured: Boolean(FIREBASE_PROJECT_ID),
      firebaseProjectId: FIREBASE_PROJECT_ID,
      accountLimit: MAX_ACCOUNTS
    });
  });
  app.post("/api/ai-advice", requireFirebaseAuth, async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const uid = req.authUid;
    const ipLimit = checkRateLimit(`ip:${clientIp}`, RATE_LIMIT_MAX_PER_IP);
    if (!ipLimit.allowed) {
      res.setHeader("Retry-After", String(ipLimit.retryAfterSec));
      res.status(429).json({
        error: "Too many requests from this network. Please wait briefly before asking again.",
        code: "RATE_LIMITED_IP"
      });
      return;
    }
    const userLimit = checkRateLimit(`uid:${uid}`, RATE_LIMIT_MAX_PER_USER);
    if (!userLimit.allowed) {
      res.setHeader("Retry-After", String(userLimit.retryAfterSec));
      res.status(429).json({
        error: "Per-account usage limit reached. Please wait briefly before asking again.",
        code: "RATE_LIMITED_USER"
      });
      return;
    }
    const validation = validateAdviceRequest(req.body);
    if (!validation.valid || !validation.data) {
      res.status(400).json({
        error: validation.error || "Invalid request payload.",
        code: validation.code || "INVALID_INPUT"
      });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live AI advisor is not configured on the server. Using Local Advisor fallback.",
        code: "AI_UNAVAILABLE"
      });
      return;
    }
    const payload = validation.data;
    const systemInstruction = [
      "You are SentinelKey AI Security Copilot, an approachable, privacy-first cybersecurity advisor.",
      "You receive ONLY an anonymized summary of user-reported account protection indicators (never real passwords, emails, or hashes).",
      "Never modify, dispute, or invent a new numeric Protection Score\u2014treat the provided local risk engine scores as authoritative.",
      "Base guidance on modern NIST SP 800-63B and OWASP guidance: encourage long unique passphrases, password managers, phishing-resistant MFA/passkeys, and breach screening.",
      "Do not falsely mandate uppercase letters, digits, or symbols as required for every strong password.",
      "Never claim the assessment inspected any external third-party account directly.",
      "Return clear, concise JSON matching the required schema with exactly three topPriorityActions."
    ].join(" ");
    const userPrompt = [
      `User question (${payload.questionKind}): ${payload.question}`,
      "",
      "Anonymized local risk engine snapshot:",
      JSON.stringify(
        {
          overallProtectionScore: payload.overallScore,
          totalAccounts: payload.totalAccounts,
          mfaAdoptionPercent: payload.mfaAdoptionPercent,
          breachedIndicatorCount: payload.breachedCount,
          reusedIndicatorCount: payload.reusedCount,
          suspiciousActivityCount: payload.suspiciousCount,
          accounts: payload.accounts
        },
        null,
        2
      )
    ].join("\n");
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: GEMINI_MODEL,
          input: userPrompt,
          system_instruction: systemInstruction,
          store: false,
          generation_config: {
            thinking_level: "low"
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: adviceResponseSchema
          }
        }),
        REQUEST_TIMEOUT_MS
      );
      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        res.status(502).json({
          error: "The AI service returned an empty response.",
          code: "EMPTY_RESPONSE"
        });
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(outputText);
      } catch {
        res.status(502).json({
          error: "The AI response could not be parsed as valid JSON.",
          code: "INVALID_AI_JSON"
        });
        return;
      }
      const validatedAdvice = validateAIResponsePayload(parsed);
      if (!validatedAdvice) {
        res.status(502).json({
          error: "The AI response did not match the expected advisory structure.",
          code: "INVALID_AI_SCHEMA"
        });
        return;
      }
      res.json({
        source: "gemini",
        model: GEMINI_MODEL,
        generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        advice: validatedAdvice
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "AI_REQUEST_TIMEOUT") {
        res.status(504).json({
          error: "The AI request timed out. You can use Local Advisor mode immediately.",
          code: "TIMEOUT"
        });
        return;
      }
      res.status(502).json({
        error: "Unable to reach the AI advisory service right now. Falling back to Local Advisor.",
        code: "UPSTREAM_ERROR"
      });
    }
  });
  app.use(
    (err, _req, res, next) => {
      if (err?.type === "entity.too.large" || err?.status === 413) {
        res.status(413).json({
          error: "Request payload exceeds the 16 KB privacy limit.",
          code: "PAYLOAD_TOO_LARGE"
        });
        return;
      }
      if (err instanceof SyntaxError && "body" in err) {
        res.status(400).json({
          error: "Malformed JSON payload.",
          code: "MALFORMED_JSON"
        });
        return;
      }
      next(err);
    }
  );
  return app;
}
async function startServer() {
  const app = createApp();
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distCandidates = [
      path.resolve(__dirname, "dist"),
      path.resolve(__dirname, "..", "dist")
    ];
    const distDir = distCandidates.find((candidate) => fs.existsSync(candidate));
    if (distDir) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SentinelKey AI server running on http://localhost:${PORT}`);
  });
}
var isDirectEntry = typeof process.argv[1] === "string" && (path.resolve(process.argv[1]) === __filename || process.argv[1].endsWith("dist-server/server.js") || process.argv[1].endsWith("server.ts"));
if (isDirectEntry) {
  startServer().catch((error) => {
    console.error("Failed to start SentinelKey AI server:", error);
    process.exit(1);
  });
}
export {
  checkRateLimit,
  createApp,
  validateAIResponsePayload,
  validateAdviceRequest
};
