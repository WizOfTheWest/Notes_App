import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_ID_KEY = 'user_id';
const USER_KEY = 'user_data'; // Key for storing the user object
const baseURL = 'http://10.0.2.2:8000';

// --- TOKEN FUNCTIONS (EXISTING) ---
export const saveTokens = async (accessToken: string, refreshToken: string) => {
  try {
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch (error) {
    console.error('Failed to save tokens:', error);
  }
};

export const getAccessToken = async () => {
  try {
    return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get access token:', error);
    return null;
  }
};

export const getRefreshToken = async () => {
  try {
    return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get refresh token:', error);
    return null;
  }
};

// --- USER DATA FUNCTIONS ---
export const saveUser = async (user: object) => {
  try {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Failed to save user data:', error);
  }
};

export const getUser = async () => {
  try {
    const userJson = await AsyncStorage.getItem(USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
  } catch (error) {
    console.error('Failed to get user data:', error);
    return null;
  }
};

// --- CLEAR ALL AUTH DATA (UPDATED) ---
export const clearTokens = async () => {
  try {
    await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
    await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_ID_KEY);
    await AsyncStorage.removeItem(USER_KEY); // Also clear user data on logout
  } catch (error) {
    console.error('Failed to clear auth data:', error);
  }
};

export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  let accessToken = await getAccessToken();
  let refreshToken = await getRefreshToken();

  if (!accessToken || !refreshToken) {
    router.push('/(auth)/login');
    return null;
  }

  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${accessToken}`,
  };

  let response = await fetch(`${baseURL}${url}`, { ...options, headers });

  if (response.status == 401) {
    console.log('Access token expired. Attempting to refresh...');

    const refreshResponse = await fetch(`${baseURL}/api/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken })
    });

    if (refreshResponse.ok) {
      const newTokens = await refreshResponse.json();
      await saveTokens(newTokens.access, newTokens.refresh);

      console.log('Successfully refreshed token. Retrying original request.');

      const newHeaders = {
        ...headers,
        'Authorization':  `Bearer ${newTokens.access}`
      };
      response = await fetch(`${baseURL}${url}`, { ...options, headers: newHeaders });
    } else {
      console.log('failed to refresh token. Logging out.')
      await clearTokens();
      router.push('/(auth)/login');
      return null;
    }
  }

  return response;
}

