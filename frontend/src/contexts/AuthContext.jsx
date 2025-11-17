'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api'; // <-- now exists

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [navigate, setNavigate] = useState(null);

  // -----------------------------------------------------------------
  // 1. Check auth on mount (only in browser)
  // -----------------------------------------------------------------
  useEffect(() => {
    // This component will be rendered inside the Router, so we can get the navigate function
    const NavigateHandler = () => {
      const navigate = useNavigate();
      useEffect(() => {
        setNavigate(() => navigate);
      }, [navigate]);
      return null;
    };

    if (typeof window === 'undefined') return; // SSR guard
    checkAuth();
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const token = localStorage.getItem('kellyflo-token');
      if (token) {
        const response = await api.get('/auth/user');
        setUser(response.data);
        setIsAuthenticated(true);
        setError(null);
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      if (err.response?.status === 401) {
        localStorage.removeItem('kellyflo-token');
        delete api.defaults.headers.common['Authorization'];
      }
      setError('Authentication failed. Please login again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // -----------------------------------------------------------------
  // 2. Login
  // -----------------------------------------------------------------
  const login = async (credentials) => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.post('/auth/login', credentials);
      const { user, token } = response.data;

      localStorage.setItem('kellyflo-token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      setUser(user);
      setIsAuthenticated(true);
      if (navigate) navigate('/'); // Redirect to home
      return response;
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please try again.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------------
  // 3. Register
  // -----------------------------------------------------------------
  const register = async (userData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.post('/auth/register', userData);
      const { user, token } = response.data;

      localStorage.setItem('kellyflo-token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      setUser(user);
      setIsAuthenticated(true);
      if (navigate) navigate('/');
      return response;
    } catch (err) {
      if (err.response?.data?.errors) {
        const formatted = Object.values(err.response.data.errors).flat().join(', ');
        setError(formatted);
      } else {
        const msg = err.response?.data?.message || 'Registration failed.';
        setError(msg);
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------------
  // 4. Logout
  // -----------------------------------------------------------------
  const logout = async () => {
    try {
      const token = localStorage.getItem('kellyflo-token');
      if (token) await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('kellyflo-token');
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
      setIsAuthenticated(false);
      setError(null);
      if (navigate) navigate('/login');
    }
  };

  // -----------------------------------------------------------------
  // 5. Helpers
  // -----------------------------------------------------------------
  const updateUser = (updatedUser) => setUser(updatedUser);
  const clearError = () => setError(null);

  const value = {
    user,
    isAuthenticated,
    loading,
    error,
    login,
    register,
    logout,
    updateUser,
    clearError,
    checkAuth,
  };

  // This component will be rendered inside the Router, so we can get the navigate function
  const NavigateHandler = () => {
    const navigateHook = useNavigate();
    useEffect(() => {
      setNavigate(() => navigateHook);
    }, [navigateHook]);
    return null;
  };

  return <AuthContext.Provider value={value}>{children}<NavigateHandler /></AuthContext.Provider>;
};

// Optional: default export for easier import
export default AuthProvider;