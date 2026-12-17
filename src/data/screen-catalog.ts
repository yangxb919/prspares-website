import { publicPrice, catalogImageSku, type PublicPrice } from './public-prices';
import { IPHONE_SCREEN_CATALOG as BASE_CATALOG, type ScreenSku as BaseScreenSku } from './iphone-screen-catalog';
import { SCREEN_PRICE_REFRESH } from './screen-price-refresh';

export interface ScreenSku extends Omit<BaseScreenSku, 'p10' | 'p50' | 'p200'> {
  supplierSku: string;
  price?: PublicPrice;
  unavailableAt?: string;
}

export const IPHONE_SCREEN_CATALOG: ScreenSku[] = BASE_CATALOG.map(({ sku, model, brand, grade, title, image }) => {
  const supplierSku = catalogImageSku(image);
  const refresh = SCREEN_PRICE_REFRESH[supplierSku];
  const price = publicPrice(supplierSku);
  return {
    sku, model, brand, title, image, supplierSku,
    grade: refresh?.grade ?? grade,
    price,
    unavailableAt: !price && refresh?.inStock === false ? refresh.checkedAt : undefined,
  };
});
