import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Report = Database["public"]["Tables"]["reports"]["Row"];
export type Department = Database["public"]["Tables"]["departments"]["Row"];
export type Officer = Database["public"]["Tables"]["officers"]["Row"];
export type HistoryRow = Database["public"]["Tables"]["status_history"]["Row"];
export type Evidence = Database["public"]["Tables"]["verification_evidence"]["Row"];
export type Feedback = Database["public"]["Tables"]["feedback"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type InternalNote = Database["public"]["Tables"]["internal_notes"]["Row"];
export type PublicIssue = Database["public"]["Functions"]["get_public_issue_feed"]["Returns"][number];

async function unwrap<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export const reportsQuery = () =>
  queryOptions({
    queryKey: ["reports"],
    queryFn: () => unwrap(supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(1000)),
  });

export const myReportsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["reports", "mine", userId],
    queryFn: () =>
      unwrap(supabase.from("reports").select("*").eq("reporter_id", userId).order("created_at", { ascending: false })),
  });

export const reportQuery = (id: string) =>
  queryOptions({
    queryKey: ["report", id],
    queryFn: async (): Promise<Report | null> => unwrap<Report | null>(supabase.from("reports").select("*").eq("id", id).maybeSingle()),
  });

export const duplicatesQuery = (primaryId: string) =>
  queryOptions({
    queryKey: ["report", primaryId, "duplicates"],
    queryFn: () =>
      unwrap(supabase.from("reports").select("*").eq("duplicate_of", primaryId).order("created_at", { ascending: true })),
  });

export const departmentsQuery = () =>
  queryOptions({
    queryKey: ["departments"],
    staleTime: 5 * 60_000,
    queryFn: () => unwrap(supabase.from("departments").select("*").order("name")),
  });

export const officersQuery = () =>
  queryOptions({
    queryKey: ["officers"],
    queryFn: () => unwrap(supabase.from("officers").select("*").order("full_name")),
  });

export const historyQuery = (reportId: string) =>
  queryOptions({
    queryKey: ["report", reportId, "history"],
    queryFn: () =>
      unwrap(supabase.from("status_history").select("*").eq("report_id", reportId).order("created_at", { ascending: true })),
  });

export const evidenceQuery = (reportId: string) =>
  queryOptions({
    queryKey: ["report", reportId, "evidence"],
    queryFn: () =>
      unwrap(supabase.from("verification_evidence").select("*").eq("report_id", reportId).order("created_at", { ascending: false })),
  });

export const notesQuery = (reportId: string) =>
  queryOptions({
    queryKey: ["report", reportId, "notes"],
    queryFn: () =>
      unwrap(supabase.from("internal_notes").select("*").eq("report_id", reportId).order("created_at", { ascending: false })),
  });

export const feedbackQuery = () =>
  queryOptions({
    queryKey: ["feedback"],
    queryFn: () => unwrap(supabase.from("feedback").select("*").order("created_at", { ascending: false })),
  });

export const mySupportsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["supports", userId],
    queryFn: () => unwrap(supabase.from("report_supports").select("report_id").eq("user_id", userId)),
  });

export const notificationsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["notifications", userId],
    refetchInterval: 30_000,
    queryFn: () =>
      unwrap(supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50)),
  });

export const publicFeedQuery = () =>
  queryOptions({
    queryKey: ["public-feed"],
    queryFn: () => unwrap(supabase.rpc("get_public_issue_feed")),
  });

export const publicFeedbackSummaryQuery = () =>
  queryOptions({
    queryKey: ["public-feedback-summary"],
    queryFn: () => unwrap(supabase.rpc("get_public_feedback_summary")),
  });
