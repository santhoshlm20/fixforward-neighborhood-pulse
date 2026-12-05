export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      assignments: {
        Row: {
          assigned_by: string | null
          created_at: string
          department_id: string
          id: string
          note: string | null
          officer_id: string | null
          report_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          department_id: string
          id?: string
          note?: string | null
          officer_id?: string | null
          report_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          department_id?: string
          id?: string
          note?: string | null
          officer_id?: string | null
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "officers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          categories: Database["public"]["Enums"]["issue_category"][]
          code: string
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          name_ta: string | null
          sla_hours: number
        }
        ComputedFields: never
        Insert: {
          categories?: Database["public"]["Enums"]["issue_category"][]
          code: string
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          name_ta?: string | null
          sla_hours?: number
        }
        Update: {
          categories?: Database["public"]["Enums"]["issue_category"][]
          code?: string
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          name_ta?: string | null
          sla_hours?: number
        }
        Relationships: []
      }
      feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          issue_fixed: boolean
          rating: number
          report_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          issue_fixed: boolean
          rating: number
          report_id: string
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          issue_fixed?: boolean
          rating?: number
          report_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_notes: {
        Row: {
          author_id: string
          author_name: string | null
          body: string
          created_at: string
          id: string
          report_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string | null
          body: string
          created_at?: string
          id?: string
          report_id: string
        }
        Update: {
          author_id?: string
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_notes_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      issue_clusters: {
        Row: {
          area_name: string | null
          category: Database["public"]["Enums"]["issue_category"]
          center_lat: number
          center_lng: number
          created_at: string
          id: string
          report_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_name?: string | null
          category: Database["public"]["Enums"]["issue_category"]
          center_lat: number
          center_lng: number
          created_at?: string
          id?: string
          report_count?: number
          updated_at?: string
        }
        Update: {
          area_name?: string | null
          category?: Database["public"]["Enums"]["issue_category"]
          center_lat?: number
          center_lng?: number
          created_at?: string
          id?: string
          report_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          read: boolean
          report_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          read?: boolean
          report_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          read?: boolean
          report_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      officers: {
        Row: {
          active: boolean
          created_at: string
          department_id: string
          designation: string
          full_name: string
          id: string
          phone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          department_id: string
          designation?: string
          full_name: string
          id?: string
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          department_id?: string
          designation?: string
          full_name?: string
          id?: string
          phone?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "officers_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          preferred_language: string
          updated_at: string
          ward: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          preferred_language?: string
          updated_at?: string
          ward?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          preferred_language?: string
          updated_at?: string
          ward?: string | null
        }
        Relationships: []
      }
      report_supports: {
        Row: {
          created_at: string
          id: string
          report_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          report_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          report_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_supports_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          ai_category: Database["public"]["Enums"]["issue_category"] | null
          ai_confidence: number | null
          ai_explanation: string | null
          ai_mode: string
          ai_model: string | null
          ai_next_actions: string[]
          ai_severity: Database["public"]["Enums"]["severity_level"]
          analyzed_at: string | null
          area_name: string | null
          category: Database["public"]["Enums"]["issue_category"]
          cluster_id: string | null
          created_at: string
          department_id: string | null
          description: string
          duplicate_of: string | null
          duplicate_reason: string | null
          effective_priority: number | null
          id: string
          image_url: string | null
          impact_estimate: string | null
          impact_level: string
          is_demo: boolean
          is_primary: boolean
          language: string
          lat: number
          lng: number
          notes: string | null
          observed_at: string
          officer_id: string | null
          priority_factors: NonNullable<Json>
          priority_override: number | null
          priority_override_reason: string | null
          priority_reason: string | null
          priority_score: number
          recommended_department_id: string | null
          reference_code: string
          reporter_id: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["report_status"]
          status_reason: string | null
          support_count: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_category?: Database["public"]["Enums"]["issue_category"] | null
          ai_confidence?: number | null
          ai_explanation?: string | null
          ai_mode?: string
          ai_model?: string | null
          ai_next_actions?: string[]
          ai_severity?: Database["public"]["Enums"]["severity_level"]
          analyzed_at?: string | null
          area_name?: string | null
          category: Database["public"]["Enums"]["issue_category"]
          cluster_id?: string | null
          created_at?: string
          department_id?: string | null
          description: string
          duplicate_of?: string | null
          duplicate_reason?: string | null
          effective_priority?: never
          id?: string
          image_url?: string | null
          impact_estimate?: string | null
          impact_level?: string
          is_demo?: boolean
          is_primary?: boolean
          language?: string
          lat: number
          lng: number
          notes?: string | null
          observed_at?: string
          officer_id?: string | null
          priority_factors?: NonNullable<Json>
          priority_override?: number | null
          priority_override_reason?: string | null
          priority_reason?: string | null
          priority_score?: number
          recommended_department_id?: string | null
          reference_code?: string
          reporter_id?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          status_reason?: string | null
          support_count?: number
          title: string
          updated_at?: string
        }
        Update: {
          ai_category?: Database["public"]["Enums"]["issue_category"] | null
          ai_confidence?: number | null
          ai_explanation?: string | null
          ai_mode?: string
          ai_model?: string | null
          ai_next_actions?: string[]
          ai_severity?: Database["public"]["Enums"]["severity_level"]
          analyzed_at?: string | null
          area_name?: string | null
          category?: Database["public"]["Enums"]["issue_category"]
          cluster_id?: string | null
          created_at?: string
          department_id?: string | null
          description?: string
          duplicate_of?: string | null
          duplicate_reason?: string | null
          effective_priority?: never
          id?: string
          image_url?: string | null
          impact_estimate?: string | null
          impact_level?: string
          is_demo?: boolean
          is_primary?: boolean
          language?: string
          lat?: number
          lng?: number
          notes?: string | null
          observed_at?: string
          officer_id?: string | null
          priority_factors?: NonNullable<Json>
          priority_override?: number | null
          priority_override_reason?: string | null
          priority_reason?: string | null
          priority_score?: number
          recommended_department_id?: string | null
          reference_code?: string
          reporter_id?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          status_reason?: string | null
          support_count?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "issue_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "officers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_recommended_department_id_fkey"
            columns: ["recommended_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      status_history: {
        Row: {
          actor_id: string | null
          actor_label: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["report_status"] | null
          id: string
          kind: string
          note: string | null
          report_id: string
          to_status: Database["public"]["Enums"]["report_status"] | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_label?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["report_status"] | null
          id?: string
          kind?: string
          note?: string | null
          report_id: string
          to_status?: Database["public"]["Enums"]["report_status"] | null
        }
        Update: {
          actor_id?: string | null
          actor_label?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["report_status"] | null
          id?: string
          kind?: string
          note?: string | null
          report_id?: string
          to_status?: Database["public"]["Enums"]["report_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "status_history_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_evidence: {
        Row: {
          created_at: string
          id: string
          image_url: string
          note: string | null
          report_id: string
          review_note: string | null
          review_status: string
          reviewed_at: string | null
          reviewer_id: string | null
          uploaded_by: string | null
          uploader_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          note?: string | null
          report_id: string
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          uploaded_by?: string | null
          uploader_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          note?: string | null
          report_id?: string
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          uploaded_by?: string | null
          uploader_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_evidence_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      citizen_reopen_report: {
        Args: { _reason: string; _report_id: string }
        Returns: undefined
      }
      get_public_feedback_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_rating: number
          department_id: string
          fixed_pct: number
          ratings: number
        }[]
      }
      get_public_issue_feed: {
        Args: Record<PropertyKey, never>
        Returns: {
          area_name: string
          category: Database["public"]["Enums"]["issue_category"]
          created_at: string
          department_id: string
          id: string
          is_primary: boolean
          lat: number
          lng: number
          priority: number
          resolved_at: string
          severity: Database["public"]["Enums"]["severity_level"]
          status: Database["public"]["Enums"]["report_status"]
          support_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      officer_department: { Args: { _user_id: string }; Returns: string }
      status_label: {
        Args: { _s: Database["public"]["Enums"]["report_status"] }
        Returns: string
      }
    }
    Enums: {
      app_role: "citizen" | "officer" | "admin"
      issue_category:
        | "pothole"
        | "damaged_road"
        | "streetlight"
        | "garbage"
        | "water_leakage"
        | "drainage"
        | "public_property"
        | "other"
      report_status:
        | "submitted"
        | "ai_analyzed"
        | "assigned"
        | "in_progress"
        | "resolution_submitted"
        | "verified"
        | "resolved"
        | "reopened"
        | "rejected"
      severity_level: "low" | "medium" | "high" | "critical"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["citizen", "officer", "admin"],
      issue_category: [
        "pothole",
        "damaged_road",
        "streetlight",
        "garbage",
        "water_leakage",
        "drainage",
        "public_property",
        "other",
      ],
      report_status: [
        "submitted",
        "ai_analyzed",
        "assigned",
        "in_progress",
        "resolution_submitted",
        "verified",
        "resolved",
        "reopened",
        "rejected",
      ],
      severity_level: ["low", "medium", "high", "critical"],
    },
  },
} as const
