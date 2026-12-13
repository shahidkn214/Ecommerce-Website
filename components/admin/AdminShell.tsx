'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Layers,
  Boxes,
  ShoppingBag,
  Users,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { AdminSession } from '@/lib/auth/admin';

interface AdminShellProps {
  admin: AdminSession;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Products', href: '/admin/products', icon: Package, exact: false },
  { label: 'Add Product', href: '/admin/products/new', icon: PlusCircle, exact: true },
  { label: 'Categories', href: '/admin/categories', icon: Layers, exact: false },
  { label: 'Inventory', href: '/admin/inventory', icon: Boxes, exact: false },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag, exact: false },
  { label: 'Customers', href: '/admin/customers', icon: Users, exact: false },
  { label: 'Settings', href: '/admin/settings', icon: Settings, exact: false },
];

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/admin/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const renderNav = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full justify-between p-5 bg-[#3e454c] text-white">
      <div className="space-y-6">
        <div className="pb-4 border-b border-white/15">
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#e5bc41] font-sans font-semibold block">
            Maison Élan
          </span>
          <h2 className="font-serif text-xl text-white mt-0.5">Admin Suite</h2>
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href) && pathname !== '/admin/products/new';
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-sans font-medium transition-colors ${
                  active
                    ? 'bg-[#e5bc41] text-[#3e454c] font-semibold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/15">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-sans text-white/75 hover:text-[#e5bc41] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Live Storefront</span>
          </Link>
        </div>
      </div>

      <div className="pt-5 border-t border-white/15 space-y-3">
        <div className="px-2 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#e5bc41] font-sans font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="uppercase tracking-wider">{admin.role}</span>
          </div>
          <p className="text-xs text-white/85 font-sans truncate">{admin.email}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-sans uppercase tracking-wider font-semibold transition-colors disabled:opacity-50"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f7f7] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderNav()}
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#3e454c] text-white px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-1.5 text-white hover:text-[#e5bc41]"
            aria-label="Open admin menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg tracking-wide">Maison Élan Admin</span>
        </div>
        <Link
          href="/admin/products/new"
          className="px-3 py-1.5 rounded bg-[#e5bc41] text-[#3e454c] text-[11px] font-sans font-semibold uppercase tracking-wider"
        >
          + Product
        </Link>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-white/80 hover:text-white"
              aria-label="Close admin menu"
            >
              <X className="w-5 h-5" />
            </button>
            {renderNav(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
