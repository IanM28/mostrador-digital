export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      shops: {
        Row: {
          id: string
          name: string
          timezone: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          timezone?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          timezone?: string
          created_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          full_name: string
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          created_at?: string
        }
        Relationships: []
      }
      shop_members: {
        Row: {
          shop_id: string
          user_id: string
          role: Database['public']['Enums']['member_role']
          created_at: string
        }
        Insert: {
          shop_id: string
          user_id: string
          role: Database['public']['Enums']['member_role']
          created_at?: string
        }
        Update: {
          shop_id?: string
          user_id?: string
          role?: Database['public']['Enums']['member_role']
          created_at?: string
        }
        Relationships: []
      }
      entries: {
        Row: {
          id: string
          shop_id: string
          kind: Database['public']['Enums']['entry_kind']
          amount_cents: number
          payment_method: Database['public']['Enums']['payment_method']
          category: Database['public']['Enums']['expense_category'] | null
          sales_channel: Database['public']['Enums']['sales_channel'] | null
          note: string | null
          source: Database['public']['Enums']['entry_source']
          source_reason: string | null
          occurred_at: string
          business_date: string
          created_by: string
          voided_at: string | null
          voided_by: string | null
          void_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          kind: Database['public']['Enums']['entry_kind']
          amount_cents: number
          payment_method: Database['public']['Enums']['payment_method']
          category?: Database['public']['Enums']['expense_category'] | null
          sales_channel?: Database['public']['Enums']['sales_channel'] | null
          note?: string | null
          source?: Database['public']['Enums']['entry_source']
          source_reason?: string | null
          occurred_at?: string
          business_date?: string
          created_by?: string
          voided_at?: string | null
          voided_by?: string | null
          void_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          shop_id?: string
          kind?: Database['public']['Enums']['entry_kind']
          amount_cents?: number
          payment_method?: Database['public']['Enums']['payment_method']
          category?: Database['public']['Enums']['expense_category'] | null
          sales_channel?: Database['public']['Enums']['sales_channel'] | null
          note?: string | null
          source?: Database['public']['Enums']['entry_source']
          source_reason?: string | null
          occurred_at?: string
          business_date?: string
          created_by?: string
          voided_at?: string | null
          voided_by?: string | null
          void_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_closes: {
        Row: {
          id: string
          shop_id: string
          business_date: string
          opening_cash_cents: number
          counted_cash_cents: number | null
          expected_cash_cents: number | null
          difference_cents: number | null
          notes: string | null
          closed_at: string | null
          closed_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          business_date: string
          opening_cash_cents?: number
          counted_cash_cents?: number | null
          expected_cash_cents?: number | null
          difference_cents?: number | null
          notes?: string | null
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          shop_id?: string
          business_date?: string
          opening_cash_cents?: number
          counted_cash_cents?: number | null
          expected_cash_cents?: number | null
          difference_cents?: number | null
          notes?: string | null
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      business_date_art: {
        Args: { p_at: string }
        Returns: string
      }
      cash_day_lock_key: {
        Args: { p_shop: string; p_business_date: string }
        Returns: number
      }
      close_day: {
        Args: {
          p_shop: string
          p_business_date: string
          p_opening_cash_cents: number
          p_counted_cash_cents: number
        }
        Returns: Database['public']['Tables']['daily_closes']['Row']
      }
      daily_totals: {
        Args: { p_shop: string; p_from: string; p_to: string }
        Returns: {
          business_date: string
          sales_cents: number
          expenses_cents: number
        }[]
      }
      period_summary: {
        Args: { p_shop: string; p_from: string; p_to: string }
        Returns: {
          kind: Database['public']['Enums']['entry_kind']
          payment_method: Database['public']['Enums']['payment_method']
          category: Database['public']['Enums']['expense_category'] | null
          sales_channel: Database['public']['Enums']['sales_channel'] | null
          tx_count: number
          total_cents: number
        }[]
      }
      is_owner: {
        Args: { p_shop: string }
        Returns: boolean
      }
      is_member: {
        Args: { p_shop: string }
        Returns: boolean
      }
      shares_shop: {
        Args: { p_user: string }
        Returns: boolean
      }
      today_art: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      member_role: 'dueno' | 'mostrador'
      payment_method: 'efectivo' | 'mercado_pago' | 'tarjeta'
      entry_kind: 'venta' | 'egreso'
      expense_category: 'mercaderia' | 'insumos' | 'sueldos'
      sales_channel: 'local' | 'mayorista'
      entry_source: 'cash_day' | 'close_adjustment'
    }
    CompositeTypes: Record<string, never>
  }
}
