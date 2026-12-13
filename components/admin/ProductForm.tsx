'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  Upload,
  Star,
  Loader2,
  ArrowLeft,
  Save,
} from 'lucide-react';
import type { AdminImageInput, AdminVariantInput } from '@/lib/validators/adminSchemas';

export interface AdminCategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface ProductFormInitialData {
  id?: string;
  categoryId: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  basePriceUsd: number;
  compareAtPriceUsd: string;
  primaryMaterial: string;
  hardwareFinish: string;
  countryOfOrigin: string;
  careInstructions: string;
  isFeatured: boolean;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  metaTitle: string;
  metaDescription: string;
  variants: AdminVariantInput[];
  images: AdminImageInput[];
}

interface ProductFormProps {
  categories: AdminCategoryOption[];
  initialData?: ProductFormInitialData;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DEFAULT_VARIANT: AdminVariantInput = {
  sku: '',
  barcode: null,
  colorName: 'Noir Black',
  colorHex: '#171717',
  sizeValue: 'One Size',
  sizeSystem: 'ONE_SIZE',
  stockQuantity: 0,
  lowStockThreshold: 3,
  priceOverrideUsd: null,
  weightGrams: 800,
  isAvailable: true,
};

export function ProductForm({ categories, initialData }: ProductFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [categoryOptions, setCategoryOptions] = useState<AdminCategoryOption[]>(categories);
  const [showNewCatBox, setShowNewCatBox] = useState(categories.length === 0);
  const [newCatName, setNewCatName] = useState('');
  const [newCatHeader, setNewCatHeader] = useState(true);
  const [newCatFooter, setNewCatFooter] = useState(false);
  const [creatingCat, setCreatingCat] = useState(false);

  const [title, setTitle] = useState(initialData?.title ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialData?.slug));
  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId || categories[0]?.id || ''
  );
  const [status, setStatus] = useState<'DRAFT' | 'ACTIVE' | 'ARCHIVED'>(
    initialData?.status ?? 'DRAFT'
  );
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured ?? false);
  const [basePriceUsd, setBasePriceUsd] = useState(
    initialData?.basePriceUsd !== undefined ? String(initialData.basePriceUsd) : ''
  );
  const [compareAtPriceUsd, setCompareAtPriceUsd] = useState(
    initialData?.compareAtPriceUsd ?? ''
  );
  const [shortDescription, setShortDescription] = useState(
    initialData?.shortDescription ?? ''
  );
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [primaryMaterial, setPrimaryMaterial] = useState(
    initialData?.primaryMaterial ?? ''
  );
  const [hardwareFinish, setHardwareFinish] = useState(
    initialData?.hardwareFinish ?? ''
  );
  const [countryOfOrigin, setCountryOfOrigin] = useState(
    initialData?.countryOfOrigin ?? ''
  );
  const [careInstructions, setCareInstructions] = useState(
    initialData?.careInstructions ?? ''
  );

  const [variants, setVariants] = useState<AdminVariantInput[]>(
    initialData?.variants && initialData.variants.length > 0
      ? initialData.variants
      : [{ ...DEFAULT_VARIANT }]
  );
  const [images, setImages] = useState<AdminImageInput[]>(initialData?.images ?? []);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const handleQuickCreateCategory = async () => {
    const trimmed = newCatName.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Category name must be at least 2 characters.');
      return;
    }
    setCreatingCat(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          slug: slugify(trimmed),
          displayOrder: categoryOptions.length + 1,
          isActive: true,
          showInHeader: newCatHeader,
          showInFooter: newCatFooter,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to create category.');
        return;
      }
      const created = json.data as AdminCategoryOption;
      setCategoryOptions((prev) => [...prev, created]);
      setCategoryId(created.id);
      setNewCatName('');
      setShowNewCatBox(false);
    } catch {
      setErrorMsg('Network error creating category.');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploading(true);
    setErrorMsg(null);

    try {
      const uploaded: AdminImageInput[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);

        const res = await fetch('/api/v1/admin/upload', {
          method: 'POST',
          body: fd,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          setErrorMsg(json?.error?.message || 'Image upload failed.');
          break;
        }
        uploaded.push({
          imageUrl: json.data.publicUrl,
          altText: title.trim() || file.name.replace(/\.[^.]+$/, ''),
          displayOrder: images.length + uploaded.length,
          isPrimary: images.length === 0 && uploaded.length === 0,
        });
      }

      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === idx }))
    );
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((i) => i.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const updateVariant = (idx: number, patch: Partial<AdminVariantInput>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const addVariant = () => {
    setVariants((prev) => [...prev, { ...DEFAULT_VARIANT }]);
  };

  const removeVariant = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      const payload = {
        categoryId,
        title,
        slug,
        shortDescription: shortDescription || null,
        description,
        basePriceUsd: Number(basePriceUsd),
        compareAtPriceUsd: compareAtPriceUsd ? Number(compareAtPriceUsd) : null,
        primaryMaterial: primaryMaterial || null,
        hardwareFinish: hardwareFinish || null,
        countryOfOrigin: countryOfOrigin || null,
        careInstructions: careInstructions || null,
        isFeatured,
        status,
        metaTitle: null,
        metaDescription: null,
        variants,
        images,
      };

      const endpoint = isEditing
        ? `/api/v1/admin/products/${initialData?.id}`
        : '/api/v1/admin/products';
      const method = isEditing ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        const detailMsg = Array.isArray(json?.error?.details) && json.error.details[0]
          ? ` (${json.error.details[0].field}: ${json.error.details[0].issue})`
          : '';
        setErrorMsg((json?.error?.message || 'Unable to save product.') + detailMsg);
        return;
      }

      router.push('/admin/products');
      router.refresh();
    } catch {
      setErrorMsg('Network error while saving product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e5e8]">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs text-[#6e757c] hover:text-[#3e454c] font-sans mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c]">
            {isEditing ? 'Edit Product' : 'Create New Product'}
          </h1>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>
            {saving
              ? 'Saving...'
              : isEditing
              ? 'Save Changes'
              : status === 'ACTIVE'
              ? 'Publish Product'
              : 'Create Product'}
          </span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
          {errorMsg}
        </div>
      )}

      {/* Core Information */}
      <div className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-5 text-xs font-sans">
        <h2 className="font-serif text-xl text-[#3e454c]">Core Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Product Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. The Sofia Structured Tote"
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
              placeholder="e.g. the-sofia-structured-tote"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] font-mono placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c]">
                Category
              </label>
              <button
                type="button"
                onClick={() => setShowNewCatBox((v) => !v)}
                className="text-[10px] font-semibold uppercase tracking-wider text-[#b58c1b] hover:text-[#3e454c]"
              >
                {showNewCatBox ? 'Cancel' : '+ New Category'}
              </button>
            </div>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
            >
              {categoryOptions.length === 0 ? (
                <option value="">No categories yet — create one below</option>
              ) : (
                categoryOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>

            {showNewCatBox && (
              <div className="mt-2 p-3 rounded-lg bg-[#f7f7f7] border border-[#e2e5e8] space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Handbags"
                    className="flex-1 min-w-0 p-2 bg-white border border-[#e2e5e8] rounded-lg text-xs text-[#3e454c] placeholder:text-[#6e757c]/60"
                  />
                  <button
                    type="button"
                    disabled={creatingCat}
                    onClick={handleQuickCreateCategory}
                    className="px-3 py-2 rounded-lg bg-[#3e454c] text-[#e5bc41] text-[11px] font-semibold uppercase tracking-wider shrink-0 disabled:opacity-50"
                  >
                    {creatingCat ? 'Adding...' : 'Add'}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#3e454c]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCatHeader}
                      onChange={(e) => setNewCatHeader(e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <span>Add to Header</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCatFooter}
                      onChange={(e) => setNewCatFooter(e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <span>Add to Footer</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'ACTIVE' | 'ARCHIVED')}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Base Price (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={basePriceUsd}
              onChange={(e) => setBasePriceUsd(e.target.value)}
              placeholder="e.g. 380.00"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Compare-At Price (USD, Optional)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={compareAtPriceUsd}
              onChange={(e) => setCompareAtPriceUsd(e.target.value)}
              placeholder="e.g. 450.00"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
            Short Description
          </label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="e.g. Minimalist Italian calfskin tote with brushed gold hardware."
            className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
          />
        </div>

        <div>
          <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
            Full Description
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Crafted from full-grain Italian calfskin with clean architectural lines, interior suede lining, and detachable shoulder strap."
            className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60 focus:outline-none focus:bg-white focus:border-[#3e454c]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Primary Material
            </label>
            <input
              type="text"
              value={primaryMaterial}
              onChange={(e) => setPrimaryMaterial(e.target.value)}
              placeholder="e.g. Full-Grain Calfskin"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Hardware Finish
            </label>
            <input
              type="text"
              value={hardwareFinish}
              onChange={(e) => setHardwareFinish(e.target.value)}
              placeholder="e.g. Brushed 18k Gold"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Country of Origin
            </label>
            <input
              type="text"
              value={countryOfOrigin}
              onChange={(e) => setCountryOfOrigin(e.target.value)}
              placeholder="e.g. Italy"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
            Care Instructions
          </label>
          <input
            type="text"
            value={careInstructions}
            onChange={(e) => setCareInstructions(e.target.value)}
            placeholder="e.g. Wipe gently with a soft dry cloth and store in the provided dust bag."
            className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] placeholder:text-[#6e757c]/60"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3e454c] cursor-pointer">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="rounded border-gray-300"
          />
          <span>Feature this product on storefront</span>
        </label>
      </div>

      {/* Product Images */}
      <div className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-4 text-xs font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#3e454c]">Product Images</h2>
            <p className="text-[#6e757c] mt-0.5">
              Upload JPEG, PNG, WebP, or AVIF images (max 5 MB each) to Supabase Storage.
            </p>
          </div>
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#f7f7f7] border border-[#e2e5e8] hover:border-[#3e454c] text-[#3e454c] font-semibold uppercase tracking-wider cursor-pointer transition-colors">
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload Images'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={uploading}
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>
        </div>

        {images.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#e2e5e8] py-8 text-center text-[#6e757c]">
            No images uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((img, idx) => (
              <div
                key={`${img.imageUrl}-${idx}`}
                className="rounded-xl border border-[#eaeaea] p-3 space-y-2.5 bg-[#f7f7f7]/50"
              >
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-white border border-[#eaeaea]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.imageUrl}
                    alt={img.altText}
                    className="w-full h-full object-cover"
                  />
                </div>
                <input
                  type="text"
                  value={img.altText}
                  onChange={(e) =>
                    setImages((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, altText: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Alt text"
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e2e5e8] text-xs"
                />
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(idx)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                      img.isPrimary ? 'text-[#b58c1b]' : 'text-[#6e757c] hover:text-[#3e454c]'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${img.isPrimary ? 'fill-[#e5bc41] text-[#e5bc41]' : ''}`} />
                    <span>{img.isPrimary ? 'Primary' : 'Set Primary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="inline-flex items-center gap-1 text-[11px] text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Variants Matrix */}
      <div className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-4 text-xs font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#3e454c]">Variants &amp; Inventory</h2>
            <p className="text-[#6e757c] mt-0.5">
              At least one variant with a unique SKU is required.
            </p>
          </div>
          <button
            type="button"
            onClick={addVariant}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#3e454c] text-[#e5bc41] font-semibold uppercase tracking-wider"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Variant</span>
          </button>
        </div>

        <div className="space-y-4">
          {variants.map((variant, idx) => (
            <div
              key={variant.id || `var-${idx}`}
              className="p-4 rounded-xl border border-[#eaeaea] bg-[#f7f7f7]/60 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#3e454c]">Variant #{idx + 1}</span>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    className="inline-flex items-center gap-1 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={variant.sku}
                    onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                    placeholder="e.g. ME-SOF-BLK-01"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded font-mono placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    Color Name
                  </label>
                  <input
                    type="text"
                    required
                    value={variant.colorName}
                    onChange={(e) => updateVariant(idx, { colorName: e.target.value })}
                    placeholder="e.g. Noir Black"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    Color Hex
                  </label>
                  <input
                    type="text"
                    required
                    value={variant.colorHex}
                    onChange={(e) => updateVariant(idx, { colorHex: e.target.value })}
                    placeholder="e.g. #171717"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded font-mono placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    Size
                  </label>
                  <input
                    type="text"
                    required
                    value={variant.sizeValue}
                    onChange={(e) => updateVariant(idx, { sizeValue: e.target.value })}
                    placeholder="e.g. One Size or 38 EU"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={variant.stockQuantity}
                    onChange={(e) =>
                      updateVariant(idx, { stockQuantity: Number(e.target.value) })
                    }
                    placeholder="e.g. 10"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    Low Stock Alert
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={variant.lowStockThreshold}
                    onChange={(e) =>
                      updateVariant(idx, { lowStockThreshold: Number(e.target.value) })
                    }
                    placeholder="e.g. 3"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#6e757c] mb-1">
                    Price Override (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={variant.priceOverrideUsd ?? ''}
                    onChange={(e) =>
                      updateVariant(idx, {
                        priceOverrideUsd: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Optional (e.g. 395.00)"
                    className="w-full p-2 bg-white border border-[#e2e5e8] rounded placeholder:text-[#6e757c]/60"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={variant.isAvailable}
                      onChange={(e) =>
                        updateVariant(idx, { isAvailable: e.target.checked })
                      }
                      className="rounded border-gray-300"
                    />
                    <span className="font-medium text-[#3e454c]">Available</span>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
