'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Play, Clock, Users, Search, Filter, Bookmark, 
  MoreVertical, TrendingUp, Gamepad2, ChefHat, 
  Music, Camera, Sparkles, Zap, Radio 
} from 'lucide-react'; // Removed incorrect 'Live' import
import { watchAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { useAuth } from '../../contexts/AuthContext';

/* --------------------------------------------------------------- */
/*                          Watch Video Hub                         */
/* --------------------------------------------------------------- */
const Watch = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [liveStreams, setLiveStreams] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const observer = useRef();

  const categoryIcons = {
    all: Sparkles,
    trending: TrendingUp,
    gaming: Gamepad2,
    cooking: ChefHat,
    music: Music,
    vlogs: Camera,
    tech: Zap
  };

  /* --------------------- Fetch Initial Data (Live & Categories) --------------------- */
  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [liveRes, catRes] = await Promise.all([
          watchAPI.getLive(),
          watchAPI.getCategories(),
        ]);
        setLiveStreams(liveRes.data.streams || []);
        setCategories([{ id: 'all', name: 'All', icon: 'Sparkles' }, ...catRes.data.categories]);
      } catch (err) {
        console.error('Watch fetch error:', err);
      }
    };
    fetchInitial();
  }, []);

  /* --------------------- Fetch Videos on Filter Change --------------------- */
  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true);
      setPage(1);
      try {
        const res = await watchAPI.getVideos({
          page: 1,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          query: searchQuery
        });
        setVideos(res.data.videos || []);
        setHasMore(res.data.has_more);
      } catch (err) {
        console.error('Error fetching videos:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchVideos();
  }, [selectedCategory, searchQuery]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isFetchingMore) return;
    setIsFetchingMore(true);
    try {
      const res = await watchAPI.getVideos({
        page: page + 1,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        query: searchQuery
      });
      setVideos(prev => [...prev, ...(res.data.videos || [])]);
      setPage(prev => prev + 1);
      setHasMore(res.data.has_more);
    } catch (err) {
      console.error('Load more error:', err);
    } finally {
      setIsFetchingMore(false);
    }
  }, [page, hasMore, isFetchingMore, selectedCategory, searchQuery]);

  /* --------------------- Infinite Scroll --------------------- */
  const lastVideoRef = useCallback((node) => {
    if (isFetchingMore || !hasMore) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        loadMore();
      }
    }, { threshold: 0.1 });
    if (node) observer.current.observe(node);
  }, [isFetchingMore, hasMore, loadMore]);

  /* --------------------- Filters --------------------- */
  const filteredVideos = videos.filter(v => 
    selectedCategory === 'all' || v.category === selectedCategory
  ).filter(v => 
    !searchQuery || v.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /* --------------------- Actions --------------------- */
  const handleWatchLater = async (videoId) => {
    const originalVideos = [...videos];
    // Optimistic update
    setVideos(prev => prev.map(v => 
      v.id === videoId ? { ...v, is_bookmarked: !v.is_bookmarked } : v
    ));

    try {
      const video = videos.find(v => v.id === videoId);
      if (video?.is_bookmarked) {
        await watchAPI.unbookmark(videoId);
      } else {
        await watchAPI.bookmark(videoId);
      }
    } catch (err) {
      setVideos(originalVideos); // Revert on error
      console.error('Bookmark error:', err);
    }
  };

  const formatViewCount = (count) => {
    if (count >= 1_000_000) return (count / 1_000_000).toFixed(1) + 'M';
    if (count >= 1_000) return (count / 1_000).toFixed(1) + 'K';
    return count.toString();
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading && videos.length === 0) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 flex items-center justify-center">
              <Play className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Watch</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search videos..."
                className="pl-10 pr-4 py-2 w-64 bg-gray-100 dark:bg-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue text-sm"
              />
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map(cat => {
            const Icon = categoryIcons[cat.id] || Sparkles;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-royal-blue text-white shadow-lg'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Streams */}
      {liveStreams.length > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Radio className="h-6 w-6 text-red-500 animate-pulse" />
            Live Now
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {liveStreams.map(stream => (
              <div
                key={stream.id}
                onClick={() => navigate(`/watch/${stream.id}`)}
                className="group relative bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer"
              >
                <div className="aspect-video relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-600 to-pink-600" />
                  <img
                    src={stream.thumbnail}
                    alt={stream.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-bold flex items-center gap-1"> 
                    <Radio className="h-3 w-3 animate-pulse" />
                    LIVE
                  </div>
                  <div className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {formatViewCount(stream.viewers)}
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 text-sm">
                    {stream.title}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    {stream.channel_name}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Videos */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          {selectedCategory === 'all' ? 'Recommended for You' : `${categories.find(c => c.id === selectedCategory)?.name} Videos`}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredVideos.map((video, idx) => {
            const isLast = idx === filteredVideos.length - 1;
            return (
              <div
                key={video.id}
                ref={isLast ? lastVideoRef : null}
                onClick={() => navigate(`/watch/${video.id}`)}
                className="group relative bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer"
              >
                <div className="aspect-video relative">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                    {formatDuration(video.duration)}
                  </div>
                  {video.is_live && (
                    <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-bold flex items-center gap-1"> 
                      <Radio className="h-3 w-3 animate-pulse" />
                      LIVE
                    </div>
                  )}
                </div>
                <div className="p-3 flex items-start justify-between">
                  <div className="flex-1 pr-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 text-sm">
                      {video.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 mt-1">
                      <span>{video.channel_name}</span>
                      <span>•</span>
                      <span>{formatViewCount(video.views)} views</span>
                      <span>•</span>
                      <span>{video.time_ago}</span>
                    </div>
                  </div>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      handleWatchLater(video.id);
                    }}
                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Bookmark
                      className={`h-5 w-5 ${video.is_bookmarked ? 'fill-royal-blue text-royal-blue' : 'text-gray-600 dark:text-gray-400'}`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Load More Indicator */}
        {isFetchingMore && (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="medium" />
          </div>
        )}

        {/* No Results */}
        {filteredVideos.length === 0 && !loading && (
          <div className="text-center py-16">
            <Play className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <p className="text-lg text-gray-600 dark:text-gray-400">
              No videos found. Try adjusting your filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Watch;