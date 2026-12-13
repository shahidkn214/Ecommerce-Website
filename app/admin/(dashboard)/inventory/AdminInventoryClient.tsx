'use client';

import React, { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  Boxes,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Loader2,
  History,
  Edit3,
  X,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  AdminInventoryItem,
  AdminInventorySummary,
} from '@/lib/data/adminDashboard';
import type { InventoryStatus } from '@/lib/inventory/stockService';

interface AdminInventoryClientProps {
  initialItems: AdminInventoryItem[];
  initialSummary: AdminInventorySummary;
  initialError?: string | null;
}

interface StockHistoryEntry {
  id: string;
  previous_quantity: number;
  new_quantity: number;
  quantity_delta: number;
  change_source: string;
  reason: string;
  order_id: string | null;
  created_at: string;
  order?: { id: string; order_number: string } | null;
  admin?: { id: string; email: string; full_name: string | null } | null;
}

function getStatusBadge(status: InventoryStatus) {
  if (status === 'OUT_OF_STOCK') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3 h-3" />
        Out of Stock
      </span>
    );
  }
  if (status === 'LOW_STOCK') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-amber-50 text-amber-800 border border-amber-200">
        <AlertTriangle className="w-3 h-3" />
        Low Stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="w-3 h-3" />
      In Stock
    </span>
  );
}

function formatSourceLabel(source: string): { label: string; isOrder: boolean } {
  switch (source) {
    case 'ORDER_CHECKOUT':
      return { label: 'Order Checkout', isOrder: true };
    case 'ORDER_CANCELLED':
      return { label: 'Order Cancelled', isOrder: true };
    case 'ORDER_REFUNDED':
      return { label: 'Order Refunded', isOrder: true };
    case 'ORDER_RESTORED':
      return { label: 'Order Restored', isOrder: true };
    default:
      return { label: 'Admin Adjustment', isOrder: false };
  }
}

