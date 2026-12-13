import { createPublicClient } from '@/lib/supabase/public';
import { ProductWithRelations, ProductCardData, FormattedProductDetail } from '@/types/product.types';

export interface CatalogQueryOptions {
  categorySlug: string;
  search?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'featured';
  page?: number;
  pageSize?: number;
}

export interface CatalogResult {
  products: ProductCardData[];
  total: number;
  totalPages: number;
  currentPage: number;
  isCatalogAvailable: boolean;
  errorMessage?: string;
}

export interface ProductDetailResult {
  product: FormattedProductDetail | null;
  relatedProducts: ProductCardData[];
  isCatalogAvailable: boolean;
  errorMessage?: string;
}

/**
 * Check if current environment uses mock/placeholder Supabase credentials
 */
export function isSupabasePlaceholder(): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    !supabaseUrl ||
    supabaseUrl.includes('placeholder') ||
    supabaseUrl.includes('your-project-id')
  );
}

/**
 * Shared formatter to map a ProductWithRelations row into ProductCardData
 */
function formatProductCard(p: ProductWithRelations): ProductCardData {
  const sortedImages = [...(p.images || [])].sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
  );
  const primaryImg =
    sortedImages.find((img) => img.is_primary)?.image_url ||
    sortedImages[0]?.image_url ||
    '';
  const secondaryImg =
    sortedImages.find((img) => !img.is_primary)?.image_url ||
    sortedImages[1]?.image_url ||
    null;

  const colorMap = new Map<string, string>();
  (p.variants || []).forEach((v) => {
    if (v.color_name && v.color_hex && !colorMap.has(v.color_name)) {
      colorMap.set(v.color_name, v.color_hex);
    }
  });
  const colors = Array.from(colorMap.entries()).map(([name, hex]) => ({
    name,
    hex,
  }));

  const isAvailable = (p.variants || []).some(
    (v) => v.is_available === true && v.stock_quantity > 0
  );

  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    categoryName: p.category?.name || '',
    categorySlug: p.category?.slug || '',
    basePriceUsd: Number(p.base_price_usd),
    compareAtPriceUsd: p.compare_at_price_usd
      ? Number(p.compare_at_price_usd)
      : null,
    primaryImage: primaryImg,
    secondaryImage: secondaryImg,
    colors,
    isAvailable,
    isFeatured: Boolean(p.is_featured),
  };
}

/**
 * Server-side helper to fetch all active uploaded products across all active categories
 */
export async function getAllActiveProducts(): Promise<{
  products: ProductCardData[];
  isCatalogAvailable: boolean;
}> {
  try {
    if (isSupabasePlaceholder()) {
      return { products: [], isCatalogAvailable: false };
    }

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        title,
        slug,
        short_description,
        description,
        base_price_usd,
        compare_at_price_usd,
        primary_material,
        hardware_finish,
        country_of_origin,
        care_instructions,
        is_featured,
        status,
        meta_title,
        meta_description,
        created_at,
        updated_at,
        category:categories!inner(
          id,
          name,
          slug,
          description,
          parent_id,
          display_order,
          banner_image_url,
          is_active
        ),
        variants:product_variants(
          id,
          product_id,
          sku,
          barcode,
          color_name,
          color_hex,
          size_value,
          size_system,
          stock_quantity,
          low_stock_threshold,
          price_override_usd,
          weight_grams,
          is_available
        ),
        images:product_images(
          id,
          product_id,
          variant_id,
          image_url,
          alt_text,
          display_order,
          is_primary
        )
      `
      )
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[All Products Query Notice]:', error.message);
      return { products: [], isCatalogAvailable: false };
    }

    const rawProducts = (data || []) as unknown as ProductWithRelations[];
    return {
      products: rawProducts.map(formatProductCard),
      isCatalogAvailable: true,
    };
  } catch (err) {
    console.warn('[All Products Query Exception]:', err);
    return { products: [], isCatalogAvailable: false };
  }
}

/**
 * Server-side helper to fetch products for a specific category
 * directly from the database using the project's server Supabase client.
 */
export async function getCategoryCatalog(
  options: CatalogQueryOptions
): Promise<CatalogResult> {
  const {
    categorySlug,
    search,
    sort = 'newest',
    page = 1,
    pageSize = 12,
  } = options;

  try {
    if (isSupabasePlaceholder()) {
      return {
        products: [],
        total: 0,
        totalPages: 0,
        currentPage: page,
        isCatalogAvailable: false,
        errorMessage: 'The live product catalog is connecting to database. Please check back shortly.',
      };
    }

    const supabase = createPublicClient();

    let query = supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        title,
        slug,
        short_description,
        description,
        base_price_usd,
        compare_at_price_usd,
        primary_material,
        hardware_finish,
        country_of_origin,
        care_instructions,
        is_featured,
        status,
        meta_title,
        meta_description,
        created_at,
        updated_at,
        category:categories!inner(
          id,
          name,
          slug,
          description,
          parent_id,
          display_order,
          banner_image_url,
          is_active
        ),
        variants:product_variants(
          id,
          product_id,
          sku,
          barcode,
          color_name,
          color_hex,
          size_value,
          size_system,
          stock_quantity,
          low_stock_threshold,
          price_override_usd,
          weight_grams,
          is_available
        ),
        images:product_images(
          id,
          product_id,
          variant_id,
          image_url,
          alt_text,
          display_order,
          is_primary
        )
      `,
        { count: 'exact' }
      )
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true)
      .eq('category.slug', categorySlug);

    // Apply search filter on product title if present
    if (search && search.trim() !== '') {
      const sanitized = search.trim().replace(/[%_]/g, '\\$&');
      query = query.ilike('title', `%${sanitized}%`);
    }

    // Apply sorting
    if (sort === 'price_asc') {
      query = query.order('base_price_usd', { ascending: true });
    } else if (sort === 'price_desc') {
      query = query.order('base_price_usd', { ascending: false });
    } else if (sort === 'newest') {
      query = query.order('created_at', { ascending: false });
    } else {
      // 'featured' or default: sort by is_featured desc, then created_at desc
      query = query
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });
    }

    // Apply pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.warn('[Catalog Query Notice]:', error.message);
      return {
        products: [],
        total: 0,
        totalPages: 0,
        currentPage: page,
        isCatalogAvailable: false,
        errorMessage: 'Unable to load products from database at this time.',
      };
    }

    const rawProducts = (data || []) as unknown as ProductWithRelations[];
    const totalItems = count ?? rawProducts.length;
    const totalPages = Math.ceil(totalItems / pageSize) || 1;

    const formattedProducts: ProductCardData[] = rawProducts.map(formatProductCard);

    return {
      products: formattedProducts,
      total: totalItems,
      totalPages,
      currentPage: page,
      isCatalogAvailable: true,
    };
  } catch (err) {
    console.error('[Catalog Query Unexpected Exception]:', err);
    return {
      products: [],
      total: 0,
      totalPages: 0,
      currentPage: page,
      isCatalogAvailable: false,
      errorMessage: 'An unexpected connection error occurred.',
    };
  }
}

