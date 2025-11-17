import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Camera, MapPin, Calendar, Users, Edit3, Bookmark, Grid, Play, Heart, 
  MessageCircle, Share2, MoreHorizontal, Video, Phone, Mail, Sparkles, 
  DollarSign, ShoppingBag, Settings, Zap, TrendingUp, X 
} from 'lucide-react';
import { profileAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import CallButton from '../../components/VideoCall/CallButton';
import AdsBanner from '../../components/Ads/AdsBanner';

/* --------------------------------------------------------------- */
/*                            Profile Page                          */
/* --------------------------------------------------------------- */
const Profile = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('posts');
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  /* --------------------- Fetch Profile --------------------- */
  useEffect(() => {
    if (userId) fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data } = await profileAPI.getProfile(userId);
      setProfile({
        ...data.user,
        is_own_profile: data.is_own_profile || userId === currentUser?.id,
        is_following: data.is_following || false,
        followers_count: data.followers_count || 0,
        following_count: data.following_count || 0,
        wallet_balance: data.wallet_balance || 0,
        marketplace_listings: data.marketplace_listings || 0
      });
    } catch (err) {
      console.error('Profile fetch error:', err);
      navigate('/404');
    } finally {
      setLoading(false);
    }
  };

  /* --------------------- Actions --------------------- */
  const handleFollow = async () => {
    try {
      if (profile.is_following) {
        await profileAPI.unfollow(userId);
        setProfile(prev => ({ ...prev, is_following: false, followers_count: prev.followers_count - 1 }));
      } else {
        await profileAPI.follow(userId);
        setProfile(prev => ({ ...prev, is_following: true, followers_count: prev.followers_count + 1 }));
      }
    } catch (err) {
      console.error('Follow error:', err);
    }
  };

  const handleMessage = () => {
    navigate('/messages?selectedUser=' + encodeURIComponent(JSON.stringify({
      id: profile.id,
      name: profile.name,
      avatar: profile.avatar
    })));
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditForm({
      name: profile.name || '',
      bio: profile.bio || '',
      county: profile.county || '',
      email: profile.email || ''
    });
  };

  const handleSave = async (formData) => {
    try {
      const form = new FormData();
      Object.entries(formData).forEach(([key, value]) => form.append(key, value));
      
      const { data } = await profileAPI.updateProfile(form);
      setProfile(prev => ({ ...prev, ...data.user }));
      setIsEditing(false);
    } catch (err) {
      console.error('Update error:', err);
    }
  };

  if (loading) return <LoadingSpinner size="large" />;

  if (!profile) return (
    <div className="text-center py-16">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile Not Found</h1>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
      {/* Cover & Header */}
      <div className="relative">
        <div className="h-64 bg-gradient-to-r from-blue-500 to-purple-600 rounded-t-3xl overflow-hidden">
          <img 
            src={profile.cover_photo || '/default-cover.svg'} 
            alt="Cover" 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="bg-white dark:bg-gray-800 -mt-16 relative px-6 pb-6 rounded-b-3xl shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-end lg:space-x-6 gap-6">
            {/* Avatar */}
            <div className="relative mx-auto lg:mx-0 flex-shrink-0">
              <img 
                src={profile.avatar || '/default-avatar.png'} 
                alt={profile.name}
                className="h-32 w-32 lg:h-40 lg:w-40 rounded-full border-8 border-white dark:border-gray-800 shadow-2xl ring-4 ring-white/50 dark:ring-gray-900/50 object-cover"
              />
              {profile.is_own_profile && (
                <button className="absolute -bottom-2 -right-2 bg-royal-blue text-white p-2 rounded-full shadow-lg hover:scale-110 transition-all">
                  <Camera className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1 min-w-0 text-center lg:text-left">
              <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-2">
                {profile.name}
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">@{profile.username || 'user'}</p>
              
              {profile.bio && (
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-8 max-w-2xl leading-relaxed">
                  {profile.bio}
                </p>
              )}

              {/* Stats */}
              <div className="flex flex-wrap gap-6 lg:gap-8 justify-center lg:justify-start mb-8">
                <div className="text-center">
                  <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                    {profile.posts_count || 0}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Posts</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                    {profile.followers_count}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Followers</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                    {profile.following_count}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Following</div>
                </div>
                <div className="text-center">
                  <DollarSign className="h-8 w-8 mx-auto text-green-600 mb-1" />
                  <div className="text-sm font-bold text-green-600">
                    KSh {profile.wallet_balance?.toLocaleString() || 0}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">Wallet</div>
                </div>
              </div>

              {/* Location & Joined */}
              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600 dark:text-gray-400 mb-8 justify-center lg:justify-start">
                {profile.county && (
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {profile.county}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Joined {new Date(profile.created_at).toLocaleDateString()}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
                {profile.is_own_profile ? (
                  <>
                    <button 
                      onClick={handleEdit}
                      className="flex items-center gap-2 px-6 py-3 bg-royal-blue text-white rounded-xl font-semibold hover:bg-royal-blue/90 shadow-lg transition-all"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit Profile
                    </button>
                    <button 
                      className="flex items-center gap-2 px-6 py-3 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm"
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </button>
                  </>
                ) : (
                  <>
                    <button 
                      onClick={handleFollow}
                      className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold shadow-lg transition-all ${
                        profile.is_following 
                          ? 'bg-gray-500 text-white hover:bg-gray-600' 
                          : 'bg-royal-blue text-white hover:bg-royal-blue/90'
                      }`}
                    >
                      {profile.is_following ? 'Following' : 'Follow'}
                    </button>
                    <button 
                      onClick={handleMessage}
                      className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white rounded-xl font-semibold hover:bg-emerald-600 shadow-lg transition-all"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Message
                    </button>
                    <CallButton user={profile} type="video" className="!px-6 !py-3" />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200/50 dark:border-gray-700/50 sticky top-0 z-20">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex overflow-x-auto pb-4 gap-1 scrollbar-hide">
            {[
              { id: 'posts', label: 'Posts', icon: Grid, count: profile.posts_count },
              { id: 'reels', label: 'Reels', icon: Video, count: profile.reels_count },
              { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag, count: profile.marketplace_listings },
              { id: 'friends', label: 'Friends', icon: Users, count: profile.friends_count },
              ...(profile.is_own_profile ? [
                { id: 'saved', label: 'Saved', icon: Bookmark, count: profile.saved_count },
                { id: 'wallet', label: 'Wallet', icon: DollarSign }
              ] : [])
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-medium transition-all whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-royal-blue text-white shadow-lg' 
                      : 'bg-white/50 dark:bg-gray-700/50 hover:bg-white dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && <span className="ml-1 text-xs bg-white/20 px-2 py-1 rounded-full">{tab.count}</span>}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'posts' && <PostsTab userId={userId} />}
        {activeTab === 'reels' && <ReelsTab userId={userId} />}
        {activeTab === 'marketplace' && <MarketplaceTab userId={userId} />}
        {activeTab === 'friends' && <FriendsTab userId={userId} />}
        {activeTab === 'saved' && <SavedTab />}
        {activeTab === 'wallet' && <WalletTab />}
      </div>

      {/* Sidebar Ads */}
      <div className="hidden lg:block fixed right-8 top-1/2 -translate-y-1/2 w-64 h-96">
        <AdsBanner />
      </div>

      {/* Edit Modal */}
      {isEditing && <EditProfileModal profile={profile} onSave={handleSave} onClose={() => setIsEditing(false)} />}
    </div>
  );
};

/* --------------------- Tab Components --------------------- */
const PostsTab = ({ userId }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {[1,2,3,4].map(i => (
      <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="h-48 bg-gradient-to-br from-gray-200 to-gray-300 rounded-xl mb-4" />
        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Post Title {i}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Post content preview...</p>
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>2h ago</span>
          <div className="flex items-center gap-4">
            <span>❤️ 234</span>
            <span>💬 12</span>
          </div>
        </div>
      </div>
    ))}
  </div>
);

const ReelsTab = ({ userId }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
    {[1,2,3,4,5,6].map(i => (
      <div key={i} className="group relative aspect-[9/16] bg-gray-900 rounded-xl overflow-hidden cursor-pointer">
        <div className="h-full w-full bg-gradient-to-b from-gray-800 to-black" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70" />
        <div className="absolute bottom-4 left-4 right-4">
          <p className="text-white font-semibold text-sm">Reel {i}</p>
          <p className="text-white/80 text-xs">12.3K views</p>
        </div>
        <div className="absolute top-4 right-4 text-white">
          <Play className="h-12 w-12 fill-white stroke-white/50 group-hover:stroke-white" />
        </div>
      </div>
    ))}
  </div>
);

const MarketplaceTab = ({ userId }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    {[1,2,3,4].map(i => (
      <div key={i} className="group bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-gray-200 dark:border-gray-700">
        <div className="aspect-square bg-gradient-to-br from-blue-400 to-purple-500 group-hover:scale-105 transition-transform" />
        <div className="p-4">
          <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Item {i}</h4>
          <p className="text-2xl font-bold text-royal-blue mb-2">KSh 12,500</p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Nairobi • Used</p>
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <ShoppingBag className="h-4 w-4" />
            <span>3 sold</span>
          </div>
        </div>
      </div>
    ))}
  </div>
);

const FriendsTab = ({ userId }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
    {[1,2,3,4,5,6].map(i => (
      <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700">
        <div className="w-20 h-20 mx-auto mb-3 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
          <Users className="h-10 w-10 text-white" />
        </div>
        <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Friend {i}</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">12 mutual</p>
        <div className="flex gap-1">
          <button className="flex-1 p-2 text-xs bg-emerald-500 text-white rounded hover:bg-emerald-600">Message</button>
          <button className="p-2 text-xs bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600">View</button>
        </div>
      </div>
    ))}
  </div>
);

const SavedTab = () => (
  <div className="text-center py-20">
    <Bookmark className="h-20 w-20 mx-auto mb-6 text-gray-300 dark:text-gray-600" />
    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Nothing saved yet</h3>
    <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
      Save posts, reels, and marketplace items to view them here anytime
    </p>
    <button className="bg-royal-blue text-white px-8 py-4 rounded-2xl font-semibold hover:bg-royal-blue/90 shadow-xl transition-all">
      Start Exploring
    </button>
  </div>
);

const WalletTab = () => (
  <div className="max-w-md mx-auto">
    <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-3xl p-8 text-center shadow-2xl">
      <DollarSign className="h-20 w-20 mx-auto mb-4 opacity-80" />
      <h2 className="text-4xl font-bold mb-2">KSh 45,230</h2>
      <p className="text-xl opacity-90 mb-8">Available Balance</p>
      <div className="grid grid-cols-2 gap-4 mb-8">
        <button className="bg-white/20 backdrop-blur-sm rounded-2xl py-4 font-semibold hover:bg-white/30 transition-all">Add Money</button>
        <button className="bg-white/20 backdrop-blur-sm rounded-2xl py-4 font-semibold hover:bg-white/30 transition-all">Withdraw</button>
      </div>
    </div>
    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <TrendingUp className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 text-center">Earnings</h3>
        <p className="text-3xl font-bold text-emerald-600 text-center">KSh 12,450</p>
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center mt-1">This month</p>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <ShoppingBag className="h-12 w-12 text-blue-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 text-center">Sales</h3>
        <p className="text-3xl font-bold text-blue-600 text-center">27</p>
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center mt-1">Completed</p>
      </div>
    </div>
  </div>
);

/* --------------------- Edit Modal --------------------- */
const EditProfileModal = ({ profile, onSave, onClose }) => {
  const [form, setForm] = useState({
    name: profile.name || '',
    bio: profile.bio || '',
    county: profile.county || ''
  });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-8 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Profile</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl">
              <X className="h-6 w-6 text-gray-500" />
            </button>
          </div>
        </div>
        <div className="p-8 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Name</label>
            <input
              value={form.name}
              onChange={e => setForm({...form, name: e.target.value})}
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-2xl bg-gray-50 dark:bg-gray-700 focus:ring-4 focus:ring-royal-blue/20 focus:border-royal-blue"
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Bio</label>
            <textarea
              value={form.bio}
              onChange={e => setForm({...form, bio: e.target.value})}
              rows={4}
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-2xl bg-gray-50 dark:bg-gray-700 focus:ring-4 focus:ring-royal-blue/20 focus:border-royal-blue resize-vertical"
              placeholder="Tell the world about yourself..."
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-1">{form.bio.length}/500</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Location</label>
            <input
              value={form.county}
              onChange={e => setForm({...form, county: e.target.value})}
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-2xl bg-gray-50 dark:bg-gray-700 focus:ring-4 focus:ring-royal-blue/20 focus:border-royal-blue"
              placeholder="City or county"
            />
          </div>
          <div className="flex gap-4 pt-4">
            <button 
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-2xl font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              Cancel
            </button>
            <button 
              onClick={() => { onSave(form); }}
              className="flex-1 px-6 py-3 bg-royal-blue text-white rounded-2xl font-semibold hover:bg-royal-blue/90 shadow-lg transition-all"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;