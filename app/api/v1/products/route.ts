import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ProductListQuerySchema } from '@/lib/validators/productSchemas';
import { ProductWithRelations, ProductCardData } from '@/types/product.types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Validate query parameters using Zod
    const queryParams = {
      category: searchParams.get('category') || undefined,
      search: searchParams.get('search') || undefined,
      sort: searchParams.get('sort') || undefined,
      page: searchParams.get('page') || undefined,
      pageSize: searchParams.get('pageSize') || undefined,
    };

    const parsed = ProductListQuerySchema.safeParse(queryParams);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters provided.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              issue: issue.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const { category, search, sort, page, pageSize } = parsed.data;

    // 2. Initialize server Supabase client
    const supabase = await createClient();

    // 3. Build query for active products with relations
    // We select products joined with categories, variants, images, and category_attributes
    let query = supabase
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
      `,
        { count: 'exact' }
      )
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true);

    // 4. Apply Category Filter
    if (category) {
      query = query.eq('category.slug', category);
    }

    // 5. Apply Search Filter (search in product title)
    // Clean and sanitize search input to prevent SQL/regex injection or syntax breaks
    if (search && search.trim() !== '') {
      const sanitizedSearch = search.trim().replace(/[\\%_]/g, '\\$&');
      query = query.ilike('title', `%${sanitizedSearch}%`);
    }

    // 6. Apply Sorting
    if (sort) {
      if (sort === 'newest') {
        query = query.order('created_at', { ascending: false });
      } else if (sort === 'price_asc') {
        query = query.order('base_price_usd', { ascending: true });
      } else if (sort === 'price_desc') {
        query = query.order('base_price_usd', { ascending: false });
      }
    } else {
      // Default sort by created_at descending
      query = query.order('created_at', { ascending: false });
    }

    // 7. Apply Database-level Pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    // 8. Execute Query
    const { data, error, count } = await query;

    if (error) {
      // Log error internally for monitoring without leaking table/column details to client
      console.error('[API /api/v1/products] Database error occurred');
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An error occurred while retrieving products. Please try again later.',
          },
        },
        { status: 500 }
      );
    }

    const rawProducts = (data || []) as unknown as ProductWithRelations[];
    const totalItems = count ?? rawProducts.length;
    const totalPages = Math.ceil(totalItems / pageSize) || 1;

    // 9. Format response data
    // Compute availability based on actual variant records:
    // true if at least one variant has is_available === true AND stock_quantity > 0
    const formattedProducts: ProductCardData[] = rawProducts.map((product) => {
      // Sort images by display_order ascending
      const sortedImages = [...(product.images || [])].sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
      );
      const primaryImg =
        sortedImages.find((img) => img.is_primary)?.image_url ||
        sortedImages[0]?.image_url ||
        '';
      const secondaryImg =
        sortedImages.find((img) => !img.is_primary)?.image_url ||
        sortedImages[1]?.image_url ||
        null;

      // Deduplicate colors from variants
      const colorMap = new Map<string, string>();
      (product.variants || []).forEach((v) => {
        if (v.color_name && v.color_hex && !colorMap.has(v.color_name)) {
          colorMap.set(v.color_name, v.color_hex);
        }
      });
      const colors = Array.from(colorMap.entries()).map(([name, hex]) => ({
        name,
        hex,
      }));

      // Calculate availability: true if any variant is available with positive stock
      const isAvailable = (product.variants || []).some(
        (v) => v.is_available === true && v.stock_quantity > 0
      );

      return {
        id: product.id,
        title: product.title,
        slug: product.slug,
        categoryName: product.category?.name || '',
        categorySlug: product.category?.slug || '',
        basePriceUsd: Number(product.base_price_usd),
        compareAtPriceUsd: product.compare_at_price_usd
          ? Number(product.compare_at_price_usd)
          : null,
        primaryImage: primaryImg,
        secondaryImage: secondaryImg,
        colors,
        isAvailable,
        isFeatured: Boolean(product.is_featured),
      };
    });

    return NextResponse.json(
      {
        success: true,
        data: formattedProducts,
        meta: {
          timestamp: new Date().toISOString(),
          pagination: {
            page,
            limit: pageSize,
            totalItems,
            totalPages,
          },
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API /api/v1/products] Unexpected error occurred');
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
