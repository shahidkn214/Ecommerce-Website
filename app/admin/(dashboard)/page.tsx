import React from 'react';
import Link from 'next/link';
import {
  Package,
  Layers,
  AlertTriangle,
  ShoppingBag,
  Clock,
  Cog,
  Truck,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  let stats = {
    totalProducts: 0,
    activeProducts: 0,
    activeCategories: 0,
    lowStockVariants: 0,
    totalOrders: 0,
    pendingOrders: 0,
    processingOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    whatsappIntents: 0,
  };

  if (hasServiceRole) {
    try {
      const adminClient = createAdminClient();
      const [productsRes, activeProductsRes, categoriesRes, variantsRes, ordersRes, intentsRes] =
        await Promise.all([
          adminClient.from('products').select('id', { count: 'exact', head: true }),
          adminClient
            .from('products')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'ACTIVE'),
          adminClient
            .from('categories')
            .select('id', { count: 'exact', head: true })
            .eq('is_active', true),
          adminClient
            .from('product_variants')
            .select('stock_quantity, low_stock_threshold'),
          adminClient.from('orders').select('status'),
          adminClient
            .from('whatsapp_order_intents')
            .select('id', { count: 'exact', head: true }),
        ]);

      const variantRows = (variantsRes.data ?? []) as Array<{
        stock_quantity: number;
        low_stock_threshold: number;
      }>;
      const orderRows = (ordersRes.data ?? []) as Array<{ status: string }>;

      stats = {
        totalProducts: productsRes.count ?? 0,
        activeProducts: activeProductsRes.count ?? 0,
        activeCategories: categoriesRes.count ?? 0,
        lowStockVariants: variantRows.filter(
          (v) => v.stock_quantity <= v.low_stock_threshold
        ).length,
        totalOrders: orderRows.length,
        pendingOrders: orderRows.filter((o) => o.status === 'PENDING_PAYMENT').length,
        processingOrders: orderRows.filter(
          (o) => o.status === 'CONFIRMED' || o.status === 'IN_PRODUCTION'
        ).length,
        shippedOrders: orderRows.filter((o) => o.status === 'SHIPPED').length,
        deliveredOrders: orderRows.filter((o) => o.status === 'DELIVERED').length,
        whatsappIntents: intentsRes.count ?? 0,
      };
    } catch (err) {
      console.error('[AdminOverviewPage] Failed loading metrics:', err);
    }
  }

  const catalogCards = [
    {
      label: 'Total Products',
      value: stats.totalProducts,
      sub: `${stats.activeProducts} active on storefront`,
      icon: Package,
    },
    {
      label: 'Active Categories',
      value: stats.activeCategories,
      sub: 'Live storefront taxonomy',
      icon: Layers,
    },
    {
      label: 'Low Stock Variants',
      value: stats.lowStockVariants,
      sub: 'At or below threshold',
      icon: AlertTriangle,
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      sub: `${stats.whatsappIntents} WhatsApp intents`,
      icon: ShoppingBag,
    },
  ];

  const orderStatusCards = [
    {
      label: 'Pending Orders',
      value: stats.pendingOrders,
      href: '/admin/orders?status=PENDING_PAYMENT',
      icon: Clock,
    },
    {
      label: 'Processing Orders',
      value: stats.processingOrders,
      href: '/admin/orders?status=CONFIRMED',
      icon: Cog,
    },
    {
      label: 'Shipped Orders',
      value: stats.shippedOrders,
      href: '/admin/orders?status=SHIPPED',
      icon: Truck,
    },
    {
      label: 'Delivered Orders',
      value: stats.deliveredOrders,
      href: '/admin/orders?status=DELIVERED',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e5e8]">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
            Operations Overview
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
            Dashboard
          </h1>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </Link>
      </div>

      {!hasServiceRole && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-sans">
          <strong>Configuration Required:</strong> Add{' '}
          <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> to your server environment (
          <code className="font-mono">.env.local</code>) to enable live admin catalog &amp; storage mutations.
        </div>
      )}

      {/* Catalog & Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {catalogCards.map((card) => {
          const Icon = card.icon;
          return (
            <Perspective3DCard
              key={card.label}
              maxTilt={3}
              scaleOnHover={1.01}
              glareOpacity={0.08}
              className="rounded-[15px] shadow-xs"
            >
              <div className="bg-white p-5 rounded-[15px] border border-[#eaeaea] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
                    {card.label}
                  </span>
                  <Icon className="w-4 h-4 text-[#e5bc41]" />
                </div>
                <p className="text-3xl font-serif text-[#3e454c]">{card.value}</p>
                <p className="text-xs text-[#6e757c] font-sans">{card.sub}</p>
              </div>
            </Perspective3DCard>
          );
        })}
      </div>

      {/* Order Status Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl text-[#3e454c]">Order Pipeline Breakdown</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-sans font-semibold text-[#3e454c] hover:text-[#e5bc41] underline underline-offset-4"
          >
            View All Orders
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {orderStatusCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="bg-white p-4 sm:p-5 rounded-[15px] border border-[#eaeaea] hover:border-[#e5bc41] transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[#6e757c] font-sans font-semibold">
                    {card.label}
                  </span>
                  <Icon className="w-4 h-4 text-[#3e454c]" />
                </div>
                <p className="text-2xl sm:text-3xl font-serif text-[#3e454c]">{card.value}</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-[15px] border border-[#eaeaea] space-y-3">
        <h2 className="font-serif text-xl text-[#3e454c]">Operations Quick Links</h2>
        <p className="text-xs text-[#6e757c] font-sans leading-relaxed">
          Manage products, categories, and live order fulfillment from the links below.
        </p>
        <div className="pt-1 flex flex-wrap gap-3">
          <Link
            href="/admin/products"
            className="px-4 py-2 rounded-lg bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold"
          >
            Manage Products
          </Link>
          <Link
            href="/admin/orders"
            className="px-4 py-2 rounded-lg border border-[#e2e5e8] text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold hover:bg-[#f7f7f7]"
          >
            View Orders ({stats.totalOrders})
          </Link>
          <Link
            href="/admin/categories"
            className="px-4 py-2 rounded-lg border border-[#e2e5e8] text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold hover:bg-[#f7f7f7]"
          >
            Manage Categories
          </Link>
        </div>
      </div>
    </div>
  );
}
