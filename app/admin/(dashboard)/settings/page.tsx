import React from 'react';
import { getAdminStoreSettingsData } from '@/lib/data/adminDashboard';
import { AdminSettingsClient } from './AdminSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { data, error } = await getAdminStoreSettingsData();
  return <AdminSettingsClient initialData={data} initialError={error} />;
}
