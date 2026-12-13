import { BRAND_CONFIG, getProductionSiteUrl } from '@/lib/constants';
import type { FormattedProductDetail, ProductCardData } from '@/types/product.types';

export function buildHomeJsonLd(): Record<string, unknown> {
  const siteUrl = getProductionSiteUrl();

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: BRAND_CONFIG.name,
        url: siteUrl,
        logo: `${siteUrl}/images/brand-icon.png`,
        description: BRAND_CONFIG.description,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: BRAND_CONFIG.name,
        url: siteUrl,
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
      },
    ],
  };
}

export function buildProductJsonLd(product: FormattedProductDetail): Record<string, unknown> {
  const siteUrl = getProductionSiteUrl();
  const productUrl = `${siteUrl}/product/${product.slug}`;

  const purchasableVariants = product.variants.filter(
    (v) => v.isPurchasable && v.stockQuantity > 0
  );
  const primaryVariant = purchasableVariants[0] ?? product.variants[0] ?? null;
  const effectivePriceUsd =
    primaryVariant?.effectivePriceUsd ?? product.basePriceUsd;
  const hasStock = purchasableVariants.length > 0;
  const images = product.images.map((img) => img.url).filter(Boolean);

  const productEntity: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.title,
    url: productUrl,
    brand: {
      '@type': 'Brand',
      name: BRAND_CONFIG.name,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'USD',
      price: Number(effectivePriceUsd).toFixed(2),
      availability: hasStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  const desc = (product.description || product.shortDescription || '').trim();
  if (desc) {
    productEntity.description = desc;
  }
  if (images.length > 0) {
    productEntity.image = images;
  }
  if (primaryVariant?.sku) {
    productEntity.sku = primaryVariant.sku;
  }

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${siteUrl}/`,
    },
  ];

  if (product.category?.slug && product.category?.name) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: product.category.name,
      item: `${siteUrl}/shop/${product.category.slug}`,
    });
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: product.title,
      item: productUrl,
    });
  } else {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: product.title,
      item: productUrl,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      productEntity,
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
    ],
  };
}

export function buildCollectionJsonLd(params: {
  name: string;
  slug: string;
  description?: string | null;
  products: ProductCardData[];
}): Record<string, unknown> {
  const siteUrl = getProductionSiteUrl();
  const collectionUrl = `${siteUrl}/shop/${params.slug}`;

  const collectionEntity: Record<string, unknown> = {
    '@type': 'CollectionPage',
    '@id': `${collectionUrl}#collection`,
    name: params.name,
    url: collectionUrl,
  };

  const desc = (params.description || '').trim();
  if (desc) {
    collectionEntity.description = desc;
  }

  if (params.products.length > 0) {
    collectionEntity.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: params.products.length,
      itemListElement: params.products.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${siteUrl}/product/${p.slug}`,
        name: p.title,
      })),
    };
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      collectionEntity,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${siteUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: params.name,
            item: collectionUrl,
          },
        ],
      },
    ],
  };
}
