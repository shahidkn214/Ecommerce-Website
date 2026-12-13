import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  AccountDashboardView,
  type AccountAddress,
  type AccountOrder,
  type AccountProfile,
} from './AccountDashboardView';

export const dynamic = 'force-dynamic';

interface CustomerRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  country_code: string | null;
  created_at: string | null;
}

interface AddressRow {
  id: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state_province: string | null;
  postal_code: string;
  country_code: string | null;
  phone: string | null;
  is_default_shipping: boolean | null;
  is_default_billing: boolean | null;
}

interface OrderRow {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  currency_code: string;
  total_amount: number | string | null;
  created_at: string;
  order_items: { id: string }[] | null;
}

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login?next=/account');
  }

  const db = supabase as unknown as { from: (table: string) => any };

  // Fetch or provision customer profile safely under RLS (auth.uid() = id)
  const { data: existingCustomer } = (await db
    .from('customers')
    .select(
      'id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at'
    )
    .eq('id', user.id)
    .maybeSingle()) as { data: CustomerRow | null };

  let customer: CustomerRow | null = existingCustomer;

  if (!customer && user.email) {
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const firstName = typeof meta.first_name === 'string' ? meta.first_name : '';
    const lastName = typeof meta.last_name === 'string' ? meta.last_name : '';

    const { data: inserted } = (await db
      .from('customers')
      .upsert(
        {
          id: user.id,
          email: user.email,
          first_name: firstName,
          last_name: lastName,
        },
        { onConflict: 'id' }
      )
      .select(
        'id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at'
      )
      .maybeSingle()) as { data: CustomerRow | null };

    customer = inserted ?? null;
  }

  const rawCountry = customer?.country_code;
  const countryCode: 'US' | 'GB' | 'AE' | 'CA' =
    rawCountry === 'GB' || rawCountry === 'AE' || rawCountry === 'CA' ? rawCountry : 'US';

  const initialProfile: AccountProfile = {
    id: user.id,
    email: customer?.email ?? user.email ?? '',
    emailVerified: Boolean(user.email_confirmed_at),
    firstName: customer?.first_name ?? '',
    lastName: customer?.last_name ?? '',
    phone: customer?.phone ?? '',
    whatsappNumber: customer?.whatsapp_number ?? '',
    countryCode,
    createdAt: customer?.created_at ?? null,
  };

  // Fetch saved addresses scoped by customer_id
  const { data: addressRows } = (await db
    .from('customer_addresses')
    .select(
      'id, address_line1, address_line2, city, state_province, postal_code, country_code, phone, is_default_shipping, is_default_billing'
    )
    .eq('customer_id', user.id)
    .order('is_default_shipping', { ascending: false })
    .order('created_at', { ascending: false })) as { data: AddressRow[] | null };

  const initialAddresses: AccountAddress[] = (addressRows ?? []).map((row) => {
    const code =
      row.country_code === 'GB' || row.country_code === 'AE' || row.country_code === 'CA'
        ? row.country_code
        : 'US';
    return {
      id: row.id,
      addressLine1: row.address_line1,
      addressLine2: row.address_line2 ?? '',
      city: row.city,
      stateProvince: row.state_province ?? '',
      postalCode: row.postal_code,
      countryCode: code,
      phone: row.phone ?? '',
      isDefaultShipping: Boolean(row.is_default_shipping),
      isDefaultBilling: Boolean(row.is_default_billing),
    };
  });

  // Fetch customer orders scoped by customer_id
  const { data: orderRows } = (await db
    .from('orders')
    .select('id, order_number, status, payment_status, currency_code, total_amount, created_at, order_items(id)')
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20)) as { data: OrderRow[] | null };

  const initialOrders: AccountOrder[] = (orderRows ?? []).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    paymentStatus: o.payment_status,
    currencyCode: o.currency_code,
    totalAmount: Number(o.total_amount ?? 0),
    createdAt: o.created_at,
    itemCount: Array.isArray(o.order_items) ? o.order_items.length : 0,
  }));

  return (
    <AccountDashboardView
      initialProfile={initialProfile}
      initialAddresses={initialAddresses}
      initialOrders={initialOrders}
    />
  );
}
