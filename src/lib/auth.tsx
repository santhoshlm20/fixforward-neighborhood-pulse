import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "citizen" | "officer" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  ward: string | null;
  preferred_language: string;
}

interface AuthState {
  user: User | null;
  ready: boolean;
  roles: Role[];
  profile: Profile | null;
  officer: { id: string; department_id: string; full_name: string } | null;
  isAdmin: boolean;
  isOfficer: boolean;
  isStaff: boolean;
  primaryRole: Role;
  refresh: () => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();

  useEffect(() => {
    // Register the listener first, then read the current session.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") qc.invalidateQueries();
    });
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [router, qc]);

  const meta = useQuery({
    queryKey: ["me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [roles, profile, officer] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user!.id),
        supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
        supabase.from("officers").select("id, department_id, full_name").eq("user_id", user!.id).maybeSingle(),
      ]);
      return {
        roles: (roles.data ?? []).map((r) => r.role as Role),
        profile: (profile.data as Profile | null) ?? null,
        officer: officer.data ?? null,
      };
    },
  });

  const roles = meta.data?.roles ?? [];
  const isAdmin = roles.includes("admin");
  const isOfficer = roles.includes("officer");
  const value: AuthState = {
    user,
    ready: ready && (!user || meta.isFetched),
    roles,
    profile: meta.data?.profile ?? null,
    officer: meta.data?.officer ?? null,
    isAdmin,
    isOfficer,
    isStaff: isAdmin || isOfficer,
    primaryRole: isAdmin ? "admin" : isOfficer ? "officer" : "citizen",
    refresh: () => meta.refetch(),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

export function homePathFor(role: Role) {
  return role === "admin" ? "/admin" : role === "officer" ? "/officer" : "/dashboard";
}
