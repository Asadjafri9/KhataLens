import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function getWorkspace() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { response: NextResponse.json({ detail: "Not authenticated" }, { status: 401 }) };

  let { data: shopkeeper, error } = await supabase.from("shopkeepers").select("id, auth_id, name, email").eq("auth_id", user.id).maybeSingle();
  if (!shopkeeper) {
    const result = await supabase.from("shopkeepers").insert({
      auth_id: user.id,
      name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "Shopkeeper",
      email: user.email || "",
      avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
    }).select("id, auth_id, name, email").single();
    shopkeeper = result.data;
    error = result.error;
  }
  if (!shopkeeper || error) return { response: NextResponse.json({ detail: error?.message || "Shopkeeper profile not found" }, { status: 500 }) };
  return { supabase, user, shopkeeper };
}

export function apiError(error: unknown, status = 500) {
  const detail = error instanceof Error ? error.message : "Unexpected server error";
  return NextResponse.json({ detail }, { status });
}
