import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Admin links an officer record to an existing user account (by email) and grants the officer role. */
export const linkOfficerAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ officerId: z.string().uuid(), email: z.string().trim().email().max(255) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only administrators can link officer accounts");
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const { data: prof } = await admin.from("profiles").select("id").ilike("email", data.email).maybeSingle();
    if (!prof) throw new Error("No account found with that email. Ask the officer to sign up first.");
    const { data: existing } = await admin.from("officers").select("id").eq("user_id", prof.id).maybeSingle();
    if (existing && existing.id !== data.officerId) throw new Error("That account is already linked to another officer.");
    const { error } = await admin.from("officers").update({ user_id: prof.id }).eq("id", data.officerId);
    if (error) throw new Error(error.message);
    await admin.from("user_roles").upsert({ user_id: prof.id, role: "officer" }, { onConflict: "user_id,role" });
    return { ok: true };
  });
