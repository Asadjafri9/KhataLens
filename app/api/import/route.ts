import { getWorkspace, apiError } from "@/lib/api-auth";

export async function POST(request: Request) {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const body = await request.json();
  const entries = Array.isArray(body.entries) ? body.entries : [];
  if (!entries.length || entries.some((entry: any) => !String(entry.name || "").trim() || !Number.isFinite(Number(entry.amount)) || Number(entry.amount) <= 0)) {
    return Response.json({ detail: "Add at least one entry with a name and positive amount" }, { status: 400 });
  }
  const { data, error } = await ctx.supabase.rpc("import_ledger_entries", {
    p_entries: entries.map((entry: any) => ({ name: String(entry.name).trim(), phone: String(entry.phone || "").trim(), amount: Number(entry.amount) })),
    p_date: body.date || new Date().toISOString(),
  });
  return error ? apiError(error) : Response.json({ status: "success", imported: Number(data) });
}
