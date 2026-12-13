import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ProductWithRelations, FormattedProductDetail } from '@/types/product.types';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{
    slug: string;
  }>;
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { slug } = await context.params;

    if (!slug || typeof slug !== 'string' || slug.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'A valid product slug parameter is required.',
          },
        },
        { status: 400 }
      );
    }

    const cleanSlug = slug.trim();
    const supabase = await createClient();

    // Query product by slug, filtering for active products and active categories
    const { data, error } = await supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        title,
        slug,
        short_description,
        description,
        base_price_usd,
        compare_at_price_usd,
        primary_material,
        hardware_finish,
        country_of_origin,
        care_instructions,
        is_featured,
        status,
        meta_title,
        meta_description,
        created_at,
        updated_at,
        category:categories!inner(
          id,
          name,
          slug,
          description,
          parent_id,
          display_order,
          banner_image_url,
          is_active,
          created_at,
          updated_at
        ),
        variants:product_variants(
          id,
          product_id,
          sku,
          barcode,
          color_name,
          color_hex,
          size_value,
          size_system,
          stock_quantity,
          low_stock_threshold,
          price_override_usd,
          weight_grams,
          is_available,
          created_at,
          updated_at
        ),
        images:product_images(
          id,
          product_id,
          variant_id,
          image_url,
          alt_text,
          display_order,
          is_primary,
          created_at
        ),
        attributes:category_attributes(
          id,
          product_id,
          dimension_length_cm,
          dimension_width_cm,
          dimension_height_cm,
          strap_drop_cm,
          handle_drop_cm,
          closure_type,
          compartments_count,
          heel_height_mm,
          toe_style,
          insole_material,
          sole_construction,
          extra_attributes
        )
      `
      )
      .eq('slug', cleanSlug)
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true)
      .maybeSingle();

    if (error) {
      console.error('[API /api/v1/products/[slug]] Database error occurred');
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An error occurred while retrieving product details.',
          },
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: `Product with slug '${cleanSlug}' was not found or is unavailable.`,
          },
        },
        { status: 404 }
      );
    }

    const product = data as unknown as ProductWithRelations;

    // Sort images by display_order ascending
    const sortedImages = [...(product.images || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );

    // Format images safely without leaking internal fields
    const formattedImages = sortedImages.map((img) => ({
      id: img.id,
      url: img.image_url,
      altText: img.alt_text,
      isPrimary: Boolean(img.is_primary),
      displayOrder: img.display_order,
      variantId: img.variant_id,
    }));

    // Format variants with stock, availability and purchasability
    // A variant is purchasable only when is_available === true AND stock_quantity > 0
    const formattedVariants = (product.variants || []).map((v) => {
      const isAvailable = Boolean(v.is_available);
      const isPurchasable = isAvailable && v.stock_quantity > 0;
      const basePrice = Number(product.base_price_usd);
      const overridePrice = v.price_override_usd !== null ? Number(v.price_override_usd) : null;
      const effectivePrice = overridePrice !== null ? overridePrice : basePrice;

      return {
        id: v.id,
        sku: v.sku,
        colorName: v.color_name,
        colorHex: v.color_hex,
        sizeValue: v.size_value,
        sizeSystem: v.size_system,
        stockQuantity: v.stock_quantity,
        isAvailable,
        isPurchasable,
        priceOverrideUsd: overridePrice,
        effectivePriceUsd: effectivePrice,
      };
    });

    // Product is available overall if any variant is purchasable
    const isOverallAvailable = formattedVariants.some((v) => v.isPurchasable);

    // Format attributes
    const rawAttrs = product.attributes;
    const formattedAttributes = rawAttrs
      ? {
          dimensionLengthCm: rawAttrs.dimension_length_cm !== null ? Number(rawAttrs.dimension_length_cm) : null,
          dimensionWidthCm: rawAttrs.dimension_width_cm !== null ? Number(rawAttrs.dimension_width_cm) : null,
          dimensionHeightCm: rawAttrs.dimension_height_cm !== null ? Number(rawAttrs.dimension_height_cm) : null,
          strapDropCm: rawAttrs.strap_drop_cm !== null ? Number(rawAttrs.strap_drop_cm) : null,
          handleDropCm: rawAttrs.handle_drop_cm !== null ? Number(rawAttrs.handle_drop_cm) : null,
          closureType: rawAttrs.closure_type,
          compartmentsCount: rawAttrs.compartments_count,
          heelHeightMm: rawAttrs.heel_height_mm,
          toeStyle: rawAttrs.toe_style,
          insoleMaterial: rawAttrs.insole_material,
          soleConstruction: rawAttrs.sole_construction,
          extraAttributes: rawAttrs.extra_attributes,
        }
      : null;

    const formattedProduct: FormattedProductDetail = {
      id: product.id,
      title: product.title,
      slug: product.slug,
      shortDescription: product.short_description,
      description: product.description,
      basePriceUsd: Number(product.base_price_usd),
      compareAtPriceUsd: product.compare_at_price_usd !== null ? Number(product.compare_at_price_usd) : null,
      primaryMaterial: product.primary_material,
      hardwareFinish: product.hardware_finish,
      countryOfOrigin: product.country_of_origin,
      careInstructions: product.care_instructions,
      isFeatured: Boolean(product.is_featured),
      isAvailable: isOverallAvailable,
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug,
        description: product.category.description,
      },
      attributes: formattedAttributes,
      variants: formattedVariants,
      images: formattedImages,
      createdAt: product.created_at,
      updatedAt: product.updated_at,
    };

    return NextResponse.json(
      {
        success: true,
        data: formattedProduct,
        meta: {
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API /api/v1/products/[slug]] Unexpected error occurred');
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred while processing your request.',
        },
      },
      { status: 500 }
    );
  }
}
