'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Plus, Search, Edit3, Trash2, ExternalLink } from 'lucide-react';
import type { AdminProductListItem } from '@/lib/data/adminDashboard';

interface AdminProductsClientProps {
  initialProducts: AdminProductListItem[];
  initialError?: string | null;
}

export function AdminProductsClient({
  initialProducts,
  initialError = null,
}: AdminProductsClientProps) {
  const [products, setProducts] = useState<AdminProductListItem[]>(initialProducts);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (q) {
        const haystack = [p.title, p.slug, p.category?.name ?? '']
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, statusFilter]);

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? This action cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/v1/admin/products/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to delete product.');
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setErrorMsg('Network error deleting product.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e5e8]">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
            Catalog Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
            Products
          </h1>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-[#eaeaea] flex flex-col sm:flex-row gap-3 text-xs font-sans">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6e757c]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by title or slug..."
            className="w-full pl-9 pr-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="DRAFT">DRAFT</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-sans">
          {errorMsg}
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] py-14 px-6 text-center space-y-3">
          <h2 className="font-serif text-xl text-[#3e454c]">No Products Yet</h2>
          <p className="text-xs text-[#6e757c] font-sans max-w-md mx-auto">
            Your Supabase catalog is currently empty. Create your first piece to publish it to the storefront.
          </p>
          <div className="pt-2">
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Product</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const primaryImg =
              product.images?.find((i) => i.is_primary)?.image_url ||
              product.images?.[0]?.image_url;
            const totalStock = (product.variants ?? []).reduce(
              (sum, v) => sum + (v.stock_quantity ?? 0),
              0
            );

            return (
              <div
                key={product.id}
                className="bg-white p-4 rounded-[15px] border border-[#eaeaea] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-16 rounded-lg bg-[#f7f7f7] border border-[#eaeaea] overflow-hidden shrink-0 flex items-center justify-center">
                    {primaryImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={primaryImg}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-[#6e757c]">No Img</span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-base text-[#3e454c] truncate">
                        {product.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase ${
                          product.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : product.status === 'DRAFT'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {product.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6e757c] font-sans">
                      {product.category?.name || 'Uncategorized'} &bull; $
                      {Number(product.base_price_usd).toFixed(2)} &bull;{' '}
                      {product.variants?.length ?? 0} variant(s) &bull; {totalStock} in stock
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {product.status === 'ACTIVE' && (
                    <Link
                      href={`/product/${product.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg border border-[#e2e5e8] text-[#6e757c] hover:text-[#3e454c]"
                      title="View on storefront"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#e2e5e8] text-xs font-sans font-semibold text-[#3e454c] hover:bg-[#f7f7f7]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(product.id, product.title)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-red-200 text-xs font-sans font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
