'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Loader2,
  Save,
  Package,
  User,
  MapPin,
  CreditCard,
} from 'lucide-react';
import {
  ORDER_STATUS_VALUES,
  PAYMENT_STATUS_VALUES,
} from '@/lib/validators/adminSchemas';

interface OrderDetailItem {
  id: string;
  product_id: string;
  variant_id: string;
  product_title: string;
  variant_sku: string;
  color_name: string;
  size_value: string;
  unit_price: number;
  quantity: number;
  total_price: number;
  variant?: { id: string; color_hex?: string | null } | null;
  product?: {
    id: string;
    slug?: string;
    images?: Array<{
      image_url: string;
      is_primary: boolean;
      display_order: number | null;
    }>;
  } | null;
}

interface OrderDetailRecord {
  id: string;
  order_number: string;
  customer_id: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  order_channel: 'WEBSITE' | 'WHATSAPP';
  status: string;
  payment_status: string;
  currency_code: string;
  subtotal_amount: number;
  shipping_amount: number;
  discount_amount: number;
  total_amount: number;
  base_total_usd: number;
  carrier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  customer_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  shipping_address: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    stateProvince?: string;
    postalCode?: string;
    countryCode?: string;
  } | null;
  customer: {
    id: string;
    email?: string;
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
    whatsapp_number?: string | null;
  } | null;
  order_items: OrderDetailItem[];
}

