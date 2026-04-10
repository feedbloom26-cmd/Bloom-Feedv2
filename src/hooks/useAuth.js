import { useState, useEffect } from 'react';
import { apiClient } from '@/api/apiClient';

/**
 * Custom hook to abstract Authentication logic with Vercel APIs.
 * Replaces base44.auth.* calls.
 */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      setLoading(true);
      // In a real Vercel Serverless environment, this would hit `/api/auth/me`
      // For now, we mock it or use the standard API client.
      // const userData = await apiClient.get('/auth/me');
      
      // MOCK FOR DEVELOPMENT:
      const userData = null; // Un-auth state initially
      
      if (userData) {
        setUser(userData);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      // const res = await apiClient.post('/auth/login', credentials);
      // localStorage.setItem('token', res.token);
      // await checkAuth();
      return true;
    } catch (error) {
      console.error("Login failed", error);
      throw error;
    }
  };

  const logout = async () => {
    // await apiClient.post('/auth/logout');
    localStorage.removeItem('token');
    setUser(null);
    setIsAuthenticated(false);
  };

  return { user, isAuthenticated, loading, login, logout, checkAuth };
}
