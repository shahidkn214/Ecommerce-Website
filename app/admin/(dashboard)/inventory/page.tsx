import React from 'react';
import { getAdminInventoryData } from '@/lib/data/adminDashboard';
import { AdminInventoryClient } from './AdminInventoryClient';

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  const { items, summary, error } = await getAdminInventoryData();

  return (
    <AdminInventoryClient
      initialItems={items}
      initialSummary={summary}
      initialError={error}
    />
  );
}
