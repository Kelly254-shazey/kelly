'use client';

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  Search,
  Filter,
  Plus,
  MapPin,
  Heart,
  Share,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { marketplaceAPI } from '../../services/api';
import { CATEGORIES, COUNTIES } from '../../utils/constants';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

// ---------------------- Marketplace Page ----------------------
const Marketplace = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 12,
    total: 0,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    county: '',
    minPrice: '',
    maxPrice: '',
    condition: '',
  });

  const searchInputRef = useRef(null);

  // --------------------- Debounced Search ---------------------
  const debouncedSearch = useMemo(() => {
    let timeout;
    return (value) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        setSearchQuery(value.trim());
        setPage(1);
      }, 400);
    };
  }, []);

  // --------------------- Fetch Products ---------------------
  const fetchProducts = useCallback(
    async (pageNum = 1) => {
      setLoading(true);
      try {
        const params = {
          page: pageNum,
          search: searchQuery,
          ...filters,
        };

        const response = await marketplaceAPI.getProducts(params);
        const raw = response?.data;

        // Laravel returns: { data: [...], current_page, last_page, ... }
        const dataArray = Array.isArray(raw?.data)
          ? raw.data
          : raw?.products ?? raw ?? [];

        setProducts(dataArray);

        if (raw?.current_page !== undefined) {
          setPagination({
            current_page: raw.current_page,
            last_page: raw.last_page,
            per_page: raw.per_page ?? dataArray.length,
            total: raw.total ?? 0,
          });
        } else {
          setPagination((prev) => ({
            ...prev,
            current_page: pageNum,
            last_page: pageNum,
          }));
        }
      } catch (error) {
        console.error('Failed to fetch products:', error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    },
    [searchQuery, filters]
  );

  // --------------------- Effects ---------------------
  useEffect(() => {
    fetchProducts(page);
  }, [fetchProducts, page]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, filters]);

  // --------------------- Handlers ---------------------
  const goToPage = (p) => {
    if (p < 1 || p > pagination.last_page || p === page) return;
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({
      category: '',
      county: '',
      minPrice: '',
      maxPrice: '',
      condition: '',
    });
    setSearchQuery('');
    if (searchInputRef.current) searchInputRef.current.value = '';
  };

  const injectMockData = () => {
    const mock = [
      {
        id: 'm1',
        title: 'iPhone 13 Pro',
        description: 'Excellent condition, 256GB, with box and charger',
        price: 85000,
        county: 'Nairobi',
        condition: 'used',
        images: ['/default-product.svg'],
        is_liked: false,
        likes_count: 12,
        created_at: '2025-03-10',
        user: { id: '1', name: 'John Doe', avatar: '/default-avatar.png' },
      },
      {
        id: 'm2',
        title: 'Mountain Bike',
        description: 'Lightly used, perfect for trails',
        price: 45000,
        county: 'Kiambu',
        condition: 'used',
        images: ['/default-product.svg'],
        is_liked: true,
        likes_count: 8,
        created_at: '2025-03-08',
        user: { id: '2', name: 'Bike Shop', avatar: '/default-avatar.png' },
      },
    ];
    setProducts(mock);
  };

  // --------------------- Render ---------------------
  if (loading && page === 1) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Marketplace
          </h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            Buy and sell items in your community
          </p>
        </div>
        <button className="mt-4 flex items-center space-x-2 rounded-lg bg-royal-blue px-4 py-2.5 font-medium text-white shadow-md transition hover:bg-royal-blue/90 sm:mt-0">
          <Plus className="h-5 w-5" />
          <span>Sell Item</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search for items..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              onChange={(e) => debouncedSearch(e.target.value)}
              aria-label="Search marketplace"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium transition hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            <Filter className="h-4 w-4" />
            <span>Filters</span>
            {(filters.category ||
              filters.county ||
              filters.condition ||
              filters.minPrice ||
              filters.maxPrice) && (
              <span className="ml-1 rounded-full bg-royal-blue px-2 py-0.5 text-xs text-white">
                {Object.values(filters).filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="mt-5 border-t border-gray-200 pt-5 dark:border-gray-700">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 dark:border-gray-600 dark:bg-gray-700"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={filters.county}
                onChange={(e) => handleFilterChange('county', e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 dark:border-gray-600 dark:bg-gray-700"
              >
                <option value="">All Counties</option>
                {COUNTIES.map((county) => (
                  <option key={county} value={county}>
                    {county}
                  </option>
                ))}
              </select>

              <select
                value={filters.condition}
                onChange={(e) => handleFilterChange('condition', e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 dark:border-gray-600 dark:bg-gray-700"
              >
                <option value="">Any Condition</option>
                <option value="new">New</option>
                <option value="used">Used</option>
                <option value="refurbished">Refurbished</option>
              </select>

              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 dark:border-gray-600 dark:bg-gray-700"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 dark:border-gray-600 dark:bg-gray-700"
                />
              </div>

              <button
                onClick={resetFilters}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:border-gray-600 dark:text-red-400 dark:hover:bg-gray-700"
              >
                Clear All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Products Grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyState onMock={injectMockData} />
      )}

      {/* Pagination */}
      {pagination.last_page > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          <button
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1}
            className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>

          <span className="text-sm text-gray-600 dark:text-gray-400">
            Page {page} of {pagination.last_page}
          </span>

          <button
            onClick={() => goToPage(page + 1)}
            disabled={page >= pagination.last_page}
            className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

// ---------------------- Product Card ----------------------
const ProductCard = ({ product }) => {
  const [isLiked, setIsLiked] = useState(!!product.is_liked);
  const [likesCount, setLikesCount] = useState(product.likes_count ?? 0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsLiked(!!product.is_liked);
    setLikesCount(product.likes_count ?? 0);
  }, [product.is_liked, product.likes_count]);

  const handleLike = async () => {
    if (isLoading) return;
    setIsLoading(true);
    const wasLiked = isLiked;

    setIsLiked(!wasLiked);
    setLikesCount((prev) => (wasLiked ? Math.max(0, prev - 1) : prev + 1));

    try {
      const response = wasLiked
        ? await marketplaceAPI.unlike(product.id)
        : await marketplaceAPI.like(product.id);

      if (response?.data?.likes_count !== undefined) {
        setLikesCount(response.data.likes_count);
      }
    } catch (error) {
      console.error('Like failed:', error);
      setIsLiked(wasLiked);
      setLikesCount((prev) => (wasLiked ? prev + 1 : Math.max(0, prev - 1)));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="group cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all.hover:shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <div className="relative aspect-square overflow-hidden">
        <img
          src={product.images?.[0] || '/default-product.svg'}
          alt={product.title}
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
        />

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleLike();
          }}
          disabled={isLoading}
          className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-xs font-medium shadow-lg backdrop-blur-sm transition disabled:opacity-50 dark:bg-gray-800/90"
        >
          <Heart
            className={`h-4 w-4 ${
              isLiked
                ? 'fill-red-500 text-red-500'
                : 'text-gray-600 dark:text-gray-300'
            } ${isLoading ? 'animate-pulse' : ''}`}
          />
          <span>{likesCount}</span>
        </button>

        <span
          className={`absolute left-3 top-3 rounded-full px-2 py-1 text-xs font-medium ${
            product.condition === 'new'
              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
              : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
          }`}
        >
          {product.condition}
        </span>
      </div>

      <div className="p-4">
        <h3 className="line-clamp-2 text-lg font-semibold text-gray-900 transition-colors group-hover:text-royal-blue dark:text-white">
          {product.title}
        </h3>
        <p className="mt-1 text-2xl font-bold text-royal-blue">
          KSh {product.price.toLocaleString()}
        </p>
        <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
          {product.description}
        </p>
        <div className="mt-3 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            <span>{product.county}</span>
          </div>
          <span>{new Date(product.created_at).toLocaleDateString()}</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <img
            src={product.user.avatar || '/default-avatar.png'}
            alt={product.user.name}
            className="h-7 w-7 rounded-full object-cover"
          />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {product.user.name}
          </span>
        </div>
        <div className="mt-4 flex gap-2">
          <button className="flex-1 rounded-lg bg-royal-blue py-2.5 text-sm font-medium text-white transition hover:bg-royal-blue/90">
            Buy Now
          </button>
          <button className="rounded-lg border border-gray-300 p-2.5 transition hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700">
            <Share className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ---------------------- Empty State ----------------------
const EmptyState = ({ onMock }) => {
  return (
    <div className="py-16 text-center">
      <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700">
        <Search className="h-10 w-10 text-gray-400" />
      </div>
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
        No products found
      </h3>
      <p className="mt-2 text-gray-500 dark:text-gray-400">
        Try adjusting your filters or search terms
      </p>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <button
          onClick={onMock}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium transition hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
        >
          Load Mock Data
        </button>
        <button
          onClick={() => {
            localStorage.setItem(
              'kellyflo-token',
              '2|iWbA12UPa8wZ6OjgMAD2e88KhwixwWQmi6NHa7BN47ffbd3b'
            );
            window.location.reload();
          }}
          className="rounded-lg bg-royal-blue px-5 py-2.5 text-sm font-medium text-white transition hover:bg-royal-blue/90"
        >
          Login as Test User
        </button>
      </div>
    </div>
  );
};

export default Marketplace;