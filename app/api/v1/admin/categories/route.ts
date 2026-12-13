import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminCategoryInputSchema } from '@/lib/validators/adminSchemas';

export const dynamic = 'force-dynamic';

export async function GET() {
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

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    let { data, error } = await db
      .from('categories')
      .select(
        'id, name, slug, description, banner_image_url, display_order, is_active, show_in_header, show_in_footer, created_at'
      )
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error && (error.message?.includes('show_in_header') || error.code === '42703')) {
      const fallback = await db
        .from('categories')
        .select('id, name, slug, description, banner_image_url, display_order, is_active, created_at')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true });
      data = (fallback.data ?? []).map((c: Record<string, unknown>) => ({
        ...c,
        show_in_header: false,
        show_in_footer: false,
      }));
      error = fallback.error;
    }

    if (error) {
      return NextResponse.json(
        { success: false, error: { code: 'QUERY_FAILED', message: 'Unable to load categories.' } },
        { status: 500 }
      );
    }

    // Fetch live product counts per category
    const { data: productRows } = (await db
      .from('products')
      .select('category_id')) as { data: Array<{ category_id: string }> | null };

    const countByCategory = new Map<string, number>();
    (productRows ?? []).forEach((p) => {
      countByCategory.set(p.category_id, (countByCategory.get(p.category_id) ?? 0) + 1);
    });

    const enriched = (data ?? []).map((c: Record<string, unknown>) => ({
      ...c,
      product_count: countByCategory.get(String(c.id)) ?? 0,
    }));

    return NextResponse.json({ success: true, data: enriched }, { status: 200 });
  } catch (err) {
    console.error('[API GET /api/v1/admin/categories] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to load categories.' } },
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
        error: { code: 'SERVICE_ROLE_MISSING', message: 'SUPABASE_SERVICE_ROLE_KEY is required.' },
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = AdminCategoryInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please check category fields.',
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

    let { data: created, error } = await db
      .from('categories')
      .insert({
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        banner_image_url: input.bannerImageUrl || null,
        display_order: input.displayOrder,
        is_active: input.isActive,
        show_in_header: input.showInHeader,
        show_in_footer: input.showInFooter,
      })
      .select(
        'id, name, slug, description, banner_image_url, display_order, is_active, show_in_header, show_in_footer'
      )
      .single();

    if (error && (error.message?.includes('show_in_header') || error.code === '42703')) {
      const fallback = await db
        .from('categories')
        .insert({
          name: input.name,
          slug: input.slug,
          description: input.description || null,
          banner_image_url: input.bannerImageUrl || null,
          display_order: input.displayOrder,
          is_active: input.isActive,
        })
        .select('id, name, slug, description, banner_image_url, display_order, is_active')
        .single();
      created = fallback.data
        ? { ...fallback.data, show_in_header: false, show_in_footer: false }
        : null;
      error = fallback.error;
    }

    if (error || !created) {
      const msg =
        error?.code === '23505'
          ? 'A category with this slug already exists.'
          : error?.message || 'Unable to create category.';
      return NextResponse.json(
        { success: false, error: { code: 'INSERT_FAILED', message: msg } },
        { status: error?.code === '23505' ? 409 : 500 }
      );
    }

    revalidatePath('/', 'layout');
    revalidatePath(`/shop/${input.slug}`, 'page');
    return NextResponse.json(
      { success: true, data: { ...created, product_count: 0 } },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API POST /api/v1/admin/categories] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to create category.' } },
      { status: 500 }
    );
  }
}
