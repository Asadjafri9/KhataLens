"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

interface AuthUser { id: string; name: string; email: string; avatar: string; }
interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const mapUser = (user: User | null): AuthUser | null => user ? ({
  id: user.id,
  name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "Shopkeeper",
  email: user.email || "",
  avatar: user.user_metadata?.avatar_url || user.user_metadata?.picture || "",
}) : null;

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(mapUser(data.user));
    }).finally(() => { if (mounted) setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setUser(mapUser(session?.user ?? null));
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  const signInWithGoogle = async () => {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/customer` },
    });
    if (error) throw error;
  };
  const signInWithPassword = async (email: string, password: string) => {
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  };
  const signUpWithPassword = async (email: string, password: string) => {
    const { error } = await createClient().auth.signUp({ email, password });
    return error ? { error: error.message } : {};
  };
  const signOut = async () => { await createClient().auth.signOut(); setUser(null); };

  return <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInWithPassword, signUpWithPassword, signOut }}>{children}</AuthContext.Provider>;
}
