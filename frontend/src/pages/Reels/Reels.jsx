
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Play, Pause, Volume2, VolumeX, Heart, MessageCircle, Share2, 
  MoreHorizontal, Music, Bookmark, Plus, X, Check
} from 'lucide-react';
import { reelsAPI, profileAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

/* --------------------------------------------------------------- */
/*                         Reels Page (TikTok Style)               */
/* --------------------------------------------------------------- */
const Reels = () => {
  const navigate = useNavigate(); // <- React Router v6
  const { user: currentUser } = useAuth();

  const [reels, setReels] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  /* --------------------- Fetch Reels --------------------- */
  useEffect(() => {
    let mounted = true;
    const fetchReels = async () => {
      try {
        const { data } = await reelsAPI.getFeed();
        if (!mounted) return;
        setReels(data.reels || []);
        setCurrentIndex(0);
      } catch (err) {
        console.error('Reels fetch error:', err);
      }
    };
    fetchReels();
    return () => { mounted = false; };
  }, []);

  const currentReel = reels[currentIndex];
  const liked = Boolean(currentReel?.is_liked);
  const bookmarked = Boolean(currentReel?.is_bookmarked);
  const following = Boolean(currentReel?.is_following || currentReel?.user?.is_following);

  /* ------------------ Sync per-reel states ---------------- */
  useEffect(() => {
    if (currentReel) {
      // start playing when reel changes
      setIsPlaying(true);
    }
  }, [currentReel]);

  /* --------------------- Swipe & Navigation --------------------- */
  const nextReel = React.useCallback(() => {
    if (reels.length === 0) return;
    setCurrentIndex(prev => (prev + 1) % reels.length);
  }, [reels.length]);

  const prevReel = React.useCallback(() => {
    if (reels.length === 0) return;
    setCurrentIndex(prev => (prev - 1 + reels.length) % reels.length);
  }, [reels.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e) => {
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e) => {
      touchEndY.current = e.changedTouches[0].clientY;
      handleSwipe();
    };

    const handleWheel = (e) => {
      // prevent default scrolling when over the reels container
      e.preventDefault();
      if (e.deltaY > 50) nextReel();
      else if (e.deltaY < -50) prevReel();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown' || e.code === 'Space') nextReel();
      if (e.key === 'ArrowUp') prevReel();
    };

    const handleSwipe = () => {
      const diff = touchStartY.current - touchEndY.current;
      if (Math.abs(diff) > 80) {
        if (diff > 0) nextReel();
        else prevReel();
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reels.length, nextReel, prevReel]);

  /* --------------------- Video Controls --------------------- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const playVideo = () => {
      video.play().catch(() => {});
      setIsPlaying(true);
    };

    const pauseVideo = () => {
      video.pause();
      setIsPlaying(false);
    };

    if (isPlaying) playVideo();
    else pauseVideo();

    const handleEnded = () => nextReel();
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('ended', handleEnded);
    };
  }, [currentIndex, isPlaying, nextReel]);

  const togglePlay = () => {
    setIsPlaying(prev => !prev);
    // actual play/pause handled in useEffect above
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    // toggle based on actual video state
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const goToReel = (index) => {
    if (index < 0 || index >= reels.length) return;
    setCurrentIndex(index);
  };

  /* --------------------- Actions --------------------- */
  const handleLike = async () => {
    if (!currentReel) return;
    try {
      if (liked) {
        await reelsAPI.unlike(currentReel.id);
        setReels(prev => prev.map((r, i) => i === currentIndex ? { ...r, likes_count: Math.max(0, (r.likes_count || 0) - 1), is_liked: false } : r));
      } else {
        await reelsAPI.like(currentReel.id);
        setReels(prev => prev.map((r, i) => i === currentIndex ? { ...r, likes_count: (r.likes_count || 0) + 1, is_liked: true } : r));
      }
    } catch (err) {
      console.error('Like error:', err);
    }
  };

  const handleBookmark = async () => {
    if (!currentReel) return;
    try {
      if (bookmarked) {
        await reelsAPI.unbookmark(currentReel.id);
        setReels(prev => prev.map((r, i) => i === currentIndex ? { ...r, bookmarks_count: Math.max(0, (r.bookmarks_count || 0) - 1), is_bookmarked: false } : r));
      } else {
        await reelsAPI.bookmark(currentReel.id);
        setReels(prev => prev.map((r, i) => i === currentIndex ? { ...r, bookmarks_count: (r.bookmarks_count || 0) + 1, is_bookmarked: true } : r));
      }
    } catch (err) {
      console.error('Bookmark error:', err);
    }
  };

  const handleFollow = async () => {
    if (!currentReel || !currentReel.user) return;
    try {
      if (following) {
        await profileAPI.unfollow(currentReel.user.id);
        // optional: update reels list user follow info
        setReels(prev => prev.map((r, i) => i === currentIndex ? { ...r, user: { ...r.user, is_following: false } } : r));
      } else {
        await profileAPI.follow(currentReel.user.id);
        setReels(prev => prev.map((r, i) => i === currentIndex ? { ...r, user: { ...r.user, is_following: true } } : r));
      }
    } catch (err) {
      console.error('Follow error:', err);
    }
  };

  const formatCount = (count) => {
    const n = Number(count || 0);
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toString();
  };

  if (!currentReel) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-center">
          <Play className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <p className="text-lg text-gray-400">No reels available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen items-center justify-center bg-black">
      <div 
        ref={containerRef}
        className="relative h-full w-full max-w-[500px] overflow-hidden bg-black"
      >
        {/* Video */}
        <video
          ref={videoRef}
          src={currentReel.video_url}
          muted={isMuted}
          loop
          playsInline
          className="h-full w-full object-cover"
          onClick={togglePlay}
        />

        {/* Pause Overlay */}
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <button
              onClick={togglePlay}
              className="rounded-full bg-white/20 p-6 backdrop-blur-sm"
            >
              <Play className="h-16 w-16 fill-white text-white" />
            </button>
          </div>
        )}

        {/* Top Bar */}
        <div className="absolute left-0 right-0 top-0 flex items-center justify-between p-4">
          <h1 className="text-lg font-bold text-white">Reels</h1>
          <div className="flex gap-2">
            <button
              onClick={toggleMute}
              className="rounded-full p-2 text-white hover:bg-white/10"
            >
              {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button className="rounded-full p-2 text-white hover:bg-white/10">
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Right Action Bar */}
        <div className="absolute bottom-20 right-3 flex flex-col items-center gap-6">
          {/* Avatar + Follow */}
          <div className="relative">
            <img
              src={currentReel.user.avatar}
              alt={currentReel.user.name}
              className="h-12 w-12 rounded-full border-2 border-white object-cover"
            />
            <button
              onClick={handleFollow}
              className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-black p-1 transition-all ${following ? 'bg-gray-400' : 'bg-red-500 hover:bg-red-600'}`}
            >
              {following ? (
                <Check className="h-4 w-4 text-white" strokeWidth={3} />
              ) : (
                <Plus className="h-4 w-4 text-white" strokeWidth={3} />
              )}
            </button>
          </div>

          {/* Like */}
          <button onClick={handleLike} className="group flex flex-col items-center gap-1">
            <Heart
              className={`h-8 w-8 transition-all ${liked ? 'fill-red-500 text-red-500 scale-110' : 'text-white group-hover:scale-110'}`}
              strokeWidth={1.5}
            />
            <span className="text-xs font-bold text-white">
              {formatCount(currentReel.likes_count)}
            </span>
          </button>

          {/* Comment */}
          <button className="group flex flex-col items-center gap-1">
            <MessageCircle className="h-8 w-8 text-white group-hover:scale-110 transition-transform" strokeWidth={1.5} />
            <span className="text-xs font-bold text-white">{formatCount(currentReel.comments_count)}</span>
          </button>

          {/* Bookmark */}
          <button onClick={handleBookmark} className="group flex flex-col items-center gap-1">
            <Bookmark
              className={`h-7 w-7 transition-all ${bookmarked ? 'fill-yellow-400 text-yellow-400 scale-110' : 'text-white group-hover:scale-110'}`}
              strokeWidth={1.5}
            />
            <span className="text-xs font-bold text-white">
              {formatCount(currentReel.bookmarks_count)}
            </span>
          </button>

          {/* Share */}
          <button className="group flex flex-col items-center gap-1">
            <Share2 className="h-7 w-7 text-white group-hover:scale-110 transition-transform" strokeWidth={1.5} />
            <span className="text-xs font-bold text-white">{formatCount(currentReel.shares_count)}</span>
          </button>

          {/* Music Disc */}
          <div className="mt-4 h-10 w-10 animate-spin-slow overflow-hidden rounded-full border-2 border-white bg-gradient-to-r from-purple-500 to-pink-500 p-1">
            <div className="flex h-full w-full items-center justify-center rounded-full bg-black">
              <Music className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Bottom Info */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
          <div className="max-w-full pr-20">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-base font-bold text-white">@{currentReel.user.username}</span>
              <button
                onClick={handleFollow}
                className={`rounded px-3 py-1 text-sm font-bold transition-all ${following ? 'border border-white/50 text-white' : 'bg-white text-black'}`}
              >
                {following ? 'Following' : 'Follow'}
              </button>
            </div>
            <p className="mb-2 line-clamp-2 text-sm text-white">{currentReel.caption}</p>
            <div className="flex items-center gap-2 text-sm text-white">
              <Music className="h-4 w-4" />
              <span className="truncate">{currentReel.music_name}</span>
            </div>
          </div>
        </div>

        {/* Progress Dots */}
        <div className="absolute right-2 top-20 flex flex-col gap-1">
          {reels.map((_, i) => (
            <button
              key={i}
              onClick={() => goToReel(i)}
              className={`rounded-full transition-all ${i === currentIndex ? 'h-8 w-1.5 bg-white' : 'h-1.5 w-1.5 bg-white/50 hover:bg-white/70'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Reels;
