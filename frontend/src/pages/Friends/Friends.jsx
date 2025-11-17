'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, UserPlus, UserMinus, Check, X, Search, MessageCircle, 
  Mail, MapPin, Briefcase, Clock, MoreVertical, UserCheck, UserX 
} from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { friendsAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

/* --------------------------------------------------------------- */
/*                     Friends & People Discovery                   */
/* --------------------------------------------------------------- */
const Friends = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const socket = useSocket();

  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);

  /* --------------------- Fetch Data --------------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, friendsRes, requestsRes] = await Promise.all([
          friendsAPI.getAllUsers(),
          friendsAPI.getFriends(),
          friendsAPI.getRequests()
        ]);

        setAllUsers(usersRes.data.users || []);
        setFriends(friendsRes.data.friends || []);
        setReceivedRequests(requestsRes.data.received || []);
        setSentRequests(requestsRes.data.sent || []);
      } catch (err) {
        console.error('Friends fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  /* --------------------- Socket Online Status --------------------- */
  useEffect(() => {
    if (!socket) return;

    socket.on('user_online', ({ userId }) => {
      setOnlineUsers(prev => new Set(prev).add(userId));
    });

    socket.on('user_offline', ({ userId }) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    });

    return () => {
      socket.off('user_online');
      socket.off('user_offline');
    };
  }, [socket]);

  /* --------------------- Search Debounce --------------------- */
  const debouncedSearch = useMemo(() => {
    let timeout;
    return (query) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => setSearchQuery(query), 300);
    };
  }, []);

  /* --------------------- User Helpers --------------------- */
  const isOnline = (userId) => onlineUsers.has(userId);
  const isFriend = (userId) => friends.some(f => f.id === userId);
  const hasSentRequest = (userId) => sentRequests.some(r => r.id === userId);
  const hasReceivedRequest = (userId) => receivedRequests.some(r => r.id === userId);

  const getAvailableUsers = () => {
    const blocked = new Set([
      ...friends.map(f => f.id),
      ...sentRequests.map(r => r.id),
      ...receivedRequests.map(r => r.id)
    ]);
    return allUsers.filter(u => !blocked.has(u.id) && u.id !== currentUser.id);
  };

  const filterUsers = (users) => {
    if (!searchQuery.trim()) return users;
    return users.filter(u => 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.bio?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  /* --------------------- Actions --------------------- */
  const handleSendRequest = async (userId) => {
    try {
      await friendsAPI.sendRequest(userId);
      const user = allUsers.find(u => u.id === userId);
      setSentRequests(prev => [...prev, user]);
    } catch (err) {
      console.error('Send request error:', err);
    }
  };

  const handleCancelRequest = async (userId) => {
    try {
      await friendsAPI.cancelRequest(userId);
      setSentRequests(prev => prev.filter(r => r.id !== userId));
    } catch (err) {
      console.error('Cancel request error:', err);
    }
  };

  const handleAcceptRequest = async (userId) => {
    try {
      await friendsAPI.acceptRequest(userId);
      const user = receivedRequests.find(r => r.id === userId);
      setFriends(prev => [...prev, user]);
      setReceivedRequests(prev => prev.filter(r => r.id !== userId));
    } catch (err) {
      console.error('Accept request error:', err);
    }
  };

  const handleRejectRequest = async (userId) => {
    try {
      await friendsAPI.rejectRequest(userId);
      setReceivedRequests(prev => prev.filter(r => r.id !== userId));
    } catch (err) {
      console.error('Reject request error:', err);
    }
  };

  const handleRemoveFriend = async (userId) => {
    if (!window.confirm('Remove this friend?')) return;
    try {
      await friendsAPI.removeFriend(userId);
      setFriends(prev => prev.filter(f => f.id !== userId));
    } catch (err) {
      console.error('Remove friend error:', err);
    }
  };

  const openMessageModal = (user) => {
    setSelectedUser(user);
    setShowMessageModal(true);
  };

  const handleSendMessage = () => {
    if (!messageText.trim()) return;
    navigate(`/messages?user=${selectedUser.id}&msg=${encodeURIComponent(messageText)}`);
  };

  const quickMessage = (user) => {
    navigate(`/messages?user=${user.id}`);
  };

  /* --------------------- Tabs --------------------- */
  const tabs = [
    { id: 'all', label: 'People', count: getAvailableUsers().length },
    { id: 'friends', label: 'Friends', count: friends.length },
    { id: 'requests', label: 'Requests', count: receivedRequests.length },
    { id: 'sent', label: 'Sent', count: sentRequests.length },
  ];

  /* --------------------- User Card --------------------- */
  const UserCard = ({ user, actions }) => {
    const online = isOnline(user.id);
    return (
      <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelectedUser(user)}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold hover:scale-110 transition-transform"
          >
            {user.name[0]}
          </button>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">{user.name}</h3>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span>{user.mutual_friends || 0} mutual</span>
              <span>•</span>
              <span className={`flex items-center gap-1 ${online ? 'text-green-600' : 'text-gray-500'}`}>
                <span className={`w-2 h-2 rounded-full ${online ? 'bg-green-600' : 'bg-gray-400'}`} />
                {online ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {actions}
        </div>
      </div>
    );
  };

  if (loading) {
    return <LoadingSpinner size="large" />;
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center">
                <Users className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Friends</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Connect and chat with people</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or bio..."
              onChange={(e) => debouncedSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto scrollbar-hide">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-shrink-0 px-6 py-4 text-sm font-semibold transition-all relative ${
                activeTab === tab.id
                  ? 'text-blue-600 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-1 after:bg-blue-600 after:rounded-t'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'all' && (
            <div className="space-y-4">
              {filterUsers(getAvailableUsers()).length === 0 ? (
                <EmptyState message={searchQuery ? 'No users found' : 'No one to connect with'} />
              ) : (
                filterUsers(getAvailableUsers()).map(user => (
                  <UserCard
                    key={user.id}
                    user={user}
                    actions={
                      <button
                        onClick={() => handleSendRequest(user.id)}
                        className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all"
                      >
                        <UserPlus className="h-4 w-4" />
                        Add Friend
                      </button>
                    }
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'friends' && (
            <div className="space-y-4">
              {filterUsers(friends).length === 0 ? (
                <EmptyState message={searchQuery ? 'No friends found' : 'No friends yet'} />
              ) : (
                filterUsers(friends).map(friend => (
                  <UserCard
                    key={friend.id}
                    user={friend}
                    actions={
                      <>
                        <button
                          onClick={() => quickMessage(friend)}
                          className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Message
                        </button>
                        <button
                          onClick={() => handleRemoveFriend(friend.id)}
                          className="flex items-center gap-2 px-5 py-2.5 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl font-medium hover:bg-red-200 dark:hover:bg-red-900/40 transition-all"
                        >
                          <UserMinus className="h-4 w-4" />
                          Remove
                        </button>
                      </>
                    }
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-4">
              {filterUsers(receivedRequests).length === 0 ? (
                <EmptyState message="No pending requests" />
              ) : (
                filterUsers(receivedRequests).map(req => (
                  <UserCard
                    key={req.id}
                    user={req}
                    actions={
                      <>
                        <button
                          onClick={() => handleAcceptRequest(req.id)}
                          className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition-all"
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </button>
                        <button
                          onClick={() => handleRejectRequest(req.id)}
                          className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                        >
                          <X className="h-4 w-4" />
                          Decline
                        </button>
                      </>
                    }
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'sent' && (
            <div className="space-y-4">
              {filterUsers(sentRequests).length === 0 ? (
                <EmptyState message="No sent requests" />
              ) : (
                filterUsers(sentRequests).map(req => (
                  <UserCard
                    key={req.id}
                    user={req}
                    actions={
                      <button
                        onClick={() => handleCancelRequest(req.id)}
                        className="px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                      >
                        Cancel Request
                      </button>
                    }
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Profile Modal */}
      {selectedUser && !showMessageModal && (
        <ProfileModal
          user={selectedUser}
          online={isOnline(selectedUser.id)}
          onClose={() => setSelectedUser(null)}
          onMessage={() => openMessageModal(selectedUser)}
          isFriend={isFriend(selectedUser.id)}
        />
      )}

      {/* Message Modal */}
      {showMessageModal && selectedUser && (
        <MessageModal
          user={selectedUser}
          message={messageText}
          setMessage={setMessageText}
          onSend={handleSendMessage}
          onClose={() => {
            setShowMessageModal(false);
            setMessageText('');
          }}
        />
      )}
    </div>
  );
};

/* --------------------- Empty State --------------------- */
const EmptyState = ({ message }) => (
  <div className="text-center py-16">
    <Users className="h-16 w-16 mx-auto mb-4 text-gray-400" />
    <p className="text-lg text-gray-600 dark:text-gray-400">{message}</p>
  </div>
);

/* --------------------- Profile Modal --------------------- */
const ProfileModal = ({ user, online, onClose, onMessage, isFriend }) => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full" onClick={e => e.stopPropagation()}>
      <div className="p-6">
        <div className="flex justify-end">
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col items-center -mt-10">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-3xl font-bold text-white">
            {user.name[0]}
          </div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h2>
          <div className={`flex items-center gap-2 mt-2 ${online ? 'text-green-600' : 'text-gray-500'}`}>
            <div className={`w-2 h-2 rounded-full ${online ? 'bg-green-600' : 'bg-gray-400'}`} />
            <span className="text-sm">{online ? 'Online' : 'Offline'}</span>
          </div>
        </div>

        <div className="mt-6 space-y-4 text-gray-700 dark:text-gray-300">
          {user.bio && (
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 mt-0.5 text-gray-500" />
              <p className="text-sm">{user.bio}</p>
            </div>
          )}
          {user.job && (
            <div className="flex items-center gap-3">
              <Briefcase className="h-5 w-5 text-gray-500" />
              <p className="text-sm">{user.job}</p>
            </div>
          )}
          {user.location && (
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-gray-500" />
              <p className="text-sm">{user.location}</p>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-gray-500" />
            <p className="text-sm">{user.mutual_friends || 0} mutual friends</p>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          {isFriend ? (
            <button
              onClick={onMessage}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all"
            >
              <MessageCircle className="h-5 w-5" />
              Send Message
            </button>
          ) : (
            <button
              onClick={onClose}
              className="flex-1 px-5 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  </div>
);

/* --------------------- Message Modal --------------------- */
const MessageModal = ({ user, message, setMessage, onSend, onClose }) => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full" onClick={e => e.stopPropagation()}>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
              {user.name[0]}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Message {user.name}</h3>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl">
            <X className="h-5 w-5" />
          </button>
        </div>

        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Type your message..."
          className="w-full h-32 p-4 border border-gray-300 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />

        <div className="mt-4 flex gap-3">
          <button
            onClick={onSend}
            disabled={!message.trim()}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
          >
            <MessageCircle className="h-5 w-5" />
            Send
          </button>
          <button
            onClick={onClose}
            className="px-5 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-white rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>
);

export default Friends;