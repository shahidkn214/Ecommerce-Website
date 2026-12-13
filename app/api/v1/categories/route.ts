import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CategoryRow } from '@/types/product.types';
import { FormattedCategory } from '@/types/category.types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await createClient();

    // Query active categories sorted by display_order ascending
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, description, parent_id, display_order, banner_image_url, is_active, created_at, updated_at')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('[API /api/v1/categories] Database error occurred');
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An error occurred while retrieving categories. Please try again later.',
          },
        },
        { status: 500 }
      );
    }

    const rawCategories = (data || []) as CategoryRow[];

    // Structure parent-child hierarchy if any parent_id exists
    const categoryMap = new Map<string, FormattedCategory>();
    const rootCategories: FormattedCategory[] = [];

    // Initialize mapped categories
    rawCategories.forEach((cat) => {
      categoryMap.set(cat.id, {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        parentId: cat.parent_id,
        displayOrder: cat.display_order,
        bannerImageUrl: cat.banner_image_url,
        isActive: cat.is_active,
        children: [],
      });
    });

    // Assemble hierarchical structure while preserving order
    rawCategories.forEach((cat) => {
      const item = categoryMap.get(cat.id);
      if (!item) return;

      if (cat.parent_id && categoryMap.has(cat.parent_id)) {
        const parent = categoryMap.get(cat.parent_id);
        parent?.children?.push(item);
      } else {
        rootCategories.push(item);
      }
    });

    return NextResponse.json(
      {
        success: true,
        data: rootCategories,
        meta: {
          timestamp: new Date().toISOString(),
          totalCategories: rawCategories.length,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API /api/v1/categories] Unexpected error occurred');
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
