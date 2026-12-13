import { CategoryRow } from './product.types';

export interface CategoryWithChildren extends CategoryRow {
  children?: CategoryWithChildren[];
}

export interface FormattedCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  displayOrder: number;
  bannerImageUrl: string | null;
  isActive: boolean;
  children?: FormattedCategory[];
}
