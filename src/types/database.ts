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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          entity_id: string | null
          entity_type: string
          id: number
          organization_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type: string
          id?: never
          organization_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type?: string
          id?: never
          organization_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      medicines: {
        Row: {
          brand_name: string | null
          created_at: string
          dosage_form: string | null
          generic_name: string
          id: string
          manufacturer: string | null
          pack_description: string | null
          registration_status: string
          searchable: unknown
          source_name: string | null
          source_record_id: string | null
          source_updated_at: string | null
          strength: string | null
        }
        Insert: {
          brand_name?: string | null
          created_at?: string
          dosage_form?: string | null
          generic_name: string
          id?: string
          manufacturer?: string | null
          pack_description?: string | null
          registration_status?: string
          searchable?: unknown
          source_name?: string | null
          source_record_id?: string | null
          source_updated_at?: string | null
          strength?: string | null
        }
        Update: {
          brand_name?: string | null
          created_at?: string
          dosage_form?: string | null
          generic_name?: string
          id?: string
          manufacturer?: string | null
          pack_description?: string | null
          registration_status?: string
          searchable?: unknown
          source_name?: string | null
          source_record_id?: string | null
          source_updated_at?: string | null
          strength?: string | null
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          active: boolean
          created_at: string
          id: string
          organization_id: string
          role: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          organization_id: string
          role: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          organization_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          business_email: string | null
          business_phone: string | null
          created_at: string
          created_by: string
          district: string | null
          id: string
          legal_name: string | null
          name: string
          organization_type: string
          registration_number: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
        }
        Insert: {
          address?: string | null
          business_email?: string | null
          business_phone?: string | null
          created_at?: string
          created_by: string
          district?: string | null
          id?: string
          legal_name?: string | null
          name: string
          organization_type: string
          registration_number?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          address?: string | null
          business_email?: string | null
          business_phone?: string | null
          created_at?: string
          created_by?: string
          district?: string | null
          id?: string
          legal_name?: string | null
          name?: string
          organization_type?: string
          registration_number?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          amount: number
          created_at: string
          currency: string
          event_type: string
          id: string
          metadata: Json
          order_id: string
          recorded_by: string
          reference: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          event_type: string
          id?: string
          metadata?: Json
          order_id: string
          recorded_by: string
          reference: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          event_type?: string
          id?: string
          metadata?: Json
          order_id?: string
          recorded_by?: string
          reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "procurement_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          granted_at: string
          granted_by: string | null
          user_id: string
        }
        Insert: {
          granted_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      procurement_order_items: {
        Row: {
          brand_name_snapshot: string | null
          id: string
          line_total: number | null
          medicine_id: string
          medicine_name_snapshot: string
          offer_id: string | null
          order_id: string
          pack_snapshot: string | null
          quantity: number
          strength_snapshot: string | null
          unit_price_snapshot: number
        }
        Insert: {
          brand_name_snapshot?: string | null
          id?: string
          line_total?: number | null
          medicine_id: string
          medicine_name_snapshot: string
          offer_id?: string | null
          order_id: string
          pack_snapshot?: string | null
          quantity: number
          strength_snapshot?: string | null
          unit_price_snapshot: number
        }
        Update: {
          brand_name_snapshot?: string | null
          id?: string
          line_total?: number | null
          medicine_id?: string
          medicine_name_snapshot?: string
          offer_id?: string | null
          order_id?: string
          pack_snapshot?: string | null
          quantity?: number
          strength_snapshot?: string | null
          unit_price_snapshot?: number
        }
        Relationships: [
          {
            foreignKeyName: "procurement_order_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procurement_order_items_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "supplier_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procurement_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "procurement_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      procurement_orders: {
        Row: {
          buyer_note: string | null
          buyer_organization_id: string
          created_at: string
          created_by: string
          currency: string
          delivery_fee: number
          id: string
          order_number: number
          payment_status: string
          seller_note: string | null
          seller_organization_id: string
          status: string
          subtotal: number
          total: number
          updated_at: string
        }
        Insert: {
          buyer_note?: string | null
          buyer_organization_id: string
          created_at?: string
          created_by: string
          currency?: string
          delivery_fee?: number
          id?: string
          order_number?: never
          payment_status?: string
          seller_note?: string | null
          seller_organization_id: string
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          buyer_note?: string | null
          buyer_organization_id?: string
          created_at?: string
          created_by?: string
          currency?: string
          delivery_fee?: number
          id?: string
          order_number?: never
          payment_status?: string
          seller_note?: string | null
          seller_organization_id?: string
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "procurement_orders_buyer_organization_id_fkey"
            columns: ["buyer_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "procurement_orders_seller_organization_id_fkey"
            columns: ["seller_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      product_announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string
          ends_at: string | null
          id: string
          image_storage_path: string | null
          medicine_id: string | null
          starts_at: string
          status: string
          title: string
          wholesaler_organization_id: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by: string
          ends_at?: string | null
          id?: string
          image_storage_path?: string | null
          medicine_id?: string | null
          starts_at?: string
          status?: string
          title: string
          wholesaler_organization_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          ends_at?: string | null
          id?: string
          image_storage_path?: string | null
          medicine_id?: string | null
          starts_at?: string
          status?: string
          title?: string
          wholesaler_organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_announcements_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_announcements_wholesaler_organization_id_fkey"
            columns: ["wholesaler_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      supplier_offers: {
        Row: {
          availability_status: string
          available_quantity: number
          created_at: string
          currency: string
          expires_on: string | null
          id: string
          medicine_id: string
          minimum_order_quantity: number
          supplier_sku: string | null
          unit_price: number
          updated_at: string
          updated_by: string
          wholesaler_organization_id: string
        }
        Insert: {
          availability_status?: string
          available_quantity?: number
          created_at?: string
          currency?: string
          expires_on?: string | null
          id?: string
          medicine_id: string
          minimum_order_quantity?: number
          supplier_sku?: string | null
          unit_price: number
          updated_at?: string
          updated_by: string
          wholesaler_organization_id: string
        }
        Update: {
          availability_status?: string
          available_quantity?: number
          created_at?: string
          currency?: string
          expires_on?: string | null
          id?: string
          medicine_id?: string
          minimum_order_quantity?: number
          supplier_sku?: string | null
          unit_price?: number
          updated_at?: string
          updated_by?: string
          wholesaler_organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_offers_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_offers_wholesaler_organization_id_fkey"
            columns: ["wholesaler_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_submissions: {
        Row: {
          document_storage_paths: string[]
          id: string
          organization_id: string
          premises_license_number: string | null
          responsible_pharmacist_license: string | null
          responsible_pharmacist_name: string | null
          review_status: string
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_notes: string | null
          specimen_stamp_storage_path: string | null
          submitted_at: string
          submitted_by: string
        }
        Insert: {
          document_storage_paths?: string[]
          id?: string
          organization_id: string
          premises_license_number?: string | null
          responsible_pharmacist_license?: string | null
          responsible_pharmacist_name?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          specimen_stamp_storage_path?: string | null
          submitted_at?: string
          submitted_by: string
        }
        Update: {
          document_storage_paths?: string[]
          id?: string
          organization_id?: string
          premises_license_number?: string | null
          responsible_pharmacist_license?: string | null
          responsible_pharmacist_name?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          specimen_stamp_storage_path?: string | null
          submitted_at?: string
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_submissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_org_member_by_email: {
        Args: { p_email: string; p_organization_id: string; p_role: string }
        Returns: string
      }
      create_organization: {
        Args: {
          p_address: string
          p_business_email: string
          p_business_phone: string
          p_district: string
          p_legal_name: string
          p_name: string
          p_registration_number: string
          p_type: string
        }
        Returns: string
      }
      create_procurement_order: {
        Args: {
          p_buyer_note?: string
          p_buyer_organization_id: string
          p_items: Json
          p_seller_organization_id: string
        }
        Returns: string
      }
      has_org_role: {
        Args: { allowed_roles: string[]; target_org: string }
        Returns: boolean
      }
      import_medicine_reference: { Args: { p_rows: Json }; Returns: number }
      is_org_member: { Args: { target_org: string }; Returns: boolean }
      is_platform_admin: { Args: never; Returns: boolean }
      is_verified_pharmacy: { Args: { target_org: string }; Returns: boolean }
      record_demo_payment: {
        Args: { p_order_id: string; p_reference: string; p_success?: boolean }
        Returns: undefined
      }
      review_verification_submission: {
        Args: { p_decision: string; p_notes?: string; p_submission_id: string }
        Returns: undefined
      }
      update_procurement_order_status: {
        Args: { p_note?: string; p_order_id: string; p_status: string }
        Returns: undefined
      }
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
    Enums: {},
  },
} as const
