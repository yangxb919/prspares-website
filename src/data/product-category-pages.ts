import { catalogParts } from './catalog-parts';

export type QuoteLine = {
  model: string;
  category: string;
  name: string;
  source: string;
  image: string | null;
  note: string;
};

export type ProductCategoryPageData = {
  slug: string;
  eyebrow: string;
  title: string;
  intro: string;
  heroImage: string;
  quoteProduct: string;
  metrics: ReadonlyArray<{
    value: string;
    label: string;
    detail: string;
  }>;
  coverage: ReadonlyArray<{
    title: string;
    value: string;
    text: string;
  }>;
  quoteLines: ReadonlyArray<QuoteLine>;
  buyingNotes: ReadonlyArray<string>;
  workflow: ReadonlyArray<{
    title: string;
    text: string;
  }>;
};

export const productCategoryPages = {
  screens: {
    slug: 'screens',
    eyebrow: 'Screen Catalog',
    title: 'Wholesale iPhone & Samsung Screens — LCD, OLED, Incell',
    intro:
      'Browse 5,263 screen SKUs by quality lane — Original, OEM, OLED and Incell — with selected 10/50/200 price examples. Pick your models, compare grades, and get a factory-direct quote within 24 hours.',
    heroImage: '/hero/products-screens.jpg',
    quoteProduct: 'LCD and OLED Screens',
    metrics: [
      { value: '5,263', label: 'screen SKUs', detail: 'Screen Assembly plus Screen Assembly with Frame' },
      { value: '4,493', label: 'assemblies', detail: 'LCD, OLED, Incell and Original grade options' },
      { value: '770', label: 'with-frame SKUs', detail: 'Useful for faster shop installation workflows' },
      { value: '10/50/200', label: 'price tiers', detail: 'Tiered wholesale quote logic' },
    ],
    coverage: [
      { title: 'Apple iPhone', value: 'iPhone 17 to legacy', text: 'iPhone Pro Max, Pro, Plus, Air and older series organized for grade comparison.' },
      { title: 'Samsung Galaxy', value: 'A / S / Tab / Z', text: 'High-volume Galaxy A SKUs plus premium S, foldable and tablet repair demand.' },
      { title: 'Android long tail', value: 'Google, Xiaomi, OPPO, Vivo', text: 'Pixel, Redmi, POCO, Reno, Vivo X/Y and OnePlus screen SKUs for mixed orders.' },
      { title: 'Quality lanes', value: 'OLED / TFT / Incell', text: 'Every screen lane is grade-labeled, so you can ask for grade, MOQ and warranty in one message.' },
    ],
    quoteLines: [
      {
        ...catalogParts.iphone16ProMaxScreen,
        category: 'Screen Assembly',
        source: 'iPhone catalog / iPhone 16 Pro Max',
        note: 'Hot iPhone flagship screen line for premium repair orders.',
      },
      {
        ...catalogParts.galaxyS24UltraScreen,
        category: 'Screen Assembly',
        source: 'Samsung catalog / Galaxy S24 Ultra',
        note: 'Samsung S Ultra SKU added from the Galaxy hot model catalog.',
      },
      {
        ...catalogParts.redmiNote10ProScreen,
        category: 'Screen Assembly',
        source: 'Xiaomi catalog / Redmi Note line',
        note: 'Redmi Note is a high-volume Android repair family for mixed orders.',
      },
      {
        ...catalogParts.reno13Screen,
        category: 'Screen Assembly',
        source: 'Vivo-OPPO catalog / OPPO Reno Series',
        note: 'Reno series is shown as a hot OPPO buying lane.',
      },
      {
        ...catalogParts.pixel9ProScreen,
        category: 'Screen Assembly',
        source: 'Google catalog / Pixel 9 Series',
        note: 'Pixel 9 Pro keeps Google flagship buyers visible on the screen page.',
      },
    ],
    buyingNotes: [
      'Ask buyers to send model, screen grade, frame requirement and target quantity in one list.',
      'Show screen grades as procurement choices instead of standalone retail products.',
      'Keep final availability and warranty confirmation inside the quote conversation.',
    ],
    workflow: [
      { title: 'Collect model list', text: 'Buyer sends iPhone, Samsung and Android models with expected monthly quantity.' },
      { title: 'Match grade lane', text: 'Sales maps each model to OLED, Incell, TFT, original or with-frame options.' },
      { title: 'Confirm quote', text: 'Quote returns 10+ / 50+ / 200+ tiers, packing detail and dispatch plan.' },
    ],
  },
  batteries: {
    slug: 'batteries',
    eyebrow: 'Battery Catalog',
    title: 'Wholesale Phone Batteries — iPhone, Samsung, Huawei',
    intro:
      'Factory-direct iPhone battery cells with selected 10/50/200 tier prices, plus Samsung, Huawei and other Android batteries quoted on request. Send your model list and quantities — we confirm stock, capacity rating, UN38.3 packing and the shipping route within 24 hours.',
    heroImage: '/hero/products-batteries.jpg',
    quoteProduct: 'Phone Batteries',
    metrics: [
      { value: '1,500', label: 'battery SKUs', detail: 'Battery SKUs across product and device catalogs' },
      { value: '432', label: 'battery models', detail: 'Dedicated phone-battery model coverage' },
      { value: 'Apple + Android', label: 'brand coverage', detail: 'iPhone, Samsung, Huawei, Xiaomi, Google and more' },
      { value: 'DG route', label: 'packing logic', detail: 'Battery quotes need shipping and documentation confirmation' },
    ],
    coverage: [
      { title: 'iPhone batteries', value: '15 Pro Max and older', text: 'Standard and high-capacity SKUs can be quoted from the same buyer list.' },
      { title: 'Samsung batteries', value: 'Galaxy A / S / Tab', text: 'Repair shops can add common Galaxy battery SKUs to screen orders.' },
      { title: 'Android batteries', value: 'Google, Xiaomi, Huawei', text: 'Pixel, Mi, Redmi, Honor and Huawei SKUs support long-tail repair demand.' },
      { title: 'Packing support', value: 'UN38.3 discussion', text: 'Keep route, quantity, carton and documentation as part of the quote flow.' },
    ],
    quoteLines: [
      {
        ...catalogParts.iphone15ProMaxBattery,
        category: 'Battery',
        source: 'Phone-Battery catalog / Other Brands Battery',
        note: 'Flagship iPhone SKU with clear 10+ / 50+ / 200+ tiers.',
      },
      {
        ...catalogParts.galaxyS23FeBattery,
        category: 'Battery',
        source: 'Phone-Battery catalog / Other Brands Battery',
        note: 'Samsung FE battery line is more relevant than the previous A03 sample.',
      },
      {
        ...catalogParts.redmiNote10ProBattery,
        category: 'Battery',
        source: 'Phone-Battery catalog / Xiaomi Battery',
        note: 'Redmi Note battery SKU represents a common Android repair family.',
      },
      {
        ...catalogParts.pixel9ProXlBattery,
        category: 'Battery',
        source: 'Phone-Battery catalog / Google Battery',
        note: 'Pixel 9 battery SKUs help capture newer Google repair demand.',
      },
      {
        ...catalogParts.mate50ProBattery,
        category: 'Battery',
        source: 'Phone-Battery catalog / Huawei Battery',
        note: 'Huawei Mate line keeps regional hot-selling battery demand visible.',
      },
    ],
    buyingNotes: [
      'Battery buyers should include model number, target capacity, destination country and preferred shipping route.',
      'Batteries are quoted rather than checked out instantly: dangerous-goods packing and the shipping route change the final price.',
      'Battery SKUs are best paired with screen and small-part stock replenishment lists.',
    ],
    workflow: [
      { title: 'Check destination', text: 'Confirm country, quantity and whether the shipment needs DG documentation.' },
      { title: 'Match model SKUs', text: 'Map buyer models to Apple, Samsung, Google, Xiaomi and other battery catalogs.' },
      { title: 'Quote route and tiers', text: 'Return unit tiers with packing note, dispatch window and carrier options.' },
    ],
  },
  smallParts: {
    slug: 'small-parts',
    eyebrow: 'Small Parts Catalog',
    title: 'Wholesale Phone Small Parts — Cameras, Charging Ports & Flex Cables',
    intro:
      'Small parts are the deepest section of the catalog: flex cables, camera modules, charging ports, housings, SIM trays and speakers, organised by model so a mixed replenishment list is quoted in one pass.',
    heroImage: '/hero/products-small-parts.jpg',
    quoteProduct: 'Small Parts',
    metrics: [
      { value: '14,000+', label: 'small-part SKUs', detail: 'Largest operational category in the catalog' },
      { value: '2,861', label: 'flex SKUs', detail: 'Power, volume, LCD, antenna and internal flex cables' },
      { value: '2,797', label: 'housing SKUs', detail: 'Back cover, frame, mid-frame and adhesive options' },
      { value: '1,886', label: 'charging SKUs', detail: 'Charging ports plus charging port boards' },
    ],
    coverage: [
      { title: 'Cameras', value: 'Rear, front, lens', text: 'Rear camera, front camera and camera lens SKUs for common repair faults.' },
      { title: 'Charging', value: 'Ports and boards', text: 'Charging sub boards, connector ports and related flex SKUs.' },
      { title: 'Housing', value: 'Back cover and frame', text: 'Back covers, mid frames, camera rings and adhesive options.' },
      { title: 'High-frequency smalls', value: 'SIM, speaker, flex', text: 'SIM trays, loudspeakers, earpieces, power and volume flex lines.' },
    ],
    quoteLines: [
      {
        ...catalogParts.iphone16ProMaxRearCamera,
        category: 'Rear Camera',
        source: 'iPhone catalog / iPhone 16 Pro Max',
        note: 'High-value camera SKU for premium repair shops.',
      },
      {
        ...catalogParts.galaxyS24UltraChargingBoard,
        category: 'Charging Port',
        source: 'Samsung catalog / Galaxy S24 Ultra',
        note: 'S24 Ultra charging board adds Samsung flagship demand to small parts.',
      },
      {
        ...catalogParts.reno13ProChargingBoard,
        category: 'Charging Port Board',
        source: 'Vivo-OPPO catalog / OPPO Reno Series',
        note: 'Charging board SKUs help show OPPO/Vivo coverage depth.',
      },
      {
        ...catalogParts.redmiNote10ProBackCover,
        category: 'Back Cover / Housing',
        source: 'Xiaomi catalog / Redmi Note line',
        note: 'Redmi Note housing SKUs are common add-ons for Android repair shops.',
      },
      {
        ...catalogParts.pixel9ProCameraSet,
        category: 'Rear Camera',
        source: 'Google catalog / Pixel 9 Series',
        note: 'Pixel camera parts are high-value long-tail items for mixed quotes.',
      },
    ],
    buyingNotes: [
      'A category-based mixed list is quoted faster than one-off SKU requests.',
      'List small parts with model, color/version, grade and expected repeat quantity.',
      'The strongest CTA is to upload or paste a repair-shop replenishment list.',
    ],
    workflow: [
      { title: 'Group by fault type', text: 'Buyer lists charging, camera, flex, speaker, SIM and housing requirements.' },
      { title: 'Confirm model version', text: 'Sales checks compatible model, color/version and region-specific part differences.' },
      { title: 'Build mixed quote', text: 'Quote combines low-value smalls with high-value screens or cameras for efficient shipping.' },
    ],
  },
  iphoneCameras: {
    slug: 'iphone-rear-camera-wholesale',
    eyebrow: 'Small Parts / Camera Modules',
    title: 'Wholesale iPhone Camera Modules and Lens Parts',
    intro:
      'iPhone rear camera modules, front cameras, camera lenses and ring-frame parts, quoted per model with stock status and lead time so camera lines slot into a mixed small-parts order.',
    heroImage: '/images/home-redesign/category-small-parts.png',
    quoteProduct: 'iPhone Camera Modules',
    metrics: [
      { value: 'iPhone 11-16', label: 'model families', detail: 'Camera SKUs grouped for current repair-shop demand' },
      { value: '2,522', label: 'camera-related SKUs', detail: 'Rear camera, front camera, lens and camera categories' },
      { value: '772', label: 'rear camera SKUs', detail: 'High-value camera modules across phone catalogs' },
      { value: '10/50/200', label: 'price tiers', detail: 'Tiered wholesale quote logic' },
    ],
    coverage: [
      { title: 'Rear modules', value: 'Pro / Pro Max demand', text: 'High-value rear camera modules need exact model confirmation before quote.' },
      { title: 'Front cameras', value: 'Face ID workflow', text: 'Front camera SKUs are quoted with repair-workflow and compatibility notes.' },
      { title: 'Lens and rings', value: 'Low-cost repeat parts', text: 'Camera lens, ring frame and bracket SKUs are useful add-ons for mixed small-part lists.' },
      { title: 'Small-part bundles', value: 'Camera + housing', text: 'Camera orders often pair with back covers, adhesive, brackets and tools for one repair batch.' },
    ],
    quoteLines: [
      {
        ...catalogParts.iphone16ProMaxRearCamera,
        category: 'Rear Camera',
        source: 'iPhone catalog / iPhone 16 Pro Max',
        note: 'Current flagship camera module SKU for premium repair shops.',
      },
      {
        ...catalogParts.iphone16ProCameraLenses,
        category: 'Rear Camera Lens',
        source: 'iPhone catalog / iPhone 16 Pro Max',
        note: 'Low-cost lens cover SKU that repair shops often add to camera and housing orders.',
      },
      {
        ...catalogParts.iphone16ProMaxFrontCamera,
        category: 'Front Camera',
        source: 'iPhone catalog / iPhone 16 Pro Max',
        note: 'Front cameras are quoted with compatibility and repair-workflow notes.',
      },
      {
        ...catalogParts.iphone14ProMaxRearCamera,
        category: 'Rear Camera',
        source: 'iPhone catalog / iPhone 14 Pro Max',
        note: 'Mature Pro Max model with steady repair-shop replacement demand.',
      },
      {
        ...catalogParts.iphone13ProMaxRearCamera,
        category: 'Rear Camera',
        source: 'iPhone catalog / iPhone 13 Pro Max',
        note: 'High-value older flagship SKU for shops that still service heavy iPhone 13 volume.',
      },
      {
        ...catalogParts.iphone16ProMaxLensCovers,
        category: 'Camera Ring Frame',
        source: 'iPhone catalog / iPhone 16 Pro Max',
        note: 'Useful small add-on line when buyers also request back covers or camera lens parts.',
      },
    ],
    buyingNotes: [
      'Ask camera buyers for exact iPhone model, rear/front position, lens-only or full-module need and target quantity.',
      'Camera parts are quote-led: compatibility, pull grade and testing status set the final offer.',
      'Camera modules are best presented as a small-parts subcategory, not a standalone ecommerce collection.',
    ],
    workflow: [
      { title: 'Separate module from lens', text: 'Confirm whether the buyer needs a complete camera module, front camera, lens cover or ring frame.' },
      { title: 'Check exact model', text: 'Pro, Pro Max, Plus and base models can use different camera parts, so model matching comes first.' },
      { title: 'Build small-part quote', text: 'Combine camera SKUs with adhesive, brackets, housing and tools when the buyer sends a mixed repair list.' },
    ],
  },
  tabletWatch: {
    slug: 'tablet-watch',
    eyebrow: 'Tablet & Watch Catalog',
    title: 'Wholesale Tablet & Smartwatch Repair Parts — iPad, Galaxy Tab, Apple Watch',
    intro:
      'iPad, Galaxy Tab, Apple Watch and Android wearable parts in one quote lane. Tablet and watch parts vary by generation and size, so we confirm the exact model match before pricing.',
    heroImage: '/hero/products-tablet-watch.jpg',
    quoteProduct: 'Tablet & Smartwatch Repair Parts',
    metrics: [
      { value: '1,800+', label: 'tablet & watch SKUs', detail: 'iPad, Galaxy Tab and smartwatch repair coverage' },
      { value: '1,000', label: 'iPad SKUs', detail: 'Screens, batteries, flex cables and camera parts' },
      { value: '800', label: 'smartwatch SKUs', detail: 'Apple Watch, Galaxy Watch, Huawei, Garmin and Fitbit lines' },
      { value: '10/50/200', label: 'price tiers', detail: 'Tiered wholesale quote logic' },
    ],
    coverage: [
      { title: 'iPad repair parts', value: 'Pro / Air / mini', text: 'Screens, batteries, flex cables, housings and camera parts for Apple tablet repair demand.' },
      { title: 'Galaxy Tab parts', value: 'Tab S / A lines', text: 'Samsung tablet displays, batteries, charging parts and flex cables for mixed repair lists.' },
      { title: 'Apple Watch parts', value: 'Display and battery', text: 'Smartwatch repair orders need model, size, generation and display version confirmed before quote.' },
      { title: 'Android wearables', value: 'Galaxy / Huawei / Garmin', text: 'Long-tail smartwatch demand can be bundled with tablet or phone repair replenishment orders.' },
    ],
    quoteLines: [
      // TODO: Replace quote placeholders with exact tablet/watch prices when verified source catalog data is available.
      {
        ...catalogParts.ipadProParts,
        category: 'Tablet Screen / Battery',
        source: 'Tablet catalog / iPad Pro',
        note: 'iPad Pro buyers should send exact generation, size and part type for confirmed availability.',
      },
      {
        ...catalogParts.ipadAirMiniBattery,
        category: 'Tablet Battery',
        source: 'Tablet catalog / iPad battery families',
        note: 'Battery quotes need model, capacity, route and packing confirmation before final offer.',
      },
      {
        ...catalogParts.galaxyTabDisplay,
        category: 'Tablet Display / Flex',
        source: 'Samsung catalog / Galaxy Tab Series',
        note: 'Galaxy Tab demand can be combined with Samsung phone screens and small parts in one quote.',
      },
      {
        ...catalogParts.appleWatchParts,
        category: 'Smartwatch Display',
        source: 'Smartwatch catalog / Apple Watch',
        note: 'Apple Watch parts require size, generation and version matching before quote confirmation.',
      },
      {
        ...catalogParts.galaxyHuaweiWatchParts,
        category: 'Smartwatch Parts',
        source: 'Smartwatch catalog / Android wearable lines',
        note: 'Android wearable demand is best handled as an add-on lane for tablet and phone repair buyers.',
      },
    ],
    buyingNotes: [
      'Ask buyers to include exact model, screen size, watch case size, generation and target quantity.',
      'Keep final price and stock confirmation inside the quote conversation because tablet and watch compatibility changes by version.',
      'Bundle tablet and smartwatch SKUs with phone screens, batteries or small parts to simplify shipping planning.',
    ],
    workflow: [
      { title: 'Confirm device family', text: 'Separate iPad, Galaxy Tab, Apple Watch and Android wearable requirements before matching SKUs.' },
      { title: 'Check exact version', text: 'Sales confirms size, generation, cellular/Wi-Fi version and display or battery specification.' },
      { title: 'Build mixed quote', text: 'Quote returns availability, MOQ, packing note and 10+ / 50+ / 200+ tiers where verified pricing exists.' },
    ],
  },
  repairTools: {
    slug: 'repair-tools',
    eyebrow: 'Tools & IC Catalog',
    title: 'Phone Repair Tools, IC Chips & Programmers Wholesale',
    intro:
      'IC chips, power test cables, programmers, screwdriver sets and tool kits grouped by repair workflow — a workshop procurement list rather than a retail shelf.',
    heroImage: '/hero/products-repair-tools.jpg',
    quoteProduct: 'Repair Tools and IC Chips',
    metrics: [
      { value: '2,080', label: 'tool & IC SKUs', detail: 'IC chips, repair tools and programmer coverage' },
      { value: '652', label: 'screwdriver SKUs', detail: 'Drivers, screw sets and precision repair kits' },
      { value: '399', label: 'power cable SKUs', detail: 'Battery and power test cable coverage' },
      { value: '185', label: 'IC chip SKUs', detail: 'Board-level repair support for advanced shops' },
    ],
    coverage: [
      { title: 'Programmers', value: 'NAND and function tools', text: 'Programmer SKUs support iPhone, iPad and board-level workflows.' },
      { title: 'Power testing', value: 'Cable and sub-board SKUs', text: 'Power test cable stock for diagnostic benches and repair labs.' },
      { title: 'Hand tools', value: 'Screwdriver sets', text: 'Precision screwdriver, screw and opening tool SKUs for shop replenishment.' },
      { title: 'IC chips', value: 'Apple and Android', text: 'iPhone, iPad, Huawei and other IC SKUs for micro-repair buyers.' },
    ],
    quoteLines: [
      {
        ...catalogParts.jcPro1000s,
        category: 'Programmer',
        source: 'IC-Chips-Tools catalog / Programmers',
        note: 'High-ticket bench tool SKU for advanced repair shops.',
      },
      {
        ...catalogParts.iphone16ProRearCameraFlex,
        category: 'Rear Camera',
        source: 'IC-Chips-Tools catalog / Power Test Cables',
        note: 'iPhone 16 test flex keeps newer Apple repair workflows visible.',
      },
      {
        ...catalogParts.precisionScrewdriverSet,
        category: 'Screwdriver',
        source: 'IC-Chips-Tools catalog / Screwdrivers',
        note: 'Shop consumable SKU for technician bench replenishment.',
      },
      {
        ...catalogParts.iphone11WifiIc,
        category: 'IC Chip',
        source: 'IC-Chips-Tools catalog / iPhone IC Chips',
        note: 'iPhone WiFi IC SKUs represent high-frequency board-level repairs.',
      },
    ],
    buyingNotes: [
      'Tool and IC buyers need compatibility, tool version and use case before quote confirmation.',
      'Send a bench-stock list — the whole list is quoted together rather than one tool at a time.',
      'High-ticket programmers are quote-led: availability and firmware version matter.',
    ],
    workflow: [
      { title: 'Identify repair workflow', text: 'Buyer separates diagnostic tools, hand tools, programmers and IC chip demand.' },
      { title: 'Check compatibility', text: 'Sales confirms device series, tool version and replacement part compatibility.' },
      { title: 'Quote mixed bench stock', text: 'Quote combines high-value tools with consumable screws, cables and chips.' },
    ],
  },
} as const satisfies Record<string, ProductCategoryPageData>;
