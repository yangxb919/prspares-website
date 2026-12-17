'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import s from '../account.module.css';

type Product = {
  id: string;
  title: string | null;
  slug?: string | null;
  specs: any;
  images: string[] | null;
  created_at?: string;
};

interface PricingClientProps {
  products: Product[] | null;
  error: any;
}

// Define categories and their filters
const categories = [
  {
    brand: 'Apple',
    subcategories: [
      // Based on actual database model values
      { name: 'iPhone 16e Repair Parts', filter: 'iPhone16e' },
      { name: 'iPhone 16 Pro Max Repair Parts', filter: 'iPhone16 Pro Max' },
      { name: 'iPhone 16 Pro Repair Parts', filter: 'iPhone16 Pro' },
      { name: 'iPhone 16 Plus Repair Parts', filter: 'iPhone16 Plus' },
      { name: 'iPhone 16 Repair Parts', filter: 'iPhone16' },
      { name: 'iPhone 13 Mini Repair Parts', filter: 'iPhone13 mini' },
      // Additional models that might be added later
      { name: 'iPhone 15 Pro Max Repair Parts', filter: 'iPhone15 Pro Max' },
      { name: 'iPhone 15 Pro Repair Parts', filter: 'iPhone 15 Pro' },
      { name: 'iPhone 15 Plus Repair Parts', filter: 'iPhone 15 Plus' },
      { name: 'iPhone 15 Repair Parts', filter: 'iPhone 15' },
      { name: 'iPhone 14 Pro Max Repair Parts', filter: 'iPhone14 Pro Max' },
      { name: 'iPhone 14 Pro Repair Parts', filter: 'iPhone14 Pro' },
      { name: 'iPhone 14 Plus Repair Parts', filter: 'iPhone14 Plus' },
      { name: 'iPhone 14 Repair Parts', filter: 'iPhone14' },
      { name: 'iPhone 13 Pro Max Repair Parts', filter: 'iPhone13 Pro Max' },
      { name: 'iPhone 13 Pro Repair Parts', filter: 'iPhone13 Pro' },
      { name: 'iPhone 13 Repair Parts', filter: 'iPhone13' },
      { name: 'iPhone 12 Pro Max Repair Parts', filter: 'iPhone12 Pro Max' },
      { name: 'iPhone 12 Pro Repair Parts', filter: 'iPhone12 Pro' },
      { name: 'iPhone 12 Repair Parts', filter: 'iPhone12' },
      { name: 'iPhone 11 Pro Max Repair Parts', filter: 'iPhone11 Pro Max' },
      { name: 'iPhone 11 Pro Repair Parts', filter: 'iPhone11 Pro' },
      { name: 'iPhone 11 Repair Parts', filter: 'iPhone11' },
      { name: 'iPhone XS Max Repair Parts', filter: 'iPhoneXS Max' },
      { name: 'iPhone XS Repair Parts', filter: 'iPhoneXS' },
      { name: 'iPhone XR Repair Parts', filter: 'iPhoneXR' },
      { name: 'iPhone X Repair Parts', filter: 'iPhoneX' },
      { name: 'iPhone SE 2020 Repair Parts', filter: 'iPhoneSE2020' },
      { name: 'iPad Pro Series Repair Parts', filter: 'iPadPro' },
      { name: 'iPad Air Series Repair Parts', filter: 'iPadAir' },
      { name: 'iPad Mini Series Repair Parts', filter: 'iPadMini' },
      { name: 'iPad Series Repair Parts', filter: 'iPad' },
      { name: 'Apple Watch Repair Parts', filter: 'AppleWatch' },
      { name: 'AirPods Series Parts', filter: 'AirPods' },
    ]
  },
  {
    brand: 'Samsung',
    subcategories: [
      // Using database-compatible model naming format
      { name: 'Galaxy S25 Ultra Repair Parts', filter: 'GalaxyS25Ultra' },
      { name: 'Galaxy S25+ Repair Parts', filter: 'GalaxyS25Plus' },
      { name: 'Galaxy S25 Repair Parts', filter: 'GalaxyS25' },
      { name: 'Galaxy S24 FE Repair Parts', filter: 'GalaxyS24FE' },
      { name: 'Galaxy S24 Ultra Repair Parts', filter: 'GalaxyS24Ultra' },
      { name: 'Galaxy S24+ Repair Parts', filter: 'GalaxyS24Plus' },
      { name: 'Galaxy S24 Repair Parts', filter: 'GalaxyS24' },
      { name: 'Galaxy S23 FE Repair Parts', filter: 'GalaxyS23FE' },
      { name: 'Galaxy S23 Ultra Repair Parts', filter: 'GalaxyS23Ultra' },
      { name: 'Galaxy S23+ Repair Parts', filter: 'GalaxyS23Plus' },
      { name: 'Galaxy S23 Repair Parts', filter: 'GalaxyS23' },
      { name: 'Galaxy S22 Ultra Repair Parts', filter: 'GalaxyS22Ultra' },
      { name: 'Galaxy S22+ Repair Parts', filter: 'GalaxyS22Plus' },
      { name: 'Galaxy S22 Repair Parts', filter: 'GalaxyS22' },
      { name: 'Galaxy Note Series Repair Parts', filter: 'GalaxyNote' },
      { name: 'Galaxy A Series Repair Parts', filter: 'GalaxyA' },
      { name: 'Galaxy J Series Repair Parts', filter: 'GalaxyJ' },
      { name: 'Galaxy Z Series Repair Parts', filter: 'GalaxyZ' },
      { name: 'Galaxy M Series Repair Parts', filter: 'GalaxyM' },
      { name: 'Galaxy Tab Series Repair Parts', filter: 'GalaxyTab' },
    ]
  },
  {
    brand: 'Xiaomi',
    subcategories: [
      { name: 'Mi 14 Series', filter: 'Mi 14' },
      { name: 'Redmi Note Series', filter: 'Redmi Note' },
      { name: 'POCO Series', filter: 'POCO' },
    ]
  },
  {
    brand: 'Huawei',
    subcategories: [
      { name: 'P60 Series', filter: 'P60' },
      { name: 'Mate 60 Series', filter: 'Mate 60' },
      { name: 'Nova Series', filter: 'Nova' },
    ]
  }
];

