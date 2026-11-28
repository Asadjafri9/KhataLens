import { getWorkspace, apiError } from "@/lib/api-auth";

export async function GET() {
  const ctx = await getWorkspace();
  if ("response" in ctx) return ctx.response;
  const [customersResult, transactionsResult] = await Promise.all([
    ctx.supabase.from("customers").select("balance"),
    ctx.supabase.from("transactions").select("type, amount, date").eq("type", "credit").order("date", { ascending: true }),
  ]);
  if (customersResult.error) return apiError(customersResult.error);
  if (transactionsResult.error) return apiError(transactionsResult.error);
  const customers = customersResult.data;
  const credits = transactionsResult.data;
  const openBalance = customers.reduce((sum, row) => sum + Number(row.balance || 0), 0);
  const totalCredit = credits.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const pendingCount = customers.filter((row) => Number(row.balance || 0) > 0).length;
  const monthly = new Map<string, { month: string; imported: number; key: string }>();
  for (const row of credits) {
    const date = new Date(row.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const item = monthly.get(key) ?? { key, month: date.toLocaleString("en", { month: "short" }), imported: 0 };
    item.imported += Number(row.amount || 0);
    monthly.set(key, item);
  }
  const monthlyData = [...monthly.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-6).map(({ month, imported }) => ({ month, imported: Math.round(imported * 100) / 100 }));
  return Response.json({
    openBalance: Math.round(openBalance * 100) / 100,
    totalCredit: Math.round(totalCredit * 100) / 100,
    totalRecovered: Math.round(Math.max(totalCredit - openBalance, 0) * 100) / 100,
    customerCount: customers.length,
    pendingCount,
    paidCount: customers.length - pendingCount,
    monthlyData,
    statusBreakdown: [{ label: "Paid Off", value: customers.length - pendingCount }, { label: "Pending", value: pendingCount }],
  });
}
