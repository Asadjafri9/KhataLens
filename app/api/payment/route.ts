import { getWorkspace, apiError } from "@/lib/api-auth";

export async function POST(request: Request) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const body = await request.json();
  const amount = Number(body.amount);
  if (!body.customer_id || !Number.isFinite(amount) || amount <= 0) {
    return Response.json({ detail: "Customer and a positive payment amount are required" }, { status: 400 });
  }
  const { data, error } = await ctx.supabase.rpc("record_ledger_payment", {
    p_customer_id: body.customer_id,
    p_amount: amount,
    p_note: body.note || "Payment received",
  });
  return error ? apiError(error, error.message.includes("Customer not found") ? 404 : 500) : Response.json(data);
}
