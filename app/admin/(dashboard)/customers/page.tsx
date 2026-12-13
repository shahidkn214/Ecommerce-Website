import React from 'react';
import { getAdminCustomersList } from '@/lib/data/adminDashboard';
import { AdminCustomersClient } from './AdminCustomersClient';

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  const { items, summary, error } = await getAdminCustomersList();

  return (
    <AdminCustomersClient
      initialItems={items}
      initialSummary={summary}
      initialError={error}
    />
  );
}
