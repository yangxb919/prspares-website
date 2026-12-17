// Use only fields available on both the archive and the full guide.
const covers: [RegExp, string][] = [
  [/\b(?:back|rear)[\s-]+(?:glass|covers?|panels?|housing)\b/i, '/images/parts/back-covers.jpg'],
  [/\b(?:charging ports?|charge ports?|lightning ports?|usb-c ports?)\b/i, '/images/parts/charging-ports.jpg'],
  [/\b(?:camera|cameras|lenses)\b/i, '/hero/parts-small-parts.webp'],
  [/\b(?:ipad|tablets?|apple watch|smartwatches?)\b/i, '/hero/products-tablet-watch.jpg'],
  [/\b(?:payments?|paying|bank transfer|trade terms|invoice|incoterms)\b/i, '/hero/contact.jpg'],
  [/\b(?:moqs?|minimum order|sample orders?|mixed orders?|order templates?)\b/i, '/hero/wholesale-inquiry.jpg'],
  [/\b(?:shipping|shipments?|freight|delivery|dispatch|customs|couriers?|lead times?)\b/i, '/hero/trust-packing.jpg'],
  [/\b(?:qc|quality control|inspection|testing|quality checks?)\b/i, '/hero/trust-qc-bench.jpg'],
  [/\b(?:batteries|battery)\b/i, '/hero/parts-batteries.webp'],
  [/\b(?:oled|lcd|incell|amoled)\b/i, '/hero/display-assembly.webp'],
  [/\b(?:screens?|displays?)\b/i, '/hero/products-screens.jpg'],
  [/\b(?:suppliers?|sourcing|vendors?|huaqiangbei)\b/i, '/hero/trust-huaqiangbei.jpg'],
  [/\b(?:inventory|stock|warehouse|stocking)\b/i, '/hero/home.webp'],
  [/\b(?:tools?|soldering|diagnostics?)\b/i, '/hero/products-repair-tools.jpg'],
];

export function guideCover(title: string, category?: string) {
  const match = covers.find(([pattern]) => pattern.test(title));
  if (match) return match[1];

  switch (category) {
    case 'repair-guides': return '/hero/products-repair-tools.jpg';
    case 'parts-knowledge': return '/hero/parts-group.webp';
    case 'business-tips': return '/hero/wholesale-inquiry.jpg';
    case 'sourcing-suppliers': return '/hero/about/sourcing-team.webp';
    case 'industry-insights': return '/hero/about/shenzhen.webp';
    default: return '/hero/products.jpg';
  }
}
