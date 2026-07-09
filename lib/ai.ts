// Claude API layer. Every AI feature in Kuza works in two modes:
//  - With ANTHROPIC_API_KEY: Claude generates copy, analyzes design images
//    and interprets edit requests.
//  - Without it: the deterministic curated engine (lib/generate.ts,
//    lib/edits.ts) takes over, so the whole product remains fully usable.

const API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-5";

export function aiAvailable(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

type ContentBlock =
  | { type: "text"; text: string }
  | {
      type: "image";
      source: { type: "base64"; media_type: string; data: string };
    };

export async function askClaude(
  system: string,
  userContent: string | ContentBlock[],
  maxTokens = 2048
): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: userContent }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.content?.find(
      (b: { type: string }) => b.type === "text"
    )?.text;
    return typeof text === "string" ? text : null;
  } catch {
    return null;
  }
}

// Extract the first JSON object from a model response.
export function extractJson<T>(text: string | null): T | null {
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
