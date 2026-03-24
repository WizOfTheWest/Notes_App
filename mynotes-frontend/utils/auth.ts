import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_ID_KEY = 'user_id';
const USER_KEY = 'user_data'; 
const baseURL = 'http://10.0.2.2:8000';

// save tokens to local storage
export const saveTokens = async (accessToken: string, refreshToken: string) => {
  try {
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch (e) {
    console.error('Failed to save tokens:', e);
  }
};

//get access token
export const getAccessToken = async () => {
  try {
    return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  } catch (e) {
    console.error('Failed to get access token:', e);
    return null;
  }
};

// get refresh token
export const getRefreshToken = async () => {
  try {
    return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  } catch (e) {
    console.error('Failed to get refresh token:', e);
    return null;
  }
};

// save user data to local storage
export const saveUser = async (user: object) => {
  try {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (e) {
    console.error('Failed to save user data:', e);
  }
};

// get data of user from storage
export const getUser = async () => {
  try {
    const userJson = await AsyncStorage.getItem(USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
  } catch (e) {
    console.error('Failed to get user data:', e);
    return null;
  }
};

// clear tokens from local strorage.
export const clearTokens = async () => {
  try {
    await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
    await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_ID_KEY);
    await AsyncStorage.removeItem(USER_KEY);
  } catch (e) {
    console.error('Failed to clear auth data:', e);
  }
};

export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  let accessToken = await getAccessToken();
  let refreshToken = await getRefreshToken();

  // redirect if no token
  if (!accessToken || !refreshToken) {
    router.push('/(auth)/login');
    return null;
  }

  // add tokenss as header to ensure user is authenticated
  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${accessToken}`,
  };

  //API request made w access token.
  let response = await fetch(`${baseURL}${url}`, { ...options, headers });


  // access token expired then try refresh
  if (response.status == 401) {
    console.log('Access token expired. Attempting to refresh...');

    const refreshResponse = await fetch(`${baseURL}/api/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken })
    });

    // if refresh successful, then retry request w new token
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
      // if refresh fails, redirect user. 
      console.log('failed to refresh token. Logging out.')
      await clearTokens();
      router.push('/(auth)/login');
      return null;
    }
  }
  // return response
  return response;
}

