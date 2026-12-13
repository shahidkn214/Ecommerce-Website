import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminProductInputSchema } from '@/lib/validators/adminSchemas';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request: NextRequest, context: RouteContext) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVICE_ROLE_MISSING', message: 'SUPABASE_SERVICE_ROLE_KEY is required.' },
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid product ID.' } },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from('products')
    .select(
      `
      *,
      variants:product_variants(*),
      images:product_images(*)
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Product not found.' } },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data }, { status: 200 });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVICE_ROLE_MISSING', message: 'SUPABASE_SERVICE_ROLE_KEY is required.' },
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid product ID.' } },
      { status: 400 }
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

    // 1. Update core product
    const { data: updated, error: updateErr } = await db
      .from('products')
      .update({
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
      .eq('id', id)
      .select('id, slug')
      .maybeSingle();

    if (updateErr || !updated) {
      const msg =
        updateErr?.code === '23505'
          ? 'A product with this slug already exists.'
          : 'Unable to update product.';
      return NextResponse.json(
        { success: false, error: { code: 'UPDATE_FAILED', message: msg } },
        { status: updateErr?.code === '23505' ? 409 : 404 }
      );
    }

    // 2. Sync variants (update existing, insert new, delete removed)
    const { data: existingVariants } = (await db
      .from('product_variants')
      .select('id')
      .eq('product_id', id)) as { data: Array<{ id: string }> | null };

    const incomingIds = new Set(
      input.variants.map((v) => v.id).filter((x): x is string => Boolean(x))
    );
    const toDeleteIds = (existingVariants ?? [])
      .map((v) => v.id)
      .filter((vid) => !incomingIds.has(vid));

    if (toDeleteIds.length > 0) {
      await db.from('product_variants').delete().in('id', toDeleteIds).eq('product_id', id);
    }

    for (const v of input.variants) {
      const payload = {
        product_id: id,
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
      };
      if (v.id) {
        await db.from('product_variants').update(payload).eq('id', v.id).eq('product_id', id);
      } else {
        await db.from('product_variants').insert(payload);
      }
    }

    // 3. Replace images cleanly
    await db.from('product_images').delete().eq('product_id', id);
    if (input.images.length > 0) {
      const hasPrimary = input.images.some((img) => img.isPrimary);
      const imageRows = input.images.map((img, idx) => ({
        product_id: id,
        image_url: img.imageUrl,
        alt_text: img.altText,
        display_order: idx,
        is_primary: hasPrimary ? img.isPrimary : idx === 0,
      }));
      await db.from('product_images').insert(imageRows);
    }

    revalidatePath('/', 'layout');
    revalidatePath(`/product/${updated.slug}`, 'page');
    revalidatePath('/shop/[slug]', 'page');
    return NextResponse.json(
      { success: true, data: { id, slug: updated.slug } },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API PATCH /api/v1/admin/products/[id]] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to update product.' },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVICE_ROLE_MISSING', message: 'SUPABASE_SERVICE_ROLE_KEY is required.' },
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid product ID.' } },
      { status: 400 }
    );
  }

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.from('products').delete().eq('id', id);

    if (error) {
      const msg =
        error.code === '23503'
          ? 'Cannot delete a product linked to existing orders. Archive it instead.'
          : 'Unable to delete product.';
      return NextResponse.json(
        { success: false, error: { code: 'DELETE_FAILED', message: msg } },
        { status: error.code === '23503' ? 409 : 500 }
      );
    }

    revalidatePath('/', 'layout');
    revalidatePath('/product/[slug]', 'page');
    revalidatePath('/shop/[slug]', 'page');
    return NextResponse.json({ success: true, data: { deleted: true } }, { status: 200 });
  } catch (err) {
    console.error('[API DELETE /api/v1/admin/products/[id]] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to delete product.' },
      },
      { status: 500 }
    );
  }
}
