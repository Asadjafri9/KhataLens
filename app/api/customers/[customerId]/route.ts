import { getWorkspace, apiError } from "@/lib/api-auth";

type RouteContext = { params: Promise<{ customerId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const { customerId } = await params;
  const body = await request.json();
  const updates: Record<string, string | number> = {};
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.phone !== undefined) updates.phone = String(body.phone).trim();
  if (body.balance !== undefined) updates.balance = Number(body.balance);
  if (!Object.keys(updates).length || Object.values(updates).some((value) => typeof value === "number" && !Number.isFinite(value))) {
    return Response.json({ detail: "Provide valid customer fields to update" }, { status: 400 });
  }
  const { data, error } = await ctx.supabase.from("customers").update(updates).eq("id", customerId).select("*").maybeSingle();
  if (error) return apiError(error);
  return data ? Response.json(data) : Response.json({ detail: "Customer not found" }, { status: 404 });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const { customerId } = await params;
  const { data: existing, error: findError } = await ctx.supabase.from("customers").select("id").eq("id", customerId).maybeSingle();
  if (findError) return apiError(findError);
  if (!existing) return Response.json({ detail: "Customer not found" }, { status: 404 });
  const { error } = await ctx.supabase.from("customers").delete().eq("id", customerId);
  return error ? apiError(error) : Response.json({ status: "success", message: "Customer deleted" });
}
