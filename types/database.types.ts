export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type OrderChannel = 'WEBSITE' | 'WHATSAPP';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'PACKAGED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';
export type PaymentStatus = 'UNPAID' | 'AUTHORIZED' | 'PAID' | 'FAILED' | 'REFUNDED';
export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          parent_id: string | null;
          display_order: number;
          banner_image_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['categories']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          title: string;
          slug: string;
          short_description: string | null;
          description: string;
          base_price_usd: number;
          compare_at_price_usd: number | null;
          primary_material: string | null;
          hardware_finish: string | null;
          country_of_origin: string | null;
          care_instructions: string | null;
          is_featured: boolean;
          status: ProductStatus;
          meta_title: string | null;
          meta_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['products']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
      };
      category_attributes: {
        Row: {
          id: string;
          product_id: string;
          dimension_length_cm: number | null;
          dimension_width_cm: number | null;
          dimension_height_cm: number | null;
          strap_drop_cm: number | null;
          handle_drop_cm: number | null;
          closure_type: string | null;
          compartments_count: number | null;
          heel_height_mm: number | null;
          toe_style: string | null;
          insole_material: string | null;
          sole_construction: string | null;
          extra_attributes: Json;
        };
        Insert: Omit<Database['public']['Tables']['category_attributes']['Row'], 'id'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['category_attributes']['Insert']>;
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string;
          barcode: string | null;
          color_name: string;
          color_hex: string;
          size_value: string;
          size_system: string;
          stock_quantity: number;
          low_stock_threshold: number;
          price_override_usd: number | null;
          weight_grams: number;
          is_available: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['product_variants']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['product_variants']['Insert']>;
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          image_url: string;
          alt_text: string;
          display_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['product_images']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['product_images']['Insert']>;
      };
      currency_rates: {
        Row: {
          currency_code: string;
          currency_name: string;
          symbol: string;
          exchange_rate_to_usd: number;
          safety_buffer_pct: number;
          decimal_places: number;
          is_active: boolean;
          last_updated_at: string;
        };
        Insert: Database['public']['Tables']['currency_rates']['Row'];
        Update: Partial<Database['public']['Tables']['currency_rates']['Insert']>;
      };
      shipping_zones: {
        Row: {
          id: string;
          country_code: string;
          country_name: string;
          currency_code: string;
          express_flat_rate_usd: number;
          free_shipping_threshold_usd: number | null;
          estimated_transit_days_min: number;
          estimated_transit_days_max: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['shipping_zones']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['shipping_zones']['Insert']>;
      };
      customers: {
        Row: {
          id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          phone: string | null;
          whatsapp_number: string | null;
          country_code: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['customers']['Row'], 'created_at' | 'updated_at'> & {
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['customers']['Insert']>;
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          customer_id: string | null;
          guest_email: string | null;
          guest_phone: string | null;
          order_channel: OrderChannel;
          status: OrderStatus;
          payment_status: PaymentStatus;
          currency_code: string;
          subtotal_amount: number;
          shipping_amount: number;
          discount_amount: number;
          total_amount: number;
          base_total_usd: number;
          payment_gateway_name: string | null;
          payment_transaction_id: string | null;
          shipping_address: Json;
          billing_address: Json | null;
          carrier_name: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          customer_notes: string | null;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['orders']['Insert']>;
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          variant_id: string;
          product_title: string;
          variant_sku: string;
          color_name: string;
          size_value: string;
          unit_price: number;
          quantity: number;
          total_price: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['order_items']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>;
      };
      whatsapp_order_intents: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          country_code: string | null;
          currency_code: string;
          price_at_click: number;
          generated_message: string;
          converted_to_order_id: string | null;
          ip_address: string | null;
          user_agent: string | null;
          is_contacted_by_sales: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['whatsapp_order_intents']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['whatsapp_order_intents']['Insert']>;
      };
      stock_history: {
        Row: {
          id: string;
          variant_id: string;
          product_id: string;
          previous_quantity: number;
          new_quantity: number;
          quantity_delta: number;
          change_source: string;
          reason: string;
          order_id: string | null;
          admin_user_id: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['stock_history']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['stock_history']['Insert']>;
      };
      store_settings: {
        Row: {
          id: number;
          store_name: string;
          store_logo_url: string | null;
          store_description: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          whatsapp_number: string | null;
          default_currency: string;
          store_country: string;
          timezone: string;
          locale: string;
          minimum_order_amount_usd: number;
          allow_guest_checkout: boolean;
          whatsapp_ordering_enabled: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['store_settings']['Row']>;
        Update: Partial<Database['public']['Tables']['store_settings']['Row']>;
      };
    };
  };
}
