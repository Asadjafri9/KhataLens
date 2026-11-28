import { getWorkspace, apiError } from "@/lib/api-auth";

export async function GET(_request: Request, { params }: { params: Promise<{ customerId: string }> }) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const { customerId } = await params;
  const { data, error } = await ctx.supabase.from("transactions").select("*").eq("customer_id", customerId).order("date", { ascending: false });
  return error ? apiError(error) : Response.json(data);
}
