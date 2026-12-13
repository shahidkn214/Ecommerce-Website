import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminProductInputSchema } from '@/lib/validators/adminSchemas';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVICE_ROLE_MISSING',
          message: 'SUPABASE_SERVICE_ROLE_KEY is required on the server.',
        },
      },
      { status: 503 }
    );
  }

  try {
    const search = (request.nextUrl.searchParams.get('search') || '').trim();
    const status = (request.nextUrl.searchParams.get('status') || '').trim().toUpperCase();

    const adminClient = createAdminClient();
    let query = adminClient
      .from('products')
      .select(
        `
        id, title, slug, base_price_usd, compare_at_price_usd, status, is_featured, created_at, updated_at,
        category:categories(id, name, slug),
        variants:product_variants(id, sku, stock_quantity, is_available),
        images:product_images(id, image_url, is_primary, display_order)
      `
      )
      .order('created_at', { ascending: false });

    if (status === 'DRAFT' || status === 'ACTIVE' || status === 'ARCHIVED') {
      query = query.eq('status', status);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,slug.ilike.%${search}%`);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'QUERY_FAILED', message: 'Unable to load products.' },
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: data ?? [] }, { status: 200 });
  } catch (err) {
    console.error('[API GET /api/v1/admin/products] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load products.' },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVICE_ROLE_MISSING',
          message: 'SUPABASE_SERVICE_ROLE_KEY is required on the server.',
        },
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = AdminProductInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please review the highlighted product fields.',
            details: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              issue: i.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const input = parsed.data;
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    // 1. Insert product
    const { data: createdProduct, error: productErr } = await db
      .from('products')
      .insert({
        category_id: input.categoryId,
        title: input.title,
        slug: input.slug,
        short_description: input.shortDescription || null,
        description: input.description,
        base_price_usd: input.basePriceUsd,
        compare_at_price_usd: input.compareAtPriceUsd ?? null,
        primary_material: input.primaryMaterial || null,
        hardware_finish: input.hardwareFinish || null,
        country_of_origin: input.countryOfOrigin || null,
        care_instructions: input.careInstructions || null,
        is_featured: input.isFeatured,
        status: input.status,
        meta_title: input.metaTitle || null,
        meta_description: input.metaDescription || null,
      })
      .select('id, slug')
      .single();

    if (productErr || !createdProduct) {
      const msg =
        productErr?.code === '23505'
          ? 'A product with this slug already exists.'
          : productErr?.message || 'Unable to create product.';
      return NextResponse.json(
        { success: false, error: { code: 'INSERT_FAILED', message: msg } },
        { status: productErr?.code === '23505' ? 409 : 500 }
      );
    }

    const productId = createdProduct.id as string;

    // 2. Insert variants
    const variantRows = input.variants.map((v) => ({
      product_id: productId,
      sku: v.sku,
      barcode: v.barcode || null,
      color_name: v.colorName,
      color_hex: v.colorHex,
      size_value: v.sizeValue,
      size_system: v.sizeSystem,
      stock_quantity: v.stockQuantity,
      low_stock_threshold: v.lowStockThreshold,
      price_override_usd: v.priceOverrideUsd ?? null,
      weight_grams: v.weightGrams,
      is_available: v.isAvailable,
    }));

    const { error: variantsErr } = await db.from('product_variants').insert(variantRows);
    if (variantsErr) {
      // Roll back product if variants fail (e.g. duplicate SKU)
      await db.from('products').delete().eq('id', productId);
      const msg =
        variantsErr.code === '23505'
          ? 'Duplicate variant SKU or color/size combination detected.'
          : variantsErr.message || 'Unable to save product variants.';
      return NextResponse.json(
        { success: false, error: { code: 'VARIANT_INSERT_FAILED', message: msg } },
        { status: variantsErr.code === '23505' ? 409 : 500 }
      );
    }

    // 3. Insert images (ensure at most one primary image if any exist)
    if (input.images.length > 0) {
      const hasPrimary = input.images.some((img) => img.isPrimary);
      const imageRows = input.images.map((img, idx) => ({
        product_id: productId,
        image_url: img.imageUrl,
        alt_text: img.altText,
        display_order: idx,
        is_primary: hasPrimary ? img.isPrimary : idx === 0,
      }));

      const { error: imgErr } = await db.from('product_images').insert(imageRows);
      if (imgErr) {
        await db.from('products').delete().eq('id', productId);
        return NextResponse.json(
          {
            success: false,
            error: { code: 'IMAGE_INSERT_FAILED', message: 'Unable to save product images.' },
          },
          { status: 500 }
        );
      }
    }

    revalidatePath('/', 'layout');
    revalidatePath(`/product/${createdProduct.slug}`, 'page');
    revalidatePath('/shop/[slug]', 'page');
    return NextResponse.json(
      { success: true, data: { id: productId, slug: createdProduct.slug } },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API POST /api/v1/admin/products] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to create product.' },
      },
      { status: 500 }
    );
  }
}
