import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { computeInventoryStatus, type InventoryStatus } from '@/lib/inventory/stockService';

export interface AdminOrderListItem {
  id: string;
  order_number: string;
  order_channel: 'WEBSITE' | 'WHATSAPP';
  status: string;
  payment_status: string;
  currency_code: string;
  total_amount: number;
  guest_email: string | null;
  shipping_address: {
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null;
  customer: {
    email?: string;
    first_name?: string | null;
    last_name?: string | null;
  } | null;
  order_items: Array<{
    id: string;
    product_title: string;
    quantity: number;
  }>;
  created_at: string;
}

export interface AdminProductListItem {
  id: string;
  title: string;
  slug: string;
  base_price_usd: number;
  status: string;
  is_featured: boolean;
  category: { id: string; name: string; slug: string } | null;
  variants: Array<{ id: string; sku: string; stock_quantity: number; is_available: boolean }>;
  images: Array<{ id: string; image_url: string; is_primary: boolean }>;
}

export interface AdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  banner_image_url: string | null;
  display_order: number;
  is_active: boolean;
  show_in_header?: boolean;
  show_in_footer?: boolean;
  product_count?: number;
}

export interface AdminInventorySummary {
  totalProducts: number;
  totalVariants: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalUnits: number;
}

export interface AdminInventoryItem {
  variantId: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  productStatus: string;
  categoryName: string;
  primaryImage: string | null;
  sku: string;
  colorName: string;
  colorHex: string;
  sizeValue: string;
  sizeSystem: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isAvailable: boolean;
  stockStatus: InventoryStatus;
  updatedAt: string;
}