interface RelatedProductRow {
  id: string;
  category_id: string;
  title: string;
  slug: string;
  base_price_usd: number;
  compare_at_price_usd: number | null;
  is_featured: boolean;
  category: {
    name: string;
    slug: string;
  } | null;
  variants: Array<{
    color_name: string;
    color_hex: string;
    is_available: boolean;
    stock_quantity: number;
  }> | null;
  images: Array<{
    image_url: string;
    display_order: number | null;
    is_primary: boolean;
  }> | null;
}

/**
 * Server-side helper to fetch a single product by slug along with related products
 */
export async function getProductDetailBySlug(
  slug: string
): Promise<ProductDetailResult> {
  try {
    if (isSupabasePlaceholder()) {
      return {
        product: null,
        relatedProducts: [],
        isCatalogAvailable: false,
        errorMessage: 'The live product catalog database is currently updating. Please check back shortly.',
      };
    }

    const cleanSlug = slug.trim();
    const supabase = createPublicClient();

    // Query product by slug
    const { data, error } = await supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        title,
        slug,
        short_description,
        description,
        base_price_usd,
        compare_at_price_usd,
        primary_material,
        hardware_finish,
        country_of_origin,
        care_instructions,
        is_featured,
        status,
        meta_title,
        meta_description,
        created_at,
        updated_at,
        category:categories!inner(
          id,
          name,
          slug,
          description,
          parent_id,
          display_order,
          banner_image_url,
          is_active,
          created_at,
          updated_at
        ),
        variants:product_variants(
          id,
          product_id,
          sku,
          barcode,
          color_name,
          color_hex,
          size_value,
          size_system,
          stock_quantity,
          low_stock_threshold,
          price_override_usd,
          weight_grams,
          is_available,
          created_at,
          updated_at
        ),
        images:product_images(
          id,
          product_id,
          variant_id,
          image_url,
          alt_text,
          display_order,
          is_primary,
          created_at
        ),
        attributes:category_attributes(
          id,
          product_id,
          dimension_length_cm,
          dimension_width_cm,
          dimension_height_cm,
          strap_drop_cm,
          handle_drop_cm,
          closure_type,
          compartments_count,
          heel_height_mm,
          toe_style,
          insole_material,
          sole_construction,
          extra_attributes
        )
      `
      )
      .eq('slug', cleanSlug)
      .eq('status', 'ACTIVE')
      .eq('category.is_active', true)
      .maybeSingle();

    if (error) {
      console.warn('[PDP Query Notice]:', error.message);
      return {
        product: null,
        relatedProducts: [],
        isCatalogAvailable: false,
        errorMessage: 'Unable to load product from database at this time.',
      };
    }

    if (!data) {
      return {
        product: null,
        relatedProducts: [],
        isCatalogAvailable: true,
      };
    }

    const product = data as unknown as ProductWithRelations;

    // Sort images by display_order asc
    const sortedImages = [...(product.images || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );

    const formattedImages = sortedImages.map((img) => ({
      id: img.id,
      url: img.image_url,
      altText: img.alt_text,
      isPrimary: Boolean(img.is_primary),
      displayOrder: img.display_order,
      variantId: img.variant_id,
    }));

    const formattedVariants = (product.variants || []).map((v) => {
      const isAvailable = Boolean(v.is_available);
      const isPurchasable = isAvailable && v.stock_quantity > 0;
      const basePrice = Number(product.base_price_usd);
      const overridePrice = v.price_override_usd !== null ? Number(v.price_override_usd) : null;
      const effectivePrice = overridePrice !== null ? overridePrice : basePrice;

      return {
        id: v.id,
        sku: v.sku,
        colorName: v.color_name,
        colorHex: v.color_hex,
        sizeValue: v.size_value,
        sizeSystem: v.size_system,
        stockQuantity: v.stock_quantity,
        isAvailable,
        isPurchasable,
        priceOverrideUsd: overridePrice,
        effectivePriceUsd: effectivePrice,
      };
    });

    const isOverallAvailable = formattedVariants.some((v) => v.isPurchasable);

    const rawAttrs = product.attributes;
    const formattedAttributes = rawAttrs
      ? {
          dimensionLengthCm: rawAttrs.dimension_length_cm !== null ? Number(rawAttrs.dimension_length_cm) : null,
          dimensionWidthCm: rawAttrs.dimension_width_cm !== null ? Number(rawAttrs.dimension_width_cm) : null,
          dimensionHeightCm: rawAttrs.dimension_height_cm !== null ? Number(rawAttrs.dimension_height_cm) : null,
          strapDropCm: rawAttrs.strap_drop_cm !== null ? Number(rawAttrs.strap_drop_cm) : null,
          handleDropCm: rawAttrs.handle_drop_cm !== null ? Number(rawAttrs.handle_drop_cm) : null,
          closureType: rawAttrs.closure_type,
          compartmentsCount: rawAttrs.compartments_count,
          heelHeightMm: rawAttrs.heel_height_mm,
          toeStyle: rawAttrs.toe_style,
          insoleMaterial: rawAttrs.insole_material,
          soleConstruction: rawAttrs.sole_construction,
          extraAttributes: rawAttrs.extra_attributes,
        }
      : null;

    const formattedProduct: FormattedProductDetail = {
      id: product.id,
      title: product.title,
      slug: product.slug,
      shortDescription: product.short_description,
      description: product.description,
      basePriceUsd: Number(product.base_price_usd),
      compareAtPriceUsd: product.compare_at_price_usd !== null ? Number(product.compare_at_price_usd) : null,
      primaryMaterial: product.primary_material,
      hardwareFinish: product.hardware_finish,
      countryOfOrigin: product.country_of_origin,
      careInstructions: product.care_instructions,
      isFeatured: Boolean(product.is_featured),
      isAvailable: isOverallAvailable,
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug,
        description: product.category.description,
      },
      attributes: formattedAttributes,
      variants: formattedVariants,
      images: formattedImages,
      createdAt: product.created_at,
      updatedAt: product.updated_at,
    };

    // Query up to 4 complementary/related products from same category
    const { data: relatedData } = await supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        title,
        slug,
        base_price_usd,
        compare_at_price_usd,
        is_featured,
        category:categories!inner(name, slug),
        variants:product_variants(color_name, color_hex, is_available, stock_quantity),
        images:product_images(image_url, display_order, is_primary)
      `
      )
      .eq('status', 'ACTIVE')
      .eq('category_id', product.category_id)
      .neq('id', product.id)
      .limit(4);

    const rawRelated = (relatedData || []) as unknown as RelatedProductRow[];

    const relatedProducts: ProductCardData[] = rawRelated.map((p) => {
      const sortedImgs = [...(p.images || [])].sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
      );
      const prim = sortedImgs.find((img) => img.is_primary)?.image_url || sortedImgs[0]?.image_url || '';
      const sec = sortedImgs.find((img) => !img.is_primary)?.image_url || sortedImgs[1]?.image_url || null;

      const colorMap = new Map<string, string>();
      (p.variants || []).forEach((v) => {
        if (v.color_name && v.color_hex && !colorMap.has(v.color_name)) {
          colorMap.set(v.color_name, v.color_hex);
        }
      });
      const colors = Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex }));
      const isAvail = (p.variants || []).some((v) => v.is_available === true && v.stock_quantity > 0);

      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        categoryName: p.category?.name || '',
        categorySlug: p.category?.slug || '',
        basePriceUsd: Number(p.base_price_usd),
        compareAtPriceUsd: p.compare_at_price_usd ? Number(p.compare_at_price_usd) : null,
        primaryImage: prim,
        secondaryImage: sec,
        colors,
        isAvailable: isAvail,
        isFeatured: Boolean(p.is_featured),
      };
    });

    return {
      product: formattedProduct,
      relatedProducts,
      isCatalogAvailable: true,
    };
  } catch (err) {
    console.error('[PDP Query Unexpected Exception]:', err);
    return {
      product: null,
      relatedProducts: [],
      isCatalogAvailable: false,
      errorMessage: 'An unexpected connection error occurred.',
    };
  }
}
