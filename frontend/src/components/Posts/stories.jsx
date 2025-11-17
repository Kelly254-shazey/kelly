import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, X, Camera, Video, Loader2, 
  ChevronLeft, ChevronRight, Image as ImageIcon 
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { storiesAPI } from '../../services/api';
import { toast } from 'sonner';

/* --------------------------------------------------------------- */
/*                          STORIES COMPONENT                        */
/* --------------------------------------------------------------- */
const Stories = () => {
  const { user } = useAuth();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [viewerProgress, setViewerProgress] = useState(0);
  const [viewerStoryIndex, setViewerStoryIndex] = useState(0);
  const progressInterval = useRef(null);

  // Fetch stories
  useEffect(() => {
    const fetchStories = async () => {
      try {
        const res = await storiesAPI.getAll();
        const data = res.data.stories;

        const grouped = data.reduce((acc, story) => {
          const key = story.user.id;
          if (!acc[key]) {
            acc[key] = { user: story.user, stories: [], hasNew: false };
          }
          acc[key].stories.push(story);
          if (new Date(story.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)) {
            acc[key].hasNew = true;
          }
          return acc;
        }, {});

        const list = Object.values(grouped);
        list.unshift({
          id: 'create',
          user: { id: user.id, name: 'You', avatar: user.avatar },
          isCreate: true
        });

        setStories(list);
      } catch (error) {
        toast.error('Failed to load stories');
      } finally {
        setLoading(false);
      }
    };

    fetchStories();
  }, [user]);

  const handleCreate = (newStory) => {
    setStories(prev => {
      const updated = [...prev];
      const userIndex = updated.findIndex(s => s.user?.id === user.id);
      if (userIndex !== -1) {
        updated[userIndex] = {
          ...updated[userIndex],
          hasNew: true,
          stories: [...(updated[userIndex].stories || []), newStory]
        };
      }
      return updated;
    });
    setShowCreate(false);
    toast.success('Story created!');
  };

  const openViewer = (index) => {
    setActiveStoryIndex(index);
    setViewerStoryIndex(0);
    setViewerProgress(0);
    setShowViewer(true);
  };

  // Viewer: Auto-advance
  useEffect(() => {
    if (!showViewer) return;

    const currentStory = stories[activeStoryIndex]?.stories?.[viewerStoryIndex];
    if (!currentStory) return;

    const duration = currentStory.media_type === 'video' ? 15000 : 5000;
    setViewerProgress(0);

    progressInterval.current = setInterval(() => {
      setViewerProgress(p => {
        if (p >= 100) {
          nextStory();
          return 0;
        }
        return p + (100 / (duration / 100));
      });
    }, 100);

    return () => clearInterval(progressInterval.current);
  }, [showViewer, activeStoryIndex, viewerStoryIndex, stories]);

  const nextStory = () => {
    const currentUserStories = stories[activeStoryIndex]?.stories;
    if (viewerStoryIndex < currentUserStories.length - 1) {
      setViewerStoryIndex(i => i + 1);
    } else if (activeStoryIndex < stories.length - 2) {
      setActiveStoryIndex(i => i + 1);
      setViewerStoryIndex(0);
    } else {
      setShowViewer(false);
    }
  };

  const prevStory = () => {
    if (viewerStoryIndex > 0) {
      setViewerStoryIndex(i => i - 1);
    } else if (activeStoryIndex > 1) {
      setActiveStoryIndex(i => i - 1);
      const prevUser = stories[activeStoryIndex - 1];
      setViewerStoryIndex(prevUser.stories.length - 1);
    }
  };

  if (loading) return <StoriesSkeleton />;

  return (
    <>
      {/* Stories Tray */}
      <div className="card p-4">
        <div className="flex space-x-4 overflow-x-auto scrollbar-hide pb-2">
          {stories.map((story, index) => (
            <button
              key={story.id}
              onClick={() => story.isCreate ? setShowCreate(true) : openViewer(index)}
              className="flex-shrink-0 w-20 text-center group focus:outline-none focus:ring-2 focus:ring-royal-blue rounded-xl"
              aria-label={story.isCreate ? 'Create story' : `View ${story.user.name}'s story`}
            >
              <div
                className={`relative w-16 h-16 mx-auto rounded-full p-0.5 mb-2 transition-all group-hover:scale-105 ${
                  story.hasNew && !story.isCreate
                    ? 'bg-gradient-to-tr from-pink-500 via-red-500 to-yellow-500 animate-pulse'
                    : story.isCreate
                    ? 'border-2 border-dashed border-gray-300 dark:border-gray-600'
                    : 'border-2 border-gray-300 dark:border-gray-600'
                }`}
              >
                <div className="w-full h-full rounded-full bg-white dark:bg-gray-800 overflow-hidden">
                  {story.isCreate ? (
                    <div className="flex items-center justify-center h-full">
                      <Plus className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                    </div>
                  ) : (
                    <img
                      src={story.user.avatar || '/default-avatar.png'}
                      alt={story.user.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>
              <p className={`text-xs font-medium truncate w-20 ${story.isCreate ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                {story.isCreate ? 'Create Story' : story.user.name}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* CREATE STORY MODAL */}
      {showCreate && (
        <CreateStoryModal onClose={() => setShowCreate(false)} onSubmit={handleCreate} />
      )}

      {/* STORY VIEWER */}
      {showViewer && (
        <StoryViewerModal
          stories={stories.filter(s => !s.isCreate)}
          userIndex={activeStoryIndex - 1}
          storyIndex={viewerStoryIndex}
          progress={viewerProgress}
          onClose={() => setShowViewer(false)}
          onPrev={prevStory}
          onNext={nextStory}
        />
      )}
    </>
  );
};

/* --------------------- CREATE STORY MODAL --------------------- */
const CreateStoryModal = ({ onClose, onSubmit }) => {
  const [media, setMedia] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File too large (max 15MB)');
      return;
    }
    setMedia(file);
    setMediaType(file.type.startsWith('video') ? 'video' : 'image');
  };

  const handleSubmit = async () => {
    if (!media) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('media', media);

    try {
      const res = await storiesAPI.create(formData);
      onSubmit(res.data.story);
    } catch (error) {
      toast.error('Failed to create story');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold">Create Story</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!media ? (
          <div className="space-y-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-8 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-royal-blue transition-colors"
            >
              <ImageIcon className="h-12 w-12 mx-auto mb-3 text-gray-400" />
              <p className="text-sm font-medium">Add Photo</p>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-8 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-royal-blue transition-colors"
            >
              <Video className="h-12 w-12 mx-auto mb-3 text-gray-400" />
              <p className="text-sm font-medium">Add Video</p>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFile} className="hidden" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden bg-black">
              {mediaType === 'video' ? (
                <video src={URL.createObjectURL(media)} controls className="w-full max-h-96" />
              ) : (
                <img src={URL.createObjectURL(media)} alt="Preview" className="w-full max-h-96 object-contain" />
              )}
              <button
                onClick={() => setMedia(null)}
                className="absolute top-3 right-3 bg-black/70 text-white p-2 rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-royal-blue to-purple-600 text-white font-bold rounded-xl hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Share to Story'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* --------------------- STORY VIEWER MODAL --------------------- */
const StoryViewerModal = ({ stories, userIndex, storyIndex, progress, onClose, onPrev, onNext }) => {
  const current = stories[userIndex]?.stories?.[storyIndex];

  if (!current) return null;

  return (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center" onClick={onClose}>
      <div className="relative w-full h-full max-w-md" onClick={e => e.stopPropagation()}>
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gray-800 z-10">
          <div className="h-full bg-white transition-all duration-100" style={{ width: `${progress}%` }} />
        </div>

        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 z-20 p-2 bg-black/50 rounded-full text-white">
          <X className="h-5 w-5" />
        </button>

        {/* Navigation */}
        <button onClick={onPrev} className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-black/50 rounded-full text-white">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button onClick={onNext} className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-black/50 rounded-full text-white">
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Content */}
        <div className="h-full flex flex-col justify-center items-center p-8">
          {current.media_type === 'video' ? (
            <video src={current.media_url} autoPlay controls className="max-h-full rounded-xl" />
          ) : (
            <img src={current.media_url} alt="" className="max-h-full rounded-xl" />
          )}
          <div className="absolute bottom-8 left-8 flex items-center gap-3">
            <img src={stories[userIndex].user.avatar} alt={stories[userIndex].user.name} className="w-10 h-10 rounded-full" />
            <p className="text-white font-medium">{stories[userIndex].user.name}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* --------------------- SKELETON --------------------- */
const StoriesSkeleton = () => (
  <div className="card p-4">
    <div className="flex space-x-4 overflow-x-auto pb-2">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="flex-shrink-0 w-20 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse mb-2" />
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16 mx-auto animate-pulse" />
        </div>
      ))}
    </div>
  </div>
);

export default Stories;