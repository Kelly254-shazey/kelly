
import React, {
  useState,
  useEffect,
  useRef,
  FormEvent
} from 'react';
import { Search, MoreVertical, Smile, Paperclip, Send } from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { messagesAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import CallButton from '../../components/VideoCall/CallButton';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from 'react-router-dom';

const Messages = () => {
  /* -------------------------- State -------------------------- */
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  /* -------------------------- Hooks -------------------------- */
  const socket = useSocket();
  const messagesEndRef = useRef(null);
  const { user } = useAuth();
  const location = useLocation();

  // Extract passed data safely
  const navState = location.state || {};
  const selectedUser = navState.selectedUser || null;
  const initialMessage = navState.initialMessage || '';

  /* ----------------- Helper: Other User In Chat ---------------- */
  const otherUser = activeConversation?.users?.find(u => u.id !== user?.id);

  /* ----------------------- Fetch Conversations ---------------------- */
  const fetchConversations = async () => {
    try {
      const { data } = await messagesAPI.getConversations();
      const list = data.conversations || [];
      setConversations(list);

      if (!selectedUser && list.length > 0) {
        handleConversationSelect(list[0]);
      }

    } catch (err) {
      console.error('Failed to load conversations', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    if (conversationId.startsWith('temp-')) {
      setMessages([]);
      return;
    }

    try {
      const { data } = await messagesAPI.getMessages(conversationId);
      setMessages(data.messages || []);
    } catch (err) {
      console.error('Failed to load messages', err);
      setMessages([]);
    }
  };

  /* ----------------------- Conversation Select ---------------------- */
  const handleConversationSelect = (conv) => {
    setActiveConversation(conv);
    fetchMessages(conv.id);
    setNewMessage(initialMessage || '');
  };

  /* ------------------ Handle If Coming From External User ------------- */
  useEffect(() => {
    if (!selectedUser || !user?.id) return;

    const found = conversations.find(c =>
      c.users.some(u => u.id === user.id) &&
      c.users.some(u => u.id === selectedUser.id)
    );

    if (found) {
      handleConversationSelect(found);
      return;
    }

    // Create temporary conversation
    const temp = {
      id: `temp-${selectedUser.id}`,
      users: [user, selectedUser],
      other_user: selectedUser,
      last_message: initialMessage || 'Start chatting…',
      last_message_time: '',
      is_online: selectedUser?.is_online || false
    };

    setConversations(prev => [temp, ...prev]);
    handleConversationSelect(temp);

  }, [selectedUser, initialMessage, user?.id]);

  /* ----------------------- Socket Listeners ------------------------ */
  useEffect(() => {
    if (!socket || !activeConversation || !user) return;

    const convId = activeConversation.id;
    const isTemp = convId.startsWith('temp-');

    if (!isTemp) {
      socket.emit('join_conversation', convId);
    }

    const onNewMessage = (msg) => {
      if (msg.conversation_id !== convId) return;

      setMessages(prev => {
        const optimisticIndex = prev.findIndex(m => m.temporary_id === msg.temporary_id);

        if (optimisticIndex !== -1) {
          const updated = [...prev];
          updated[optimisticIndex] = {
            ...msg,
            is_own: msg.user.id === user.id,
            is_sending: false,
          };
          return updated;
        }

        return [...prev, { ...msg, is_own: msg.user.id === user.id }];
      });
    };

    socket.on('new_message', onNewMessage);

    return () => {
      socket.off('new_message', onNewMessage);
      if (!isTemp) socket.emit('leave_conversation', convId);
    };
  }, [socket, activeConversation, user]);

  /* -------------------------- Auto Scroll -------------------------- */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ------------------------ Initial Load ---------------------------- */
  useEffect(() => {
    if (user?.id) fetchConversations();
  }, [user?.id]);

  /* --------------------------- Send Message ------------------------- */
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation || isSending) return;

    const tempId = Date.now();
    const content = newMessage.trim();
    const isTempConv = activeConversation.id.startsWith('temp-');

    const optimistic = {
      temporary_id: tempId,
      conversation_id: activeConversation.id,
      content,
      user: {
        id: user.id,
        name: user.name || 'You',
        avatar: user.avatar || '/default-avatar.png'
      },
      created_at: new Date().toISOString(),
      is_own: true,
      is_sending: true
    };

    setMessages(prev => [...prev, optimistic]);
    setNewMessage('');
    setIsSending(true);

    try {
      const payload = {
        conversation_id: isTempConv ? null : activeConversation.id,
        recipient_id: otherUser?.id || selectedUser?.id,
        content,
        temporary_id: tempId
      };

      const { data } = await messagesAPI.sendMessage(payload);
      const persisted = data.message;
      const newConv = data.conversation;

      // Replace temp with real message
      setMessages(prev =>
        prev.map(m =>
          m.temporary_id === tempId
            ? { ...persisted, is_own: true, is_sending: false }
            : m
        )
      );

      // Upgrade conversation
      if (isTempConv && newConv) {
        setConversations(prev =>
          prev.map(c => c.id === activeConversation.id ? newConv : c)
        );
        setActiveConversation(newConv);
        socket.emit('join_conversation', newConv.id);
      }

      socket.emit('send_message', persisted);

    } catch (err) {
      console.error('Send failed', err);
      setMessages(prev => prev.filter(m => m.temporary_id !== tempId));
      alert('Failed to send message.');
    } finally {
      setIsSending(false);
    }
  };

  /* ---------------------------- Render ----------------------------- */
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      
      {/* ---------- Conversations List ---------- */}
      <section className="w-80 flex flex-col border-r border-gray-200 dark:border-gray-700">

        <header className="border-b border-gray-200 p-4 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Messages</h2>

          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full rounded-full bg-gray-100 py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-royal-blue dark:bg-gray-700"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => handleConversationSelect(conv)}
              className={`w-full border-b border-gray-100 p-4 text-left dark:border-gray-700 transition-colors ${
                activeConversation?.id === conv.id
                  ? 'bg-royal-blue/10 border-r-2 border-royal-blue'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <img
                    src={conv.other_user?.avatar || '/default-avatar.png'}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  {conv.is_online && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex justify-between">
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                      {conv.other_user?.name}
                    </h3>
                    <span className="text-xs text-gray-500">{conv.last_message_time}</span>
                  </div>

                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {conv.last_message}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ---------- Chat Area ---------- */}
      <section className="flex flex-1 flex-col">

        {activeConversation && otherUser ? (
          <>
            {/* Header */}
            <header className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <img
                  src={otherUser.avatar || '/default-avatar.png'}
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {otherUser.name}
                  </h3>
                  <p className="text-sm text-green-500">
                    {activeConversation.is_online ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <CallButton user={otherUser} type="audio" />
                <CallButton user={otherUser} type="video" />
                <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                  <MoreVertical className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map(msg => (
                <div
                  key={msg.id || msg.temporary_id}
                  className={`flex ${msg.is_own ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-2 ${
                      msg.is_own
                        ? 'bg-royal-blue text-white rounded-br-none'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-none'
                    } ${msg.is_sending ? 'opacity-70' : ''}`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p className="text-xs mt-1 opacity-75">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                      {msg.is_sending && ' • Sending...'}
                    </p>
                  </div>
                </div>
              ))}

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} className="border-t border-gray-200 p-4 dark:border-gray-700">
              <div className="flex items-center space-x-2">

                <button type="button" className="p-2 text-gray-500 hover:text-gray-700">
                  <Paperclip className="h-5 w-5" />
                </button>

                <button type="button" className="p-2 text-gray-500 hover:text-gray-700">
                  <Smile className="h-5 w-5" />
                </button>

                <input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 bg-gray-100 dark:bg-gray-700 px-4 py-3 rounded-full focus:ring-2 focus:ring-royal-blue"
                  placeholder="Type a message..."
                />

                <button
                  type="submit"
                  disabled={!newMessage.trim() || isSending}
                  className="bg-royal-blue text-white p-2 rounded-full disabled:opacity-50"
                >
                  <Send className="h-5 w-5" />
                </button>

              </div>
            </form>
          </>
        ) : (
          <div className="flex items-center justify-center flex-1 text-gray-500 dark:text-gray-400">
            Select a conversation to start messaging
          </div>
        )}
      </section>

    </div>
  );
};

export default Messages;
