import type { Category, Severity, Status } from "@/lib/civic/constants";

export interface MapIssue {
  id: string;
  lat: number;
  lng: number;
  title: string;
  ref?: string;
  category: Category;
  severity: Severity;
  status: Status;
  priority: number;
  area?: string | null;
  supporters?: number;
  reports?: number;
}
