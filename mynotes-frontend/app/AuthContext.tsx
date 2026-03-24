import React, { createContext, useState, useEffect, useContext } from 'react';
import { getAccessToken, saveTokens, clearTokens, saveUser, getUser } from '../utils/auth';

interface User {
  id: number;
  username: string;
  email: string;
}

const AuthContext = createContext<{
  isLoggedIn: boolean;
  isReady: boolean;
  user: User | null;
  login: (accessToken: string, refreshToken: string, userData: User) => Promise<void>;
  logout: () => Promise<void>;
}>({
  isLoggedIn: false,
  isReady: false,
  user: null,
  login: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const token = await getAccessToken();
        if (token) {
          const storedUser = await getUser();
          setUser(storedUser);
          setIsLoggedIn(true);
        }
      } catch (e) {
        console.error("Failed to load auth state", e);
      } finally {
        setIsReady(true);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (accessToken: string, refreshToken: string, userData: User) => {
    await saveTokens(accessToken, refreshToken);
    await saveUser(userData);
    setUser(userData);
    setIsLoggedIn(true);
  };

  const logout = async () => {
    await clearTokens(); 
    setUser(null);
    setIsLoggedIn(false);
  };

  const value = {
    isLoggedIn,
    isReady,
    user,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);