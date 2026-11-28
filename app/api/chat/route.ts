import { getWorkspace } from "@/lib/api-auth";
import { generateWithGemini, type Content } from "@/lib/gemini";

export async function POST(request: Request) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ detail: "AI chat is not configured yet. Add GEMINI_API_KEY in Vercel." }, { status: 503 });

  const body = await request.json();
  const userMessage = String(body.userMessage || "").trim();
  if (!userMessage) return Response.json({ detail: "Enter a question first." }, { status: 400 });
  const [customersResult, transactionResult] = await Promise.all([
    ctx.supabase.from("customers").select("name, phone, balance").order("balance", { ascending: false }).limit(15),
    ctx.supabase.from("transactions").select("type, amount").eq("type", "credit"),
  ]);
  if (customersResult.error || transactionResult.error) {
    return Response.json({ detail: customersResult.error?.message || transactionResult.error?.message }, { status: 500 });
  }
  const customers = customersResult.data;
  const openBalance = customers.reduce((sum, row) => sum + Number(row.balance || 0), 0);
  const context = `Shopkeeper: ${ctx.shopkeeper.name}\nCustomer count: ${customers.length}\nOpen balances in the top 15: Rs. ${openBalance.toFixed(2)}\n\nTop customer balances:\n${customers.map((row) => `- ${row.name} (phone ${row.phone || "not provided"}): Rs. ${Number(row.balance || 0).toFixed(2)}`).join("\n")}`;
  const history = Array.isArray(body.messages) ? body.messages.filter((item: any) => ["user", "assistant"].includes(item.role) && typeof item.content === "string").slice(-12) : [];

  const contents: Content[] = [
    ...history.map((item: { role: string; content: string }): Content => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] })),
    { role: "user", parts: [{ text: userMessage }] },
  ];
  const ai = await generateWithGemini(apiKey, {
    system: `You are KhataLens, a concise financial assistant for small shopkeepers in Pakistan. Use only this user's ledger data. Never invent a customer's balance. For payment reminders, include English and polite Roman Urdu.\n\nLedger context:\n${context}`,
    contents,
    maxOutputTokens: 1024,
  });
  if (!ai.ok) return Response.json({ detail: `The AI provider could not complete the request. (${ai.error})` }, { status: 502 });
  return Response.json({ reply: ai.text });
}
