import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, User, MessageCircle, ShoppingBag, Video, 
  Users, Phone, Megaphone, PlaySquare, Settings, 
  Shield, X, Heart, Plus, Camera, Store 
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';

/* --------------------------------------------------------------- */
/*                            Sidebar (Full)                        */
/* --------------------------------------------------------------- */
const Sidebar = ({ onClose }) => {
  const location = useLocation();
  const pathname = location.pathname;
  const { user, isLoading } = useAuth();
  const socket = useSocket();

  const [notifications, setNotifications] = useState({
    messages: 3,
    communities: 2,
    announcements: 1
  });

  // Live notifications via Socket.io
  useEffect(() => {
    if (!socket) return;

    socket.on('notification', (data) => {
      setNotifications(prev => ({
        ...prev,
        [data.type]: (prev[data.type] || 0) + 1
      }));
    });

    return () => socket.off('notification');
  }, [socket]);

  const menuItems = [
    { icon: Home, label: 'Home', path: '/', notification: 0 },
    { icon: User, label: 'Profile', path: '/profile', notification: 0 },
    { icon: MessageCircle, label: 'Messages', path: '/messages', notification: notifications.messages },
    { icon: ShoppingBag, label: 'Marketplace', path: '/marketplace', notification: 0 },
    { icon: Video, label: 'Live Stream', path: '/live', notification: 0 },
    { icon: Users, label: 'Communities', path: '/communities', notification: notifications.communities },
    { icon: Phone, label: 'Video Call', path: '/video-call', notification: 0 },
    { icon: Megaphone, label: 'Announcements', path: '/announcements', notification: notifications.announcements },
    { icon: PlaySquare, label: 'Reels', path: '/reels', notification: 0 },
  ];

  const isActive = (path) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  if (isLoading) {
    return <SidebarSkeleton onClose={onClose} />;
  }

  return (
    <div className={`flex flex-col w-64 h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 ${onClose ? 'lg:border-r-0' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
            <Heart className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
              KellyFlo
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Hearts Meet, Minds Grow
            </p>
          </div>
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="h-5 w-5 text-gray-600 dark:text-gray-300" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                    active
                      ? 'bg-gradient-to-r from-royal-blue to-purple-600 text-white shadow-lg'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  {item.notification > 0 && (
                    <span className="bg-pink-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                      {item.notification}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}

          {/* Admin Link */}
          {isAdmin && (
            <li className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <Link
                to="/admin"
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  pathname.startsWith('/admin')
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Shield className="h-5 w-5" />
                <span className="font-medium">Admin Panel</span>
              </Link>
            </li>
          )}
        </ul>
      </nav>

      {/* Quick Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="bg-gradient-to-r from-royal-blue to-purple-600 rounded-xl p-4 text-white">
          <h3 className="font-bold text-sm mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <QuickAction
              icon={Plus}
              label="Create Post"
              onClick={() => alert('Create post modal')}
            />
            <QuickAction
              icon={Camera}
              label="Go Live"
              onClick={() => alert('Start live stream')}
            />
            <QuickAction
              icon={Store}
              label="Sell Item"
              onClick={() => alert('Open marketplace form')}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 text-center">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          © 2025 KellyFlo Connect
        </p>
      </div>
    </div>
  );
};

/* --------------------- Quick Action Button --------------------- */
const QuickAction = ({ icon: Icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-3 p-2.5 bg-white/20 rounded-lg hover:bg-white/30 transition-all text-xs font-medium"
  >
    <Icon className="h-4 w-4" />
    {label}
  </button>
);

/* --------------------- Skeleton --------------------- */
const SidebarSkeleton = ({ onClose }) => (
  <div className="flex flex-col w-64 h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 animate-pulse">
    <div className="p-6 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full" />
        <div>
          <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-32" />
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24 mt-1" />
        </div>
      </div>
    </div>
    <div className="flex-1 p-4 space-y-3">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded-xl" />
      ))}
    </div>
  </div>
);

export default Sidebar;