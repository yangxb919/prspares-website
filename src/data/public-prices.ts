// Only exact, verified SKUs have a public price. Never fall back to the historical catalog.
export const PRICE_CHECK_DATE = '2026-12-14';

export const PUBLIC_PRICES = [
  { sku: 'IP110061B', model: 'iPhone 11', category: 'Screen', spec: 'JK Incell LCD', p10: 11.90, p50: 11.65, p200: 11.53 },
  { sku: 'IP130146', model: 'iPhone 13', category: 'Screen', spec: 'JK Soft OLED', p10: 34.33, p50: 33.63, p200: 33.28 },
  { sku: 'IP7P1703', model: 'iPhone 17 Pro Max', category: 'Screen', spec: 'Original XDR OLED', p10: 253.15, p50: 249.29, p200: 249.29 },
  { sku: 'EDA003287201', model: 'iPhone 13', category: 'Battery', spec: '3,227 mAh', p10: 6.22, p50: 6.10, p200: 5.97 },
  { sku: 'EDA004045901', model: 'iPhone 14', category: 'Battery', spec: '3,279 mAh', p10: 9.04, p50: 8.85, p200: 8.67 },
  { sku: 'IP120045', model: 'iPhone 12 / 12 Pro', category: 'Battery', spec: '2,815 mAh', p10: 6.11, p50: 5.98, p200: 5.86 },
] as const;

export type PublicPrice = (typeof PUBLIC_PRICES)[number];

export function publicPrice(sku?: string | null) {
  return PUBLIC_PRICES.find((row) => row.sku === sku);
}

export function catalogImageSku(image: string) {
  return image.split('/').pop()?.replace(/\.[a-z]+$/i, '') ?? '';
}

export function priceExample(row: PublicPrice) {
  return `${row.model} ${row.spec} ${row.category.toLowerCase()} · $${row.p10.toFixed(2)} (10+)`;
}

export function publicOffer(row: PublicPrice) {
  return {
    '@type': 'Offer',
    priceCurrency: 'USD',
    price: row.p10.toFixed(2),
    eligibleQuantity: { '@type': 'QuantitativeValue', minValue: 10, unitCode: 'C62' },
    seller: { '@type': 'Organization', name: 'PRSPARES' },
  };
}