export default function PricingClient({ products: initialProducts, error: initialError }: PricingClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<{url: string, title: string} | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState<Product[] | null>(initialProducts);
  const [error, setError] = useState<any>(initialError);
  const [loading, setLoading] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const latestQuery = useRef<AbortController | null>(null);

  // Pagination settings
  const PRODUCTS_PER_PAGE = 24; // 6 rows × 4 columns

  // Function to fetch products with filters
  const fetchProducts = async (model?: string, search?: string) => {
    latestQuery.current?.abort();
    const request = new AbortController();
    latestQuery.current = request;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (model) params.append('model', model);
      if (search) params.append('search', search);

      const response = await fetch(`/api/products?${params.toString()}`, { signal: request.signal });
      const result = await response.json();
      if (request.signal.aborted) return;

      if (response.ok) {
        setProducts(result.products);
        setError(null);
      } else {
        setError({ message: result.error || 'Failed to fetch products' });
        setProducts([]);
      }
    } catch {
      if (request.signal.aborted) return;
      setError({ message: 'Failed to fetch products' });
      setProducts([]);
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    // The browser may accept input before React attaches its change handler.
    const earlySearch = searchInput.current?.value;
    if (earlySearch) {
      setSearchTerm(earlySearch);
      fetchProducts(undefined, earlySearch);
    }
    return () => latestQuery.current?.abort();
  }, []);

  // Pagination calculations - now using products directly since filtering is done server-side
  const totalProducts = products?.length || 0;
  const totalPages = Math.ceil(totalProducts / PRODUCTS_PER_PAGE);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const endIndex = startIndex + PRODUCTS_PER_PAGE;
  const currentProducts = products?.slice(startIndex, endIndex) || [];

  // Reset to first page when filters change
  useMemo(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const handleCategoryClick = (filter: string) => {
    const newCategory = selectedCategory === filter ? null : filter;
    setSelectedCategory(newCategory);
    fetchProducts(newCategory || undefined, searchTerm || undefined);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSearchTerm = e.target.value;
    setSearchTerm(newSearchTerm);
    fetchProducts(selectedCategory || undefined, newSearchTerm || undefined);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of products section
    document.querySelector('#products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageClick = (imageUrl: string, title: string) => {
    setSelectedImage({ url: imageUrl, title });
    setIsModalOpen(true);
    // Prevent background scrolling
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
    // Restore background scrolling
    document.body.style.overflow = 'unset';
  };

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isModalOpen) {
        closeModal();
      }
    };

    if (isModalOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  return (
    <div className={s.pricing}>
      <main>
        <div className={s.intro}>
          <div className={s.wrap}>
            <div className={s.eyebrow}>Wholesale account</div>
            <h1>Product pricing<span>.</span></h1>
            <input
              ref={searchInput}
              type="search"
              placeholder="Search products…"
              value={searchTerm}
              onChange={handleSearchChange}
              aria-label="Search products"
            />
          </div>
        </div>
        <div className={`${s.wrap} ${s.catalog}`}>
          <aside>
            <h2>Product categories</h2>
            {categories.map(category => (
              <details key={category.brand}>
                <summary>{category.brand}</summary>
                {category.subcategories.map(subcategory => (
                  <button
                    type="button"
                    key={subcategory.name}
                    onClick={() => handleCategoryClick(subcategory.filter)}
                    aria-pressed={selectedCategory === subcategory.filter}
                  >
                    {subcategory.name}
                  </button>
                ))}
              </details>
            ))}
          </aside>

          <section className={s.results} id="products-section">
            <div className={s.summary}>
              <h2>Products</h2>
              <div className="text-sm text-gray-600">
                {error ? null : totalProducts > 0 ? (
                  <>
                    Showing {startIndex + 1}-{Math.min(endIndex, totalProducts)} of {totalProducts} products
                    {totalPages > 1 && (
                      <span className="ml-2 text-gray-600">
                        (Page {currentPage} of {totalPages})
                      </span>
                    )}
                  </>
                ) : (
                  `Showing 0 of ${products?.length || 0} products`
                )}
                {selectedCategory && (
                  <span className={s.filter}>
                    {selectedCategory}
                    <button
                      onClick={() => setSelectedCategory(null)}
                      aria-label="Clear category"
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>
            </div>
            
            {loading ? (
              <div className={s.message}>
                <div className="text-gray-600">
                  <svg className="animate-spin mx-auto h-12 w-12 text-green-500 mb-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Loading products...</h3>
                </div>
              </div>
            ) : error ? (
              <div className="bg-red-50 rounded-md p-4" role="alert">
                <p className="text-red-800 font-medium">Unable to load products. Please try again later.</p>
              </div>
            ) : (Array.isArray(currentProducts) && currentProducts.length > 0 ? (
              <>
                <div className={s.cards}>
                  {currentProducts.map((p) => {
                    const imageUrl = p.images?.[0];
                    return (
                      <article key={p.id}>
                        {imageUrl && (
                          <button type="button" onClick={() => handleImageClick(imageUrl, p.title || "Product image")}
                            aria-label={`Enlarge ${p.title || 'product image'}`}>
                            <img src={imageUrl} alt={p.title || "Product image"} loading="lazy" />
                          </button>
                        )}
                        <h3>{p.title ?? "Untitled"}</h3>
                        <a href={`/wholesale-inquiry?product=${encodeURIComponent(p.title || '')}#quote-form`} className="hover:underline">Request a quote →</a>
                      </article>
                    );
                  })}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className={s.pagination}>
                    {/* Previous Button */}
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>

                    {/* Page Numbers */}
                    <div className="flex space-x-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                        // Show first page, last page, current page, and pages around current page
                        const showPage =
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1);

                        const showEllipsis =
                          (page === currentPage - 2 && currentPage > 3) ||
                          (page === currentPage + 2 && currentPage < totalPages - 2);

                        if (showEllipsis) {
                          return (
                            <span key={`ellipsis-${page}`} className="px-3 py-2 text-gray-500">
                              ...
                            </span>
                          );
                        }

                        if (!showPage) return null;

                        return (
                          <button
                            key={page}
                            onClick={() => handlePageChange(page)}
                            aria-current={currentPage === page ? 'page' : undefined}
                          >
                            {page}
                          </button>
                        );
                      })}
                    </div>

                    {/* Next Button */}
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className={s.message}>
                <div className="text-gray-600">
                  <svg className="mx-auto h-12 w-12 text-gray-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {(searchTerm || selectedCategory) ? 'No matching products found' : 'No products yet'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {(searchTerm || selectedCategory) 
                      ? 'Try adjusting your search or filter criteria.' 
                      : 'Check back later for available products.'
                    }
                  </p>

                </div>
              </div>
            ))}
          </section>
        </div>
      </main>

      {/* Image Modal */}
      {isModalOpen && selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 backdrop-blur-sm animate-fadeIn p-4"
          onClick={closeModal}
        >
          <div className="relative w-full max-w-5xl max-h-[95vh] flex flex-col">
            {/* Close button */}
            <button
              onClick={closeModal}
              className="absolute top-2 right-2 text-white hover:text-gray-300 transition-colors duration-200 z-10 bg-black bg-opacity-50 rounded-full p-2"
              aria-label="Close image"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Image container */}
            <div
              className="relative bg-gray-900 rounded-lg shadow-2xl overflow-hidden animate-scaleIn flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
              style={{ maxHeight: '90vh' }}
            >
              <img
                src={selectedImage.url}
                alt={selectedImage.title}
                className="max-w-full max-h-full object-contain"
                style={{ maxHeight: '85vh', maxWidth: '90vw' }}
              />

              {/* Image title overlay */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/70 to-transparent p-6">
                <h3 className="text-white text-xl font-semibold leading-tight">
                  {selectedImage.title}
                </h3>
              </div>
            </div>

            {/* Instructions */}
            <div className="text-center mt-4">
              <p className="text-gray-300 text-sm">
                Press <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">ESC</kbd> or click outside to close
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
