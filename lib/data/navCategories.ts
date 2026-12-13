import { createPublicClient } from '@/lib/supabase/public';

export interface NavCategoryItem {
  id: string;
  name: string;
  slug: string;
  showInHeader: boolean;
  showInFooter: boolean;
}

export async function getNavCategories(): Promise<NavCategoryItem[]> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl || supabaseUrl.includes('placeholder')) return [];

    const supabase = createPublicClient();
    const db = supabase as unknown as { from: (table: string) => any };

    const { data, error } = await db
      .from('categories')
      .select('id, name, slug, show_in_header, show_in_footer')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error || !Array.isArray(data)) {
      return [];
    }

    return data.map((row: Record<string, unknown>) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      showInHeader: Boolean(row.show_in_header),
      showInFooter: Boolean(row.show_in_footer),
    }));
  } catch {
    return [];
  }
}
