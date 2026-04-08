// lib/openrouter.ts

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type Concept = {
  title: string;
  description: string;
  targetAudience: string;
};

export type EbookChapter = {
  title: string;
  content: string;
  keyPoints: string[];
  discussionQuestions: string[];
};

export type EbookResult = {
  chapters: EbookChapter[];
  scriptureReferences: string[];
};

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function assertEnv() {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableNetworkError(err: any) {
  const code = err?.cause?.code || err?.code;
  return (
    code === "UND_ERR_SOCKET" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "EAI_AGAIN" ||
    code === "ENOTFOUND"
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 45000
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function getRetryAfterMs(res: Response, attempt: number) {
  const retryAfter = res.headers.get("retry-after");
  if (retryAfter) {
    const ms = Number(retryAfter) * 1000;
    if (!Number.isNaN(ms) && ms > 0) {
      return Math.min(ms, 60_000);
    }
  }

  const base = 5000 * attempt;
  const jitter = Math.floor(Math.random() * 1000);
  return Math.min(base + jitter, 60_000);
}

function shouldRetryStatus(status: number) {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

function extractJson(text: string): string {
  const fenced = text.match(/```json\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) return fenced[1].trim();

  const s = text.trim();

  const objStart = s.indexOf("{");
  const arrStart = s.indexOf("[");

  const start =
    objStart === -1
      ? arrStart
      : arrStart === -1
      ? objStart
      : Math.min(objStart, arrStart);

  if (start === -1) {
    throw new Error("No JSON start found in model response");
  }

  const openChar = s[start];
  const closeChar = openChar === "{" ? "}" : "]";

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < s.length; i++) {
    const ch = s[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    } else if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === openChar) depth++;
    if (ch === closeChar) depth--;

    if (depth === 0) {
      return s.slice(start, i + 1).trim();
    }
  }

  throw new Error("Unbalanced JSON in model response");
}

function looksTruncatedJson(text: string) {
  const s = (text || "").trim();
  if (!s) return true;

  if (
    (s.startsWith("{") && !s.endsWith("}")) ||
    (s.startsWith("[") && !s.endsWith("]"))
  ) {
    return true;
  }

  if (s.includes(`"content":`) && !s.endsWith("}") && !s.endsWith("]")) {
    return true;
  }

  return false;
}

function repairJson(text: string): string {
  let s = (text || "").trim();

  s = s.replace(/```json/gi, "").replace(/```/g, "").trim();

  const objStart = s.indexOf("{");
  const arrStart = s.indexOf("[");

  let start = -1;
  if (objStart === -1) start = arrStart;
  else if (arrStart === -1) start = objStart;
  else start = Math.min(objStart, arrStart);

  if (start > 0) {
    s = s.slice(start).trim();
  }

  const quoteCount = (s.match(/"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    s += '"';
  }

  if (s.startsWith("{") && !s.endsWith("}")) {
    s += "}";
  }

  if (s.startsWith("[") && !s.endsWith("]")) {
    s += "]";
  }

  return s;
}

function safeJsonParse<T = any>(text: string): T {
  try {
    const extracted = extractJson(text);
    return JSON.parse(extracted) as T;
  } catch {
    const repaired = repairJson(text);
    return JSON.parse(repaired) as T;
  }
}

function mergeSystemIntoUser(messages: ChatMessage[]): ChatMessage[] {
  const systemText = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content.trim())
    .filter(Boolean)
    .join("\n\n");

  const rest = messages.filter((m) => m.role !== "system");

  if (!systemText) return messages;

  const firstUserIdx = rest.findIndex((m) => m.role === "user");
  if (firstUserIdx === -1) {
    return [{ role: "user", content: systemText }, ...rest];
  }

  const firstUser = rest[firstUserIdx];
  const merged: ChatMessage = {
    role: "user",
    content: `${systemText}\n\n${firstUser.content}`,
  };

  return [...rest.slice(0, firstUserIdx), merged, ...rest.slice(firstUserIdx + 1)];
}

function isSystemInstructionNotEnabledError(raw: string, data: any) {
  const msg = data?.error?.message || data?.message || raw || "";
  return (
    typeof msg === "string" &&
    msg.toLowerCase().includes("developer instruction is not enabled")
  );
}

async function callOpenRouter(
  messages: ChatMessage[],
  opts?: {
    model?: string;
    max_tokens?: number;
    temperature?: number;
  }
): Promise<string> {
  assertEnv();

  const temperature = opts?.temperature ?? 0.7;
  const max_tokens = opts?.max_tokens ?? 900;

  const MODEL_CHAIN = [
    "meta-llama/llama-3.3-70b-instruct:free",
    "qwen/qwen3-next-80b-a3b-instruct:free",
    "openrouter/free",
  ] as const;

  const modelsToTry = [
    ...(opts?.model ? [opts.model] : []),
    ...MODEL_CHAIN,
  ].filter((m, i, arr) => arr.indexOf(m) === i);

  const headers = {
    Authorization: `Bearer ${OPENROUTER_API_KEY}`,
    "Content-Type": "application/json",
    Accept: "application/json",
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    "X-Title": "Sermon to eBook",
  };

  const maxAttemptsPerModel = 2;
  let lastErr: any = null;

  for (const model of modelsToTry) {
    const packagingVariants: ChatMessage[][] =
      model === "openrouter/free" ? [messages, mergeSystemIntoUser(messages)] : [messages];

    for (const packagedMessages of packagingVariants) {
      for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt++) {
        try {
          await sleep(1000);

          const res = await fetchWithTimeout(
            OPENROUTER_URL,
            {
              method: "POST",
              headers,
              body: JSON.stringify({
                model,
                messages: packagedMessages,
                temperature,
                max_tokens,
              }),
            },
            45000
          );

          const raw = await res.text();
          let data: any = {};

          try {
            data = raw ? JSON.parse(raw) : {};
          } catch {
            data = {};
          }

          if (!res.ok) {
            if (
              res.status === 400 &&
              model === "openrouter/free" &&
              isSystemInstructionNotEnabledError(raw, data)
            ) {
              lastErr = new Error(
                "Provider rejected system instructions. Retrying with merged system prompt."
              );
              break;
            }

            if (res.status === 429) {
              const waitTime = getRetryAfterMs(res, attempt);

              if (waitTime > 60_000 || attempt >= maxAttemptsPerModel) {
                throw new Error(
                  "Rate limit exceeded. Please wait about a minute and try again."
                );
              }

              console.log(
                `OpenRouter rate limited. Waiting ${waitTime}ms before retry...`
              );
              await sleep(waitTime);
              continue;
            }

            if (shouldRetryStatus(res.status) && attempt < maxAttemptsPerModel) {
              await sleep(getRetryAfterMs(res, attempt));
              continue;
            }

            const msg =
              data?.error?.message ||
              data?.message ||
              raw?.slice(0, 300) ||
              `OpenRouter error (${res.status})`;

            const meta = data?.error?.metadata
              ? ` | meta: ${JSON.stringify(data.error.metadata).slice(0, 500)}`
              : "";

            lastErr = new Error(`${msg} (HTTP ${res.status})${meta}`);
            break;
          }

          const content = data?.choices?.[0]?.message?.content;

          if (!content) {
            if (attempt < maxAttemptsPerModel) {
              await sleep(1000 * attempt);
              continue;
            }
            throw new Error("OpenRouter returned empty content");
          }

          return content;
        } catch (err: any) {
          lastErr = err;

          if (
            attempt < maxAttemptsPerModel &&
            (err?.name === "AbortError" || isRetryableNetworkError(err))
          ) {
            await sleep(1500 * attempt);
            continue;
          }

          break;
        }
      }
    }
  }

  throw lastErr || new Error("OpenRouter failed after retries + fallbacks");
}

function chunkText(text: string, maxChars = 3000): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (clean.length <= maxChars) return [clean];

  const paras = clean.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = "";

  for (const p of paras) {
    const candidate = current ? `${current}\n\n${p}` : p;

    if (candidate.length > maxChars) {
      if (current) chunks.push(current);

      if (p.length > maxChars) {
        for (let i = 0; i < p.length; i += maxChars) {
          chunks.push(p.slice(i, i + maxChars));
        }
        current = "";
      } else {
        current = p;
      }
    } else {
      current = candidate;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function extractScriptureReferences(text: string): string[] {
  const pattern = /\b(\d?\s?[A-Z][a-z]+)\s+(\d+):(\d+)(?:-(\d+))?\b/g;
  const refs = new Set<string>();

  for (const m of text.matchAll(pattern)) {
    refs.add(m[0]);
  }

  return [...refs];
}

export async function generateConcepts(transcription: string): Promise<Concept[]> {
  const excerpt =
    transcription.length > 9000
      ? `${transcription.slice(0, 9000)}\n\n[...transcript continues]`
      : transcription;

  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a Christian content editor. Generate sermon-based ebook concepts. Return ONLY valid JSON.",
    },
    {
      role: "user",
      content: `
From the sermon text below, generate EXACTLY 3 ebook concepts.
Each concept must include:
- title
- description
- targetAudience

Return JSON ONLY in this format:
[
  { "title": "", "description": "", "targetAudience": "" }
]

SERMON TEXT:
${excerpt}
      `.trim(),
    },
  ];

  const out = await callOpenRouter(messages, {
    max_tokens: 650,
    temperature: 0.6,
  });

  const parsed = safeJsonParse<any[]>(out);

  if (!Array.isArray(parsed) || parsed.length !== 3) {
    throw new Error("Model did not return exactly 3 concepts.");
  }

  return parsed.map((c: any) => ({
    title: String(c.title ?? "").trim(),
    description: String(c.description ?? "").trim(),
    targetAudience: String(c.targetAudience ?? "").trim(),
  }));
}

async function generateOutline(
  transcription: string,
  concept: Concept
): Promise<string[]> {
  const excerpt =
    transcription.length > 9000
      ? `${transcription.slice(0, 9000)}\n\n[...transcript continues]`
      : transcription;

  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You create clear chapter outlines for Christian ebooks from sermon transcripts. Return ONLY valid JSON.",
    },
    {
      role: "user",
      content: `
Create a chapter outline for an ebook based on this sermon, using the concept:

Title: ${concept.title}
Angle: ${concept.description}
Audience: ${concept.targetAudience}

Rules:
- 5 chapters only
- Each title should be short and clear
- Return JSON ONLY like:
{ "chapters": ["Chapter 1: ...", "Chapter 2: ...", "Chapter 5: ..."] }

SERMON TEXT:
${excerpt}
      `.trim(),
    },
  ];

  const out = await callOpenRouter(messages, {
    max_tokens: 600,
    temperature: 0.5,
  });

  const obj = safeJsonParse<{ chapters?: string[] }>(out);
  const chapters = obj?.chapters;

  if (!Array.isArray(chapters) || chapters.length < 3) {
    throw new Error("Failed to generate chapter outline.");
  }

  return chapters.slice(0, 5).map((x: any) => String(x).trim()).filter(Boolean);
}

async function writeOneChapter(args: {
  chapterTitle: string;
  chapterNumber: number;
  totalChapters: number;
  concept: Concept;
  chunk: string;
}): Promise<EbookChapter> {
  const { chapterTitle, chapterNumber, totalChapters, concept, chunk } = args;

  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a Christian theologian and professional ebook writer. Return ONLY valid JSON, no extra text.",
    },
    {
      role: "user",
      content: `
Write chapter ${chapterNumber} of ${totalChapters} for an ebook.

Concept Title: ${concept.title}
Concept Angle: ${concept.description}
Target Audience: ${concept.targetAudience}

Chapter title: "${chapterTitle}"

Use ONLY the sermon content below.
Do not invent new scripture references.
Keep the writing clear, pastoral, and practical.

Output JSON ONLY in this format:
{
  "title": "${chapterTitle}",
  "content": "3-5 paragraphs",
  "keyPoints": ["3-5 bullet points"],
  "discussionQuestions": ["3-4 questions"]
}

SERMON CHUNK:
${chunk}
      `.trim(),
    },
  ];

  let lastOutput = "";

  const tries = [{ temperature: 0.3, max_tokens: 800 }];

  for (let i = 0; i < tries.length; i++) {
    const out = await callOpenRouter(messages, {
      max_tokens: tries[i].max_tokens,
      temperature: tries[i].temperature,
    });

    lastOutput = out;

    try {
      const chapter = safeJsonParse<any>(out);

      return {
        title: String(chapter.title ?? chapterTitle).trim(),
        content: String(chapter.content ?? "").trim(),
        keyPoints: Array.isArray(chapter.keyPoints)
          ? chapter.keyPoints.map((x: any) => String(x).trim()).filter(Boolean)
          : [],
        discussionQuestions: Array.isArray(chapter.discussionQuestions)
          ? chapter.discussionQuestions.map((x: any) => String(x).trim()).filter(Boolean)
          : [],
      };
    } catch {
      if (i < tries.length - 1 && looksTruncatedJson(out)) {
        continue;
      }
    }
  }

  return {
    title: chapterTitle,
    content: lastOutput.trim() || "Chapter generation failed for this section.",
    keyPoints: [],
    discussionQuestions: [],
  };
}

export async function generateEbook(
  transcription: string,
  concept: Concept
): Promise<EbookResult> {
  await sleep(2000);

  const chapterTitles = await generateOutline(transcription, concept);
  const chunks = chunkText(transcription, 3000);

  const chapters: EbookChapter[] = [];
  const total = chapterTitles.length;

  for (let i = 0; i < total; i++) {
    const chunkIndex = Math.min(i, chunks.length - 1);
    const chunk = chunks[chunkIndex];

    const chapter = await writeOneChapter({
      chapterTitle: chapterTitles[i],
      chapterNumber: i + 1,
      totalChapters: total,
      concept,
      chunk,
    });

    chapters.push(chapter);

    if (i < total - 1) {
      await sleep(8000);
    }
  }

  return {
    chapters,
    scriptureReferences: extractScriptureReferences(transcription),
  };
}

export async function cleanTranscription(rawText: string): Promise<string> {
  const parts = chunkText(rawText, 3000);
  const cleaned: string[] = [];

  for (let i = 0; i < parts.length; i++) {
    const messages: ChatMessage[] = [
      {
        role: "system",
        content:
          "Clean sermon transcriptions for readability without changing meaning. Return plain text only.",
      },
      {
        role: "user",
        content: `
Clean this sermon transcription chunk:
- Fix punctuation
- Improve paragraph structure
- Remove obvious filler words like um, uh
- Do not change meaning

TEXT:
${parts[i]}
        `.trim(),
      },
    ];

    const out = await callOpenRouter(messages, {
      max_tokens: 800,
      temperature: 0.3,
    });

    cleaned.push(out.trim());

    if (i < parts.length - 1) {
      await sleep(2000);
    }
  }

  return cleaned.join("\n\n");
}