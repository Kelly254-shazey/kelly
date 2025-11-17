import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, Home, Users, Video, MessageCircle, ShoppingCart, Grid, Zap, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';

/* --------------------------------------------------------------- */
/*                         Mobile Side Menu (Full)                  */
/* --------------------------------------------------------------- */
const MobileSideMenu = ({ open, onClose }) => {
  const location = useLocation();
  const pathname = location.pathname;
  const { user, logout } = useAuth();
  const socket = useSocket();
  const panelRef = useRef(null);
  const [messageCount, setMessageCount] = useState(3);

  // Live message count
  useEffect(() => {
    if (!socket) return;
    socket.on('new-message', () => {
      setMessageCount(prev => prev + 1);
    });
    return () => socket.off('new-message');
  }, [socket]);

  // Close on Escape + Focus Trap
  useEffect(() => {
    if (!open) return;

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };

    const focusable = panelRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable?.[0];
    const last = focusable?.[focusable.length - 1];

    const trapFocus = (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKey);
    document.addEventListener('keydown', trapFocus);
    panelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('keydown', trapFocus);
    };
  }, [open, onClose]);

  const menuItems = [
    { href: '/', icon: Home, label: 'Home', exact: true },
    { href: '/friends', icon: Users, label: 'Friends' },
    { href: '/watch', icon: Video, label: 'Watch' },
    { href: '/messages', icon: MessageCircle, label: 'Messages', badge: messageCount },
    { href: '/marketplace', icon: ShoppingCart, label: 'Marketplace' },
    { href: '/communities', icon: Grid, label: 'Communities' },
    { href: '/live', icon: Zap, label: 'Live' },
  ];

  const isActive = (href, exact = false) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        ref={panelRef}
        tabIndex={-1}
        className="fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col focus:outline-none"
        aria-label="Mobile menu"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-royal-blue to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
              {user?.name ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : 'U'}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{user?.name || 'Guest'}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">@{user?.username || 'user'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 overflow-y-auto">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    onClick={onClose}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                      active
                        ? 'bg-royal-blue text-white shadow-md'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className={`h-5 w-5 ${active ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />
                      <span className="font-medium">{item.label}</span>
                    </div>
                    {item.badge > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center animate-pulse">
                        {item.badge}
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
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    pathname.startsWith('/admin')
                      ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-md'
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

        {/* Footer Actions */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <Link
            to={`/profile/${user?.id}`}
            onClick={onClose}
            className="block px-4 py-3 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors font-medium"
          >
            View Profile
          </Link>
          <button
            onClick={() => { logout(); onClose(); }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors font-medium"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default MobileSideMenu;