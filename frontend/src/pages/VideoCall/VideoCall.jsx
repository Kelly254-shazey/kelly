'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Phone, Video, Mic, MicOff, VideoOff, PhoneOff, Users,
  Copy, Clock, User
} from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { callAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const VideoCall = () => {
  const { callId } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();

  /* STATES */
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [remoteUser, setRemoteUser] = useState(null);
  const [copied, setCopied] = useState(false);

  /* REFS */
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const timerRef = useRef(null);
  const callStartedRef = useRef(false);

  /* START CALL */
  const startCall = useCallback(async () => {
    if (callStartedRef.current) return; // prevent double trigger
    callStartedRef.current = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      localStreamRef.current = stream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });

      peerRef.current = pc;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('ice_candidate', {
            callId,
            candidate: event.candidate
          });
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('create_call', {
        callId,
        offer,
        caller: { id: 'me', name: 'You' }
      });

      setIsInCall(true);
      startTimer();

    } catch (error) {
      console.error('Error starting call:', error);
      alert('Camera or microphone access denied.');
      callStartedRef.current = false;
    }
  }, [callId, socket]);

  /* ANSWERING / LISTENING */
  useEffect(() => {
    if (!socket || !callId) return;

    const handleOffer = async ({ offer, caller }) => {
      setRemoteUser(caller);

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });

      peerRef.current = pc;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      localStreamRef.current = stream;
      localVideoRef.current.srcObject = stream;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (e) => {
        remoteVideoRef.current.srcObject = e.streams[0];
      };

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('ice_candidate', { callId, candidate: e.candidate });
        }
      };

      await pc.setRemoteDescription(offer);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('join_call', { callId, answer });

      setIsInCall(true);
      startTimer();
    };

    const handleAnswer = async ({ answer }) => {
      if (peerRef.current) {
        await peerRef.current.setRemoteDescription(answer);
      }
    };

    const handleCandidate = async ({ candidate }) => {
      try {
        await peerRef.current?.addIceCandidate(candidate);
      } catch (error) {
        console.log('ICE Add Error', error);
      }
    };

    const handleCallEnd = () => {
      endCall(true);
    };

    socket.on('call_offer', handleOffer);
    socket.on('call_answer', handleAnswer);
    socket.on('ice_candidate', handleCandidate);
    socket.on('call_ended', handleCallEnd);

    return () => {
      socket.off('call_offer', handleOffer);
      socket.off('call_answer', handleAnswer);
      socket.off('ice_candidate', handleCandidate);
      socket.off('call_ended', handleCallEnd);
    };
  }, [socket, callId]);

  /* TIMER */
  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  };

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  /* AUDIO & VIDEO CONTROL */
  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsMuted(!track.enabled);
    }
  };

  const toggleVideo = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsVideoOff(!track.enabled);
    }
  };

  /* END CALL */
  const endCall = useCallback(
    (remoteEnded = false) => {
      clearInterval(timerRef.current);

      localStreamRef.current?.getTracks().forEach(track => track.stop());
      peerRef.current?.close();

      localVideoRef.current.srcObject = null;
      remoteVideoRef.current.srcObject = null;

      if (!remoteEnded) {
        socket.emit('end_call', { callId });
      }

      setIsInCall(false);
      setCallDuration(0);
      callStartedRef.current = false;

      navigate('/call');
    },
    [socket, callId, navigate]
  );

  useEffect(() => {
    return () => {
      endCall(true);
    };
  }, []);

  /* COPY LINK */
  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /* UI BELOW */
  if (!callId) return (
    <div className="max-w-4xl mx-auto p-6 text-center">
      <Video className="h-20 w-20 mx-auto mb-6 text-gray-400" />
      <h1 className="text-3xl font-bold">Start a Video Call</h1>
      <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
        Connect face-to-face in real-time.
      </p>
      <button
        className="bg-blue-600 text-white px-6 py-4 rounded-xl"
        onClick={async () => {
          const { data } = await callAPI.create();
          navigate(`/call/${data.callId}`);
        }}
      >
        <Video className="inline-block mr-2" /> New Call
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto p-4">

      {!isInCall ? (
        <>
          <div className="text-center py-20">
            <LoadingSpinner size="large" />
            <p className="mt-6 text-xl text-gray-500">Waiting for someone to join...</p>

            <div className="mt-6 bg-gray-100 p-4 rounded-xl flex items-center justify-center gap-2">
              <code>{window.location.href}</code>
              <button onClick={copyLink}>
                {copied ? 'Copied!' : <Copy />}
              </button>
            </div>

            <button
              onClick={startCall}
              className="mt-8 bg-green-600 text-white px-6 py-3 rounded-xl"
            >
              <Phone className="inline-block mr-2" /> Join Now
            </button>
          </div>
        </>
      ) : (
        <>
          {/* VIDEO DISPLAY */}
          <div className="relative bg-black rounded-3xl overflow-hidden aspect-video max-w-4xl mx-auto shadow-2xl">
            <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />

            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute bottom-6 right-6 w-48 h-36 border-4 border-white rounded-xl shadow-xl"
            />

            {isVideoOff && (
              <div className="absolute bottom-6 right-6 w-48 h-36 bg-black/80 flex items-center justify-center rounded-xl">
                <User className="h-12 text-white" />
              </div>
            )}

            <div className="absolute top-6 left-6 bg-black/50 px-4 py-2 rounded-full text-white flex items-center gap-2">
              <Clock /> {formatDuration(callDuration)}
            </div>

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 bg-black/50 p-4 rounded-full">
              <button
                onClick={toggleMute}
                className={`p-4 rounded-full ${
                  isMuted ? 'bg-red-600' : 'bg-white/20'
                } text-white`}
              >
                {isMuted ? <MicOff /> : <Mic />}
              </button>

              <button
                onClick={endCall}
                className="p-4 bg-red-600 text-white rounded-full"
              >
                <PhoneOff />
              </button>

              <button
                onClick={toggleVideo}
                className={`p-4 rounded-full ${
                  isVideoOff ? 'bg-red-600' : 'bg-white/20'
                } text-white`}
              >
                {isVideoOff ? <VideoOff /> : <Video />}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default VideoCall;
