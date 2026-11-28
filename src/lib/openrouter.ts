// Calls OpenRouter, trying each model in turn until one succeeds (free models are often rate-limited).
const FREE_VISION_MODELS = [
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "particle-ai/particle-1:free",
];

export async function callOpenRouter(apiKey: string, title: string, payload: Record<string, unknown>, maxTokens: number) {
  const preferred = process.env.OPENROUTER_MODEL;
  const models = [...(preferred && preferred !== "openrouter/free" ? [preferred] : []), ...FREE_VISION_MODELS];
  let lastError = "no model available";
  for (const model of [...new Set(models)]) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://khatalens.vercel.app", "X-Title": title },
      body: JSON.stringify({ ...payload, model, max_tokens: maxTokens }),
    });
    if (response.ok) {
      const result = await response.json();
      if (result.choices?.[0]?.message?.content) return { ok: true as const, result, model };
      lastError = `${model} returned an empty reply`;
      continue;
    }
    const err = await response.json().catch(() => null);
    lastError = err?.error?.message || `status ${response.status}`;
    console.error("OpenRouter error", model, response.status, lastError);
  }
  return { ok: false as const, error: lastError };
}
