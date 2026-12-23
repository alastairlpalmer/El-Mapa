// =============================================================================
// HAND-WRITTEN. Local Supabase could not run when this file was made (no access
// to the Docker image registries), so it was written by hand in the exact
// format that the Supabase CLI generates, from
// supabase/migrations/20261221120000_initial_schema.sql.
//
// Regenerate it as soon as local Supabase runs, and after every migration:
//   npm run db:start && npm run db:reset && npm run db:types
// Do not edit by hand after that.
// =============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      collectibles: {
        Row: {
          item_id: string
          kind: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          item_id: string
          kind: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          item_id?: string
          kind?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          created_at: string
          feedback: Json | null
          id: string
          text: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback?: Json | null
          id?: string
          text: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: Json | null
          id?: string
          text?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address_form: string | null
          created_at: string
          id: string
          player_name: string | null
          settings: Json
          updated_at: string
        }
        Insert: {
          address_form?: string | null
          created_at?: string
          id: string
          player_name?: string | null
          settings?: Json
          updated_at?: string
        }
        Update: {
          address_form?: string | null
          created_at?: string
          id?: string
          player_name?: string | null
          settings?: Json
          updated_at?: string
        }
        Relationships: []
      }
      quest_progress: {
        Row: {
          best_accuracy: number | null
          completed_at: string | null
          quest_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          best_accuracy?: number | null
          completed_at?: string | null
          quest_id: string
          status?: string
          updated_at: string
          user_id: string
        }
        Update: {
          best_accuracy?: number | null
          completed_at?: string | null
          quest_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      review_log: {
        Row: {
          correct: boolean
          id: string
          rating: number
          reviewed_at: string
          task_type: string
          user_id: string
          word_id: string
        }
        Insert: {
          correct: boolean
          id?: string
          rating: number
          reviewed_at?: string
          task_type: string
          user_id: string
          word_id: string
        }
        Update: {
          correct?: boolean
          id?: string
          rating?: number
          reviewed_at?: string
          task_type?: string
          user_id?: string
          word_id?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          accuracy: number | null
          ended_at: string | null
          id: string
          new_words: number
          reviewed_words: number
          started_at: string
          user_id: string
        }
        Insert: {
          accuracy?: number | null
          ended_at?: string | null
          id?: string
          new_words?: number
          reviewed_words?: number
          started_at?: string
          user_id: string
        }
        Update: {
          accuracy?: number | null
          ended_at?: string | null
          id?: string
          new_words?: number
          reviewed_words?: number
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      word_progress: {
        Row: {
          due_at: string
          fsrs_state: Json
          lookups: number
          stability: number
          updated_at: string
          user_id: string
          word_id: string
        }
        Insert: {
          due_at: string
          fsrs_state: Json
          lookups?: number
          stability?: number
          updated_at: string
          user_id: string
          word_id: string
        }
        Update: {
          due_at?: string
          fsrs_state?: Json
          lookups?: number
          stability?: number
          updated_at?: string
          user_id?: string
          word_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_my_account: { Args: never; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