export function AdminInventoryClient({
  initialItems,
  initialSummary,
  initialError = null,
}: AdminInventoryClientProps) {
  const [items, setItems] = useState<AdminInventoryItem[]>(initialItems);
  const [summary, setSummary] = useState<AdminInventorySummary>(initialSummary);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<AdminInventoryItem | null>(null);
  const [editQty, setEditQty] = useState('0');
  const [editThreshold, setEditThreshold] = useState('3');
  const [editReason, setEditReason] = useState('Manual restock / inventory count');
  const [saving, setSaving] = useState(false);

  const [historyItem, setHistoryItem] = useState<AdminInventoryItem | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyAvailable, setHistoryAvailable] = useState(true);
  const [historyEntries, setHistoryEntries] = useState<StockHistoryEntry[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/admin/inventory', {
        cache: 'no-store',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to load inventory.');
        return;
      }
      setItems(json.data?.items ?? []);
      if (json.data?.summary) {
        setSummary(json.data.summary);
      }
    } catch {
      setErrorMsg('Network error loading inventory.');
    }
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'in_stock' && item.stockStatus !== 'IN_STOCK') return false;
      if (statusFilter === 'low_stock' && item.stockStatus !== 'LOW_STOCK') return false;
      if (statusFilter === 'out_of_stock' && item.stockStatus !== 'OUT_OF_STOCK') return false;
      if (q) {
        const haystack = [
          item.productTitle,
          item.sku,
          item.colorName,
          item.sizeValue,
          item.categoryName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  const openStockEditor = (item: AdminInventoryItem) => {
    setEditingItem(item);
    setEditQty(String(item.stockQuantity));
    setEditThreshold(String(item.lowStockThreshold));
    setEditReason('Manual admin stock adjustment');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const parsedQty = Number(editQty);
    const parsedThreshold = Number(editThreshold);
    if (!Number.isInteger(parsedQty) || parsedQty < 0) {
      setErrorMsg('Stock quantity must be a non-negative whole number.');
      return;
    }
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 0) {
      setErrorMsg('Low stock threshold must be a non-negative whole number.');
      return;
    }
    if (editReason.trim().length < 2) {
      setErrorMsg('Please enter a brief reason for this stock update.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`/api/v1/admin/inventory/${editingItem.variantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stockQuantity: parsedQty,
          lowStockThreshold: parsedThreshold,
          reason: editReason.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to update stock.');
        return;
      }

      const historyNote =
        json.data?.historyRecorded === false
          ? ' (Run the inventory SQL migration to persist stock history.)'
          : '';
      setSuccessMsg(
        `Updated ${editingItem.sku} stock to ${parsedQty} (threshold: ${parsedThreshold}).${historyNote}`
      );
      setEditingItem(null);
      await loadInventory();
    } catch {
      setErrorMsg('Network error updating stock.');
    } finally {
      setSaving(false);
    }
  };

  const openHistoryModal = async (item: AdminInventoryItem) => {
    setHistoryItem(item);
    setHistoryLoading(true);
    setHistoryError(null);
    setHistoryEntries([]);
    setHistoryAvailable(true);

    try {
      const res = await fetch(`/api/v1/admin/inventory/${item.variantId}/history`, {
        cache: 'no-store',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setHistoryError(json?.error?.message || 'Unable to load stock history.');
        return;
      }
      setHistoryAvailable(Boolean(json.data?.historyAvailable));
      setHistoryEntries(json.data?.entries ?? []);
    } catch {
      setHistoryError('Network error loading stock history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#e2e5e8]">
        <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
          Operations
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
          Inventory Management
        </h1>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-[15px] border border-[#eaeaea]">
          <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
            Products
          </span>
          <p className="text-2xl font-serif text-[#3e454c] mt-1">{summary.totalProducts}</p>
        </div>
        <div className="bg-white p-4 rounded-[15px] border border-[#eaeaea]">
          <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
            Total Variants
          </span>
          <p className="text-2xl font-serif text-[#3e454c] mt-1">{summary.totalVariants}</p>
        </div>
        <div className="bg-white p-4 rounded-[15px] border border-emerald-200/80">
          <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-sans font-semibold">
            In Stock
          </span>
          <p className="text-2xl font-serif text-emerald-800 mt-1">{summary.inStockCount}</p>
        </div>
        <div className="bg-white p-4 rounded-[15px] border border-amber-200/80">
          <span className="text-[10px] uppercase tracking-wider text-amber-800 font-sans font-semibold">
            Low Stock
          </span>
          <p className="text-2xl font-serif text-amber-900 mt-1">{summary.lowStockCount}</p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-white p-4 rounded-[15px] border border-red-200/80">
          <span className="text-[10px] uppercase tracking-wider text-red-700 font-sans font-semibold">
            Out of Stock
          </span>
          <p className="text-2xl font-serif text-red-800 mt-1">{summary.outOfStockCount}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-sans">
          {successMsg}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="bg-white p-4 rounded-xl border border-[#eaeaea] flex flex-col sm:flex-row gap-3 text-xs font-sans">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6e757c]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, color, or size..."
            className="w-full pl-9 pr-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'in_stock' | 'low_stock' | 'out_of_stock')
          }
          className="px-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none"
        >
          <option value="all">All Stock Statuses</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock Alerts</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] py-16 px-6 text-center space-y-2">
          <Boxes className="w-8 h-8 mx-auto text-[#6e757c]/50" />
          <p className="text-sm font-serif text-[#3e454c]">No matching inventory variants</p>
          <p className="text-xs text-[#6e757c] font-sans">
            Try adjusting your search or stock status filter.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] overflow-hidden">
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#eaeaea] bg-[#f7f7f7] text-[10px] uppercase tracking-wider text-[#6e757c] font-sans">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Variant</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Threshold</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeaea] text-xs font-sans">
                {filteredItems.map((item) => {
                  const rowHighlight =
                    item.stockStatus === 'OUT_OF_STOCK'
                      ? 'bg-red-50/40'
                      : item.stockStatus === 'LOW_STOCK'
                      ? 'bg-amber-50/40'
                      : '';
                  return (
                    <tr key={item.variantId} className={`hover:bg-[#f7f7f7]/60 ${rowHighlight}`}>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-[#f7f7f7] border border-[#eaeaea] overflow-hidden shrink-0 flex items-center justify-center">
                            {item.primaryImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.primaryImage}
                                alt={item.productTitle}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-[#6e757c]/50" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${item.productId}`}
                              className="font-medium text-[#3e454c] hover:underline block truncate max-w-[230px]"
                            >
                              {item.productTitle}
                            </Link>
                            <span className="text-[11px] text-[#6e757c]">{item.categoryName}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#3e454c]">
                        {item.sku}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 text-[#3e454c]">
                          <span
                            className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <span>
                            {item.colorName} &bull; {item.sizeValue}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#3e454c]">
                        {item.stockQuantity}
                      </td>
                      <td className="py-3.5 px-4 text-[#6e757c]">{item.lowStockThreshold}</td>
                      <td className="py-3.5 px-4">{getStatusBadge(item.stockStatus)}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openStockEditor(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e2e5e8] text-[#3e454c] hover:bg-[#f7f7f7] font-semibold"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Update</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openHistoryModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e2e5e8] text-[#3e454c] hover:bg-[#f7f7f7] font-semibold"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>History</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="lg:hidden divide-y divide-[#eaeaea]">
            {filteredItems.map((item) => (
              <div
                key={item.variantId}
                className={`p-4 space-y-3 text-xs font-sans ${
                  item.stockStatus === 'OUT_OF_STOCK'
                    ? 'bg-red-50/40'
                    : item.stockStatus === 'LOW_STOCK'
                    ? 'bg-amber-50/40'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg bg-[#f7f7f7] border border-[#eaeaea] overflow-hidden shrink-0 flex items-center justify-center">
                      {item.primaryImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.primaryImage}
                          alt={item.productTitle}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-[#6e757c]/50" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="font-medium text-[#3e454c] hover:underline block truncate"
                      >
                        {item.productTitle}
                      </Link>
                      <p className="font-mono text-[11px] text-[#6e757c]">{item.sku}</p>
                    </div>
                  </div>
                  {getStatusBadge(item.stockStatus)}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[#6e757c]">
                  <span className="inline-flex items-center gap-1.5 text-[#3e454c]">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    {item.colorName} &bull; {item.sizeValue}
                  </span>
                  <span>
                    Stock: <strong className="text-[#3e454c]">{item.stockQuantity}</strong> (Alert ≤{' '}
                    {item.lowStockThreshold})
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openStockEditor(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#e2e5e8] text-[#3e454c] hover:bg-[#f7f7f7] font-semibold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Update Stock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openHistoryModal(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#e2e5e8] text-[#3e454c] hover:bg-[#f7f7f7] font-semibold"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>History</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[15px] border border-[#eaeaea] w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
                  Update Stock
                </span>
                <h2 className="font-serif text-xl text-[#3e454c] mt-0.5">
                  {editingItem.productTitle}
                </h2>
                <p className="text-xs text-[#6e757c] font-sans mt-0.5">
                  SKU: <span className="font-mono">{editingItem.sku}</span> &bull;{' '}
                  {editingItem.colorName} ({editingItem.sizeValue})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 text-[#6e757c] hover:text-[#3e454c]"
                aria-label="Close stock editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStock} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                    className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
                    Low Stock Alert (≤)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={editThreshold}
                    onChange={(e) => setEditThreshold(e.target.value)}
                    className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
                  Adjustment Reason
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={300}
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="e.g. Received new shipment, Cycle count correction"
                  className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg border border-[#e2e5e8] text-[#3e454c] hover:bg-[#f7f7f7] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] uppercase tracking-wider font-semibold disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{saving ? 'Saving...' : 'Save Stock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[15px] border border-[#eaeaea] w-full max-w-2xl max-h-[85vh] flex flex-col">
            <div className="p-5 border-b border-[#eaeaea] flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
                  Stock Audit History
                </span>
                <h2 className="font-serif text-xl text-[#3e454c] mt-0.5">
                  {historyItem.productTitle}
                </h2>
                <p className="text-xs text-[#6e757c] font-sans mt-0.5">
                  SKU: <span className="font-mono">{historyItem.sku}</span> &bull;{' '}
                  {historyItem.colorName} ({historyItem.sizeValue}) &bull; Current Stock:{' '}
                  <strong className="text-[#3e454c]">{historyItem.stockQuantity}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryItem(null)}
                className="p-1.5 text-[#6e757c] hover:text-[#3e454c]"
                aria-label="Close stock history"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 text-xs font-sans">
              {historyLoading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-[#6e757c]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading stock history...</span>
                </div>
              ) : historyError ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  {historyError}
                </div>
              ) : !historyAvailable ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                  Stock history table is not yet initialized in Supabase. Apply{' '}
                  <code className="font-mono">20261212000000_inventory_management.sql</code> to
                  record and display variant stock history.
                </div>
              ) : historyEntries.length === 0 ? (
                <div className="py-12 text-center text-[#6e757c]">
                  No stock adjustments or order movements recorded for this variant yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {historyEntries.map((entry) => {
                    const src = formatSourceLabel(entry.change_source);
                    const deltaSign = entry.quantity_delta > 0 ? '+' : '';
                    return (
                      <div
                        key={entry.id}
                        className="p-3.5 rounded-xl border border-[#eaeaea] bg-[#f7f7f7]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                src.isOrder
                                  ? 'bg-[#e5bc41]/25 text-[#3e454c]'
                                  : 'bg-[#3e454c]/10 text-[#3e454c]'
                              }`}
                            >
                              {src.label}
                            </span>
                            {entry.order?.order_number && (
                              <Link
                                href={`/admin/orders/${entry.order.id}`}
                                className="font-mono text-[11px] text-[#3e454c] underline"
                              >
                                {entry.order.order_number}
                              </Link>
                            )}
                            <span className="text-[11px] text-[#6e757c]">
                              {new Date(entry.created_at).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-[#3e454c]">{entry.reason}</p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                          <span className="text-[#6e757c]">
                            {entry.previous_quantity} &rarr; {entry.new_quantity}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md font-semibold ${
                              entry.quantity_delta > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : entry.quantity_delta < 0
                                ? 'bg-red-50 text-red-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {deltaSign}
                            {entry.quantity_delta}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
