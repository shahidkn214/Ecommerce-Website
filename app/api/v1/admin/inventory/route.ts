import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { computeInventoryStatus, type InventoryStatus } from '@/lib/inventory/stockService';

export const dynamic = 'force-dynamic';

interface VariantInventoryRow {
  id: string;
  product_id: string;
  sku: string;
  color_name: string;
  color_hex: string;
  size_value: string;
  size_system: string;
  stock_quantity: number;
  low_stock_threshold: number;
  is_available: boolean;
  updated_at: string;
  product: {
    id: string;
    title: string;
    slug: string;
    status: string;
    category: { id: string; name: string; slug: string } | null;
    images: Array<{ image_url: string; is_primary: boolean; display_order: number }> | null;
  } | null;
}

export async function GET(request: NextRequest) {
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
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') ?? '').trim().toLowerCase();
    const statusFilter = (searchParams.get('status') ?? 'all').toLowerCase();

    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { data, error } = (await db
      .from('product_variants')
      .select(
        `
        id, product_id, sku, color_name, color_hex, size_value, size_system,
        stock_quantity, low_stock_threshold, is_available, updated_at,
        product:products!inner(
          id, title, slug, status,
          category:categories(id, name, slug),
          images:product_images(image_url, is_primary, display_order)
        )
      `
      )
      .order('updated_at', { ascending: false })) as {
      data: VariantInventoryRow[] | null;
      error: { message: string } | null;
    };

    if (error) {
      return NextResponse.json(
        { success: false, error: { code: 'QUERY_FAILED', message: 'Unable to load inventory.' } },
        { status: 500 }
      );
    }

    const rows = data ?? [];
    const distinctProducts = new Set<string>();
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalUnits = 0;

    const normalized = rows.map((row) => {
      const stockQuantity = Number(row.stock_quantity ?? 0);
      const lowStockThreshold = Number(row.low_stock_threshold ?? 3);
      const stockStatus: InventoryStatus = computeInventoryStatus(
        stockQuantity,
        lowStockThreshold
      );

      distinctProducts.add(row.product_id);
      totalUnits += stockQuantity;
      if (stockStatus === 'OUT_OF_STOCK') outOfStockCount += 1;
      else if (stockStatus === 'LOW_STOCK') lowStockCount += 1;
      else inStockCount += 1;

      const sortedImages = [...(row.product?.images ?? [])].sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return (a.display_order ?? 0) - (b.display_order ?? 0);
      });

      return {
        variantId: row.id,
        productId: row.product_id,
        productTitle: row.product?.title ?? 'Untitled Product',
        productSlug: row.product?.slug ?? '',
        productStatus: row.product?.status ?? 'DRAFT',
        categoryName: row.product?.category?.name ?? 'Uncategorized',
        primaryImage: sortedImages[0]?.image_url ?? null,
        sku: row.sku,
        colorName: row.color_name,
        colorHex: row.color_hex,
        sizeValue: row.size_value,
        sizeSystem: row.size_system,
        stockQuantity,
        lowStockThreshold,
        isAvailable: Boolean(row.is_available),
        stockStatus,
        updatedAt: row.updated_at,
      };
    });

    const filtered = normalized.filter((item) => {
      if (statusFilter === 'in_stock' && item.stockStatus !== 'IN_STOCK') return false;
      if (statusFilter === 'low_stock' && item.stockStatus !== 'LOW_STOCK') return false;
      if (statusFilter === 'out_of_stock' && item.stockStatus !== 'OUT_OF_STOCK') return false;

      if (search) {
        const haystack = [
          item.productTitle,
          item.sku,
          item.colorName,
          item.sizeValue,
          item.categoryName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          summary: {
            totalProducts: distinctProducts.size,
            totalVariants: rows.length,
            inStockCount,
            lowStockCount,
            outOfStockCount,
            totalUnits,
          },
          items: filtered,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API GET /api/v1/admin/inventory] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to load inventory.' } },
      { status: 500 }
    );
  }
}
