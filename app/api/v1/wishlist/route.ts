import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { WishlistMutationSchema } from '@/lib/validators/accountSchemas';
import type { ProductCardData, ProductWithRelations } from '@/types/product.types';

export const dynamic = 'force-dynamic';

function formatWishlistProduct(p: ProductWithRelations): ProductCardData {
  const sortedImages = [...(p.images || [])].sort(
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

  const colorMap = new Map<string, string>();
  (p.variants || []).forEach((v) => {
    if (v.color_name && v.color_hex && !colorMap.has(v.color_name)) {
      colorMap.set(v.color_name, v.color_hex);
    }
  });
  const colors = Array.from(colorMap.entries()).map(([name, hex]) => ({
    name,
    hex,
  }));
  const isAvailable = (p.variants || []).some(
    (v) => v.is_available === true && v.stock_quantity > 0
  );

  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    categoryName: p.category?.name || '',
    categorySlug: p.category?.slug || '',
    basePriceUsd: Number(p.base_price_usd),
    compareAtPriceUsd: p.compare_at_price_usd
      ? Number(p.compare_at_price_usd)
      : null,
    primaryImage: primaryImg,
    secondaryImage: secondaryImg,
    colors,
    isAvailable,
    isFeatured: Boolean(p.is_featured),
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let productIds: string[] = [];

    if (user) {
      const { data: rows } = await (supabase
        .from('wishlists') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              order: (c: string, o: { ascending: boolean }) => Promise<{
                data: Array<{ product_id: string }> | null;
              }>;
            };
          };
        })
        .select('product_id')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      productIds = (rows || []).map((r) => r.product_id);
    } else {
      const rawIds = request.nextUrl.searchParams.get('ids') || '';
      productIds = rawIds
        .split(',')
        .map((s) => s.trim())
        .filter((s) => UUID_RE.test(s))
        .slice(0, 50);
    }

    if (productIds.length === 0) {
      return NextResponse.json(
        {
          success: true,
          data: {
            items: [],
            ownership: user ? 'authenticated' : 'guest',
          },
        },
        { status: 200 }
      );
    }

    const { data: products, error } = await supabase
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
          id, name, slug, description, parent_id, display_order, banner_image_url, is_active
        ),
        variants:product_variants(
          id, product_id, sku, barcode, color_name, color_hex, size_value, size_system,
          stock_quantity, low_stock_threshold, price_override_usd, weight_grams, is_available
        ),
        images:product_images(
          id, product_id, variant_id, image_url, alt_text, display_order, is_primary
        )
      `
      )
      .in('id', productIds)
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true);

    if (error) {
      return NextResponse.json(
        {
          success: true,
          data: {
            items: [],
            ownership: user ? 'authenticated' : 'guest',
          },
        },
        { status: 200 }
      );
    }

    const formatted = ((products || []) as unknown as ProductWithRelations[]).map(
      formatWishlistProduct
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          items: formatted,
          ownership: user ? 'authenticated' : 'guest',
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API GET /api/v1/wishlist] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load wishlist.' },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Please sign in to save items to your account wishlist.',
          },
        },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = WishlistMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid product ID.' },
        },
        { status: 422 }
      );
    }

    // Verify product is active in an active category
    const { data: activeProduct } = await supabase
      .from('products')
      .select('id, category:categories!inner(is_active)')
      .eq('id', parsed.data.productId)
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true)
      .maybeSingle();

    if (!activeProduct) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'PRODUCT_NOT_FOUND', message: 'Product is not available.' },
        },
        { status: 404 }
      );
    }

    await (supabase
      .from('wishlists') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string; ignoreDuplicates: boolean }
        ) => Promise<unknown>;
      })
      .upsert(
        {
          customer_id: user.id,
          product_id: parsed.data.productId,
        },
        { onConflict: 'customer_id,product_id', ignoreDuplicates: true }
      );

    return NextResponse.json(
      { success: true, data: { saved: true, productId: parsed.data.productId } },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API POST /api/v1/wishlist] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to save to wishlist.' },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
        },
        { status: 401 }
      );
    }

    const productId = request.nextUrl.searchParams.get('productId');

    if (productId) {
      await (supabase
        .from('wishlists') as unknown as {
          delete: () => {
            eq: (c: string, v: string) => {
              eq: (c2: string, v2: string) => Promise<unknown>;
            };
          };
        })
        .delete()
        .eq('customer_id', user.id)
        .eq('product_id', productId);
    } else {
      await (supabase
        .from('wishlists') as unknown as {
          delete: () => { eq: (c: string, v: string) => Promise<unknown> };
        })
        .delete()
        .eq('customer_id', user.id);
    }

    return NextResponse.json(
      { success: true, data: { cleared: !productId } },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API DELETE /api/v1/wishlist] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to update wishlist.' },
      },
      { status: 500 }
    );
  }
}
