// Creates (or resets) the public demo account and its sample ledger.
// Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-demo.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");

export const DEMO_EMAIL = "demo@khatalens.app";
export const DEMO_PASSWORD = "KhataLensDemo2026";

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

// [name, phone, [[type, amount, description, daysAgo], ...]]  balance = credits - payments
const ledger = [
  ["Ahmed Raza", "0300-1234567", [["credit", 4500, "Monthly ration", 150], ["payment", 2000, "Cash payment", 120], ["credit", 3200, "Rice and oil", 40]]],
  ["Fatima Bibi", "0321-7654321", [["credit", 1800, "Groceries", 100], ["payment", 1800, "Paid in full", 70]]],
  ["Usman Traders", "0333-4567890", [["credit", 12500, "Bulk sugar order", 130], ["payment", 5000, "Part payment", 90], ["credit", 6800, "Flour bags", 25]]],
  ["Zainab Khan", "0345-9876543", [["credit", 2400, "Household items", 60], ["credit", 1500, "Milk and eggs", 12]]],
  ["Bilal Hussain", "0301-1122334", [["credit", 3000, "Weekly supplies", 80], ["payment", 1000, "Cash payment", 45]]],
  ["Ayesha Siddiqui", "0312-5566778", [["credit", 950, "Tea and sugar", 8]]],
  ["Hamza Ali", "0322-9988776", [["credit", 5600, "Monthly ration", 110], ["payment", 5600, "Paid in full", 55], ["credit", 2100, "Groceries", 5]]],
  ["Maryam Store", "0334-2468135", [["credit", 8800, "Wholesale cooking oil", 170], ["payment", 3000, "Part payment", 100], ["payment", 2000, "Part payment", 30]]],
];

let userId;
const created = await admin.auth.admin.createUser({ email: DEMO_EMAIL, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: "Demo Shopkeeper" } });
if (created.error) {
  if (!/already|registered|exists/i.test(created.error.message)) throw created.error;
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const existing = data.users.find((u) => u.email === DEMO_EMAIL);
  if (!existing) throw new Error("Demo user exists but could not be found");
  userId = existing.id;
  const upd = await admin.auth.admin.updateUserById(userId, { password: DEMO_PASSWORD, email_confirm: true });
  if (upd.error) throw upd.error;
} else userId = created.data.user.id;

let { data: shop } = await admin.from("shopkeepers").select("id").eq("auth_id", userId).maybeSingle();
if (!shop) {
  const ins = await admin.from("shopkeepers").insert({ auth_id: userId, name: "Demo Shopkeeper", email: DEMO_EMAIL }).select("id").single();
  if (ins.error) throw ins.error;
  shop = ins.data;
}
await admin.from("shopkeepers").update({ shop_name: "Demo General Store" }).eq("id", shop.id);

const del = await admin.from("customers").delete().eq("shopkeeper_id", shop.id); // cascades to transactions
if (del.error) throw del.error;

for (const [name, phone, entries] of ledger) {
  const balance = entries.reduce((sum, [type, amount]) => sum + (type === "credit" ? amount : -amount), 0);
  const c = await admin.from("customers").insert({ shopkeeper_id: shop.id, name, phone, balance }).select("id").single();
  if (c.error) throw c.error;
  const rows = entries.map(([type, amount, description, ago]) => ({ customer_id: c.data.id, shopkeeper_id: shop.id, type, amount, description, date: daysAgo(ago) }));
  const t = await admin.from("transactions").insert(rows);
  if (t.error) throw t.error;
}
console.log(`Seeded ${ledger.length} customers for ${DEMO_EMAIL}`);
