'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, User, Crown, Search, Filter, 
  Loader2, Check, X, ChevronDown, RefreshCw, 
  AlertCircle, MoreVertical 
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

/* --------------------------------------------------------------- */
/*                     Roles & Permissions Management               */
/* --------------------------------------------------------------- */
const Roles = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState(new Set());
  const [saving, setSaving] = useState(new Set());
  const observer = useRef();

  /* --------------------- Fetch Users --------------------- */
  const fetchUsers = async (pageNum = 1, append = false) => {
    const setter = append ? setLoadingMore : setLoading;
    setter(true);
    try {
      const res = await adminAPI.getUsers({
        page: pageNum,
        query: searchQuery,
        role: roleFilter !== 'all' ? roleFilter : undefined
      });
      const newUsers = res.data.data || [];
      setUsers(prev => append ? [...prev, ...newUsers] : newUsers);
      setHasMore(res.data.next_page_url !== null);
      setPage(pageNum);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      alert('Failed to load users');
    } finally {
      setter(false);
    }
  };

  useEffect(() => {
    fetchUsers(1, false);
  }, [searchQuery, roleFilter]);

  /* --------------------- Load More --------------------- */
  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore) return;
    fetchUsers(page + 1, true);
  }, [page, hasMore, loadingMore, searchQuery, roleFilter]);

  /* --------------------- Infinite Scroll --------------------- */
  const lastUserRef = useRef();
  useEffect(() => {
    if (!hasMore || loadingMore) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        loadMore();
      }
    }, { threshold: 0.1 });

    if (lastUserRef.current) {
      observer.current.observe(lastUserRef.current);
    }

    return () => observer.current?.disconnect();
  }, [hasMore, loadingMore, loadMore]);

  /* --------------------- Update Role --------------------- */
  const updateRole = async (userId, newRole) => {
    if (saving.has(userId)) return;
    setSaving(prev => new Set(prev).add(userId));

    try {
      await adminAPI.updateUserRole(userId, newRole);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error('Role update failed:', err);
      alert('Failed to update role');
    } finally {
      setSaving(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  /* --------------------- Bulk Actions --------------------- */
  const bulkUpdate = async (role) => {
    const usersToUpdate = Array.from(selectedUsers);
    if (usersToUpdate.length === 0) return;

    setSaving(prev => new Set([...prev, ...usersToUpdate]));

    try {
      await Promise.all(
        usersToUpdate.map(id => adminAPI.updateUserRole(id, role))
      );
      setUsers(prev => prev.map(u => 
        usersToUpdate.includes(u.id) ? { ...u, role } : u
      ));
      setSelectedUsers(new Set());
    } catch (err) {
      alert('Bulk update failed');
    } finally {
      setSaving(prev => {
        const next = new Set(prev);
        usersToUpdate.forEach(id => next.delete(id));
        return next;
      });
    }
  };

  /* --------------------- Helpers --------------------- */
  const getRoleIcon = (role) => {
    switch (role) {
      case 'super_admin': return <Crown className="h-4 w-4" />;
      case 'admin': return <Shield className="h-4 w-4" />;
      default: return <User className="h-4 w-4" />;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'super_admin': return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white';
      case 'admin': return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
      default: return 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300';
    }
  };

  const filteredUsers = users.filter(u => 
    !searchQuery || 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading && users.length === 0) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Roles Management</h1>
          <p className="text-gray-600 dark:text-gray-400">Assign and manage user roles across the platform</p>
        </div>
        <button
          onClick={() => fetchUsers(1, false)}
          className="p-3 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
        >
          <RefreshCw className={`h-5 w-5 text-gray-600 dark:text-gray-400 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue text-gray-900 dark:text-white"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          className="px-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-blue text-gray-900 dark:text-white"
        >
          <option value="all">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
      </div>

      {/* Bulk Actions */}
      {selectedUsers.size > 0 && (
        <div className="mb-6 p-4 bg-royal-blue/10 dark:bg-royal-blue/20 rounded-xl flex items-center justify-between">
          <p className="text-sm font-medium text-royal-blue">
            {selectedUsers.size} user{selectedUsers.size > 1 ? 's' : ''} selected
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => bulkUpdate('admin')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all"
            >
              Make Admin
            </button>
            <button
              onClick={() => bulkUpdate('user')}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition-all"
            >
              Demote to User
            </button>
            <button
              onClick={() => setSelectedUsers(new Set())}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-white rounded-lg text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectedUsers.size === filteredUsers.length && filteredUsers.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedUsers(new Set(filteredUsers.map(u => u.id)));
                      } else {
                        setSelectedUsers(new Set());
                      }
                    }}
                    className="rounded border-gray-300 text-royal-blue focus:ring-royal-blue"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredUsers.map((user, idx) => {
                const isLast = idx === filteredUsers.length - 1;
                const isSaving = saving.has(user.id);
                return (
                  <tr
                    key={user.id}
                    ref={isLast ? lastUserRef : null}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.has(user.id)}
                        onChange={(e) => {
                          setSelectedUsers(prev => {
                            const next = new Set(prev);
                            if (e.target.checked) next.add(user.id);
                            else next.delete(user.id);
                            return next;
                          });
                        }}
                        className="rounded border-gray-300 text-royal-blue focus:ring-royal-blue"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                          {user.name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{user.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">ID: {user.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {user.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getRoleIcon(user.role)}
                        <select
                          value={user.role || 'user'}
                          onChange={(e) => updateRole(user.id, e.target.value)}
                          disabled={isSaving}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${getRoleColor(user.role)} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-royal-blue disabled:opacity-50`}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => updateRole(user.id, user.role || 'user')}
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-royal-blue text-white rounded-lg font-medium hover:bg-royal-blue/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Load More */}
        {loadingMore && (
          <div className="flex justify-center py-6 border-t border-gray-200 dark:border-gray-700">
            <Loader2 className="h-8 w-8 animate-spin text-royal-blue" />
          </div>
        )}

        {/* Empty State */}
        {filteredUsers.length === 0 && !loading && (
          <div className="text-center py-16 border-t border-gray-200 dark:border-gray-700">
            <Shield className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <p className="text-lg text-gray-600 dark:text-gray-400">
              {searchQuery || roleFilter !== 'all' ? 'No users found matching your filters' : 'No users available'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Roles;