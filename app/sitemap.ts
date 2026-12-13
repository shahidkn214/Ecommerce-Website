import type { MetadataRoute } from 'next';
import { getProductionSiteUrl } from '@/lib/constants';
import { createClient } from '@/lib/supabase/server';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getProductionSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${siteUrl}/shipping-returns`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('placeholder')) {
    return staticEntries;
  }

  try {
    const supabase = await createClient();

    const [{ data: categoryRows }, { data: productRows }] = await Promise.all([
      supabase
        .from('categories')
        .select('slug, updated_at')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('products')
        .select('slug, updated_at, category:categories!inner(is_active)')
        .eq('status', 'ACTIVE')
        .eq('category.is_active', true)
        .order('updated_at', { ascending: false }),
    ]);

    const categories = (categoryRows ?? []) as Array<{
      slug: string;
      updated_at?: string | null;
    }>;
    const products = (productRows ?? []) as Array<{
      slug: string;
      updated_at?: string | null;
    }>;

    const categoryEntries: MetadataRoute.Sitemap = categories
      .filter((c) => Boolean(c.slug))
      .map((c) => ({
        url: `${siteUrl}/shop/${c.slug}`,
        lastModified: c.updated_at ? new Date(c.updated_at) : now,
        changeFrequency: 'weekly',
        priority: 0.8,
      }));

    const productEntries: MetadataRoute.Sitemap = products
      .filter((p) => Boolean(p.slug))
      .map((p) => ({
        url: `${siteUrl}/product/${p.slug}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : now,
        changeFrequency: 'weekly',
        priority: 0.9,
      }));

    return [...staticEntries, ...categoryEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
