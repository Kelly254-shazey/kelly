'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Image, Video, Smile, MapPin, MessageCircle, X, Send, Sparkles } from 'lucide-react';
import CreatePost from '../../components/Posts/CreatePost';
import Post from '../../components/Posts/post';
import Stories from '../../components/Posts/stories';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { postsAPI } from '../../services/api';

// ———————————————————————— AI Assistant ————————————————————————
const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { id: 1, text: "Hi! I'm Kelly AI. Ask me anything about Kellyflo, deals, or tips!", isBot: true }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { id: Date.now(), text: input, isBot: false };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const botResponses = [
        "Looking for a laptop under KSh 50,000? Check Nairobi marketplace!",
        "Try searching 'used iPhone' in Marketplace – great deals today!",
        "You can sell items instantly by clicking the '+' button on Marketplace.",
        "Use filters to find items in your county only.",
        "Want to chat with a seller? Just tap their name and hit 'Message'!"
      ];
      const random = botResponses[Math.floor(Math.random() * botResponses.length)];
      setMessages(prev => [...prev, { id: Date.now() + 1, text: random, isBot: true }]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-royal-blue to-purple-600 px-5 py-3 text-white shadow-xl transition-all hover:scale-105 hover:shadow-2xl"
      >
        <Sparkles className="h-5 w-5" />
        <span className="font-medium">Ask AI</span>
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end p-4 md:items-center md:p-0">
          <div className="w-full max-w-sm md:max-w-md rounded-2xl bg-white shadow-2xl dark:bg-gray-800">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-r from-royal-blue to-purple-600 p-0.5">
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-white dark:bg-gray-800">
                      <Sparkles className="h-5 w-5 text-royal-blue" />
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Kelly AI</h3>
                  <p className="text-xs text-green-500">Online</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Messages */}
            <div className="h-96 overflow-y-auto p-4 space-y-3">
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-xs rounded-2xl px-4 py-2 ${
                      msg.isBot
                        ? 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-white'
                        : 'bg-royal-blue text-white'
                    }`}
                  >
                    <p className="text-sm">{msg.text}</p>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="flex space-x-1 rounded-2xl bg-gray-100 px-4 py-2 dark:bg-gray-700">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-gray-500"></div>
                    <div className="h-2 w-2 animate-bounce rounded-full bg-gray-500 animation-delay-200"></div>
                    <div className="h-2 w-2 animate-bounce rounded-full bg-gray-500 animation-delay-400"></div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-gray-200 p-4 dark:border-gray-700">
              <form
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything..."
                  className="flex-1 rounded-full bg-gray-100 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue dark:bg-gray-700"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="rounded-full bg-royal-blue p-2 text-white disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// ———————————————————————— Ads Banner ————————————————————————
const AdsBanner = () => {
  const ads = [
    {
      id: 1,
      title: "50% OFF Electronics!",
      subtitle: "Limited time only",
      cta: "Shop Now",
      bg: "from-purple-500 to-pink-500",
      image: "/ads/electronics.jpg"
    },
    {
      id: 2,
      title: "Free Delivery in Nairobi",
      subtitle: "On orders over KSh 2,000",
      cta: "Order Now",
      bg: "from-green-500 to-teal-500",
      image: "/ads/delivery.jpg"
    },
    {
      id: 3,
      title: "Sell Your Items Fast",
      subtitle: "List in 30 seconds",
      cta: "Sell Now",
      bg: "from-royal-blue to-indigo-600",
      image: "/ads/sell.jpg"
    }
  ];

  const [currentAd, setCurrentAd] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentAd((prev) => (prev + 1) % ads.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [ads.length]);

  const ad = ads[currentAd];

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r p-1">
      <div className={`rounded-lg bg-gradient-to-r ${ad.bg} p-6 text-white`}>
        <div className="flex items-center justify-between">
          <div className="max-w-xs">
            <h3 className="text-xl font-bold">{ad.title}</h3>
            <p className="mt-1 text-sm opacity-90">{ad.subtitle}</p>
            <button className="mt-4 rounded-full bg-white/20 px-5 py-2 text-sm font-medium backdrop-blur-sm transition hover:bg-white/30">
              {ad.cta}
            </button>
          </div>
          <div className="hidden md:block">
            <div className="h-24 w-24 rounded-xl bg-white/20 backdrop-blur-sm"></div>
          </div>
        </div>
      </div>

      {/* Dots */}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 space-x-1">
        {ads.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentAd(i)}
            className={`h-1.5 w-1.5 rounded-full transition-all ${
              i === currentAd ? 'w-6 bg-white' : 'bg-white/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

// ———————————————————————— Home Page ————————————————————————
const Home = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreatePost, setShowCreatePost] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await postsAPI.getFeed();
      setPosts(response.data.posts?.data || []);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewPost = (newPost) => {
    setPosts([newPost, ...posts]);
    setShowCreatePost(false);
  };

  const handleLike = async (postId) => {
    try {
      await postsAPI.like(postId);
      setPosts(posts.map(post =>
        post.id === postId
          ? { ...post, likes_count: post.likes_count + 1, is_liked: true }
          : post
      ));
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleComment = async (postId, content) => {
    try {
      const response = await postsAPI.comment(postId, { content });
      const newComment = response.data.comment;

      setPosts(posts.map(post => {
        if (post.id === postId) {
          const updatedComments = [...(post.comments || []), newComment];
          return {
            ...post,
            comments: updatedComments,
            comments_count: (post.comments_count || 0) + 1
          };
        }
        return post;
      }));
    } catch (error) {
      console.error('Error posting comment:', error);
    }
  };

  const handleShare = async (postId) => {
    try {
      const response = await postsAPI.share(postId);
      const shares_count = response.data.shares_count;

      setPosts(posts.map(post =>
        post.id === postId ? { ...post, shares_count } : post
      ));
    } catch (error) {
      console.error('Error sharing post:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-24 md:pb-6">
      {/* Hero CTA */}
      <div className="rounded-xl bg-gradient-to-r from-royal-blue to-purple-600 p-6 text-white md:p-8">
        <h1 className="text-2xl font-bold md:text-3xl">Welcome back!</h1>
        <p className="mt-2 text-sm opacity-90 md:text-base">
          Discover amazing deals and connect with with your community.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="rounded-full bg-white/20 px-6 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/30">
            Explore Marketplace
          </button>
          <button className="rounded-full border border-white/30 px-6 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/10">
            View Messages
          </button>
        </div>
      </div>

      {/* Ads Banner */}
      <AdsBanner />

      {/* Stories */}
      <Stories />

      {/* Create Post Card */}
      <div className="card">
        <div className="flex items-center space-x-4">
          <img
            src="/default-avatar.png"
            alt="Your profile"
            className="w-10 h-10 rounded-full border-2 border-lavender"
          />
          <button
            onClick={() => setShowCreatePost(true)}
            className="flex-1 text-left px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            What's on your mind?
          </button>
        </div>

        <div className="flex justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 hover:text-royal-blue transition-colors px-4 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            <Video className="h-5 w-5 text-red-500" />
            <span>Live Video</span>
          </button>

          <button className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 hover:text-green-500 transition-colors px-4 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            <Image className="h-5 w-5 text-green-500" />
            <span>Photo/Video</span>
          </button>

          <button className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 hover:text-yellow-500 transition-colors px-4 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            <Smile className="h-5 w-5 text-yellow-500" />
            <span>Feeling/Activity</span>
          </button>
        </div>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {posts.map((post) => (
          <Post
            key={post.id}
            post={post}
            onLike={handleLike}
            onComment={handleComment}
            onShare={handleShare}
          />
        ))}
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <CreatePost
          onClose={() => setShowCreatePost(false)}
          onSubmit={handleNewPost}
        />
      )}

      {/* AI Assistant */}
      <AIAssistant />
    </div>
  );
};

export default Home;