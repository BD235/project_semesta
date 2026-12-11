import type { Product } from './catalog';

export interface CatalogImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

export interface CatalogItem extends Product {
  readonly image: CatalogImage;
}
