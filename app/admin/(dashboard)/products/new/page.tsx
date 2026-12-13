import React from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProductForm, type AdminCategoryOption } from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

export default async function NewAdminProductPage() {
  let categories: AdminCategoryOption[] = [];

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const adminClient = createAdminClient();
      const { data } = await adminClient
        .from('categories')
        .select('id, name, slug')
        .order('display_order', { ascending: true });
      categories = (data ?? []) as AdminCategoryOption[];
    } catch (err) {
      console.error('[NewAdminProductPage] Failed loading categories:', err);
    }
  }

  return <ProductForm categories={categories} />;
}
