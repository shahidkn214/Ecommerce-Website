'use client';

import React, { useState, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Loader2,
  Check,
  X,
  Upload,
  Power,
  Image as ImageIcon,
} from 'lucide-react';
import type { AdminCategoryItem } from '@/lib/data/adminDashboard';

interface AdminCategoriesClientProps {
  initialCategories: AdminCategoryItem[];
  initialError?: string | null;
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getNextDisplayOrder(list: AdminCategoryItem[]): number {
  if (list.length === 0) return 1;
  return Math.max(0, ...list.map((c) => c.display_order ?? 0)) + 1;
}

export function AdminCategoriesClient({
  initialCategories,
  initialError = null,
}: AdminCategoriesClientProps) {
  const [categories, setCategories] = useState<AdminCategoryItem[]>(initialCategories);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState(
    String(getNextDisplayOrder(initialCategories))
  );
  const [isActive, setIsActive] = useState(true);
  const [showInHeader, setShowInHeader] = useState(false);
  const [showInFooter, setShowInFooter] = useState(false);

  const loadCategories = useCallback(async (): Promise<AdminCategoryItem[] | null> => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/admin/categories', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to load categories.');
        return null;
      }
      const nextList: AdminCategoryItem[] = json.data ?? [];
      setCategories(nextList);
      return nextList;
    } catch {
      setErrorMsg('Network error loading categories.');
      return null;
    }
  }, []);

  const resetForm = (nextOrder?: number) => {
    setEditingId(null);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setBannerImageUrl('');
    setDisplayOrder(String(nextOrder ?? getNextDisplayOrder(categories)));
    setIsActive(true);
    setShowInHeader(false);
    setShowInFooter(false);
  };

  const startEdit = (cat: AdminCategoryItem) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setDescription(cat.description ?? '');
    setBannerImageUrl(cat.banner_image_url ?? '');
    setDisplayOrder(String(cat.display_order));
    setIsActive(cat.is_active);
    setShowInHeader(Boolean(cat.show_in_header));
    setShowInFooter(Boolean(cat.show_in_footer));
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/v1/admin/upload', { method: 'POST', body: fd });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Image upload failed.');
        return;
      }
      setBannerImageUrl(json.data.publicUrl);
    } catch {
      setErrorMsg('Network error uploading category image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const endpoint = editingId
        ? `/api/v1/admin/categories/${editingId}`
        : '/api/v1/admin/categories';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug,
          description: description || null,
          bannerImageUrl: bannerImageUrl || null,
          displayOrder: Number(displayOrder) || 0,
          isActive,
          showInHeader,
          showInFooter,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to save category.');
        return;
      }

      const actionLabel = editingId ? 'updated' : 'created';
      const latestCategories = await loadCategories();
      resetForm(getNextDisplayOrder(latestCategories ?? categories));
      setSuccessMsg(`Category "${name}" ${actionLabel} successfully.`);
    } catch {
      setErrorMsg('Network error saving category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: AdminCategoryItem) => {
    setTogglingId(cat.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const nextActive = !cat.is_active;
      const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cat.name,
          slug: cat.slug,
          description: cat.description || null,
          bannerImageUrl: cat.banner_image_url || null,
          displayOrder: cat.display_order,
          isActive: nextActive,
          showInHeader: Boolean(cat.show_in_header),
          showInFooter: Boolean(cat.show_in_footer),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to update category status.');
        return;
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, is_active: nextActive } : c))
      );
      setSuccessMsg(
        `Category "${cat.name}" is now ${nextActive ? 'Active' : 'Inactive'}.`
      );
    } catch {
      setErrorMsg('Network error updating category status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (cat: AdminCategoryItem) => {
    if ((cat.product_count ?? 0) > 0) {
      setErrorMsg(
        `Cannot delete "${cat.name}" because ${cat.product_count} product${
          cat.product_count === 1 ? ' is' : 's are'
        } assigned to it. Reassign or remove those products first.`
      );
      return;
    }

    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setDeletingId(cat.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`/api/v1/admin/categories/${cat.id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to delete category.');
        return;
      }
      const nextList = categories.filter((c) => c.id !== cat.id);
      setCategories(nextList);
      if (editingId === cat.id) {
        resetForm(getNextDisplayOrder(nextList));
      } else if (!editingId) {
        setDisplayOrder(String(getNextDisplayOrder(nextList)));
      }
      setSuccessMsg(`Category "${cat.name}" deleted.`);
    } catch {
      setErrorMsg('Network error deleting category.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#e2e5e8]">
        <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
          Taxonomy
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
          Categories
        </h1>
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

      {/* Create / Edit Category Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-4 text-xs font-sans"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl text-[#3e454c]">
            {editingId ? 'Edit Category' : 'Create Category'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="inline-flex items-center gap-1 text-xs text-[#6e757c] hover:text-[#3e454c]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Category Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. Handbags"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              URL Slug
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="e.g. handbags"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] font-mono placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Display Order
            </label>
            <input
              type="number"
              min="0"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              placeholder="e.g. 1"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
            Description (Optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Architectural leather totes, clutches, and crossbody silhouettes."
            className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
          />
        </div>

        {/* Optional Category Banner Image */}
        <div className="space-y-2">
          <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c]">
            Category Image (Optional)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={bannerImageUrl}
              onChange={(e) => setBannerImageUrl(e.target.value)}
              placeholder="Paste image URL or upload via button"
              className="flex-1 min-w-0 p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#f7f7f7] border border-[#e2e5e8] hover:border-[#3e454c] text-[#3e454c] font-semibold uppercase tracking-wider cursor-pointer shrink-0">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#3e454c] font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>Active on storefront</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#3e454c] font-medium">
              <input
                type="checkbox"
                checked={showInHeader}
                onChange={(e) => setShowInHeader(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>Add to Header</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#3e454c] font-medium">
              <input
                type="checkbox"
                checked={showInFooter}
                onChange={(e) => setShowInFooter(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>Add to Footer</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold transition-colors disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : editingId ? (
              <Check className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}</span>
          </button>
        </div>
      </form>

      {/* Categories List */}
      {categories.length === 0 ? (
        <div className="bg-white rounded-[15px] border border-[#eaeaea] py-12 px-6 text-center text-xs text-[#6e757c]">
          No categories found. Add your first category above.
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => {
            const count = cat.product_count ?? 0;
            return (
              <div
                key={cat.id}
                className="bg-white p-4 rounded-[15px] border border-[#eaeaea] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-lg bg-[#f7f7f7] border border-[#eaeaea] overflow-hidden shrink-0 flex items-center justify-center">
                    {cat.banner_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cat.banner_image_url}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-[#6e757c]/50" />
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-base text-[#3e454c]">{cat.name}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase ${
                          cat.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {cat.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-[#f7f7f7] text-[#3e454c] border border-[#e2e5e8]">
                        {count} {count === 1 ? 'product' : 'products'}
                      </span>
                      {cat.show_in_header && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-[#e5bc41]/25 text-[#3e454c]">
                          Header
                        </span>
                      )}
                      {cat.show_in_footer && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase bg-[#3e454c]/10 text-[#3e454c]">
                          Footer
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6e757c] font-sans truncate">
                      Slug: <code className="font-mono">{cat.slug}</code> &bull; Order:{' '}
                      {cat.display_order}
                      {cat.description ? ` • ${cat.description}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={togglingId === cat.id}
                    onClick={() => handleToggleActive(cat)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#e2e5e8] text-xs font-sans font-semibold text-[#3e454c] hover:bg-[#f7f7f7] disabled:opacity-50"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{cat.is_active ? 'Deactivate' : 'Activate'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#e2e5e8] text-xs font-sans font-semibold text-[#3e454c] hover:bg-[#f7f7f7]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === cat.id}
                    onClick={() => handleDelete(cat)}
                    title={
                      count > 0
                        ? `Cannot delete: ${count} product(s) assigned`
                        : `Delete ${cat.name}`
                    }
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-sans font-semibold disabled:opacity-50 ${
                      count > 0
                        ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                        : 'border-red-200 text-red-600 hover:bg-red-50'
                    }`}
                  >
                    {deletingId === cat.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>{deletingId === cat.id ? 'Deleting...' : 'Delete'}</span>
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