export async function getAdminOrdersList(filters?: {
  status?: string;
  channel?: string;
  search?: string;
}): Promise<{ orders: AdminOrderListItem[]; error: string | null }> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { orders: [], error: 'SUPABASE_SERVICE_ROLE_KEY is required.' };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    let query = db
      .from('orders')
      .select(
        `
        id, order_number, customer_id, guest_email, guest_phone, order_channel,
        status, payment_status, currency_code, subtotal_amount, shipping_amount,
        discount_amount, total_amount, base_total_usd, shipping_address,
        created_at, updated_at,
        customer:customers(id, email, first_name, last_name, phone, whatsapp_number),
        order_items(id, product_title, variant_sku, color_name, size_value, quantity, unit_price, total_price)
      `
      )
      .order('created_at', { ascending: false })
      .limit(100);

    const channel = (filters?.channel ?? '').trim().toUpperCase();
    const status = (filters?.status ?? '').trim().toUpperCase();
    const search = (filters?.search ?? '').trim();

    if (channel === 'WEBSITE' || channel === 'WHATSAPP') {
      query = query.eq('order_channel', channel);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (search) {
      query = query.or(`order_number.ilike.%${search}%,guest_email.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) {
      return { orders: [], error: 'Unable to load orders.' };
    }
    return { orders: (data ?? []) as AdminOrderListItem[], error: null };
  } catch {
    return { orders: [], error: 'Unable to load orders.' };
  }
}

export async function getAdminProductsList(): Promise<{
  products: AdminProductListItem[];
  error: string | null;
}> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { products: [], error: 'SUPABASE_SERVICE_ROLE_KEY is required.' };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { data, error } = await db
      .from('products')
      .select(
        `
        id, title, slug, base_price_usd, status, is_featured, created_at, updated_at,
        category:categories(id, name, slug),
        variants:product_variants(id, sku, color_name, color_hex, size_value, stock_quantity, low_stock_threshold, price_override_usd, is_available),
        images:product_images(id, image_url, alt_text, display_order, is_primary)
      `
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      return { products: [], error: 'Unable to load products.' };
    }
    return { products: (data ?? []) as AdminProductListItem[], error: null };
  } catch {
    return { products: [], error: 'Unable to load products.' };
  }
}

export async function getAdminCategoriesList(): Promise<{
  categories: AdminCategoryItem[];
  error: string | null;
}> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { categories: [], error: 'SUPABASE_SERVICE_ROLE_KEY is required.' };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    let { data, error } = await db
      .from('categories')
      .select(
        'id, name, slug, description, banner_image_url, display_order, is_active, show_in_header, show_in_footer, created_at'
      )
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error && (error.message?.includes('show_in_header') || error.code === '42703')) {
      const fallback = await db
        .from('categories')
        .select('id, name, slug, description, banner_image_url, display_order, is_active, created_at')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true });
      data = (fallback.data ?? []).map((c: Record<string, unknown>) => ({
        ...c,
        show_in_header: false,
        show_in_footer: false,
      }));
      error = fallback.error;
    }

    if (error) {
      return { categories: [], error: 'Unable to load categories.' };
    }

    const { data: productRows } = (await db
      .from('products')
      .select('category_id')) as { data: Array<{ category_id: string }> | null };

    const countByCategory = new Map<string, number>();
    (productRows ?? []).forEach((p) => {
      countByCategory.set(p.category_id, (countByCategory.get(p.category_id) ?? 0) + 1);
    });

    const enriched = (data ?? []).map((c: Record<string, unknown>) => ({
      ...c,
      product_count: countByCategory.get(String(c.id)) ?? 0,
    })) as AdminCategoryItem[];

    return { categories: enriched, error: null };
  } catch {
    return { categories: [], error: 'Unable to load categories.' };
  }
}

export async function getAdminInventoryData(): Promise<{
  items: AdminInventoryItem[];
  summary: AdminInventorySummary;
  error: string | null;
}> {
  const emptySummary: AdminInventorySummary = {
    totalProducts: 0,
    totalVariants: 0,
    inStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    totalUnits: 0,
  };

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { items: [], summary: emptySummary, error: 'SUPABASE_SERVICE_ROLE_KEY is required.' };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { data, error } = (await db
      .from('product_variants')
      .select(
        `
        id, product_id, sku, color_name, color_hex, size_value, size_system,
        stock_quantity, low_stock_threshold, is_available, updated_at,
        product:products!inner(
          id, title, slug, status,
          category:categories(id, name, slug),
          images:product_images(image_url, is_primary, display_order)
        )
      `
      )
      .order('updated_at', { ascending: false })) as {
      data: Array<{
        id: string;
        product_id: string;
        sku: string;
        color_name: string;
        color_hex: string;
        size_value: string;
        size_system: string;
        stock_quantity: number;
        low_stock_threshold: number;
        is_available: boolean;
        updated_at: string;
        product: {
          id: string;
          title: string;
          slug: string;
          status: string;
          category: { id: string; name: string; slug: string } | null;
          images: Array<{ image_url: string; is_primary: boolean; display_order: number }> | null;
        } | null;
      }> | null;
      error: { message: string } | null;
    };

    if (error) {
      return { items: [], summary: emptySummary, error: 'Unable to load inventory.' };
    }

    const rows = data ?? [];
    const distinctProducts = new Set<string>();
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalUnits = 0;

    const items: AdminInventoryItem[] = rows.map((row) => {
      const stockQuantity = Number(row.stock_quantity ?? 0);
      const lowStockThreshold = Number(row.low_stock_threshold ?? 3);
      const stockStatus = computeInventoryStatus(stockQuantity, lowStockThreshold);

      distinctProducts.add(row.product_id);
      totalUnits += stockQuantity;
      if (stockStatus === 'OUT_OF_STOCK') outOfStockCount += 1;
      else if (stockStatus === 'LOW_STOCK') lowStockCount += 1;
      else inStockCount += 1;

      const sortedImages = [...(row.product?.images ?? [])].sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return (a.display_order ?? 0) - (b.display_order ?? 0);
      });

      return {
        variantId: row.id,
        productId: row.product_id,
        productTitle: row.product?.title ?? 'Untitled Product',
        productSlug: row.product?.slug ?? '',
        productStatus: row.product?.status ?? 'DRAFT',
        categoryName: row.product?.category?.name ?? 'Uncategorized',
        primaryImage: sortedImages[0]?.image_url ?? null,
        sku: row.sku,
        colorName: row.color_name,
        colorHex: row.color_hex,
        sizeValue: row.size_value,
        sizeSystem: row.size_system,
        stockQuantity,
        lowStockThreshold,
        isAvailable: Boolean(row.is_available),
        stockStatus,
        updatedAt: row.updated_at,
      };
    });

    return {
      items,
      summary: {
        totalProducts: distinctProducts.size,
        totalVariants: rows.length,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        totalUnits,
      },
      error: null,
    };
  } catch {
    return { items: [], summary: emptySummary, error: 'Unable to load inventory.' };
  }
}

export interface AdminCustomerListItem {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  phone: string | null;
  whatsappNumber: string | null;
  countryCode: string;
  createdAt: string;
  totalOrders: number;
  totalOrderValueUsd: number;
  lastOrderAt: string | null;
}

export interface AdminCustomersSummary {
  totalCustomers: number;
  customersWithOrders: number;
  totalLifetimeValueUsd: number;
}

export interface AdminCustomerAddress {
  id: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state_province: string;
  postal_code: string;
  country_code: string;
  phone: string | null;
  is_default_shipping: boolean;
  is_default_billing: boolean;
  created_at: string;
}

export interface AdminCustomerOrder {
  id: string;
  order_number: string;
  order_channel: 'WEBSITE' | 'WHATSAPP';
  status: string;
  payment_status: string;
  currency_code: string;
  total_amount: number;
  base_total_usd: number;
  created_at: string;
  order_items: Array<{
    id: string;
    product_title: string;
    variant_sku: string;
    color_name: string;
    size_value: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }>;
}

export interface AdminCustomerDetail {
  customer: {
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
  authStatus: {
    accountStatus: 'ACTIVE' | 'INACTIVE' | 'UNKNOWN';
    emailVerified: boolean | null;
    lastSignInAt: string | null;
  };
  addresses: AdminCustomerAddress[];
  orders: AdminCustomerOrder[];
  summary: {
    totalOrders: number;
    totalOrderValueUsd: number;
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getAdminCustomersList(filters?: {
  search?: string;
  activity?: 'all' | 'with_orders' | 'no_orders';
}): Promise<{
  items: AdminCustomerListItem[];
  summary: AdminCustomersSummary;
  error: string | null;
}> {
  const emptySummary: AdminCustomersSummary = {
    totalCustomers: 0,
    customersWithOrders: 0,
    totalLifetimeValueUsd: 0,
  };

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { items: [], summary: emptySummary, error: 'SUPABASE_SERVICE_ROLE_KEY is required.' };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const [{ data: customerRows, error: custErr }, { data: orderRows }] = (await Promise.all([
      db
        .from('customers')
        .select('id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
      db
        .from('orders')
        .select('id, customer_id, status, base_total_usd, created_at')
        .not('customer_id', 'is', null),
    ])) as [
      {
        data: Array<{
          id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          phone: string | null;
          whatsapp_number: string | null;
          country_code: string;
          created_at: string;
        }> | null;
        error: { message: string } | null;
      },
      {
        data: Array<{
          id: string;
          customer_id: string;
          status: string;
          base_total_usd: number;
          created_at: string;
        }> | null;
      }
    ];

    if (custErr) {
      return { items: [], summary: emptySummary, error: 'Unable to load customers.' };
    }

    const statsMap = new Map<
      string,
      { count: number; valueUsd: number; lastOrderAt: string | null }
    >();

    for (const o of orderRows ?? []) {
      const prev = statsMap.get(o.customer_id) ?? {
        count: 0,
        valueUsd: 0,
        lastOrderAt: null,
      };
      const isExcluded = o.status === 'CANCELLED' || o.status === 'REFUNDED';
      const nextValue = isExcluded ? prev.valueUsd : prev.valueUsd + Number(o.base_total_usd || 0);
      const nextLast =
        !prev.lastOrderAt || o.created_at > prev.lastOrderAt ? o.created_at : prev.lastOrderAt;
      statsMap.set(o.customer_id, {
        count: prev.count + 1,
        valueUsd: Math.round((nextValue + Number.EPSILON) * 100) / 100,
        lastOrderAt: nextLast,
      });
    }

    let customersWithOrders = 0;
    let totalLifetimeValueUsd = 0;

    const normalized: AdminCustomerListItem[] = (customerRows ?? []).map((c) => {
      const st = statsMap.get(c.id) ?? { count: 0, valueUsd: 0, lastOrderAt: null };
      if (st.count > 0) customersWithOrders += 1;
      totalLifetimeValueUsd += st.valueUsd;

      const fullName =
        [c.first_name, c.last_name].filter(Boolean).join(' ').trim() || 'Unnamed Customer';

      return {
        id: c.id,
        email: c.email,
        firstName: c.first_name,
        lastName: c.last_name,
        fullName,
        phone: c.phone || c.whatsapp_number || null,
        whatsappNumber: c.whatsapp_number,
        countryCode: c.country_code,
        createdAt: c.created_at,
        totalOrders: st.count,
        totalOrderValueUsd: st.valueUsd,
        lastOrderAt: st.lastOrderAt,
      };
    });

    const search = (filters?.search ?? '').trim().toLowerCase();
    const activity = filters?.activity ?? 'all';

    const filtered = normalized.filter((item) => {
      if (activity === 'with_orders' && item.totalOrders === 0) return false;
      if (activity === 'no_orders' && item.totalOrders > 0) return false;

      if (search) {
        const haystack = [item.fullName, item.email, item.phone ?? '', item.countryCode]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });

    return {
      items: filtered,
      summary: {
        totalCustomers: normalized.length,
        customersWithOrders,
        totalLifetimeValueUsd: Math.round((totalLifetimeValueUsd + Number.EPSILON) * 100) / 100,
      },
      error: null,
    };
  } catch {
    return { items: [], summary: emptySummary, error: 'Unable to load customers.' };
  }
}

export async function getAdminCustomerDetail(id: string): Promise<{
  detail: AdminCustomerDetail | null;
  error: string | null;
  notFound: boolean;
}> {
  if (!UUID_RE.test(id)) {
    return { detail: null, error: 'Invalid customer ID.', notFound: false };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { detail: null, error: 'SUPABASE_SERVICE_ROLE_KEY is required.', notFound: false };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { data: customer, error: custErr } = await db
      .from('customers')
      .select(
        'id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at, updated_at'
      )
      .eq('id', id)
      .maybeSingle();

    if (custErr) {
      return { detail: null, error: 'Unable to load customer.', notFound: false };
    }
    if (!customer) {
      return { detail: null, error: 'Customer not found.', notFound: true };
    }

    const [{ data: addresses }, { data: orders }, authRes] = await Promise.all([
      db
        .from('customer_addresses')
        .select(
          'id, address_line1, address_line2, city, state_province, postal_code, country_code, phone, is_default_shipping, is_default_billing, created_at'
        )
        .eq('customer_id', id)
        .order('is_default_shipping', { ascending: false })
        .order('created_at', { ascending: false }),
      db
        .from('orders')
        .select(
          `
          id, order_number, order_channel, status, payment_status,
          currency_code, total_amount, base_total_usd, created_at,
          order_items(id, product_title, variant_sku, color_name, size_value, quantity, unit_price, total_price)
        `
        )
        .eq('customer_id', id)
        .order('created_at', { ascending: false }),
      adminClient.auth.admin.getUserById(id).catch(() => ({ data: { user: null }, error: null })),
    ]);

    const orderList = (orders ?? []) as AdminCustomerOrder[];
    const totalOrderValueUsd = orderList.reduce((sum, o) => {
      if (o.status === 'CANCELLED' || o.status === 'REFUNDED') return sum;
      return sum + Number(o.base_total_usd || 0);
    }, 0);

    const authUser = authRes?.data?.user ?? null;
    let accountStatus: 'ACTIVE' | 'INACTIVE' | 'UNKNOWN' = 'UNKNOWN';
    if (authUser) {
      const bannedUntil = (authUser as { banned_until?: string | null }).banned_until;
      const isBanned = Boolean(bannedUntil && new Date(bannedUntil).getTime() > Date.now());
      accountStatus = isBanned ? 'INACTIVE' : 'ACTIVE';
    }

    return {
      detail: {
        customer,
        authStatus: {
          accountStatus,
          emailVerified: authUser ? Boolean(authUser.email_confirmed_at) : null,
          lastSignInAt: authUser?.last_sign_in_at ?? null,
        },
        addresses: (addresses ?? []) as AdminCustomerAddress[],
        orders: orderList,
        summary: {
          totalOrders: orderList.length,
          totalOrderValueUsd: Math.round((totalOrderValueUsd + Number.EPSILON) * 100) / 100,
        },
      },
      error: null,
      notFound: false,
    };
  } catch {
    return { detail: null, error: 'Unable to load customer.', notFound: false };
  }
}

export interface AdminCurrencyRateRow {
  currency_code: string;
  currency_name: string;
  symbol: string;
  exchange_rate_to_usd: number;
  safety_buffer_pct: number;
  is_active: boolean;
}

export interface AdminShippingZoneRow {
  id: string;
  country_code: string;
  country_name: string;
  currency_code: string;
  express_flat_rate_usd: number;
  free_shipping_threshold_usd: number | null;
  estimated_transit_days_min: number;
  estimated_transit_days_max: number;
  is_active: boolean;
}

export interface AdminStoreSettingsState {
  storeName: string;
  storeLogoUrl: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  defaultCurrency: 'USD' | 'GBP' | 'AED' | 'CAD';
  storeCountry: 'US' | 'GB' | 'AE' | 'CA';
  timezone: string;
  locale: string;
  minimumOrderAmountUsd: number;
  allowGuestCheckout: boolean;
  whatsappOrderingEnabled: boolean;
  updatedAt: string | null;
}

export interface AdminStoreSettingsPayload {
  settings: AdminStoreSettingsState;
  settingsTableAvailable: boolean;
  currencies: AdminCurrencyRateRow[];
  shippingZones: AdminShippingZoneRow[];
  emailStatus: {
    provider: string;
    status: 'configured' | 'mock' | 'unconfigured';
    apiKeyConfigured: boolean;
    fromAddressConfigured: boolean;
    senderBrandName: string;
    statusNote: string;
  };
}

export async function getAdminStoreSettingsData(): Promise<{
  data: AdminStoreSettingsPayload;
  error: string | null;
}> {
  const { DEFAULT_COUNTRY, DEFAULT_CURRENCY } = await import('@/lib/constants');
  const { getEmailProviderStatus } = await import('@/lib/email/provider');
  const { getDiscoveredDefaultStoreSettings } = await import('@/lib/data/storeSettings');

  const emailStatus = getEmailProviderStatus();
  const discovered = getDiscoveredDefaultStoreSettings();
  const fallbackSettings: AdminStoreSettingsState = {
    storeName: discovered.storeName,
    storeLogoUrl: discovered.storeLogoUrl,
    storeDescription: discovered.storeDescription,
    contactEmail: '', // Keep blank until configured
    contactPhone: discovered.contactPhone,
    whatsappNumber: discovered.whatsappNumber,
    defaultCurrency: discovered.defaultCurrency,
    storeCountry: discovered.storeCountry,
    timezone: 'UTC',
    locale: 'en-US',
    minimumOrderAmountUsd: 0,
    allowGuestCheckout: true,
    whatsappOrderingEnabled: discovered.whatsappOrderingEnabled,
    updatedAt: null,
  };

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      data: {
        settings: fallbackSettings,
        settingsTableAvailable: false,
        currencies: [],
        shippingZones: [],
        emailStatus,
      },
      error: 'SUPABASE_SERVICE_ROLE_KEY is required.',
    };
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const [settingsRes, currenciesRes, zonesRes] = await Promise.all([
      db.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      db
        .from('currency_rates')
        .select('currency_code, currency_name, symbol, exchange_rate_to_usd, safety_buffer_pct, is_active')
        .order('currency_code', { ascending: true }),
      db
        .from('shipping_zones')
        .select(
          'id, country_code, country_name, currency_code, express_flat_rate_usd, free_shipping_threshold_usd, estimated_transit_days_min, estimated_transit_days_max, is_active'
        )
        .order('country_code', { ascending: true }),
    ]);

    const settingsTableMissing =
      settingsRes.error &&
      (settingsRes.error.code === '42P01' ||
        settingsRes.error.code === 'PGRST205' ||
        settingsRes.error.message?.includes('Could not find the table'));

    let row = settingsRes.data as Record<string, unknown> | null;
    if (!row && !settingsTableMissing) {
      const { data: initialized } = await db
        .from('store_settings')
        .upsert(
          {
            id: 1,
            store_name: discovered.storeName,
            store_logo_url: discovered.storeLogoUrl,
            store_description: discovered.storeDescription,
            contact_email: null,
            contact_phone: discovered.contactPhone,
            whatsapp_number: discovered.whatsappNumber,
            default_currency: discovered.defaultCurrency,
            store_country: discovered.storeCountry,
            timezone: 'UTC',
            locale: 'en-US',
            minimum_order_amount_usd: 0,
            allow_guest_checkout: true,
            whatsapp_ordering_enabled: true,
          },
          { onConflict: 'id', ignoreDuplicates: true }
        )
        .select('*')
        .maybeSingle();
      if (initialized) {
        row = initialized as Record<string, unknown>;
      }
    }

    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    const settings: AdminStoreSettingsState = row
      ? {
          storeName: str(row.store_name) || discovered.storeName,
          storeLogoUrl: str(row.store_logo_url) || discovered.storeLogoUrl,
          storeDescription: str(row.store_description) || discovered.storeDescription,
          contactEmail: str(row.contact_email), // Keep blank if not configured
          contactPhone: str(row.contact_phone) || discovered.contactPhone,
          whatsappNumber: str(row.whatsapp_number) || discovered.whatsappNumber,
          defaultCurrency:
            (row.default_currency as AdminStoreSettingsState['defaultCurrency']) ||
            discovered.defaultCurrency,
          storeCountry:
            (row.store_country as AdminStoreSettingsState['storeCountry']) ||
            discovered.storeCountry,
          timezone: str(row.timezone) || 'UTC',
          locale: str(row.locale) || 'en-US',
          minimumOrderAmountUsd: Number(row.minimum_order_amount_usd ?? 0),
          allowGuestCheckout: Boolean(row.allow_guest_checkout ?? true),
          whatsappOrderingEnabled: Boolean(row.whatsapp_ordering_enabled ?? true),
          updatedAt: row.updated_at ? String(row.updated_at) : null,
        }
      : fallbackSettings;

    return {
      data: {
        settings,
        settingsTableAvailable: !settingsTableMissing,
        currencies: ((currenciesRes.data ?? []) as AdminCurrencyRateRow[]).map((c) => ({
          ...c,
          exchange_rate_to_usd: Number(c.exchange_rate_to_usd),
          safety_buffer_pct: Number(c.safety_buffer_pct),
          is_active: Boolean(c.is_active),
        })),
        shippingZones: ((zonesRes.data ?? []) as AdminShippingZoneRow[]).map((z) => ({
          ...z,
          express_flat_rate_usd: Number(z.express_flat_rate_usd),
          free_shipping_threshold_usd:
            z.free_shipping_threshold_usd !== null
              ? Number(z.free_shipping_threshold_usd)
              : null,
          is_active: Boolean(z.is_active),
        })),
        emailStatus,
      },
      error: null,
    };
  } catch {
    return {
      data: {
        settings: fallbackSettings,
        settingsTableAvailable: false,
        currencies: [],
        shippingZones: [],
        emailStatus,
      },
      error: 'Unable to load store settings.',
    };
  }
}
