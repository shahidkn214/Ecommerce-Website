import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminCategoryInputSchema } from '@/lib/validators/adminSchemas';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid category ID.' } },
      { status: 400 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = AdminCategoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid category details.' } },
        { status: 422 }
      );
    }

    const input = parsed.data;
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    let { data: updated, error } = await db
      .from('categories')
      .update({
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        banner_image_url: input.bannerImageUrl || null,
        display_order: input.displayOrder,
        is_active: input.isActive,
        show_in_header: input.showInHeader,
        show_in_footer: input.showInFooter,
      })
      .eq('id', id)
      .select(
        'id, name, slug, description, banner_image_url, display_order, is_active, show_in_header, show_in_footer'
      )
      .maybeSingle();

    if (error && (error.message?.includes('show_in_header') || error.code === '42703')) {
      const fallback = await db
        .from('categories')
        .update({
          name: input.name,
          slug: input.slug,
          description: input.description || null,
          banner_image_url: input.bannerImageUrl || null,
          display_order: input.displayOrder,
          is_active: input.isActive,
        })
        .eq('id', id)
        .select('id, name, slug, description, banner_image_url, display_order, is_active')
        .maybeSingle();
      updated = fallback.data
        ? { ...fallback.data, show_in_header: false, show_in_footer: false }
        : null;
      error = fallback.error;
    }

    if (error || !updated) {
      return NextResponse.json(
        { success: false, error: { code: 'UPDATE_FAILED', message: 'Unable to update category.' } },
        { status: error?.code === '23505' ? 409 : 404 }
      );
    }

    revalidatePath('/', 'layout');
    revalidatePath(`/shop/${input.slug}`, 'page');
    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err) {
    console.error('[API PATCH /api/v1/admin/categories/[id]] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to update category.' } },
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
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid category ID.' } },
      { status: 400 }
    );
  }

  try {
    const adminClient = createAdminClient();

    // Pre-delete safety check: prevent deleting a category with assigned products
    const { count: productCount } = await adminClient
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if ((productCount ?? 0) > 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'CATEGORY_IN_USE',
            message: `Cannot delete this category because ${productCount} product${
              productCount === 1 ? ' is' : 's are'
            } assigned to it. Reassign or remove those products first.`,
          },
        },
        { status: 409 }
      );
    }

    const { error } = await adminClient.from('categories').delete().eq('id', id);

    if (error) {
      const msg =
        error.code === '23503'
          ? 'Cannot delete a category that has products assigned to it. Reassign or remove those products first.'
          : 'Unable to delete category.';
      return NextResponse.json(
        { success: false, error: { code: 'DELETE_FAILED', message: msg } },
        { status: error.code === '23503' ? 409 : 500 }
      );
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, data: { deleted: true } }, { status: 200 });
  } catch (err) {
    console.error('[API DELETE /api/v1/admin/categories/[id]] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to delete category.' } },
      { status: 500 }
    );
  }
}
