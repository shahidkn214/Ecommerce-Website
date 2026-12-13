import React from 'react';
import { getAdminProductsList } from '@/lib/data/adminDashboard';
import { AdminProductsClient } from './AdminProductsClient';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const { products, error } = await getAdminProductsList();
  return <AdminProductsClient initialProducts={products} initialError={error} />;
}
