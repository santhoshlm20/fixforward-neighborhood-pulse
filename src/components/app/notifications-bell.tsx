import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { notificationsQuery } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { timeAgo } from "@/lib/civic/format";
import { cn } from "@/lib/utils";

export function NotificationsBell() {
  const { user } = useAuth();
  const { t } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({ ...notificationsQuery(user?.id ?? ""), enabled: !!user });
  const unread = (q.data ?? []).filter((n) => !n.read).length;

  async function markAll() {
    if (!user) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    qc.invalidateQueries({ queryKey: ["notifications", user.id] });
  }
  async function markOne(id: string) {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["notifications", user?.id] });
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`${t("nav.notifications")}${unread ? ` (${unread} unread)` : ""}`}>
          <Bell />
          {unread > 0 && (
            <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-cyan px-1 text-[10px] font-bold leading-4 text-cyan-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,380px)] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="text-sm font-semibold">{t("nav.notifications")}</div>
          <Button variant="ghost" size="sm" onClick={markAll} disabled={!unread}>
            <CheckCheck /> Mark all read
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {(q.data ?? []).length === 0 && <div className="px-4 py-8 text-center text-sm text-muted-foreground">No notifications yet.</div>}
          {(q.data ?? []).slice(0, 8).map((n) => (
            <Link
              key={n.id}
              to={n.report_id ? "/issues/$id" : "/notifications"}
              params={{ id: n.report_id ?? "" }}
              onClick={() => !n.read && markOne(n.id)}
              className={cn("block border-b px-4 py-3 text-sm transition-colors last:border-0 hover:bg-muted", !n.read && "bg-primary/5")}
            >
              <div className="flex items-start gap-2">
                {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-cyan" aria-label="Unread" />}
                <div className="min-w-0">
                  <div className="font-medium leading-snug">{n.title}</div>
                  {n.body && <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</div>}
                  <div className="mt-1 text-[11px] text-muted-foreground">{timeAgo(n.created_at)}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
        <div className="border-t p-2">
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link to="/notifications">{t("common.viewAll")}</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
