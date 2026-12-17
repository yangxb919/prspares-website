// "Buying questions" for category pages: the purchase-decision answers a buyer
// checks before sending a list (price range, MOQ, grades, warranty, shipping,
// payment). Every number is computed from the live catalogs or read from
// b2b-facts.ts — never typed in here — so the visible block and the FAQPage
// schema can't drift from the price tables.
//
// 2026-10-12 用户拍板：不写报价时效；10-13：付款后隔天发货；付款只写银行转账；价格注明 10 片起、量大另报。

import { B2B_FACTS } from './b2b-facts';
import { GRADE_TAXONOMY } from './grade-taxonomy';
import { IPHONE_SCREEN_CATALOG } from './screen-catalog';
import { PUBLIC_PRICES, priceExample } from './public-prices';

export interface Faq {
  q: string;
  a: string;
}

const fact = (label: string) => B2B_FACTS.find((f) => f.label === label)?.value ?? '';
function examples(category: 'Battery' | 'Screen') {
  const lines = PUBLIC_PRICES.filter((r) => r.category === category).map(priceExample);
  return [...lines, 'Request a quote for other models and specifications.'].join('. ');
}

const commonFaqs = (): Faq[] => [
  { q: 'What warranty do you give?', a: fact('Warranty') },
  { q: 'How is the order shipped?', a: fact('Shipping') },
  { q: 'How do I pay?', a: fact('Payment') },
];

export function screensBuyingFaqs(): Faq[] {
  const rows = IPHONE_SCREEN_CATALOG;
  const byGrade = GRADE_TAXONOMY.map((g) => ({ g, rows: rows.filter((r) => r.grade === g.label) })).filter(
    (x) => x.rows.length
  );
  return [
    {
      q: 'What do wholesale iPhone screens cost?',
      a: examples('Screen'),
    },
    { q: 'What is the minimum order for screens?', a: fact('MOQ') },
    {
      q: 'Which screen grades can I order?',
      a: `${byGrade.length} grades, each SKU labeled: ${byGrade
        .map((x) => `${x.g.label} (${x.rows.length} SKUs) — ${x.g.note.toLowerCase()}`)
        .join('; ')}.`,
    },
    ...commonFaqs(),
  ];
}

export function batteriesBuyingFaqs(): Faq[] {
  return [
    {
      q: 'What do wholesale iPhone batteries cost?',
      a: examples('Battery'),
    },
    { q: 'What is the minimum order for batteries?', a: fact('MOQ') },
    ...commonFaqs(),
  ];
}
