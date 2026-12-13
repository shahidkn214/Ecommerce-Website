import React from 'react';
import { getAdminOrdersList } from '@/lib/data/adminDashboard';
import { AdminOrdersClient } from './AdminOrdersClient';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const initialStatus = (sp?.status ?? '').trim();
  const { orders, error } = await getAdminOrdersList();

  return (
    <AdminOrdersClient
      initialOrders={orders}
      initialStatus={initialStatus}
      initialError={error}
    />
  );
}
