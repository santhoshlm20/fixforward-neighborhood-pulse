import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

/** Route guard: the database role check runs before the page renders. Data is also protected by row-level rules. */
export async function requireRole(roles: ("admin" | "officer")[]) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw redirect({ to: "/auth" });
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
  const mine = (data ?? []).map((r) => r.role);
  if (!roles.some((r) => mine.includes(r))) throw redirect({ to: "/dashboard" });
}
