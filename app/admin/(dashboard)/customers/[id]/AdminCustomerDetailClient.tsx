'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  User,
  MapPin,
  ShoppingBag,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import type { AdminCustomerDetail } from '@/lib/data/adminDashboard';

interface AdminCustomerDetailClientProps {
  detail: AdminCustomerDetail;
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

export function AdminCustomerDetailClient({ detail }: AdminCustomerDetailClientProps) {
  const { customer, authStatus, addresses, orders, summary } = detail;
  const fullName =
    [customer.first_name, customer.last_name].filter(Boolean).join(' ').trim() ||
    'Unnamed Customer';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e2e5e8]">
        <div>
          <Link
            href="/admin/customers"
            className="inline-flex items-center gap-1.5 text-xs text-[#6e757c] hover:text-[#3e454c] font-sans mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Customers</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c]">{fullName}</h1>
          <p className="text-xs text-[#6e757c] font-sans mt-0.5">
            Customer ID: <span className="font-mono">{customer.id}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {authStatus.accountStatus === 'ACTIVE' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-sans font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Active Account
            </span>
          )}
          {authStatus.accountStatus === 'INACTIVE' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-sans font-semibold uppercase bg-red-50 text-red-700 border border-red-200">
              <ShieldAlert className="w-3.5 h-3.5" />
              Inactive Account
            </span>
          )}
          {authStatus.emailVerified !== null && (
            <span className="px-3 py-1 rounded-full text-[11px] font-sans font-semibold uppercase bg-[#f7f7f7] text-[#3e454c] border border-[#e2e5e8]">
              {authStatus.emailVerified ? 'Email Verified' : 'Email Unverified'}
            </span>
          )}
        </div>
      </div>

      {/* Summary & Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-4">
          <div className="flex items-center gap-2 text-xs font-sans uppercase tracking-wider font-semibold text-[#3e454c]">
            <User className="w-4 h-4 text-[#e5bc41]" />
            <span>Profile Information</span>
          </div>

          <div className="space-y-2.5 text-xs font-sans">
            <div className="flex items-center gap-2 text-[#3e454c]">
              <Mail className="w-3.5 h-3.5 text-[#6e757c] shrink-0" />
              <span className="break-all">{customer.email}</span>
            </div>
            <div className="flex items-center gap-2 text-[#3e454c]">
              <Phone className="w-3.5 h-3.5 text-[#6e757c] shrink-0" />
              <span>{customer.phone || customer.whatsapp_number || 'No phone on file'}</span>
            </div>
            <div className="flex items-center gap-2 text-[#3e454c]">
              <Calendar className="w-3.5 h-3.5 text-[#6e757c] shrink-0" />
              <span>
                Registered:{' '}
                {new Date(customer.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </div>
            <div className="pt-2 border-t border-[#eaeaea] flex justify-between text-[#6e757c]">
              <span>Country</span>
              <span className="font-semibold text-[#3e454c]">{customer.country_code}</span>
            </div>
            <div className="flex justify-between text-[#6e757c]">
              <span>Total Orders</span>
              <span className="font-semibold text-[#3e454c]">{summary.totalOrders}</span>
            </div>
            <div className="flex justify-between text-[#6e757c]">
              <span>Total Order Value</span>
              <span className="font-semibold text-[#3e454c]">
                {formatMoney(summary.totalOrderValueUsd, 'USD')}
              </span>
            </div>
          </div>
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-4">
          <div className="flex items-center gap-2 text-xs font-sans uppercase tracking-wider font-semibold text-[#3e454c]">
            <MapPin className="w-4 h-4 text-[#e5bc41]" />
            <span>Saved Addresses ({addresses.length})</span>
          </div>

          {addresses.length === 0 ? (
            <p className="text-xs text-[#6e757c] font-sans py-4">
              No saved addresses on file for this customer.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-xl border border-[#eaeaea] bg-[#f7f7f7]/50 text-xs font-sans space-y-1.5"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {addr.is_default_shipping && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#3e454c] text-[#e5bc41]">
                        Default Shipping
                      </span>
                    )}
                    {addr.is_default_billing && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#e2e5e8] text-[#3e454c]">
                        Default Billing
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-[#3e454c]">{addr.address_line1}</p>
                  {addr.address_line2 && <p className="text-[#6e757c]">{addr.address_line2}</p>}
                  <p className="text-[#6e757c]">
                    {addr.city}, {addr.state_province} {addr.postal_code}
                  </p>
                  <p className="text-[#6e757c] font-medium">{addr.country_code}</p>
                  {addr.phone && <p className="text-[#6e757c]">Tel: {addr.phone}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Order History */}
      <div className="bg-white p-5 sm:p-6 rounded-[15px] border border-[#eaeaea] space-y-4">
        <div className="flex items-center gap-2 text-xs font-sans uppercase tracking-wider font-semibold text-[#3e454c]">
          <ShoppingBag className="w-4 h-4 text-[#e5bc41]" />
          <span>Order History ({orders.length})</span>
        </div>

        {orders.length === 0 ? (
          <p className="text-xs text-[#6e757c] font-sans py-4">
            This customer has not placed any orders yet.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="block p-4 rounded-xl border border-[#eaeaea] hover:border-[#e5bc41] transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-base text-[#3e454c] font-medium">
                        {order.order_number}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-[#3e454c] text-[#e5bc41]">
                        {order.order_channel}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-amber-50 text-amber-800">
                        {order.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-gray-100 text-[#3e454c]">
                        {order.payment_status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6e757c] font-sans">
                      {new Date(order.created_at).toLocaleString()} &bull;{' '}
                      {order.order_items?.length ?? 0} line item(s)
                    </p>
                  </div>

                  <div className="text-left sm:text-right font-sans">
                    <span className="text-sm font-semibold text-[#3e454c]">
                      {formatMoney(order.total_amount, order.currency_code)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
