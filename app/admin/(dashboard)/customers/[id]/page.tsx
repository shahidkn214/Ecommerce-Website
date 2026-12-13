import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAdminCustomerDetail } from '@/lib/data/adminDashboard';
import { AdminCustomerDetailClient } from './AdminCustomerDetailClient';

export const dynamic = 'force-dynamic';

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getAdminCustomerDetail(id);

  if (result.notFound) {
    notFound();
  }

  if (result.error || !result.detail) {
    return (
      <div className="bg-white p-6 rounded-[15px] border border-red-200 space-y-3 text-xs font-sans">
        <p className="text-red-700">{result.error || 'Unable to load customer details.'}</p>
        <Link href="/admin/customers" className="text-[#3e454c] underline font-semibold">
          Back to Customers
        </Link>
      </div>
    );
  }

  return <AdminCustomerDetailClient detail={result.detail} />;
}
