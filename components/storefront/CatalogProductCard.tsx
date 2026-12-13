'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShoppingCart } from 'lucide-react';
import { ProductCardData } from '@/types/product.types';
import { Perspective3DCard } from './Perspective3DCard';
import { useCurrency } from './CurrencyContext';
import { useWishlist } from './WishlistContext';

interface CatalogProductCardProps {
  product: ProductCardData;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
}

export function CatalogProductCard({
  product,
  isWishlisted: isWishlistedProp,
  onToggleWishlist: onToggleWishlistProp,
}: CatalogProductCardProps) {
  const { formatPrice } = useCurrency();
  const { isWishlisted: checkWishlisted, toggleWishlist } = useWishlist();
  const isWishlisted = isWishlistedProp ?? checkWishlisted(product.id);
  const handleToggleWishlist = onToggleWishlistProp ?? toggleWishlist;
  return (
    <Perspective3DCard
      maxTilt={5}
      scaleOnHover={1.015}
      glareOpacity={0.12}
      className="rounded-[15px] shadow-xs hover:shadow-[0_20px_44px_-12px_rgba(62,69,76,0.2)] transition-shadow"
    >
      <div className="group bg-white rounded-[15px] p-2.5 sm:p-[15px] flex flex-col">
      {/* Top Image Box (.box-up) */}
      <div className="relative h-[180px] min-[430px]:h-[210px] sm:h-[270px] w-full overflow-hidden rounded-t-[10px] bg-white">
        <Link href={`/product/${product.slug}`} prefetch={true} className="block w-full h-full">
          {product.primaryImage ? (
            <Image
              src={product.primaryImage}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover object-center transition-all duration-700 group-hover:opacity-35 group-hover:blur-[4px] group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#3e454c]/60 text-xs font-sans">
              No Image Available
            </div>
          )}
        </Link>

        {/* Status Badges */}
        <div className="absolute top-2.5 left-2.5 z-20 flex flex-col gap-1 pointer-events-none">
          {!product.isAvailable && (
            <span className="px-2 py-0.5 bg-[#3e454c] text-white text-[10px] uppercase tracking-wider font-sans rounded">
              Sold Out
            </span>
          )}
          {product.isFeatured && product.isAvailable && (
            <span className="px-2 py-0.5 bg-[#e5bc41] text-[#3e454c] text-[10px] uppercase tracking-wider font-sans font-semibold rounded">
              Featured
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          onClick={(e) => {
            e.preventDefault();
            handleToggleWishlist(product.id);
          }}
          className={`absolute top-2.5 right-2.5 z-20 p-2 rounded-full transition-all ${
            isWishlisted
              ? 'bg-white text-[#3e454c] shadow-xs'
              : 'bg-white/90 text-[#3e454c] opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:bg-white'
          }`}
          aria-label={isWishlisted ? 'Remove from saved items' : 'Save to wishlist'}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#3e454c]' : ''}`} strokeWidth={1.5} />
        </button>

        {/* Sliding Product Title Bar (.img-info) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[22px] z-10 text-center transition-all duration-500 ease-out group-hover:bottom-[105px]">
          <span className="block w-full bg-[#3e454c] text-[#fbfbfb] text-[13px] font-sans py-1.5 px-2 truncate">
            {product.title}
          </span>
        </div>

        {/* Hover Category Reveal (.a-size) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-[44px] z-10 text-center text-[11px] text-[#3e454c] opacity-0 group-hover:opacity-100 transition-all duration-500 delay-100">
          {product.categoryName}
        </div>
      </div>

      {/* Bottom Action Bar (.box-down) */}
      <Link
        href={`/product/${product.slug}`}
        prefetch={true}
        className="relative h-[56px] w-full overflow-hidden border-t border-[#f0f0f0] flex items-center justify-center"
      >
        <span className="absolute inset-0 bg-[#3e454c] -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out" />
        <span className="relative z-10 text-sm font-sans font-semibold text-[#3e454c] group-hover:opacity-0 transition-opacity duration-300">
          {formatPrice(product.basePriceUsd)}
        </span>
        <span className="absolute z-10 inline-flex items-center gap-2 text-xs font-sans uppercase tracking-wider font-semibold text-[#e5bc41] opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>{product.isAvailable ? 'Add To Cart' : 'View Piece'}</span>
        </span>
      </Link>
      </div>
    </Perspective3DCard>
  );
}
