'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Mic, MicOff, Video, VideoOff, Phone, Users, DollarSign, 
  Loader2, AlertCircle 
} from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { useEcho } from '../../contexts/EchoContext';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' }
];

const VideoCallModal = ({ call, onClose, isIncoming = false }) => {
  const socket = useSocket();
  const { echo, subscribeToCall, unsubscribeFromChannel } = useEcho() || {};
  const { user } = useAuth();

  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callStatus, setCallStatus] = useState('connecting');
  const [callDuration, setCallDuration] = useState(0);
  const [participants, setParticipants] = useState([]);

  const localVideoRef = useRef(null);
  const remoteVideoRefs = useRef({});
  const peerConnections = useRef({});
  const channelRef = useRef(null);
  const durationInterval = useRef(null);

  // Initialize
  useEffect(() => {
    if (!call) return;
    initializeCall();
    return () => cleanupCall();
  }, [call]);

  // Echo channel
  useEffect(() => {
    if (!echo || !call?.call_id) return;

    channelRef.current = subscribeToCall(call.call_id, (evt) => {
      if (!evt?.event) return;
      const { event, payload } = evt;
      if (event === 'signal.offer') handleOffer(payload);
      else if (event === 'signal.answer') handleAnswer(payload);
      else if (event === 'signal.candidate') handleCandidate(payload);
      else if (event === 'accepted') handleCallAccepted(payload);
      else if (event === 'ended') handleCallEnded(payload);
      else if (event === 'rejected') handleCallRejected(payload);
      else if (event === 'audio_toggled') handleAudioToggled(payload);
      else if (event === 'video_toggled') handleVideoToggled(payload);
    });

    return () => {
      if (channelRef.current) unsubscribeFromChannel(channelRef.current);
    };
  }, [echo, call?.call_id]);

  // Duration timer
  useEffect(() => {
    if (callStatus === 'ongoing') {
      durationInterval.current = setInterval(() => {
        setCallDuration(d => d + 1);
      }, 1000);
    } else {
      clearInterval(durationInterval.current);
    }
    return () => clearInterval(durationInterval.current);
  }, [callStatus]);

  const initializeCall = async () => {
    try {
      await setupMediaDevices();
      await setupParticipants();
      if (!isIncoming) await createOffer();
      setupSocketListeners();
    } catch (error) {
      console.error('Call init failed:', error);
      toast.error('Failed to start call');
      setCallStatus('failed');
    }
  };

  const setupMediaDevices = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true
      });
      setLocalStream(stream);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    } catch (error) {
      console.error('Media access denied:', error);
      toast.error('Camera/microphone access required');
      throw error;
    }
  };

  const setupParticipants = () => {
    const initial = call.participants || [call.receiver];
    setParticipants(initial.map(p => ({
      user_id: p.id,
      name: p.name,
      avatar: p.avatar,
      is_muted: false,
      is_video_off: false
    })));
  };

  const createPeerConnection = (peerId) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    peerConnections.current[peerId] = pc;

    if (localStream) {
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    }

    pc.ontrack = (event) => {
      const [stream] = event.streams;
      setRemoteStreams(prev => ({ ...prev, [peerId]: stream }));
      if (remoteVideoRefs.current[peerId]) {
        remoteVideoRefs.current[peerId].srcObject = stream;
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        emitSignal(peerId, event.candidate, 'candidate');
      }
    };

    return pc;
  };

  const createOffer = async () => {
    const targets = call.participants?.map(p => p.id) || [call.receiver.id];
    for (const peerId of targets) {
      const pc = createPeerConnection(peerId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      emitSignal(peerId, offer, 'offer');
    }
  };

  const emitSignal = (peerId, signal, type) => {
    if (socket) {
      socket.emit('send_signal', {
        call_id: call.call_id,
        to_user_id: peerId,
        signal,
        type
      });
    }
  };

  const setupSocketListeners = () => {
    if (!socket) return;

    socket.on('signal.offer', handleOffer);
    socket.on('signal.answer', handleAnswer);
    socket.on('signal.candidate', handleCandidate);
    socket.on('call.accepted', handleCallAccepted);
    socket.on('call.ended', handleCallEnded);
    socket.on('call.rejected', handleCallRejected);
    socket.on('audio_toggled', handleAudioToggled);
    socket.on('video_toggled', handleVideoToggled);
  };

  const handleOffer = async (data) => {
    const { from_user_id, signal } = data;
    let pc = peerConnections.current[from_user_id];
    if (!pc) pc = createPeerConnection(from_user_id);

    await pc.setRemoteDescription(signal);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    emitSignal(from_user_id, answer, 'answer');
  };

  const handleAnswer = async (data) => {
    const { from_user_id, signal } = data;
    const pc = peerConnections.current[from_user_id];
    if (pc) await pc.setRemoteDescription(signal);
    setCallStatus('ongoing');
  };

  const handleCandidate = async (data) => {
    const { from_user_id, signal } = data;
    const pc = peerConnections.current[from_user_id];
    if (pc) await pc.addIceCandidate(signal);
  };

  const handleCallAccepted = () => setCallStatus('ongoing');
  const handleCallEnded = () => {
    setCallStatus('ended');
    setTimeout(onClose, 2000);
  };
  const handleCallRejected = () => {
    setCallStatus('rejected');
    setTimeout(onClose, 2000);
  };

  const handleAudioToggled = (data) => {
    setParticipants(prev => prev.map(p => 
      p.user_id === data.user_id ? { ...p, is_muted: data.is_muted } : p
    ));
  };

  const handleVideoToggled = (data) => {
    setParticipants(prev => prev.map(p => 
      p.user_id === data.user_id ? { ...p, is_video_off: data.is_video_off } : p
    ));
  };

  const acceptCall = () => {
    socket?.emit('accept_call', { call_id: call.call_id });
    setCallStatus('ongoing');
  };

  const rejectCall = () => {
    socket?.emit('reject_call', { call_id: call.call_id });
    onClose();
  };

  const endCall = () => {
    socket?.emit('end_call', { call_id: call.call_id });
    cleanupCall();
    onClose();
  };

  const toggleAudio = () => {
    if (!localStream) return;
    const audioTrack = localStream.getAudioTracks()[0];
    audioTrack.enabled = !audioTrack.enabled;
    setIsMuted(!audioTrack.enabled);
    socket?.emit('toggle_audio', { call_id: call.call_id, is_muted: !audioTrack.enabled });
  };

  const toggleVideo = () => {
    if (!localStream) return;
    const videoTrack = localStream.getVideoTracks()[0];
    videoTrack.enabled = !videoTrack.enabled;
    setIsVideoOff(!videoTrack.enabled);
    socket?.emit('toggle_video', { call_id: call.call_id, is_video_off: !videoTrack.enabled });
  };

  const cleanupCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(t => t.stop());
    }
    Object.values(peerConnections.current).forEach(pc => pc.close());
    peerConnections.current = {};
    if (socket) {
      socket.off('signal.offer');
      socket.off('signal.answer');
      socket.off('signal.candidate');
      socket.off('call.accepted');
      socket.off('call.ended');
      socket.off('call.rejected');
      socket.off('audio_toggled');
      socket.off('video_toggled');
    }
  };

  const formatDuration = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const isConference = call.call_type === 'conference';
  const remoteCount = Object.keys(remoteStreams).length;

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full animate-pulse ${
              callStatus === 'ongoing' ? 'bg-green-500' :
              callStatus === 'connecting' ? 'bg-yellow-500' :
              callStatus === 'failed' ? 'bg-red-500' : 'bg-gray-500'
            }`} />
            <div>
              <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                {isConference ? 'Conference Call' : 'Video Call'}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {callStatus === 'ongoing' ? formatDuration(callDuration) :
                 callStatus === 'connecting' ? 'Connecting...' :
                 callStatus.charAt(0).toUpperCase() + callStatus.slice(1)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        {/* Video Grid */}
        <div className="flex-1 m-4 bg-gray-900 rounded-xl overflow-hidden relative">
          {callStatus === 'ongoing' ? (
            <div className={`grid h-full gap-1 p-1 ${
              remoteCount === 0 ? 'grid-cols-1' :
              remoteCount === 1 ? 'grid-cols-2' :
              remoteCount === 2 ? 'grid-cols-2' : 'grid-cols-2'
            }`}>
              {/* Local Video */}
              {localStream && (
                <div className="relative bg-black rounded-lg overflow-hidden">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  {isVideoOff && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                      <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center">
                        <VideoOff className="h-10 w-10 text-gray-400" />
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                    You {isMuted && '(Muted)'}
                  </div>
                </div>
              )}

              {/* Remote Videos */}
              {Object.entries(remoteStreams).map(([peerId, stream]) => {
                const participant = participants.find(p => p.user_id === parseInt(peerId));
                return (
                  <div key={peerId} className="relative bg-black rounded-lg overflow-hidden">
                    <video
                      ref={el => remoteVideoRefs.current[peerId] = el}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    {participant?.is_video_off && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                        <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center">
                          <VideoOff className="h-10 w-10 text-gray-400" />
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                      {participant?.name || 'User'} {participant?.is_muted && '(Muted)'}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-white">
              <div className="text-center">
                <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  {callStatus === 'connecting' ? <Loader2 className="h-12 w-12 animate-spin" /> : <Users className="h-12 w-12" />}
                </div>
                <h4 className="text-2xl font-bold mb-2">
                  {isIncoming ? 'Incoming Call' : 'Calling...'}
                </h4>
                <p className="text-lg">{call.receiver?.name || 'User'}</p>
              </div>
            </div>
          )}

          {/* Premium Cost */}
          {call.call_type === 'premium' && callStatus === 'ongoing' && (
            <div className="absolute top-4 left-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-full flex items-center gap-2 font-bold">
              <DollarSign className="h-5 w-5" />
              <span>${(callDuration * 0.10 / 60).toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-center gap-4">
            {isIncoming && callStatus === 'connecting' ? (
              <>
                <button
                  onClick={acceptCall}
                  className="p-4 bg-green-500 text-white rounded-full hover:bg-green-600 transition-all shadow-lg"
                  aria-label="Accept call"
                >
                  <Phone className="h-6 w-6" />
                </button>
                <button
                  onClick={rejectCall}
                  className="p-4 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all shadow-lg"
                  aria-label="Reject call"
                >
                  <X className="h-6 w-6" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={toggleAudio}
                  className={`p-4 rounded-full transition-all shadow-lg ${
                    isMuted 
                      ? 'bg-red-500 text-white' 
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </button>

                <button
                  onClick={endCall}
                  className="p-4 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all shadow-lg"
                  aria-label="End call"
                >
                  <Phone className="h-6 w-6 rotate-135" />
                </button>

                <button
                  onClick={toggleVideo}
                  className={`p-4 rounded-full transition-all shadow-lg ${
                    isVideoOff 
                      ? 'bg-red-500 text-white' 
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                  aria-label={isVideoOff ? 'Turn on video' : 'Turn off video'}
                >
                  {isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCallModal;