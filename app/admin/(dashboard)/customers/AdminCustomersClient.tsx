'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  Users,
  ArrowRight,
  Mail,
  Phone,
  Calendar,
} from 'lucide-react';
import type {
  AdminCustomerListItem,
  AdminCustomersSummary,
} from '@/lib/data/adminDashboard';

interface AdminCustomersClientProps {
  initialItems: AdminCustomerListItem[];
  initialSummary: AdminCustomersSummary;
  initialError?: string | null;
}

function formatUsd(amount: number): string {
  return `$${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function AdminCustomersClient({
  initialItems,
  initialSummary,
  initialError = null,
}: AdminCustomersClientProps) {
  const [search, setSearch] = useState('');
  const [activity, setActivity] = useState<'all' | 'with_orders' | 'no_orders'>('all');
  const [errorMsg] = useState<string | null>(initialError);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (activity === 'with_orders' && item.totalOrders === 0) return false;
      if (activity === 'no_orders' && item.totalOrders > 0) return false;
      if (q) {
        const haystack = [item.fullName, item.email, item.phone ?? '', item.countryCode]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [initialItems, search, activity]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#e2e5e8]">
        <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
          Clientele
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
          Customers
        </h1>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-[15px] border border-[#eaeaea]">
          <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
            Registered Customers
          </span>
          <p className="text-2xl font-serif text-[#3e454c] mt-1">{initialSummary.totalCustomers}</p>
        </div>
        <div className="bg-white p-4 rounded-[15px] border border-[#eaeaea]">
          <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
            With Orders
          </span>
          <p className="text-2xl font-serif text-[#3e454c] mt-1">
            {initialSummary.customersWithOrders}
          </p>
        </div>
        <div className="bg-white p-4 rounded-[15px] border border-[#eaeaea]">
          <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
            Total Order Value (USD)
          </span>
          <p className="text-2xl font-serif text-[#3e454c] mt-1">
            {formatUsd(initialSummary.totalLifetimeValueUsd)}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-xl border border-[#eaeaea] flex flex-col sm:flex-row gap-3 text-xs font-sans">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6e757c]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, or phone..."
            className="w-full pl-9 pr-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white"
          />
        </div>
        <select
          value={activity}
          onChange={(e) =>
            setActivity(e.target.value as 'all' | 'with_orders' | 'no_orders')
          }
          className="px-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none"
        >
          <option value="all">All Customers</option>
          <option value="with_orders">With Orders</option>
          <option value="no_orders">No Orders Yet</option>
        </select>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
          {errorMsg}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] py-16 px-6 text-center space-y-2">
          <Users className="w-8 h-8 mx-auto text-[#6e757c]/50" />
          <p className="text-sm font-serif text-[#3e454c]">No customers found</p>
          <p className="text-xs text-[#6e757c] font-sans">
            Registered customer accounts will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#eaeaea] bg-[#f7f7f7] text-[10px] uppercase tracking-wider text-[#6e757c] font-sans">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Total Value (USD)</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeaea] text-xs font-sans">
                {filteredItems.map((c) => (
                  <tr key={c.id} className="hover:bg-[#f7f7f7]/60">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="font-medium text-[#3e454c] hover:underline block"
                      >
                        {c.fullName}
                      </Link>
                      <span className="text-[11px] text-[#6e757c]">{c.countryCode}</span>
                    </td>
                    <td className="py-3.5 px-4 space-y-0.5">
                      <p className="text-[#3e454c]">{c.email}</p>
                      <p className="text-[11px] text-[#6e757c]">{c.phone || 'No phone'}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#6e757c]">
                      {new Date(c.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#3e454c]">
                      {c.totalOrders}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#3e454c]">
                      {formatUsd(c.totalOrderValueUsd)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f7f7f7] hover:bg-[#e2e5e8]/60 text-xs font-semibold text-[#3e454c]"
                      >
                        <span>View</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden divide-y divide-[#eaeaea]">
            {filteredItems.map((c) => (
              <Link
                key={c.id}
                href={`/admin/customers/${c.id}`}
                className="block p-4 space-y-2.5 text-xs font-sans hover:bg-[#f7f7f7]/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-serif text-base text-[#3e454c] truncate">
                      {c.fullName}
                    </h3>
                    <p className="text-[#6e757c] flex items-center gap-1.5 truncate mt-0.5">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{c.email}</span>
                    </p>
                    {c.phone && (
                      <p className="text-[#6e757c] flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>{c.phone}</span>
                      </p>
                    )}
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6e757c] shrink-0 mt-1" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#6e757c]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(c.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="text-[#3e454c] font-semibold">
                    {c.totalOrders} order{c.totalOrders === 1 ? '' : 's'} &bull;{' '}
                    {formatUsd(c.totalOrderValueUsd)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
