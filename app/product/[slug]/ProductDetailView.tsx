'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronRight,
  ChevronDown,
  Ruler,
  Check,
  X,
  Plus,
  Minus,
  Heart,
} from 'lucide-react';
import { FormattedProductDetail, ProductCardData } from '@/types/product.types';
import { BRAND_CONFIG } from '@/lib/constants';
import { CatalogProductCard } from '@/components/storefront/CatalogProductCard';
import { WhatsAppCTA } from '@/components/storefront/WhatsAppCTA';
import { useCurrency } from '@/components/storefront/CurrencyContext';
import { useCart } from '@/components/storefront/CartContext';
import { useWishlist } from '@/components/storefront/WishlistContext';

interface ProductDetailViewProps {
  product: FormattedProductDetail;
  relatedProducts: ProductCardData[];
}

export function ProductDetailView({ product, relatedProducts }: ProductDetailViewProps) {
  const { country, activeCurrency, formatPrice } = useCurrency();
  const { addItem, openCart, isLoading: isCartLoading, cartError } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(product.id);
  // Extract distinct colors from variants
  const colorMap = new Map<string, string>();
  product.variants.forEach((v) => {
    if (v.colorName && v.colorHex && !colorMap.has(v.colorName)) {
      colorMap.set(v.colorName, v.colorHex);
    }
  });
  const availableColors = Array.from(colorMap.entries()).map(([name, hex]) => ({
    name,
    hex,
  }));

  // Select the first purchasable variant on initial load (fallback to first color only)
  const firstPurchasableVariant = product.variants.find((v) => v.isPurchasable);

  // Initial state selections
  const [selectedColor, setSelectedColor] = useState<string>(
    firstPurchasableVariant?.colorName || availableColors[0]?.name || ''
  );

  // Filter sizes based on selected color
  const variantsForColor = product.variants.filter(
    (v) => !selectedColor || v.colorName === selectedColor
  );

  // Available distinct size values for currently selected color
  const sizesForColor = Array.from(
    new Set(variantsForColor.map((v) => v.sizeValue))
  );

  const [selectedSize, setSelectedSize] = useState<string>(
    firstPurchasableVariant?.sizeValue || ''
  );

  // Current active variant matching selected color & size (never fall back to an unavailable variant)
  const activeVariant = selectedSize
    ? variantsForColor.find((v) => v.sizeValue === selectedSize)
    : undefined;

  const [quantity, setQuantity] = useState(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [addedToast, setAddedToast] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>('details');

  // Sorted product images list with accurate, non-stuffed alt text
  const imagesList = product.images.length > 0 ? product.images : [];
  const getImageAltText = (
    rawAltText: string | undefined,
    index: number,
    isPrimary: boolean
  ) => {
    const trimmed = rawAltText?.trim();
    if (trimmed && trimmed.toLowerCase() !== product.title.trim().toLowerCase()) {
      return trimmed;
    }
    return isPrimary || index === 0
      ? `${product.title} — Primary Product View`
      : `${product.title} — View ${index + 1}`;
  };

  const [activeImage, setActiveImage] = useState<string>(
    imagesList[0]?.url || ''
  );
  const activeImageIndex = Math.max(
    0,
    imagesList.findIndex((img) => img.url === activeImage)
  );
  const activeImageObj = imagesList[activeImageIndex];

  const toggleAccordion = (key: string) => {
    setOpenAccordion(openAccordion === key ? null : key);
  };

  const handleColorChange = (colorName: string) => {
    setSelectedColor(colorName);
    const firstPurchasableForColor = product.variants.find(
      (v) => v.colorName === colorName && v.isPurchasable
    );
    setSelectedSize(firstPurchasableForColor?.sizeValue || '');
  };

  const handleAddToBag = async () => {
    if (!activeVariant?.isPurchasable || isAdding) return;
    setIsAdding(true);
    try {
      const ok = await addItem(activeVariant.id, quantity);
      if (ok) {
        setAddedToast(true);
        openCart();
        setTimeout(() => setAddedToast(false), 3000);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const isPurchasable = Boolean(activeVariant?.isPurchasable);
  const currentPrice = activeVariant?.effectivePriceUsd ?? product.basePriceUsd;

  return (
    <div className="bg-[#f7f7f7]">
    <div className="container mx-auto px-4 md:px-8 pt-6 pb-24 lg:py-10 space-y-12 md:space-y-14 max-w-6xl">
      {/* ─── Breadcrumb Navigation ────────────────────────────────────── */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs font-sans text-[#6e757c]">
        <Link href="/" className="hover:text-[#3e454c] transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3 h-3 text-[#d0d5da]" />
        <Link
          href={`/shop/${product.category.slug}`}
          className="hover:text-[#3e454c] transition-colors capitalize"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="w-3 h-3 text-[#d0d5da]" />
        <span className="text-[#3e454c] font-medium truncate max-w-[150px] sm:max-w-xs">{product.title}</span>
      </nav>

      {/* ─── Main Product Layout ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-start">
        {/* Left Column: Visual Gallery (6 Columns) */}
        <div className="lg:col-span-6 space-y-4">
          {/* Main Primary Image (Balanced height, full product visible without cropping) */}
          <div className="relative aspect-square max-h-[420px] sm:max-h-[480px] lg:max-h-[520px] w-full overflow-hidden rounded-[15px] bg-white p-3 sm:p-4 border border-[#eaeaea] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.14)]">
            <div className="relative w-full h-full rounded-[10px] overflow-hidden bg-white">
              {activeImage ? (
                <Image
                  src={activeImage}
                  alt={getImageAltText(
                    activeImageObj?.altText,
                    activeImageIndex,
                    activeImageObj?.isPrimary ?? activeImageIndex === 0
                  )}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#6e757c] text-xs font-sans">
                  Image Not Available
                </div>
              )}

              {/* Badges */}
              <div className="absolute top-2 left-2 flex flex-col gap-1.5 pointer-events-none">
                {!product.isAvailable && (
                  <span className="px-2.5 py-1 bg-[#3e454c] text-white text-[10px] uppercase tracking-widest font-sans font-medium rounded">
                    Sold Out
                  </span>
                )}
                {product.isFeatured && product.isAvailable && (
                  <span className="px-2.5 py-1 bg-[#e5bc41] text-[#3e454c] text-[10px] uppercase tracking-widest font-sans font-semibold rounded">
                    Featured
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Thumbnail Strip */}
          {imagesList.length > 1 && (
            <div className="flex items-center gap-2.5 pt-1 overflow-x-auto pb-1">
              {imagesList.map((img, idx) => {
                const isActive = activeImage === img.url;
                return (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setActiveImage(img.url)}
                    className={`relative w-16 h-20 shrink-0 rounded overflow-hidden border transition-all ${
                      isActive
                        ? 'border-brand-onyx ring-1 ring-brand-onyx'
                        : 'border-[#EAE8E5] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={img.url}
                      alt={getImageAltText(img.altText, idx, img.isPrimary)}
                      fill
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Sticky Product Details & Actions (6 Columns) */}
        <div className="lg:col-span-6 space-y-6 lg:sticky lg:top-24 bg-white p-4 sm:p-6 md:p-8 rounded-[15px] border border-[#eaeaea] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]">
          <div>
            <Link
              href={`/shop/${product.category.slug}`}
              className="text-[11px] uppercase tracking-wider text-brand-muted hover:text-brand-onyx transition-colors font-sans font-medium inline-block mb-1"
            >
              {product.category.name}
            </Link>
            <h1 className="text-2xl sm:text-3xl font-serif text-brand-onyx font-normal mb-2">
              {product.title}
            </h1>
            {product.shortDescription && (
              <p className="text-xs text-brand-muted font-sans leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            {/* Price Presentation */}
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="text-xl font-sans font-medium text-[#3e454c]">
                {formatPrice(currentPrice)}
              </span>
              {product.compareAtPriceUsd && product.compareAtPriceUsd > currentPrice && (
                <span className="text-sm font-sans text-[#6e757c] line-through">
                  {formatPrice(product.compareAtPriceUsd)}
                </span>
              )}
              <span className="text-xs text-[#6e757c] font-sans uppercase">
                {activeCurrency.currencyCode}
              </span>
            </div>
          </div>

          <div className="h-px w-full bg-[#EAE8E5]" />

          {/* Color Selection */}
          {availableColors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-sans">
                <span className="text-brand-onyx font-medium">
                  Color: <span className="text-brand-muted font-normal">{selectedColor}</span>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {availableColors.map((color) => {
                  const isSelected = selectedColor === color.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => handleColorChange(color.name)}
                      className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full border p-0.5 transition-all ${
                        isSelected
                          ? 'border-brand-onyx scale-105'
                          : 'border-transparent hover:scale-105'
                      }`}
                      title={color.name}
                      aria-label={`Select ${color.name}`}
                    >
                      <span
                        className="block w-full h-full rounded-full border border-black/10"
                        style={{ backgroundColor: color.hex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selection */}
          {sizesForColor.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-sans">
                <span className="text-brand-onyx font-medium">
                  Size: <span className="text-brand-muted font-normal">{selectedSize}</span>
                </span>
                {sizesForColor.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-brand-muted hover:text-brand-onyx transition-colors underline underline-offset-4 text-xs"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {sizesForColor.map((size) => {
                  const isSelected = selectedSize === size;
                  const variant = variantsForColor.find((v) => v.sizeValue === size);
                  const isVariantInStock = Boolean(variant?.isPurchasable);

                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!isVariantInStock}
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[44px] min-h-[40px] px-3.5 py-2 rounded text-xs font-sans transition-all relative ${
                        isSelected
                          ? 'bg-brand-onyx text-white font-medium'
                          : isVariantInStock
                          ? 'bg-[#F8F7F5] text-brand-onyx hover:bg-white border border-[#EAE8E5]'
                          : 'bg-[#F8F7F5]/50 text-brand-muted border border-[#EAE8E5]/50 cursor-not-allowed line-through opacity-60'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock Availability Indicator */}
          <div className="text-xs font-sans">
            {activeVariant ? (
              activeVariant.isPurchasable ? (
                activeVariant.stockQuantity <= 3 ? (
                  <span className="text-amber-700 font-medium">
                    Low Stock: Only {activeVariant.stockQuantity} remaining
                  </span>
                ) : (
                  <span className="text-emerald-700 font-medium">
                    In Stock &bull; Available to Order
                  </span>
                )
              ) : (
                <span className="text-neutral-500 font-medium">
                  Currently Sold Out in selected option
                </span>
              )
            ) : (
              <span className="text-neutral-500 font-medium">
                Option Unavailable
              </span>
            )}
          </div>

          {/* Quantity Selector */}
          <div className="space-y-2">
            <span className="text-xs font-sans text-brand-onyx font-medium block">
              Quantity
            </span>
            <div className="inline-flex items-center border border-[#EAE8E5] rounded bg-[#F8F7F5]">
              <button
                type="button"
                disabled={!isPurchasable}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 sm:p-2 text-brand-onyx hover:bg-white transition-colors disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-4 text-xs font-sans font-medium text-brand-onyx">
                {quantity}
              </span>
              <button
                type="button"
                disabled={!isPurchasable || (activeVariant ? quantity >= activeVariant.stockQuantity : false)}
                onClick={() => setQuantity((q) => q + 1)}
                className="p-2.5 sm:p-2 text-brand-onyx hover:bg-white transition-colors disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Actions: Add to Bag + WhatsApp */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={!isPurchasable || isCartLoading || isAdding}
              onClick={handleAddToBag}
              className={`w-full py-3.5 text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-all ${
                isPurchasable
                  ? 'bg-[#3e454c] text-[#e5bc41] hover:bg-[#2d3339] cursor-pointer'
                  : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
              }`}
            >
              <span>
                {!isPurchasable
                  ? 'Sold Out'
                  : isAdding || isCartLoading
                  ? 'Adding...'
                  : 'Add to Cart'}
              </span>
            </button>

            {cartError && (
              <p className="text-xs text-red-600 font-sans text-center">{cartError}</p>
            )}

            <WhatsAppCTA
              productTitle={product.title}
              orderPayload={
                activeVariant?.isPurchasable
                  ? {
                      productId: product.id,
                      variantId: activeVariant.id,
                      productTitle: product.title,
                      sku: activeVariant.sku,
                      colorName: selectedColor || undefined,
                      sizeValue: selectedSize || undefined,
                      quantity,
                      currencyCode: activeCurrency.currencyCode,
                      formattedPrice: formatPrice(currentPrice),
                      targetCountry: country,
                      productUrl: `${BRAND_CONFIG.url.replace(/\/$/, '')}/product/${product.slug}`,
                    }
                  : undefined
              }
              variantInfo={
                activeVariant?.isPurchasable
                  ? `SKU: ${activeVariant.sku}, Color: ${selectedColor || 'Standard'}, Size: ${selectedSize || 'Standard'}, Qty: ${quantity}, Price: ${formatPrice(currentPrice)} ${activeCurrency.currencyCode}`
                  : `Availability inquiry for ${product.title}${selectedColor ? ` (${selectedColor})` : ''} — Currently Sold Out`
              }
              className="w-full"
            />

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="w-full py-3 border border-[#e2e5e8] bg-[#f7f7f7] hover:bg-white text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#3e454c]' : ''}`} strokeWidth={1.5} />
              <span>{wishlisted ? 'Saved to Wishlist' : 'Save to Wishlist'}</span>
            </button>
          </div>

          {/* Toast Notification when Added to Bag */}
          {addedToast && (
            <div className="p-3 bg-[#F8F7F5] border border-emerald-600/40 rounded text-xs text-brand-onyx flex items-center justify-between animate-in fade-in">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Added {quantity} &times; <strong>{product.title}</strong> to bag</span>
              </div>
              <span className="text-[10px] text-brand-muted uppercase">Sample Action</span>
            </div>
          )}

          {/* Clean Informational Accordions */}
          <div className="divide-y divide-[#EAE8E5] border-y border-[#EAE8E5] pt-1 font-sans">
            {/* 1. Details & Verified Specifications */}
            <div className="py-3">
              <button
                type="button"
                onClick={() => toggleAccordion('details')}
                className="w-full flex items-center justify-between text-xs font-medium text-brand-onyx hover:text-brand-muted transition-colors text-left"
              >
                <h2 className="text-xs font-medium text-brand-onyx">Product Details</h2>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openAccordion === 'details' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'details' && (
                <div className="pt-2.5 pb-1 text-xs text-brand-muted leading-relaxed space-y-2">
                  <p>{product.description}</p>
                  <div className="pt-1 space-y-1">
                    {activeVariant?.sku && (
                      <p><strong>SKU:</strong> {activeVariant.sku}</p>
                    )}
                    {selectedColor && (
                      <p><strong>Color:</strong> {selectedColor}</p>
                    )}
                    {selectedSize && (
                      <p><strong>Size:</strong> {selectedSize}</p>
                    )}
                    <p>
                      <strong>Collection:</strong>{' '}
                      <Link
                        href={`/shop/${product.category.slug}`}
                        className="underline underline-offset-4 hover:text-brand-onyx transition-colors"
                      >
                        {product.category.name}
                      </Link>
                    </p>
                  </div>
                  {product.primaryMaterial && (
                    <p><strong>Primary Material:</strong> {product.primaryMaterial}</p>
                  )}
                  {product.hardwareFinish && (
                    <p><strong>Hardware Finish:</strong> {product.hardwareFinish}</p>
                  )}
                  {product.countryOfOrigin && (
                    <p><strong>Country of Origin:</strong> {product.countryOfOrigin}</p>
                  )}
                  {product.attributes && (
                    <div className="pt-1 space-y-1">
                      {product.attributes.closureType && (
                        <p><strong>Closure:</strong> {product.attributes.closureType}</p>
                      )}
                      {product.attributes.dimensionLengthCm && (
                        <p>
                          <strong>Dimensions:</strong> {product.attributes.dimensionLengthCm} &times;{' '}
                          {product.attributes.dimensionWidthCm || '-'} &times;{' '}
                          {product.attributes.dimensionHeightCm || '-'} cm
                        </p>
                      )}
                      {product.attributes.strapDropCm && (
                        <p><strong>Strap Drop:</strong> {product.attributes.strapDropCm} cm</p>
                      )}
                      {product.attributes.heelHeightMm && (
                        <p><strong>Heel Height:</strong> {product.attributes.heelHeightMm} mm</p>
                      )}
                      {product.attributes.toeStyle && (
                        <p><strong>Toe Style:</strong> {product.attributes.toeStyle}</p>
                      )}
                      {product.attributes.soleConstruction && (
                        <p><strong>Sole:</strong> {product.attributes.soleConstruction}</p>
                      )}
                    </div>
                  )}
                  {product.careInstructions && (
                    <p className="pt-1"><strong>Care:</strong> {product.careInstructions}</p>
                  )}
                </div>
              )}
            </div>

            {/* 2. Shipping & Delivery Information */}
            <div className="py-3">
              <button
                type="button"
                onClick={() => toggleAccordion('shipping')}
                className="w-full flex items-center justify-between text-xs font-medium text-brand-onyx hover:text-brand-muted transition-colors text-left"
              >
                <h2 className="text-xs font-medium text-brand-onyx">Shipping &amp; Delivery</h2>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openAccordion === 'shipping' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'shipping' && (
                <div className="pt-2.5 pb-1 text-xs text-brand-muted leading-relaxed space-y-1.5">
                  <p>
                    International shipping available to USA, United Kingdom, United Arab Emirates, and Canada.
                  </p>
                  <p>
                    Shipping information will be provided before orders open.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Related Products ─────────────────────────────────────────── */}
      {relatedProducts.length > 0 && (
        <section className="pt-12 border-t border-[#EAE8E5]">
          <div className="flex items-end justify-between mb-8 pb-3 border-b border-[#EAE8E5]">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-brand-muted font-sans font-medium block">
                Curated Selection
              </span>
              <h2 className="text-xl sm:text-2xl font-serif text-brand-onyx font-normal">
                Complementary Pieces
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {relatedProducts.map((item) => (
              <CatalogProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* ─── Size Guide Modal ─────────────────────────────────────────── */}
      {isSizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-[#EAE8E5] rounded-lg max-w-lg w-full p-6 shadow-xl relative">
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(false)}
              className="absolute top-4 right-4 p-1 text-brand-muted hover:text-brand-onyx"
              aria-label="Close size guide"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-serif text-brand-onyx mb-1">
              Size &amp; Fit Guide
            </h3>
            <p className="text-xs text-brand-muted mb-4 font-sans">
              Standard international footwear conversion reference.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE8E5] text-brand-muted uppercase text-[10px] tracking-wider">
                    <th className="py-2 px-3">EU</th>
                    <th className="py-2 px-3">US</th>
                    <th className="py-2 px-3">UK</th>
                    <th className="py-2 px-3">CM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE8E5] text-brand-onyx">
                  <tr>
                    <td className="py-2 px-3 font-medium">36</td>
                    <td className="py-2 px-3">5.5 - 6</td>
                    <td className="py-2 px-3">3.5</td>
                    <td className="py-2 px-3">23.0</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">37</td>
                    <td className="py-2 px-3">6.5</td>
                    <td className="py-2 px-3">4.5</td>
                    <td className="py-2 px-3">23.7</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">38</td>
                    <td className="py-2 px-3">7.5</td>
                    <td className="py-2 px-3">5.5</td>
                    <td className="py-2 px-3">24.4</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">39</td>
                    <td className="py-2 px-3">8.5</td>
                    <td className="py-2 px-3">6.5</td>
                    <td className="py-2 px-3">25.0</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">40</td>
                    <td className="py-2 px-3">9.5</td>
                    <td className="py-2 px-3">7.5</td>
                    <td className="py-2 px-3">25.7</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">41</td>
                    <td className="py-2 px-3">10.5</td>
                    <td className="py-2 px-3">8.5</td>
                    <td className="py-2 px-3">26.4</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="pt-4 mt-4 border-t border-[#EAE8E5] text-center">
              <button
                type="button"
                onClick={() => setIsSizeGuideOpen(false)}
                className="w-full py-2 bg-[#F8F7F5] border border-[#EAE8E5] text-xs font-sans uppercase tracking-wider rounded hover:bg-neutral-100 transition-colors"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Sticky Mobile Action Bar ─────────────────────────────────── */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE8E5] p-2.5 sm:p-3 flex items-center gap-2 shadow-lg">
        <button
          type="button"
          disabled={!isPurchasable || isCartLoading || isAdding}
          onClick={handleAddToBag}
          className={`flex-1 min-w-0 py-3 px-2 text-[11px] sm:text-xs font-sans uppercase tracking-wider font-medium rounded truncate ${
            isPurchasable
              ? 'bg-brand-onyx text-white'
              : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
          }`}
        >
          {!isPurchasable
            ? 'Sold Out'
            : isAdding || isCartLoading
            ? 'Adding...'
            : `Add to Cart • ${formatPrice(currentPrice)}`}
        </button>
        <WhatsAppCTA
          productTitle={product.title}
          variantInfo={`SKU: ${activeVariant?.sku || 'N/A'}, Color: ${selectedColor}, Size: ${selectedSize}`}
          className="px-3.5 py-3 shrink-0"
        />
      </div>
    </div>
    </div>
  );
}
