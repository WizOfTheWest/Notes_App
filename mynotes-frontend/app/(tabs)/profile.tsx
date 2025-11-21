import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, SafeAreaView, Text, View, ActivityIndicator } from 'react-native';
import { useAuth } from '../AuthContext';
import BottomIsland from '../../components/BottomIsland';

const ProfileScreen = () => {
  const router = useRouter();
  const { logout, user } = useAuth(); // Get the user object from the context

  const handleLogout = async () => {
    await logout();
    // The root layout will automatically handle redirecting to the login screen.
  };
  
  return (
    <SafeAreaView className='flex-1 bg-gray-100'>
      <View className='flex-1 justify-center items-center p-5'>
        {/* Conditionally render user info or a loading indicator */}
        {user ? (
          <View className='items-center'>
            <Ionicons name='person-circle-outline' size={150} color="#cbd5e1" />
            <Text className='text-3xl font-bold mt-4 text-gray-800'>{user.username}</Text>
            <Text className='text-lg text-gray-500'>{user.email}</Text>
          </View>
        ) : (
          <View className='items-center'>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="mt-2 text-gray-600">Loading Profile...</Text>
          </View>
        )}

        <Pressable
          className='bg-blue-500 w-full py-4 rounded-xl mt-16'
          onPress={handleLogout}
        >
          <Text className='text-white text-center text-lg font-bold'>Logout</Text>
        </Pressable>
      </View>


    </SafeAreaView>
  );
};

export default ProfileScreen;