import axios from 'axios';
import { useNavigate } from 'react-router-dom';

// Vite proxy → /api goes to Laravel
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    // DO NOT set Content-Type → let FormData set multipart boundary
  },
});

// -----------------------------------------------------------------
// 1. Request: Add Bearer token
// -----------------------------------------------------------------
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('kellyflo-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// -----------------------------------------------------------------
// 2. Response: 401 → logout + redirect
// -----------------------------------------------------------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('kellyflo-token');
      delete api.defaults.headers.common['Authorization'];

      // Only redirect in browser
      if (typeof window !== 'undefined') {
        // NOTE: useNavigate hook cannot be called inside a non-component function like an interceptor.
        // The original code was flawed here. Using window.location is the standard fallback.
        // const navigate = useNavigate(); // This line will fail runtime
        // navigate?.('/login');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// -----------------------------------------------------------------
// 3. API Groups (Includes previously missing exports)
// -----------------------------------------------------------------
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getUser: () => api.get('/auth/user'),
  updateProfile: (data) => api.put('/auth/profile', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const postsAPI = {
  getFeed: (page = 1) => api.get(`/posts/feed?page=${page}`),
  create: (data) => api.post('/posts', data),
  like: (postId) => api.post(`/posts/${postId}/like`),
  unlike: (postId) => api.post(`/posts/${postId}/unlike`),
  comment: (postId, data) => api.post(`/posts/${postId}/comments`, data),
  share: (postId) => api.post(`/posts/${postId}/share`),
  delete: (postId) => api.delete(`/posts/${postId}`),
  sponsor: (postId, duration) => api.post(`/posts/${postId}/sponsor`, { duration }),
};

export const messagesAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getMessages: (conversationId) => api.get(`/messages/${conversationId}`),
  sendMessage: (data) => api.post('/messages', data),
  markAsRead: (conversationId) => api.put(`/messages/${conversationId}/read`),
  startTyping: (conversationId) => api.post(`/messages/${conversationId}/typing/start`),
  stopTyping: (conversationId) => api.post(`/messages/${conversationId}/typing/stop`),
  addReaction: (messageId, reaction) => api.post(`/messages/${messageId}/reaction`, { reaction }),
  removeReaction: (messageId) => api.delete(`/messages/${messageId}/reaction`),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
  searchMessages: (query, conversationId = null) =>
    api.get('/messages/search', { params: { query, conversation_id: conversationId } }),
  createGroup: (data) => api.post('/messages/group/create', data),
  leaveConversation: (conversationId) => api.post(`/messages/conversation/${conversationId}/leave`),
};

export const marketplaceAPI = {
  getProducts: (params = {}) => api.get('/marketplace/products', { params }),
  createProduct: (data) => api.post('/marketplace/products', data),
  purchase: (productId, data) => api.post(`/marketplace/products/${productId}/purchase`, data),
  confirmPurchase: (orderId) => api.post(`/marketplace/orders/${orderId}/confirm`),
  like: (productId) => api.post(`/marketplace/products/${productId}/like`),
  unlike: (productId) => api.post(`/marketplace/products/${productId}/unlike`),
};

export const profileAPI = {
  getProfile: (userId = null) => api.get(userId ? `/profile/${userId}` : '/profile'),
  updateProfile: (data) => {
    const config = {};
    if (data instanceof FormData) {
      config.headers = { Accept: 'application/json' };
    }
    return api.put('/profile', data, config);
  },
  follow: (userId) => api.post(`/users/${userId}/follow`),
  unfollow: (userId) => api.post(`/users/${userId}/unfollow`),
  sendFriendRequest: (userId) => api.post(`/users/${userId}/friend-request`),
  acceptFriendRequest: (userId) => api.post(`/friend-requests/${userId}/accept`),
  rejectFriendRequest: (userId) => api.post(`/friend-requests/${userId}/reject`),
  getFriends: () => api.get('/friends'),
};

export const storiesAPI = {
  getStories: () => api.get('/stories'),
  createStory: (data) => api.post('/stories', data),
  viewStory: (storyId) => api.post(`/stories/${storyId}/view`),
  deleteStory: (storyId) => api.delete(`/stories/${storyId}`),
};

// -----------------------------------------------------------------
// 🛑 MISSING GROUPS ADDED BELOW 🛑
// -----------------------------------------------------------------

// Fix for Announcements.jsx import error
export const announcementAPI = {
  getAnnouncements: (params = {}) => api.get('/announcements', { params }),
  createAnnouncement: (data) => api.post('/announcements', data),
  deleteAnnouncement: (id) => api.delete(`/announcements/${id}`),
};

// Fix for Friends.jsx import error (Note: profileAPI has similar functions, this is for dedicated friends page)
export const friendsAPI = {
  getFriendList: () => api.get('/friends/list'),
  getRequests: () => api.get('/friends/requests'),
  // Re-use profileAPI methods if they are identical, or define new ones here:
  // sendRequest: (userId) => profileAPI.sendFriendRequest(userId),
  // ... other friend-specific calls
};

// Fix for Reels.jsx import error
export const reelsAPI = {
  getReelsFeed: (page = 1) => api.get(`/reels/feed?page=${page}`),
  createReel: (data) => api.post('/reels', data),
  likeReel: (reelId) => api.post(`/reels/${reelId}/like`),
  viewReel: (reelId) => api.post(`/reels/${reelId}/view`),
};

// Fix for Watch.jsx import error
export const watchAPI = {
  getVideos: (params = {}) => api.get('/watch/videos', { params }),
  getVideo: (videoId) => api.get(`/watch/videos/${videoId}`),
  getPlaylists: () => api.get('/watch/playlists'),
  viewVideo: (videoId) => api.post(`/watch/videos/${videoId}/view`),
};

// -----------------------------------------------------------------
// 🛑 ORIGINAL GROUPS BELOW (re-added for completeness) 🛑
// -----------------------------------------------------------------

export const callAPI = {
  initiateCall: (data) => api.post('/call/initiate', data),
  initiateConference: (data) => api.post('/call/conference', data),
  acceptCall: (callId) => api.post(`/call/${callId}/accept`),
  rejectCall: (callId) => api.post(`/call/${callId}/reject`),
  endCall: (callId) => api.post(`/call/${callId}/end`),
  sendSignal: (callId, signalData) => api.post(`/call/${callId}/signal`, signalData),
  toggleAudio: (callId) => api.post(`/call/${callId}/toggle-audio`),
  toggleVideo: (callId) => api.post(`/call/${callId}/toggle-video`),
  getCallHistory: () => api.get('/call/history'),
  purchaseCredits: (data) => api.post('/call/purchase-credits', data),
};

export const walletAPI = {
  getWallet: () => api.get('/wallet'),
  deposit: (data) => api.post('/wallet/deposit', data),
  withdraw: (data) => api.post('/wallet/withdraw', data),
};

export const adsAPI = {
  getAds: (placement) => api.get(`/ads?placement=${placement}`),
  recordClick: (adId) => api.post('/ads/click', { ad_id: adId }),
};

export const streamingAPI = {
  createStream: (data) => api.post('/stream/start', data),
  getStreams: () => api.get('/streams'),
  getStream: (streamId) => api.get(`/stream/${streamId}`),
  endStream: (streamId) => api.post(`/stream/${streamId}/end`),
  joinStream: (streamId) => api.post(`/stream/${streamId}/join`),
  sendStreamMessage: (streamId, data) => api.post(`/stream/${streamId}/message`, data),
};

export const communityAPI = {
  getCommunities: (page = 1) => api.get(`/communities?page=${page}`),
  getCommunity: (id) => api.get(`/communities/${id}`),
  joinCommunity: (id) => api.post(`/communities/${id}/join`),
  leaveCommunity: (id) => api.post(`/communities/${id}/leave`),
  createCommunity: (data) => api.post('/communities', data),
};

export const aiAPI = {
  getFriendSuggestions: () => api.get('/ai/friend-suggestions'),
  summarizeConversation: (conversationId) =>
    api.post('/ai/summarize-conversation', { conversation_id: conversationId }),
  getCaptionSuggestions: (context) => api.post('/ai/caption-suggestions', { context }),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (page = 1) => api.get(`/admin/users?page=${page}`),
  updateUserRole: (userId, role) => api.put(`/admin/users/${userId}/role`, { role }),
  getAdRevenue: (params = {}) => api.get('/admin/ad-revenue', { params }),
};

// -----------------------------------------------------------------
// 4. Export default axios instance
// -----------------------------------------------------------------
export default api;