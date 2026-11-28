import { getWorkspace, apiError } from "@/lib/api-auth";

export async function GET() {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const { data, error } = await ctx.supabase.from("customers").select("balance");
  if (error) return apiError(error);
  return Response.json({
    totalBalance: data.reduce((total, customer) => total + Number(customer.balance || 0), 0),
    activeCustomers: data.length,
  });
}
