import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Plus, Calendar, MessageCircle, Search, 
  X, Globe, Lock, Check, Loader2, Sparkles, AlertCircle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { communityAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const Communities = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [error, setError] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [form, setForm] = useState({
    name: '', description: '', category: '', privacy: 'public', image: null
  });
  const [formErrors, setFormErrors] = useState({});
  const observer = useRef();

  /* --------------------- Debounce Search --------------------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  /* --------------------- Fetch Categories --------------------- */
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const catRes = await communityAPI.getCategories();
        setCategories([{ id: 'all', name: 'All Communities' }, ...catRes.data.categories]);
      } catch (err) {
        console.error('Categories fetch error:', err);
      }
    };
    fetchCategories();
  }, []);

  /* --------------------- Fetch Communities (with filters) --------------------- */
  useEffect(() => {
    const fetchCommunities = async () => {
      setLoading(true);
      setPage(1);
      try {
        const res = await communityAPI.getCommunities({
          page: 1,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          query: debouncedSearch || undefined
        });
        setCommunities(res.data.data || []);
        setHasMore(res.data.next_page_url !== null);
      } catch (err) {
        console.error('Communities fetch error:', err);
        setError('Failed to load communities. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchCommunities();
  }, [debouncedSearch, selectedCategory]);

  /* --------------------- Load More --------------------- */
  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await communityAPI.getCommunities({
        page: page + 1,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        query: debouncedSearch || undefined
      });
      setCommunities(prev => [...prev, ...(res.data.data || [])]);
      setPage(prev => prev + 1);
      setHasMore(res.data.next_page_url !== null);
    } catch (err) {
      console.error('Load more error:', err);
      setError('Failed to load more communities.');
    } finally {
      setLoadingMore(false);
    }
  }, [page, hasMore, loadingMore, selectedCategory, debouncedSearch]);

  /* --------------------- Infinite Scroll --------------------- */
  const lastCommunityRef = useCallback((node) => {
    if (loadingMore || !hasMore) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loadingMore) {
        loadMore();
      }
    }, { threshold: 0.1 });

    if (node) observer.current.observe(node);
  }, [hasMore, loadingMore, loadMore]);

  /* --------------------- Cleanup Image Preview --------------------- */
  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  /* --------------------- Modal Focus Management --------------------- */
  useEffect(() => {
    if (showCreateModal) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        const firstInput = document.querySelector('input[type="text"]');
        firstInput?.focus();
      }, 100);
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showCreateModal]);

  /* --------------------- Actions --------------------- */
  const join = async (id) => {
    try {
      await communityAPI.join(id);
      setCommunities(prev => prev.map(c => 
        c.id === id ? { ...c, is_member: true, members_count: c.members_count + 1 } : c
      ));
    } catch (err) {
      setError('Failed to join community. Please try again.');
      setTimeout(() => setError(null), 5000);
    }
  };

  const leave = async (id) => {
    try {
      await communityAPI.leave(id);
      setCommunities(prev => prev.map(c => 
        c.id === id ? { ...c, is_member: false, members_count: c.members_count - 1 } : c
      ));
    } catch (err) {
      setError('Failed to leave community. Please try again.');
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setForm(prev => ({ ...prev, image: file }));
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleCreate = async () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Name is required';
    if (!form.description.trim()) errors.description = 'Description is required';
    if (!form.category) errors.category = 'Category is required';
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setCreateLoading(true);
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('description', form.description);
      formData.append('category_id', form.category);
      formData.append('privacy', form.privacy);
      if (form.image) formData.append('image', form.image);

      const res = await communityAPI.create(formData);
      setCommunities(prev => [res.data.community, ...prev]);
      setShowCreateModal(false);
      setForm({ name: '', description: '', category: '', privacy: 'public', image: null });
      setFormErrors({});
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
        setImagePreview(null);
      }
    } catch (err) {
      setError('Failed to create community. Please try again.');
      setTimeout(() => setError(null), 5000);
    } finally {
      setCreateLoading(false);
    }
  };

  const fallbackImg = (e) => {
    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjMyMCIgdmlld0JveD0iMCAwIDYwMCAzMjAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI2MDAiIGhlaWdodD0iMzIwIiBmaWxsPSIjRjNGNEY2Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iMTYwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5Q0E0QUYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5Db21tdW5pdHk8L3RleHQ+Cjwvc3ZnPg==';
  };

  const formatCount = (count) => {
    if (count >= 1_000_000) return (count / 1_000_000).toFixed(1) + 'M';
    if (count >= 1_000) return (count / 1_000).toFixed(1) + 'K';
    return count.toString();
  };

  if (loading && communities.length === 0) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      {/* Error Toast */}
      {error && (
        <div className="fixed bottom-4 right-4 z-50 bg-red-500 text-white px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 animate-slide-up">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Communities</h1>
          <p className="text-gray-600 dark:text-gray-400">Discover and join communities that match your interests</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-3 bg-royal-blue text-white rounded-xl font-semibold hover:bg-royal-blue/90 shadow-lg transition-all"
        >
          <Plus className="h-5 w-5" />
          Create Community
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search communities..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue text-gray-900 dark:text-white"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
          className="px-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue text-gray-900 dark:text-white"
        >
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {communities.map((community, idx) => {
          const isLast = idx === communities.length - 1;
          return (
            <div
              key={community.id}
              ref={isLast ? lastCommunityRef : null}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-xl transition-all overflow-hidden group"
            >
              <div className="relative h-40 bg-gray-200 dark:bg-gray-700">
                <img
                  src={community.image || '/default-community.jpg'}
                  alt={community.name}
                  onError={fallbackImg}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-3 left-3 flex items-center gap-2">
                  {community.privacy === 'private' ? (
                    <Lock className="h-4 w-4 text-white" />
                  ) : (
                    <Globe className="h-4 w-4 text-white" />
                  )}
                  <span className="text-xs text-white font-medium">
                    {community.privacy === 'private' ? 'Private' : 'Public'}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2 group-hover:text-royal-blue transition-colors">
                  {community.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                  {community.description}
                </p>

                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{formatCount(community.members_count)} members</span>
                  </div>
                  {community.category && (
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-full text-xs">
                      {community.category}
                    </span>
                  )}
                </div>

                {community.is_member ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => navigate(`/communities/${community.id}`)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Chat
                    </button>
                    <button
                      onClick={() => leave(community.id)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-royal-blue text-white rounded-xl font-medium hover:bg-royal-blue/90 transition-all"
                    >
                      <Calendar className="h-4 w-4" />
                      Leave
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => join(community.id)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-royal-blue text-white rounded-xl font-semibold hover:bg-royal-blue/90 shadow-md transition-all"
                  >
                    <Plus className="h-5 w-5" />
                    Join Community
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Load More */}
      {loadingMore && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-royal-blue" />
        </div>
      )}

      {/* No Results */}
      {communities.length === 0 && !loading && (
        <div className="text-center py-16">
          <Sparkles className="h-16 w-16 mx-auto mb-4 text-gray-400" />
          <p className="text-lg text-gray-600 dark:text-gray-400">
            No communities found. Try adjusting your filters or create one!
          </p>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div 
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" 
          onClick={() => setShowCreateModal(false)}
        >
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 id="modal-title" className="text-2xl font-bold text-gray-900 dark:text-white">Create Community</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue"
                    placeholder="e.g. React Developers"
                  />
                  {formErrors.name && <p className="mt-1 text-sm text-red-600">{formErrors.name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue resize-none"
                    placeholder="What is this community about?"
                  />
                  {formErrors.description && <p className="mt-1 text-sm text-red-600">{formErrors.description}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue"
                  >
                    <option value="">Select category</option>
                    {categories.filter(c => c.id !== 'all').map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                  {formErrors.category && <p className="mt-1 text-sm text-red-600">{formErrors.category}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Privacy</label>
                  <div className="flex gap-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="privacy"
                        value="public"
                        checked={form.privacy === 'public'}
                        onChange={e => setForm(prev => ({ ...prev, privacy: e.target.value }))}
                        className="text-royal-blue focus:ring-royal-blue"
                      />
                      <Globe className="h-4 w-4" />
                      <span className="dark:text-white">Public</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="privacy"
                        value="private"
                        checked={form.privacy === 'private'}
                        onChange={e => setForm(prev => ({ ...prev, privacy: e.target.value }))}
                        className="text-royal-blue focus:ring-royal-blue"
                      />
                      <Lock className="h-4 w-4" />
                      <span className="dark:text-white">Private</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cover Image (optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-royal-blue file:text-white hover:file:bg-royal-blue/90"
                  />
                  {imagePreview && (
                    <div className="mt-3">
                      <img src={imagePreview} alt="Preview" className="w-full h-40 object-cover rounded-xl" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleCreate}
                  disabled={createLoading}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-royal-blue text-white rounded-xl font-semibold hover:bg-royal-blue/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {createLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                  Create
                </button>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-5 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Communities;