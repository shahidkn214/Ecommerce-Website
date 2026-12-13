import React from 'react';
import { getAdminCategoriesList } from '@/lib/data/adminDashboard';
import { AdminCategoriesClient } from './AdminCategoriesClient';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const { categories, error } = await getAdminCategoriesList();
  return <AdminCategoriesClient initialCategories={categories} initialError={error} />;
}
