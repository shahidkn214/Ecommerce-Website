import { Database } from './database.types';

export type OrderRow = Database['public']['Tables']['orders']['Row'];
export type OrderItemRow = Database['public']['Tables']['order_items']['Row'];
export type WhatsAppIntentRow = Database['public']['Tables']['whatsapp_order_intents']['Row'];

export interface OrderWithItems extends OrderRow {
  items: OrderItemRow[];
}

export interface AddressPayload {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  countryCode: 'US' | 'GB' | 'AE' | 'CA';
  phone?: string;
}

export interface CustomerPayload {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
}
