import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState, LoadingState, Panel } from "@/components/app/page";
import { supabase } from "@/integrations/supabase/client";
import { notificationsQuery } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { fmtDate } from "@/lib/civic/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({ meta: [{ title: "Notifications — FixForward AI" }, { name: "description", content: "Updates about your reports and assigned issues." }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const qc = useQueryClient();
  const q = useQuery(notificationsQuery(user!.id));
  const refresh = () => qc.invalidateQueries({ queryKey: ["notifications", user!.id] });

  async function markAll() {
    const { error } = await supabase.from("notifications").update({ read: true }).eq("user_id", user!.id).eq("read", false);
    if (error) return toast.error(error.message);
    toast.success("All notifications marked as read");
    refresh();
  }
  async function remove(id: string) {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  }
  async function markRead(id: string) {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    refresh();
  }

  return (
    <div>
      <PageHeader title={t("nav.notifications")} subtitle="Submission, assignment, progress, evidence, verification and reopening updates." actions={<Button variant="outline" onClick={markAll}><CheckCheck /> Mark all read</Button>} />
      <Panel bodyClassName="p-0">
        {q.isLoading ? (
          <LoadingState />
        ) : (q.data ?? []).length === 0 ? (
          <div className="p-5"><EmptyState title="You're all caught up" body="Notifications appear when your reports move through the workflow." /></div>
        ) : (
          <ul className="divide-y">
            {q.data!.map((n) => (
              <li key={n.id} className={cn("flex items-start gap-3 px-5 py-4", !n.read && "bg-primary/5")}>
                <span className={cn("mt-2 size-2 shrink-0 rounded-full", n.read ? "bg-muted-foreground/30" : "bg-cyan")} aria-label={n.read ? "Read" : "Unread"} />
                <div className="min-w-0 flex-1">
                  {n.report_id ? (
                    <Link to="/issues/$id" params={{ id: n.report_id }} onClick={() => markRead(n.id)} className="font-medium hover:text-primary">{n.title}</Link>
                  ) : (
                    <div className="font-medium">{n.title}</div>
                  )}
                  {n.body && <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>}
                  <div className="mt-1 text-xs text-muted-foreground">{fmtDate(n.created_at)}</div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => remove(n.id)} aria-label="Delete notification"><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
