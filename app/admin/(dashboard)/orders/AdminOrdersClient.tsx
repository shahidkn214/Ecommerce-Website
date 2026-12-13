'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, ShoppingBag, ArrowRight } from 'lucide-react';
import type { AdminOrderListItem } from '@/lib/data/adminDashboard';

interface AdminOrdersClientProps {
  initialOrders: AdminOrderListItem[];
  initialStatus?: string;
  initialError?: string | null;
}

export function AdminOrdersClient({
  initialOrders,
  initialStatus = '',
  initialError = null,
}: AdminOrdersClientProps) {
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [status, setStatus] = useState(initialStatus);
  const [errorMsg] = useState<string | null>(initialError);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialOrders.filter((order) => {
      if (channel && order.order_channel !== channel) return false;
      if (status && order.status !== status) return false;
      if (q) {
        const haystack = [
          order.order_number,
          order.guest_email ?? '',
          order.customer?.email ?? '',
          order.shipping_address?.email ?? '',
          order.shipping_address?.firstName ?? '',
          order.shipping_address?.lastName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [initialOrders, search, channel, status]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#e2e5e8]">
        <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
          Order Fulfillment
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
          Orders
        </h1>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-[#eaeaea] flex flex-col md:flex-row gap-3 text-xs font-sans">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6e757c]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number or email..."
            className="w-full pl-9 pr-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white"
          />
        </div>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="px-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
        >
          <option value="">All Channels</option>
          <option value="WEBSITE">Website</option>
          <option value="WHATSAPP">WhatsApp</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
        >
          <option value="">All Statuses</option>
          <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="IN_PRODUCTION">IN_PRODUCTION</option>
          <option value="SHIPPED">SHIPPED</option>
          <option value="DELIVERED">DELIVERED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-sans">
          {errorMsg}
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] py-14 px-6 text-center space-y-2">
          <ShoppingBag className="w-7 h-7 text-[#6e757c] mx-auto" strokeWidth={1.5} />
          <h2 className="font-serif text-xl text-[#3e454c]">No Orders Found</h2>
          <p className="text-xs text-[#6e757c] font-sans">
            Orders placed on the storefront or converted from WhatsApp will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const customerName =
              [
                order.shipping_address?.firstName ?? order.customer?.first_name,
                order.shipping_address?.lastName ?? order.customer?.last_name,
              ]
                .filter(Boolean)
                .join(' ') || 'Guest Customer';
            const customerEmail =
              order.shipping_address?.email ||
              order.customer?.email ||
              order.guest_email ||
              'No email';
            const totalUnits = (order.order_items ?? []).reduce(
              (sum, i) => sum + Number(i.quantity || 0),
              0
            );
            const firstItemTitle = order.order_items?.[0]?.product_title || 'Order Items';

            return (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="block bg-white p-4 sm:p-5 rounded-[15px] border border-[#eaeaea] hover:border-[#e5bc41] transition-colors"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-lg text-[#3e454c] font-medium">
                        {order.order_number}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-[#3e454c] text-[#e5bc41]">
                        {order.order_channel === 'WHATSAPP' ? 'WhatsApp' : 'Website'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-amber-50 text-amber-800">
                        {order.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-gray-100 text-[#3e454c]">
                        {order.payment_status}
                      </span>
                    </div>
                    <p className="text-xs text-[#3e454c] font-sans truncate">
                      <strong>{customerName}</strong> ({customerEmail}) &bull; {firstItemTitle}{' '}
                      ({totalUnits} unit{totalUnits === 1 ? '' : 's'})
                    </p>
                    <p className="text-[11px] text-[#6e757c] font-sans">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] uppercase tracking-wider text-[#6e757c] block">
                        Total
                      </span>
                      <span className="text-base font-sans font-semibold text-[#3e454c]">
                        {order.currency_code} {Number(order.total_amount).toFixed(2)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#f7f7f7] text-xs font-sans font-semibold text-[#3e454c]">
                      <span>Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
