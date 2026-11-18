// Creates (or refreshes) the three public demo accounts so testers can sign in instantly.
// Public by design: it only ever touches these fixed demo accounts and synthetic demo data.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo-accounts";

const DEMO_OFFICER_ID = "0f000000-0000-4000-8000-000000000001"; // Arun Kumar, Roads and Highways
const DEMO_CITIZEN_REPORTS = [
  "a0000000-0000-4000-8000-000000000001",
  "a0000000-0000-4000-8000-000000000005",
  "a0000000-0000-4000-8000-000000000011",
  "a0000000-0000-4000-8000-000000000013",
  "a0000000-0000-4000-8000-000000000022",
  "a0000000-0000-4000-8000-000000000027",
];

export const ensureDemoAccount = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ role: z.enum(["citizen", "admin", "officer"]) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const acct = DEMO_ACCOUNTS[data.role];

    let userId: string | null = null;
    const { data: prof } = await admin.from("profiles").select("id").eq("email", acct.email).maybeSingle();
    if (prof) {
      userId = prof.id;
      await admin.auth.admin.updateUserById(userId, { password: DEMO_PASSWORD, email_confirm: true });
    } else {
      const { data: created, error } = await admin.auth.admin.createUser({
        email: acct.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: acct.name },
      });
      if (error || !created.user) throw new Error(error?.message ?? "Could not create demo account");
      userId = created.user.id;
    }

    await admin.from("profiles").upsert({ id: userId, full_name: acct.name, email: acct.email, ward: "Chennai Zone 10" });
    await admin.from("user_roles").upsert({ user_id: userId, role: "citizen" }, { onConflict: "user_id,role" });

    if (data.role === "admin") {
      await admin.from("user_roles").upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });
    }
    if (data.role === "officer") {
      await admin.from("user_roles").upsert({ user_id: userId, role: "officer" }, { onConflict: "user_id,role" });
      await admin.from("officers").update({ user_id: userId }).eq("id", DEMO_OFFICER_ID);
    }
    if (data.role === "citizen") {
      await admin.from("reports").update({ reporter_id: userId }).in("id", DEMO_CITIZEN_REPORTS).is("reporter_id", null);
      const { count } = await admin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId);
      if (!count) {
        const { data: mine } = await admin.from("reports").select("id, reference_code, title, status").in("id", DEMO_CITIZEN_REPORTS);
        const rows = (mine ?? []).slice(0, 4).map((r, i) => ({
          user_id: userId!,
          report_id: r.id,
          type: r.status,
          title: `${r.reference_code} status: ${r.status.replace(/_/g, " ")}`,
          body: `Demo notification for "${r.title}".`,
          read: i > 1,
        }));
        if (rows.length) await admin.from("notifications").insert(rows);
      }
    }
    return { email: acct.email };
  });
