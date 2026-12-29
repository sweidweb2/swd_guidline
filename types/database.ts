export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      auth_rate_limits: {
        Row: {
          hits: number;
          key: string;
          window_start: string;
        };
        ComputedFields: never;
        Insert: {
          hits?: number;
          key: string;
          window_start?: string;
        };
        Update: {
          hits?: number;
          key?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      client_discovery: {
        Row: {
          created_at: string;
          description: string;
          id: number;
          name: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: number;
          name: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: number;
          name?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      client_discovery_phases: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string;
          id: string;
          name: string;
          order_number: number;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          name: string;
          order_number: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          name?: string;
          order_number?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      concepts: {
        Row: {
          created_at: string;
          created_by: string | null;
          has_resources: boolean;
          id: string;
          name: string;
          order_nb: number;
          resources: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          order_nb?: number;
          resources?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          order_nb?: number;
          resources?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cv_sections: {
        Row: {
          body: string;
          created_at: string;
          cv_id: string;
          id: string;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          cv_id: string;
          id?: string;
          name: string;
          /** Optional: a BEFORE INSERT trigger appends at the end. */
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          cv_id?: string;
          id?: string;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cv_sections_cv_id_fkey";
            columns: ["cv_id"];
            isOneToOne: false;
            referencedRelation: "cvs";
            referencedColumns: ["id"];
          },
        ];
      };
      documents_resources: {
        Row: {
          category: string;
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          path: string;
          size: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          path: string;
          size: number;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          path?: string;
          size?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      cvs: {
        Row: {
          address: string | null;
          created_at: string;
          email: string | null;
          id: string;
          job_title: string | null;
          linkedin_url: string | null;
          name: string;
          phone: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          job_title?: string | null;
          linkedin_url?: string | null;
          name: string;
          phone?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          address?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          job_title?: string | null;
          linkedin_url?: string | null;
          name?: string;
          phone?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      freelance_projects: {
        Row: {
          client_name: string;
          client_number: string | null;
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          deadline: string | null;
          description: string | null;
          id: string;
          live_url: string | null;
          name: string;
          niche: string | null;
          notes: string | null;
          repo_url: string | null;
          start_date: string;
          status: Database["public"]["Enums"]["freelance_project_status"];
          type: Database["public"]["Enums"]["freelance_project_type"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          client_name: string;
          client_number?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          deadline?: string | null;
          description?: string | null;
          id?: string;
          live_url?: string | null;
          name: string;
          niche?: string | null;
          notes?: string | null;
          repo_url?: string | null;
          start_date: string;
          status?: Database["public"]["Enums"]["freelance_project_status"];
          type: Database["public"]["Enums"]["freelance_project_type"];
          updated_at?: string;
        };
        Update: {
          client_name?: string;
          client_number?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          deadline?: string | null;
          description?: string | null;
          id?: string;
          live_url?: string | null;
          name?: string;
          niche?: string | null;
          notes?: string | null;
          repo_url?: string | null;
          start_date?: string;
          status?: Database["public"]["Enums"]["freelance_project_status"];
          type?: Database["public"]["Enums"]["freelance_project_type"];
          updated_at?: string;
        };
        Relationships: [];
      };
      illustrations: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          svg: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          svg: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          svg?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inspiration_images: {
        Row: {
          category: string;
          created_at: string;
          created_by: string | null;
          id: string;
          image_path: string;
          orientation: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          image_path: string;
          orientation: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          image_path?: string;
          orientation?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inspirations: {
        Row: {
          category: string;
          created_at: string;
          created_by: string | null;
          id: string;
          path: string;
          starred: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          path: string;
          starred?: boolean;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          path?: string;
          starred?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      pricing: {
        Row: {
          body: string;
          created_at: string;
          id: number;
          name: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          id?: number;
          name: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: number;
          name?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      pricings: {
        Row: {
          cover_image: string | null;
          created_at: string;
          freelance_project_id: string | null;
          hour_price: number | null;
          id: string;
          project_name: string;
          total_amount: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cover_image?: string | null;
          created_at?: string;
          freelance_project_id?: string | null;
          hour_price?: number | null;
          id?: string;
          project_name: string;
          total_amount: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          cover_image?: string | null;
          created_at?: string;
          freelance_project_id?: string | null;
          hour_price?: number | null;
          id?: string;
          project_name?: string;
          total_amount?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pricings_freelance_project_id_fkey";
            columns: ["freelance_project_id"];
            isOneToOne: false;
            referencedRelation: "freelance_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      pricing_project_files: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          path: string;
          pricing_id: string;
          size: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          path: string;
          pricing_id: string;
          size: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          path?: string;
          pricing_id?: string;
          size?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pricing_project_files_pricing_id_fkey";
            columns: ["pricing_id"];
            isOneToOne: false;
            referencedRelation: "pricings";
            referencedColumns: ["id"];
          },
        ];
      };
      prompts: {
        Row: {
          created_at: string;
          id: string;
          is_starred: boolean;
          prompt: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_starred?: boolean;
          prompt: string;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_starred?: boolean;
          prompt?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          role: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          full_name: string;
          id: string;
          role?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          role?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      research_documents: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          path: string;
          research_id: string;
          size: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          path: string;
          research_id: string;
          size: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          path?: string;
          research_id?: string;
          size?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "research_documents_research_id_fkey";
            columns: ["research_id"];
            isOneToOne: false;
            referencedRelation: "researches";
            referencedColumns: ["id"];
          },
        ];
      };
      researches: {
        Row: {
          body: string;
          body_text: string;
          category: string;
          created_at: string;
          excerpt: string | null;
          id: string;
          image_path: string | null;
          is_ltr: boolean;
          is_starred: boolean;
          markdown: string | null;
          references_html: string | null;
          speaker: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          body_text?: string;
          category: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_ltr?: boolean;
          is_starred?: boolean;
          markdown?: string | null;
          references_html?: string | null;
          speaker?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          body_text?: string;
          category?: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_ltr?: boolean;
          is_starred?: boolean;
          markdown?: string | null;
          references_html?: string | null;
          speaker?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      startup_investors: {
        Row: {
          created_at: string;
          created_by: string | null;
          goal: string | null;
          id: string;
          name: string;
          note: string | null;
          referral_link: string | null;
          referral_platform: string | null;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          goal?: string | null;
          id?: string;
          name: string;
          note?: string | null;
          referral_link?: string | null;
          referral_platform?: string | null;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          goal?: string | null;
          id?: string;
          name?: string;
          note?: string | null;
          referral_link?: string | null;
          referral_platform?: string | null;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          github_url: string | null;
          id: string;
          image_path: string | null;
          name: string;
          sort_order: number;
          updated_at: string;
          website_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          github_url?: string | null;
          id?: string;
          image_path?: string | null;
          name: string;
          /** Optional: a BEFORE INSERT trigger appends at the end. */
          sort_order?: number;
          updated_at?: string;
          website_url?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          github_url?: string | null;
          id?: string;
          image_path?: string | null;
          name?: string;
          sort_order?: number;
          updated_at?: string;
          website_url?: string | null;
        };
        Relationships: [];
      };
      resource_concepts: {
        Row: {
          category: string;
          created_at: string;
          created_by: string | null;
          explanation: string;
          id: string;
          name: string;
          resources: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          created_by?: string | null;
          explanation: string;
          id?: string;
          name: string;
          resources?: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          created_by?: string | null;
          explanation?: string;
          id?: string;
          name?: string;
          resources?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      scope_definition: {
        Row: {
          created_at: string;
          description: string;
          id: number;
          name: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: number;
          name: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: number;
          name?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      scope_definition_docs: {
        Row: {
          body: string;
          cover_description: string;
          cover_name: string;
          created_at: string;
          created_by: string | null;
          description: string;
          id: string;
          name: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          cover_description?: string;
          cover_name: string;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          name: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          body?: string;
          cover_description?: string;
          cover_name?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          name?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      web_pricing_standards: {
        Row: {
          created_at: string;
          created_by: string | null;
          hours: number | null;
          id: string;
          max_hours: number | null;
          min_hours: number | null;
          name: string;
          note: string | null;
          parent_id: string | null;
          platform: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          hours?: number | null;
          id?: string;
          max_hours?: number | null;
          min_hours?: number | null;
          name: string;
          note?: string | null;
          parent_id?: string | null;
          platform?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          hours?: number | null;
          id?: string;
          max_hours?: number | null;
          min_hours?: number | null;
          name?: string;
          note?: string | null;
          parent_id?: string | null;
          platform?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "web_pricing_standards_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "web_pricing_standards";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      backup_fingerprint: { Args: { p_source: string }; Returns: string };
      backup_manifest: {
        Args: { p_sources: string[] };
        Returns: {
          source: string;
          row_count: number | null;
          fingerprint: string;
        }[];
      };
      existing_storage_objects: {
        Args: { p_bucket: string; p_paths: string[] };
        Returns: string[];
      };
      create_concept: {
        Args: { p_name: string; p_position: number; p_resources: string };
        Returns: string;
      };
      create_project: {
        Args: {
          p_description: string | null;
          p_github_url: string | null;
          p_image_path: string | null;
          p_name: string;
          p_position: number | null;
          p_website_url: string | null;
        };
        Returns: string;
      };
      delete_cv: { Args: { p_id: string }; Returns: boolean };
      delete_cv_section: { Args: { p_id: string }; Returns: string };
      delete_pricing: {
        Args: { p_id: string };
        Returns: { deleted_cover: string | null; deleted_paths: string[] }[];
      };
      delete_project: {
        Args: { p_id: string };
        Returns: { deleted_image_path: string }[];
      };
      delete_research: {
        Args: { p_id: string };
        Returns: { deleted_image: string | null; deleted_paths: string[] }[];
      };
      hit_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: boolean;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      move_concept: {
        Args: { p_id: string; p_position: number };
        Returns: number;
      };
      move_cv_section: {
        Args: { p_id: string; p_position: number };
        Returns: number;
      };
      move_project: {
        Args: { p_id: string; p_position: number };
        Returns: number;
      };
      reset_rate_limit: { Args: { p_key: string }; Returns: undefined };
      storage_map_buckets: {
        Args: never;
        Returns: {
          allowed_mime_types: string[] | null;
          created_at: string | null;
          file_size_limit: number | null;
          id: string;
          public: boolean;
        }[];
      };
      storage_map_objects: {
        Args: never;
        Returns: {
          bucket_id: string;
          created_at: string;
          in_use: boolean | null;
          name: string;
          size: number;
        }[];
      };
      storage_usage: {
        Args: never;
        Returns: { bucket_id: string; bytes: number; objects: number }[];
      };
      update_concept: {
        Args: {
          p_expected_updated_at: string;
          p_id: string;
          p_name: string;
          p_position: number;
          p_resources: string;
        };
        Returns: string;
      };
      update_project:
        | {
            Args: {
              p_description: string | null;
              p_github_url: string | null;
              p_id: string;
              p_image_path: string | null;
              p_name: string;
              p_position: number | null;
              p_website_url: string | null;
            };
            Returns: boolean;
          }
        | {
            Args: {
              p_description: string | null;
              p_expected_image_path: string | null;
              p_github_url: string | null;
              p_id: string;
              p_image_path: string | null;
              p_name: string;
              p_position: number | null;
              p_website_url: string | null;
            };
            Returns: boolean;
          };
    };
    Enums: {
      freelance_project_status:
        "lead" | "in_progress" | "on_hold" | "completed" | "cancelled";
      freelance_project_type:
        | "web"
        | "mobile"
        | "desktop"
        | "web_mobile"
        | "web_desktop"
        | "desktop_mobile"
        | "cross_platform"
        | "api"
        | "other";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      freelance_project_status: [
        "lead",
        "in_progress",
        "on_hold",
        "completed",
        "cancelled",
      ],
      freelance_project_type: [
        "web",
        "mobile",
        "desktop",
        "web_mobile",
        "web_desktop",
        "desktop_mobile",
        "cross_platform",
        "api",
        "other",
      ],
    },
  },
} as const;
