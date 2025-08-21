import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      products: {
        Row: {
          id: string
          name: string
          model: string
          price: number
          stock_quantity: number
          image_url: string | null
          variants: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          model: string
          price: number
          stock_quantity: number
          image_url?: string | null
          variants?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          model?: string
          price?: number
          stock_quantity?: number
          image_url?: string | null
          variants?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      customers: {
        Row: {
          id: string
          first_name: string
          last_name: string
          phone: string
          email: string | null
          address: string | null
          tc_identity: string | null
          tc_serial: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          first_name: string
          last_name: string
          phone: string
          email?: string | null
          address?: string | null
          tc_identity?: string | null
          tc_serial?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          first_name?: string
          last_name?: string
          phone?: string
          email?: string | null
          address?: string | null
          tc_identity?: string | null
          tc_serial?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      orders: {
        Row: {
          id: string
          customer_id: string
          chassis_number: string | null
          order_date: string
          status: string
          payment_method: string
          total_amount: number
          paid_amount: number
          remaining_amount: number
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          chassis_number?: string | null
          order_date: string
          status: string
          payment_method: string
          total_amount: number
          paid_amount: number
          remaining_amount: number
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          chassis_number?: string | null
          order_date?: string
          status?: string
          payment_method?: string
          total_amount?: number
          paid_amount?: number
          remaining_amount?: number
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
          total_price: number
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
          total_price: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
          total_price?: number
          created_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          type: string
          amount: number
          description: string
          payment_method: string
          order_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          type: string
          amount: number
          description: string
          payment_method: string
          order_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          type?: string
          amount?: number
          description?: string
          payment_method?: string
          order_id?: string | null
          created_at?: string
        }
      }
      stock_movements: {
        Row: {
          id: string
          product_id: string
          type: string
          quantity: number
          reason: string
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          type: string
          quantity: number
          reason: string
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          type?: string
          quantity?: number
          reason?: string
          created_at?: string
        }
      }
    }
  }
}