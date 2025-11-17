import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useNavigate } from 'react-router-dom';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);

  const eatTime = () =>
    new Date().toLocaleString('en-KE', {
      timeZone: 'Africa/Nairobi',
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  useEffect(() => {
    const WS_URL = import.meta.env.VITE_WS_URL?.trim();
    const WS_ENABLED = import.meta.env.VITE_ENABLE_WS === 'true';

    if (!WS_URL || !WS_ENABLED) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
        setSocket(null);
      }
      return;
    }

    if (isAuthenticated && user) {
      const token = localStorage.getItem('kellyflo-token');
      if (!token) return;

      if (socketRef.current?.connected) return;

      const newSocket = io(WS_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
      });

      newSocket.on('connect', () => {
        console.log(`Connected @ ${eatTime()} EAT`);
        setSocket(newSocket);
      });

      newSocket.on('disconnect', (reason) => {
        console.warn(`Disconnected: ${reason} @ ${eatTime()} EAT`);
      });

      newSocket.on('connect_error', (err) => {
        console.error(`Error: ${err.message} @ ${eatTime()} EAT`);
        if (err.message.includes('401') || err.message.includes('Unauthorized')) {
          localStorage.removeItem('kellyflo-token');
          newSocket.close();
          navigate('/login', { replace: true });
        }
      });

      socketRef.current = newSocket;
    } else {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
        setSocket(null);
      }
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
        setSocket(null);
      }
    };
  }, [isAuthenticated, user, navigate]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketProvider;