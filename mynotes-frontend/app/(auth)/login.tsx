import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, SafeAreaView, Text, TextInput, View, Modal, Button } from 'react-native';
import { useAuth } from '../AuthContext';

// My login screen
const LoginScreen = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState('');

  // handle the user pressing the login buttonn
  const handleLogin = async () => {
    console.log("login button pressed")
    try {
      const response = await fetch('http://10.0.2.2:8000/api/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      console.log(response)

      console.log("It got the response for login");

      const data = await response.json();
      console.log('Login API response:', data);

      if (response.ok) {
        const user = data.user;
        
        // check for user data and tokens in response before login
        if (user && data.access && data.refresh) {
          await login(data.access, data.refresh, user);
          setModalMessage(`Login Successful, Welcome, ${user.username}!`);
          setModalVisible(true);
        } else {
          // missing data gives error message
          setModalMessage('Login Failed: User data or tokens not found in response.');
          setModalVisible(true);
        }
      } else {
        // login fails 
        setModalMessage(`Authentication details incorrect. Please retry!`);
        setModalVisible(true);
      }
    } catch (e) {
      // issues raised
      console.log("an error occured!")
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setModalMessage(`Network error during login: ${errorMessage}`);
      setModalVisible(true);
    }
  };

  const handleModalClose = () => {
    setModalVisible(false);
    router.replace('/');
  };

  // return the front end
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f3f4f6' }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 32, fontWeight: 'bold', marginBottom: 20, color: '#1f2937' }}>Login</Text>
        <TextInput
        // input field for username.
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={{ width: '100%', padding: 15, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 15 }}
        />
        <TextInput
        // input field for passsword.
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={{ width: '100%', padding: 15, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 20 }}
        />
        <Pressable
          // login button 
          onPress={handleLogin}
          style={{ backgroundColor: '#2563eb', width: '100%', paddingVertical: 15, borderRadius: 8, alignItems: 'center' }}
        >
          <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: 'bold' }}>Login</Text>
        </Pressable>
        <Pressable
          onPress={() => router.replace('/(auth)/signup')}
          style={{ marginTop: 20 }}
        >
          <Text style={{ color: '#4a90e2', textDecorationLine: 'underline' }}>Don't have an account? Sign Up</Text>
        </Pressable>
      </View>
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleModalClose}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: 'white', padding: 20, borderRadius: 10, alignItems: 'center', width: '80%' }}>
            <Text style={{ fontSize: 18, marginBottom: 15, textAlign: 'center' }}>{modalMessage}</Text>
            <Button title="OK" onPress={handleModalClose} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default LoginScreen;