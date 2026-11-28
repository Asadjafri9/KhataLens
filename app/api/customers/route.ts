import { getWorkspace, apiError } from "@/lib/api-auth";

export async function GET() {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const { data, error } = await ctx.supabase.from("customers").select("*").order("balance", { ascending: false });
  return error ? apiError(error) : Response.json(data);
}
