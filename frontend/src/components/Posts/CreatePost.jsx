import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Image, Video, Smile, MapPin, Globe, 
  Lock, Users, Loader2, AlertCircle 
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { postsAPI } from '../../services/api';
import { toast } from 'sonner';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public', icon: Globe },
  { value: 'friends', label: 'Friends', icon: Users },
  { value: 'private', label: 'Only Me', icon: Lock },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const CreatePost = ({ onClose, onSubmit }) => {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [media, setMedia] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [visibility, setVisibility] = useState('public');
  const [loading, setLoading] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [location, setLocation] = useState('');
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const emojiRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [content]);

  // Close emoji on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmoji(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleMediaSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('File too large', {
        description: 'Please select a file under 10MB.',
      });
      return;
    }

    setMedia(file);
    setMediaType(file.type.startsWith('video') ? 'video' : 'image');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !media) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('visibility', visibility);
      if (media) formData.append('media', media);
      if (location) formData.append('location', location);

      const response = await postsAPI.create(formData);
      const newPost = response.data.post;

      toast.success('Post created!', {
        description: 'Your post is live.',
      });

      onSubmit?.(newPost);
      onClose();
    } catch (error) {
      console.error('Post creation failed:', error);
      toast.error('Failed to post', {
        description: error.response?.data?.message || 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          const data = await res.json();
          const city = data.city || data.locality || 'Unknown location';
          setLocation(city);
          toast.success(`Location added: ${city}`);
        } catch {
          setLocation('Current location');
        }
      },
      () => toast.error('Location access denied')
    );
  };

  const VisibilityIcon = VISIBILITY_OPTIONS.find(o => o.value === visibility)?.icon;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Create Post
            </h3>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5 text-gray-600 dark:text-gray-300" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col h-full">
            {/* User + Visibility */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-royal-blue to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
                  {user?.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{user?.name}</p>
                  <button
                    type="button"
                    onClick={() => setVisibility(
                      VISIBILITY_OPTIONS[(VISIBILITY_OPTIONS.findIndex(o => o.value === visibility) + 1) % VISIBILITY_OPTIONS.length].value
                    )}
                    className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 hover:text-royal-blue transition-colors"
                  >
                    <VisibilityIcon className="h-3 w-3" />
                    {VISIBILITY_OPTIONS.find(o => o.value === visibility)?.label}
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 px-4 overflow-y-auto">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={`What's on your mind, ${user?.name?.split(' ')[0]}?`}
                className="w-full min-h-32 resize-none border-none focus:outline-none text-lg text-gray-900 dark:text-white bg-transparent placeholder-gray-500 dark:placeholder-gray-400"
                rows={1}
                aria-label="Post content"
              />

              {/* Media Preview */}
              {media && (
                <div className="mt-4 relative rounded-xl overflow-hidden">
                  {mediaType === 'video' ? (
                    <video
                      src={URL.createObjectURL(media)}
                      controls
                      className="w-full max-h-96 rounded-xl"
                    />
                  ) : (
                    <img
                      src={URL.createObjectURL(media)}
                      alt="Preview"
                      className="w-full max-h-96 object-cover rounded-xl"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMedia(null);
                      setMediaType(null);
                    }}
                    className="absolute top-3 right-3 bg-black/70 text-white p-2 rounded-full hover:bg-black/80 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Location */}
              {location && (
                <div className="mt-3 flex items-center gap-2 text-sm text-royal-blue">
                  <MapPin className="h-4 w-4" />
                  <span>{location}</span>
                  <button
                    type="button"
                    onClick={() => setLocation('')}
                    className="ml-auto text-gray-500 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Add to your post
                </p>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleMediaSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 rounded-full hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                    aria-label="Add photo or video"
                  >
                    {mediaType === 'video' ? (
                      <Video className="h-5 w-5 text-red-600" />
                    ) : (
                      <Image className="h-5 w-5 text-green-600" />
                    )}
                  </button>

                  <div className="relative" ref={emojiRef}>
                    <button
                      type="button"
                      onClick={() => setShowEmoji(!showEmoji)}
                      className="p-2 rounded-full hover:bg-yellow-50 dark:hover:bg-yellow-900/20 transition-colors"
                      aria-label="Add emoji"
                    >
                      <Smile className="h-5 w-5 text-yellow-600" />
                    </button>
                    {showEmoji && (
                      <div className="absolute bottom-12 left-0 z-50">
                        <Picker
                          data={data}
                          onEmojiSelect={(emoji) => {
                            setContent(prev => prev + emoji.native);
                            setShowEmoji(false);
                          }}
                          theme={document.documentElement.classList.contains('dark') ? 'dark' : 'light'}
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={getLocation}
                    className="p-2 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                    aria-label="Tag location"
                  >
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={(!content.trim() && !media) || loading}
                className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-royal-blue to-purple-600 text-white font-bold rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Posting...
                  </>
                ) : (
                  'Post'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default CreatePost;