import React, { createContext, useState, useEffect, useContext } from 'react';
import { getAccessToken, saveTokens, clearTokens, saveUser, getUser } from '../utils/auth';

// Define a type for the user object for better type safety
interface User {
  id: number;
  username: string;
  email: string;
}

// Update the context type to include the user object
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
    // This effect now also loads the user data from storage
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
    // The login function now accepts the full user object
    await saveTokens(accessToken, refreshToken);
    await saveUser(userData);
    setUser(userData);
    setIsLoggedIn(true);
  };

  const logout = async () => {
    await clearTokens(); // This now clears tokens and user data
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