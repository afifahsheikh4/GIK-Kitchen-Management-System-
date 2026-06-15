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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_settings: {
        Row: {
          cleaning_charge: number
          gas_rate: number
          id: number
          one_time_cost_remaining: number
          recovery_target_years: number
          total_recovered: number
        }
        Insert: {
          cleaning_charge?: number
          gas_rate?: number
          id?: number
          one_time_cost_remaining?: number
          recovery_target_years?: number
          total_recovered?: number
        }
        Update: {
          cleaning_charge?: number
          gas_rate?: number
          id?: number
          one_time_cost_remaining?: number
          recovery_target_years?: number
          total_recovered?: number
        }
        Relationships: []
      }
      bills: {
        Row: {
          cleaning_charge: number
          created_at: string
          gas_charge: number
          id: string
          is_paid: boolean
          month: string
          reg_no: string
          total_amount: number
          total_minutes: number
        }
        Insert: {
          cleaning_charge?: number
          created_at?: string
          gas_charge?: number
          id?: string
          is_paid?: boolean
          month: string
          reg_no: string
          total_amount?: number
          total_minutes?: number
        }
        Update: {
          cleaning_charge?: number
          created_at?: string
          gas_charge?: number
          id?: string
          is_paid?: boolean
          month?: string
          reg_no?: string
          total_amount?: number
          total_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "bills_reg_no_fkey"
            columns: ["reg_no"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["reg_no"]
          },
        ]
      }
      bookings: {
        Row: {
          actual_minutes: number | null
          check_in_time: string | null
          check_out_time: string | null
          created_at: string
          id: string
          is_cleaned: boolean
          no_show: boolean
          photo_url: string | null
          reg_no: string
          slot_duration: number
          slot_end_time: string
          slot_start_time: string
        }
        Insert: {
          actual_minutes?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          id?: string
          is_cleaned?: boolean
          no_show?: boolean
          photo_url?: string | null
          reg_no: string
          slot_duration: number
          slot_end_time: string
          slot_start_time: string
        }
        Update: {
          actual_minutes?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          id?: string
          is_cleaned?: boolean
          no_show?: boolean
          photo_url?: string | null
          reg_no?: string
          slot_duration?: number
          slot_end_time?: string
          slot_start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_reg_no_fkey"
            columns: ["reg_no"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["reg_no"]
          },
        ]
      }
      students: {
        Row: {
          ban_until_date: string | null
          created_at: string
          deposit_amount: number
          email: string | null
          floor: string
          name: string
          penalty_strikes: number
          reg_no: string
        }
        Insert: {
          ban_until_date?: string | null
          created_at?: string
          deposit_amount?: number
          email?: string | null
          floor: string
          name: string
          penalty_strikes?: number
          reg_no: string
        }
        Update: {
          ban_until_date?: string | null
          created_at?: string
          deposit_amount?: number
          email?: string | null
          floor?: string
          name?: string
          penalty_strikes?: number
          reg_no?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  public: {
    Enums: {},
  },
} as const
