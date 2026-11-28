import { getWorkspace } from "@/lib/api-auth";
import { callOpenRouter } from "@/lib/openrouter";

const prompt = `Read this handwritten khata ledger page. Return only JSON with this shape: {"date": string|null, "entries": [{"name": string, "phone": string|null, "amount": number}]}. Preserve names and phone numbers as written. Amounts are Pakistani rupees. Ignore headings, totals, and non-customer notes. Do not guess unreadable values; omit uncertain entries.`;

export async function POST(request: Request) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return Response.json({ detail: "Khata image scanning is not configured yet. Add OPENROUTER_API_KEY in Vercel." }, { status: 503 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ detail: "Choose an image to scan." }, { status: 400 });
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return Response.json({ detail: "Upload a JPG, PNG, or WebP image." }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return Response.json({ detail: "Image must be 10 MB or smaller." }, { status: 413 });

  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const ai = await callOpenRouter(apiKey, "KhataLens OCR", {
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: [
      { type: "text", text: prompt },
      { type: "image_url", image_url: { url: `data:${file.type};base64,${base64}` } },
    ] }],
  }, 2000);
  if (!ai.ok) return Response.json({ detail: `The AI provider could not read this image. (${ai.error})` }, { status: 502 });
  const result = ai.result;
  try {
    const parsed = JSON.parse((result.choices?.[0]?.message?.content || "{}").replace(/^```(?:json)?\s*|\s*```$/g, ""));
    const entries = Array.isArray(parsed.entries) ? parsed.entries.filter((entry: any) => entry.name && Number.isFinite(Number(entry.amount)) && Number(entry.amount) > 0).map((entry: any) => ({ name: String(entry.name).trim(), phone: entry.phone ? String(entry.phone).trim() : null, amount: Number(entry.amount) })) : [];
    return Response.json({ date: parsed.date || null, entries });
  } catch {
    return Response.json({ detail: "The AI response could not be read. Try a clearer image." }, { status: 502 });
  }
}
