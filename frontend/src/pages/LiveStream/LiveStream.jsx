import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Users, Heart, MessageCircle, Share, MoreVertical, Radio, X } from 'lucide-react';
import { streamingAPI } from '../../services/api';
import { useSocket } from '../../contexts/SocketContext';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

/* ========================================================================
                            MAIN COMPONENT
=========================================================================== */
const LiveStream = () => {
  const { streamId } = useParams();
  const navigate = useNavigate();

  const [streams, setStreams] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStream, setCurrentStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const videoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);

  const socket = useSocket();

  /* ---------------- Fetch All Streams ---------------- */
  useEffect(() => {
    fetchStreams();
  }, []);

  /* ---------------- Fetch Single Stream ---------------- */
  useEffect(() => {
    if (streamId) fetchStreamById(streamId);
  }, [streamId]);

  /* ---------------- Auto Join Stream ---------------- */
  useEffect(() => {
    if (currentStream && !isStreaming && streamId) {
      initializeViewerConnection(currentStream);
    }
  }, [currentStream, isStreaming]);

  /* ======================= SOCKET LISTENERS ======================= */
  useEffect(() => {
    if (!socket) return;

    const handlers = {
      stream_started: (stream) => {
        setStreams(prev => [stream, ...prev]);
      },
      stream_ended: (id) => {
        setStreams(prev => prev.filter(s => s.id !== id));
        if (currentStream?.id === id) {
          setCurrentStream(null);
          fetchStreams(); // Re-fetch all streams to show the list again
          navigate('/live');
        }
      },
      viewer_count_update: ({ streamId, viewer_count }) => {
        setStreams(prev => prev.map(s => s.id === streamId ? { ...s, viewer_count } : s));
        if (currentStream?.id === streamId) {
          setCurrentStream(prev => ({ ...prev, viewer_count }));
        }
      },
      stream_offer: async ({ offer, from }) => {
        if (!peerConnectionRef.current) return;
        try {
          await peerConnectionRef.current.setRemoteDescription(offer);
          const answer = await peerConnectionRef.current.createAnswer();
          await peerConnectionRef.current.setLocalDescription(answer);
          socket.emit('stream_answer', { streamId, answer, to: from });
        } catch (err) {
          console.error(err);
        }
      },
      stream_answer: async ({ answer }) => {
        if (!peerConnectionRef.current) return;
        await peerConnectionRef.current.setRemoteDescription(answer);
      },
      ice_candidate: async ({ candidate }) => {
        if (!peerConnectionRef.current) return;
        try {
          await peerConnectionRef.current.addIceCandidate(candidate);
        } catch (err) {
          console.error('ICE error:', err);
        }
      }
    };

    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    return () => Object.keys(handlers).forEach(event => socket.off(event));
  }, [socket, currentStream]);

  /* -------------------- Cleanup -------------------- */
  useEffect(() => {
    return () => {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
      if (remoteVideoRef.current?.srcObject) {
        remoteVideoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, []);

  /* ========================================================================
                                API CALLS
  ======================================================================== */

  const fetchStreams = async () => {
    try {
      const { data } = await streamingAPI.getStreams();
      setStreams(data.streams || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStreamById = async (id) => {
    try {
      const { data } = await streamingAPI.getStream(id);
      setCurrentStream(data.stream);
    } catch (err) {
      navigate('/live');
    }
  };

  /* ========================================================================
                          START STREAM (HOST)
  ======================================================================== */
  const startStream = async () => {
    try {
      const localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      videoRef.current.srcObject = localStream;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peerConnectionRef.current = pc;

      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

      const { data } = await streamingAPI.createStream({
        title: 'Live Now!',
        description: 'Join the stream!'
      });

      const stream = data.stream;
      setCurrentStream(stream);
      setIsStreaming(true);

      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit('ice_candidate', { streamId: stream.id, candidate: e.candidate });
      };

      socket.emit('start_stream', stream);
    } catch (err) {
      alert('Camera/mic access denied.');
    }
  };

  /* ========================================================================
                          END STREAM
  ======================================================================== */
  const endStream = async () => {
    if (!currentStream) return;

    await streamingAPI.endStream(currentStream.id);

    videoRef.current?.srcObject?.getTracks().forEach(t => t.stop());
    socket.emit('end_stream', currentStream.id);

    setIsStreaming(false);
    navigate('/live');
  };

  /* ========================================================================
                          JOIN STREAM (VIEWER)
  ======================================================================== */
  const initializeViewerConnection = async (stream) => {
    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peerConnectionRef.current = pc;

      pc.ontrack = (e) => {
        remoteVideoRef.current.srcObject = e.streams[0];
        setRemoteStream(e.streams[0]);
      };

      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit('ice_candidate', { streamId: stream.id, candidate: e.candidate });
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('join_stream', { streamId: stream.id, offer });
    } catch (err) {
      console.error(err);
    }
  };

  /* ========================================================================
                                UI
  ======================================================================== */

  return (
    <div className="max-w-7xl mx-auto p-4">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Live Streaming</h1>
          <p className="text-gray-600">Watch and broadcast live</p>
        </div>

        {!isStreaming ? (
          <button onClick={startStream} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
            <Radio size={18} /> Go Live
          </button>
        ) : (
          <button onClick={endStream} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div> End Stream
          </button>
        )}
      </div>

      {/* STREAM VIEWER */}
      {currentStream ? (
        <StreamViewer
          stream={currentStream}
          isOwnStream={isStreaming}
          videoRef={videoRef}
          remoteVideoRef={remoteVideoRef}
          onBack={() => navigate('/live')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {streams.map(s => (
            <StreamCard key={s.id} stream={s} onJoin={() => navigate(`/live/${s.id}`)} />
          ))}
        </div>
      )}
    </div>
  );
};

/* ========================================================================
                            STREAM CARD
=========================================================================== */
const StreamCard = ({ stream, onJoin }) => (
  <div
    onClick={onJoin}
    className="cursor-pointer overflow-hidden rounded-xl border bg-white dark:bg-gray-800 shadow hover:shadow-lg"
  >
    <div className="relative aspect-video">
      <img
        alt=""
        src={stream.thumbnail || `https://picsum.photos/seed/${stream.id}/800/450`}
        className="w-full h-full object-cover"
      />
      <div className="absolute top-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
        <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div> LIVE
      </div>
      <div className="absolute bottom-2 left-2 text-white flex items-center gap-1">
        <Users size={14} /> {stream.viewer_count}
      </div>
    </div>
    <div className="p-3">
      <h3 className="font-semibold">{stream.title}</h3>
      <p className="text-sm text-gray-500 line-clamp-2">{stream.description}</p>
    </div>
  </div>
);

/* ========================================================================
                            STREAM VIEWER
=========================================================================== */
const StreamViewer = ({ stream, isOwnStream, videoRef, remoteVideoRef, onBack }) => {
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [reactions, setReactions] = useState([]);

  /* =============== CHAT SOCKETS =============== */
  useEffect(() => {
    if (!socket) return;

    socket.emit('join_stream_room', stream.id);

    const onMessage = (msg) => setMessages(prev => [...prev, msg]);
    const onReaction = (reaction) => {
      const id = Date.now();
      setReactions(prev => [...prev, { ...reaction, id }]);
      setTimeout(() => {
        setReactions(prev => prev.filter(x => x.id !== id));
      }, 3000);
    };

    socket.on('stream_message', onMessage);
    socket.on('stream_reaction', onReaction);

    return () => {
      socket.off('stream_message', onMessage);
      socket.off('stream_reaction', onReaction);
      socket.emit('leave_stream_room', stream.id);
    };
  }, [socket]);

  /* ---------------- Send Message ---------------- */
  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const msg = {
      stream_id: stream.id,
      content: newMessage,
      user: { name: 'You', avatar: '/default-avatar.png' }
    };

    socket.emit('send_stream_message', msg);
    setMessages(prev => [...prev, { ...msg, id: Date.now() }]);
    setNewMessage('');
  };

  const sendReaction = (type) => {
    socket.emit('send_stream_reaction', { stream_id: stream.id, type });
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Video */}
      <div className="flex-1">
        <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
          {isOwnStream ? (
            <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          ) : (
            <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          )}

          {/* LIVE Badge */}
          <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div> LIVE
          </div>

          {/* Back Button */}
          <button onClick={onBack} className="absolute top-4 right-4 bg-black/60 text-white p-2 rounded-full">
            <X size={18} />
          </button>

          {/* Floating Reactions */}
          {reactions.map(r => (
            <div
              key={r.id}
              className="absolute animate-bounce"
              style={{ left: `${Math.random() * 70 + 10}%`, bottom: '10%' }}
            >
              {r.type === 'heart' && <Heart className="w-8 h-8 text-red-500 fill-red-500" />}
              {r.type === 'like' && <span className="text-2xl">👍</span>}
            </div>
          ))}
        </div>

        {/* Stream Info */}
        <div className="mt-4 bg-white dark:bg-gray-800 border rounded-xl p-4">
          <h1 className="text-xl font-bold">{stream.title}</h1>
          <p className="text-gray-600">{stream.description}</p>
        </div>
      </div>

      {/* Chat */}
      <div className="w-full lg:w-80">
        <div className="h-full border rounded-xl flex flex-col">
          <div className="p-3 border-b font-semibold">Live Chat</div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map(m => (
              <div key={m.id} className="flex gap-2">
                <img src={m.user.avatar} className="w-6 h-6 rounded-full" />
                <div>
                  <p className="text-sm">
                    <span className="font-semibold">{m.user.name}</span> {m.content}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Reactions */}
          {!isOwnStream && (
            <div className="flex justify-around p-2 border-t">
              <button onClick={() => sendReaction('heart')}><Heart className="text-red-500" /></button>
              <button onClick={() => sendReaction('like')}>👍</button>
              <button onClick={() => sendReaction('fire')}>🔥</button>
              <button onClick={() => sendReaction('clap')}>👏</button>
            </div>
          )}

          {/* Input */}
          <form onSubmit={sendMessage} className="flex gap-2 p-2 border-t">
            <input
              className="flex-1 border rounded px-2 py-1"
              placeholder="Say something..."
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
            />
            <button className="bg-blue-600 text-white px-3 rounded">Send</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LiveStream;
