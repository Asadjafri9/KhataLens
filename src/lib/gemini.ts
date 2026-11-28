// Calls the Gemini API directly. Uses the cheapest working Flash-Lite model and falls back to the next one on failure.
const DEFAULT_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
export type Content = { role: "user" | "model"; parts: Part[] };

export async function generateWithGemini(
  apiKey: string,
  opts: { system?: string; contents: Content[]; json?: boolean; maxOutputTokens: number },
) {
  const models = [...new Set([process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter((m): m is string => Boolean(m)))];
  let lastError = "no model available";
  for (const model of models) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
        contents: opts.contents,
        generationConfig: { maxOutputTokens: opts.maxOutputTokens, ...(opts.json ? { responseMimeType: "application/json" } : {}) },
      }),
    });
    if (response.ok) {
      const result = await response.json();
      const text = (result.candidates?.[0]?.content?.parts ?? []).map((part: { text?: string }) => part.text ?? "").join("").trim();
      if (text) return { ok: true as const, text, model };
      lastError = `${model} returned an empty reply`;
      continue;
    }
    const err = await response.json().catch(() => null);
    lastError = err?.error?.message || `status ${response.status}`;
    console.error("Gemini error", model, response.status, lastError);
  }
  return { ok: false as const, error: lastError };
}
