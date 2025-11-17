
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Megaphone, Calendar, MapPin, Users, Search, Bell, BellOff,
  Clock, Check, AlertCircle, Info, Sparkles, Loader2
} from 'lucide-react';

import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { announcementAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

/* ----------------------------------------------------- */
/*                 Announcements & Events                */
/* ----------------------------------------------------- */
const Announcements = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const socket = useSocket();

  const [announcements, setAnnouncements] = useState([]);
  const [events, setEvents] = useState([]);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(true);

  const observer = useRef(null);

  /* ----------------------------------------------------- */
  /*               Debounce Search Input                   */
  /* ----------------------------------------------------- */
  const debounce = (func, delay = 400) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => func(...args), delay);
    };
  };

  const handleSearch = useCallback(
    debounce((q) => setSearchQuery(q), 300),
    []
  );

  // Reset logic when filter/search changes
  useEffect(() => {
    setPage(1);
    setAnnouncements([]);
    setEvents([]);
    // The `loadMore` function will be triggered by the observer if needed,
    // or we could trigger it manually here. Let's let the observer handle it.
  }, [searchQuery, filter]);

  /* ----------------------------------------------------- */
  /*                   Fetch Initial Data                  */
  /* ----------------------------------------------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [annRes, evtRes] = await Promise.all([
          announcementAPI.getAnnouncements({ page: 1 }),
          announcementAPI.getEvents({ page: 1 })
        ]);

        setAnnouncements(annRes.data.data || []);
        setEvents(evtRes.data.data || []);

        setHasMore(!!(annRes.data.next_page_url || evtRes.data.next_page_url));
      } catch (err) {
        console.error('Initial announcement fetch error:', err);
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchData();
  }, []);

  /* ----------------------------------------------------- */
  /*                  Live Socket Updates                  */
  /* ----------------------------------------------------- */
  useEffect(() => {
    if (!socket) return;

    socket.on('new_announcement', (ann) => {
      setAnnouncements((prev) => [ann, ...prev]);
    });

    socket.on('new_event', (evt) => {
      setEvents((prev) => [evt, ...prev]);
    });

    socket.on('rsvp_update', ({ eventId, count }) => {
      setEvents((prev) =>
        prev.map((e) => (e.id === eventId ? { ...e, attendees_count: count } : e))
      );
    });

    return () => {
      socket.off('new_announcement');
      socket.off('new_event');
      socket.off('rsvp_update');
    };
  }, [socket]);

  /* ----------------------------------------------------- */
  /*                    Load More Logic                    */
  /* ----------------------------------------------------- */
  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;

    setLoadingMore(true);

    try {
      const res =
        filter === 'event'
          ? await announcementAPI.getEvents({ page: page + 1, query: searchQuery })
          : await announcementAPI.getAnnouncements({
              page: page + 1,
              type: filter !== 'all' ? filter : undefined,
              query: searchQuery
            });

      const newItems = res.data.data || [];

      if (filter === 'event') {
        setEvents((prev) => [...prev, ...newItems]);
      } else {
        setAnnouncements((prev) => [...prev, ...newItems]);
      }

      setPage((prev) => prev + 1);
      setHasMore(res.data.next_page_url !== null);
    } catch (err) {
      console.error('Load more error:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [page, filter, searchQuery, hasMore, loadingMore]);

  /* ----------------------------------------------------- */
  /*                Infinite Scroll Observer               */
  /* ----------------------------------------------------- */
  const lastItemRef = useCallback(
    (node) => {
      if (loadingMore) return;

      if (observer.current) observer.current.disconnect();

      observer.current = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) loadMore();
        },
        { threshold: 0.1 }
      );

      if (node) observer.current.observe(node);
    },
    [loadingMore, loadMore]
  );

  /* ----------------------------------------------------- */
  /*                        RSVP                           */
  /* ----------------------------------------------------- */
  const rsvp = async (eventId) => {
    try {
      await announcementAPI.rsvp(eventId);

      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? { ...e, is_rsvped: true, attendees_count: e.attendees_count + 1 }
            : e
        )
      );
    } catch (err) {
      alert('Failed to RSVP. Please try again.');
    }
  };

  /* ----------------------------------------------------- */
  /* Helper Functions                                      */
  /* ----------------------------------------------------- */
  const formatDate = (date) =>
    new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

  const formatTime = (time) =>
    new Date(`1970-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    });

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'system':
        return <AlertCircle className="h-4 w-4" />;
      case 'feature':
        return <Sparkles className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  /* ----------------------------------------------------- */
  /*  Filtered & Searched Announcements                    */
  /* ----------------------------------------------------- */
  const filteredAnnouncements = announcements
    .filter((a) => filter === 'all' || a.category === filter)
    .filter(
      (a) =>
        !searchQuery ||
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.content.toLowerCase().includes(searchQuery.toLowerCase())
    );

  /* ----------------------------------------------------- */
  /*               Initial Loading Screen                  */
  /* ----------------------------------------------------- */
  if (loadingInitial) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Announcements & Events
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Stay updated with platform changes & upcoming events
          </p>
        </div>

        <button
          onClick={() => setShowNotifications(!showNotifications)}
          className={`p-3 rounded-xl transition-all ${
            showNotifications
              ? 'bg-royal-blue text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
          }`}
        >
          {showNotifications ? (
            <Bell className="h-5 w-5" />
          ) : (
            <BellOff className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search announcements or events..."
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-royal-blue text-gray-900 dark:text-white"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
            setAnnouncements([]);
            setEvents([]);
          }}
          className="px-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-royal-blue text-gray-900 dark:text-white"
        >
          <option value="all">All</option>
          <option value="system">System</option>
          <option value="feature">Features</option>
          <option value="event">Events</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Announcements */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-3">
            <Megaphone className="h-6 w-6 text-royal-blue" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Latest Announcements
            </h2>
          </div>

          {filteredAnnouncements.length === 0 ? (
            <EmptyState message="No announcements found" />
          ) : (
            <div className="space-y-5">
              {filteredAnnouncements.map((ann, idx) => {
                const isLast = idx === filteredAnnouncements.length - 1;

                return (
                  <div
                    key={ann.id}
                    ref={isLast ? lastItemRef : null}
                    className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {getCategoryIcon(ann.category)}
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                          {ann.title}
                        </h3>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityColor(
                          ann.priority
                        )}`}
                      >
                        {ann.priority.toUpperCase()}
                      </span>
                    </div>

                    <p className="text-gray-600 dark:text-gray-400 mb-4 leading-relaxed">
                      {ann.content}
                    </p>

                    <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                      <span>By {ann.author?.name || 'Admin'}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" /> {formatDate(ann.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {loadingMore && (
            <div className="flex justify-center py-6">
              <Loader2 className="h-8 w-8 animate-spin text-royal-blue" />
            </div>
          )}
        </div>

        {/* Events Sidebar */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Calendar className="h-6 w-6 text-pink-500" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Upcoming Events
            </h2>
          </div>

          {events.length === 0 ? (
            <EmptyState message="No upcoming events" />
          ) : (
            <div className="space-y-5">
              {events.map((event, idx) => {
                const isLast = idx === events.length - 1;

                return (
                  <div
                    key={event.id}
                    ref={isLast ? lastItemRef : null}
                    className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-lg transition-all overflow-hidden group"
                  >
                    <div className="relative h-40 bg-gray-200 dark:bg-gray-700">
                      <img
                        src={event.image || '/default-event.jpg'}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute bottom-3 left-3 text-white">
                        <p className="text-xs font-medium">{formatDate(event.date)}</p>
                        <p className="text-sm">{formatTime(event.time)}</p>
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2 group-hover:text-royal-blue transition">
                        {event.title}
                      </h3>

                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>{event.location}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          <span>{event.attendees_count} attending</span>
                        </div>
                      </div>

                      {event.is_rsvped ? (
                        <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-xl font-medium">
                          <Check className="h-4 w-4" /> You're going
                        </div>
                      ) : (
                        <button
                          onClick={() => rsvp(event.id)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-royal-blue text-white rounded-xl font-semibold hover:bg-royal-blue/90 transition"
                        >
                          <Calendar className="h-4 w-4" />
                          RSVP
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

/* ----------------------------------------------------- */
/*                     Empty State                       */
/* ----------------------------------------------------- */
const EmptyState = ({ message }) => (
  <div className="text-center py-16">
    <Megaphone className="h-16 w-16 mx-auto mb-4 text-gray-400" />
    <p className="text-lg text-gray-600 dark:text-gray-400">{message}</p>
  </div>
);

export default Announcements;