function formatMoney(amount: number, currencyCode: string): string {
  const fixed = Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currencyCode === 'USD') return `$${fixed}`;
  if (currencyCode === 'GBP') return `£${fixed}`;
  if (currencyCode === 'CAD') return `CA$${fixed}`;
  return `${currencyCode} ${fixed}`;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [order, setOrder] = useState<OrderDetailRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const [status, setStatus] = useState('PENDING_PAYMENT');
  const [paymentStatus, setPaymentStatus] = useState('UNPAID');
  const [carrierName, setCarrierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/orders/${id}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json.data) {
        setErrorMsg(json?.error?.message || 'Unable to load order details.');
        return;
      }
      const o = json.data as OrderDetailRecord;
      setOrder(o);
      setStatus(o.status);
      setPaymentStatus(o.payment_status);
      setCarrierName(o.carrier_name ?? '');
      setTrackingNumber(o.tracking_number ?? '');
      setTrackingUrl(o.tracking_url ?? '');
      setAdminNotes(o.admin_notes ?? '');
    } catch {
      setErrorMsg('Network error loading order.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSaveMsg(null);

    try {
      const res = await fetch(`/api/v1/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          paymentStatus,
          carrierName: carrierName || null,
          trackingNumber: trackingNumber || null,
          trackingUrl: trackingUrl || null,
          adminNotes: adminNotes || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to update order.');
        return;
      }
      setSaveMsg('Order updated successfully.');
      await loadOrder();
    } catch {
      setErrorMsg('Network error updating order.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-[15px] border border-[#eaeaea] py-16 flex items-center justify-center gap-2 text-xs text-[#6e757c]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading order details...</span>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white rounded-[15px] border border-[#eaeaea] p-8 text-center space-y-3">
        <p className="text-sm text-red-600">{errorMsg || 'Order not found.'}</p>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3e454c] underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Orders
        </Link>
      </div>
    );
  }

  const addr = order.shipping_address;
  const customerName =
    [addr?.firstName ?? order.customer?.first_name, addr?.lastName ?? order.customer?.last_name]
      .filter(Boolean)
      .join(' ') || 'Guest Customer';
  const customerEmail = addr?.email || order.customer?.email || order.guest_email || '—';
  const customerPhone =
    addr?.phone || order.customer?.phone || order.customer?.whatsapp_number || order.guest_phone || '—';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e5e8]">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs text-[#6e757c] hover:text-[#3e454c] font-sans mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Orders</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c]">
              {order.order_number}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-[#3e454c] text-[#e5bc41]">
              {order.order_channel === 'WHATSAPP' ? 'WhatsApp' : 'Website'}
            </span>
          </div>
          <p className="text-xs text-[#6e757c] font-sans mt-1">
            Order ID: <code className="font-mono">{order.id}</code> &bull; Placed{' '}
            {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            Status: {order.status}
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-sans font-semibold bg-white text-[#3e454c] border border-[#e2e5e8]">
            Payment: {order.payment_status}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
          {errorMsg}
        </div>
      )}
      {saveMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-sans">
          {saveMsg}
        </div>
      )}

      {/* Customer & Shipping Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-2.5 text-xs font-sans">
          <div className="flex items-center gap-2 text-[#3e454c] font-semibold uppercase text-[11px] tracking-wider">
            <User className="w-4 h-4 text-[#e5bc41]" />
            <span>Customer Contact</span>
          </div>
          <p className="text-sm font-serif text-[#3e454c] font-medium">{customerName}</p>
          <p className="text-[#6e757c]">Email: {customerEmail}</p>
          <p className="text-[#6e757c]">Phone / WhatsApp: {customerPhone}</p>
          {order.customer_notes && (
            <p className="pt-2 text-[#3e454c] border-t border-[#f0f0f0]">
              <strong>Customer Note:</strong> {order.customer_notes}
            </p>
          )}
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-2.5 text-xs font-sans">
          <div className="flex items-center gap-2 text-[#3e454c] font-semibold uppercase text-[11px] tracking-wider">
            <MapPin className="w-4 h-4 text-[#e5bc41]" />
            <span>Shipping Address</span>
          </div>
          {addr ? (
            <div className="space-y-1 text-[#3e454c]">
              <p className="font-medium">{addr.addressLine1}</p>
              {addr.addressLine2 && <p>{addr.addressLine2}</p>}
              <p>
                {addr.city}
                {addr.stateProvince ? `, ${addr.stateProvince}` : ''} {addr.postalCode}
              </p>
              <p className="text-[#6e757c]">Country: {addr.countryCode}</p>
            </div>
          ) : (
            <p className="text-[#6e757c]">No shipping address recorded.</p>
          )}
        </div>
      </div>

      {/* Ordered Items */}
      <div className="bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-4">
        <div className="flex items-center gap-2 text-[#3e454c] font-semibold uppercase text-[11px] tracking-wider font-sans">
          <Package className="w-4 h-4 text-[#e5bc41]" />
          <span>Ordered Products ({order.order_items.length})</span>
        </div>

        <div className="divide-y divide-[#f0f0f0]">
          {order.order_items.map((item) => {
            const imgs = [...(item.product?.images ?? [])].sort(
              (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
            );
            const imgUrl =
              imgs.find((i) => i.is_primary)?.image_url || imgs[0]?.image_url || '';

            return (
              <div
                key={item.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-16 h-20 rounded-lg bg-[#f7f7f7] border border-[#eaeaea] overflow-hidden shrink-0 flex items-center justify-center">
                    {imgUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgUrl}
                        alt={item.product_title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-[#6e757c]">No Img</span>
                    )}
                  </div>

                  <div className="space-y-1 min-w-0 text-xs font-sans">
                    <h3 className="font-serif text-base text-[#3e454c]">
                      {item.product_title}
                    </h3>
                    <p className="text-[#6e757c] font-mono text-[11px]">
                      SKU: {item.variant_sku}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-[#3e454c]">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-full border border-black/20 inline-block"
                          style={{
                            backgroundColor: item.variant?.color_hex || '#171717',
                          }}
                        />
                        <span>Color: {item.color_name}</span>
                      </span>
                      <span>&bull;</span>
                      <span>Size: {item.size_value}</span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 text-xs font-sans shrink-0">
                  <span className="text-[#6e757c]">
                    {formatMoney(item.unit_price, order.currency_code)} &times; {item.quantity}
                  </span>
                  <span className="text-sm font-semibold text-[#3e454c]">
                    {formatMoney(item.total_price, order.currency_code)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Financial Totals */}
        <div className="pt-4 border-t border-[#e2e5e8] space-y-2 text-xs font-sans max-w-sm ml-auto">
          <div className="flex justify-between text-[#6e757c]">
            <span>Subtotal ({order.currency_code})</span>
            <span className="font-medium text-[#3e454c]">
              {formatMoney(order.subtotal_amount, order.currency_code)}
            </span>
          </div>
          <div className="flex justify-between text-[#6e757c]">
            <span>Shipping</span>
            <span className="font-medium text-[#3e454c]">
              {formatMoney(order.shipping_amount, order.currency_code)}
            </span>
          </div>
          {Number(order.discount_amount) > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span>-{formatMoney(order.discount_amount, order.currency_code)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[#e2e5e8] text-sm font-semibold text-[#3e454c]">
            <span>Final Total ({order.currency_code})</span>
            <span>{formatMoney(order.total_amount, order.currency_code)}</span>
          </div>
        </div>
      </div>

      {/* Status & Tracking Update Form */}
      <form
        onSubmit={handleSave}
        className="bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-4 text-xs font-sans"
      >
        <div className="flex items-center gap-2 text-[#3e454c] font-semibold uppercase text-[11px] tracking-wider">
          <CreditCard className="w-4 h-4 text-[#e5bc41]" />
          <span>Fulfillment &amp; Tracking</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] font-semibold mb-1.5">
              Order Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            >
              {ORDER_STATUS_VALUES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] font-semibold mb-1.5">
              Payment Status
            </label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            >
              {PAYMENT_STATUS_VALUES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] font-semibold mb-1.5">
              Carrier Name (Optional)
            </label>
            <input
              type="text"
              value={carrierName}
              onChange={(e) => setCarrierName(e.target.value)}
              placeholder="e.g. DHL Express"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] font-semibold mb-1.5">
              Tracking Number (Optional)
            </label>
            <input
              type="text"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. DHL-9847201842"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] font-semibold mb-1.5">
            Tracking URL (Optional)
          </label>
          <input
            type="url"
            value={trackingUrl}
            onChange={(e) => setTrackingUrl(e.target.value)}
            placeholder="https://..."
            className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] font-semibold mb-1.5">
            Admin Notes (Internal Only)
          </label>
          <textarea
            rows={2}
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Internal fulfillment notes..."
            className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Update Order'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
