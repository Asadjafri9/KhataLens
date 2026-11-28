import { getWorkspace, apiError } from "@/lib/api-auth";

export async function DELETE() {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const { error } = await ctx.supabase.from("customers").delete().eq("shopkeeper_id", ctx.shopkeeper.id);
  return error ? apiError(error) : Response.json({ status: "success", message: "All customers and transactions deleted" });
}
