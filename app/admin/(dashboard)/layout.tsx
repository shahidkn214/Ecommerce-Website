import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/admin';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminSession();

  if (!admin) {
    redirect('/admin/login?error=unauthorized');
  }

  return <AdminShell admin={admin}>{children}</AdminShell>;
}
