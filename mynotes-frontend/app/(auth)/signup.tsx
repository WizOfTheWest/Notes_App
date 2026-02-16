// app/(auth)/signup.tsx
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, SafeAreaView, Text, TextInput, View, Modal, Button } from 'react-native';

// My sign upp screen 
const SignUpScreen = () => {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState('');

  // handle the user pressing the signup button yayaya
  const handleSignUp = async () => {
    console.log("Signup button pressed")
    try {
      const response = await fetch('http://10.0.2.2:8000/api/register/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username, 
          email,
          password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setModalMessage('Success: Account created successfully! Please log in.');
        setModalVisible(true);
        router.replace('/(auth)/login');
      } else {
        setModalMessage(`Registration Failed: ${JSON.stringify(data)}`);
        setModalVisible(true);
        console.error('Registration error:', data);
      }
    } catch (error) {
      setModalMessage(`Network error during registration: ${error.message}`);
      setModalVisible(true);
      console.error('Network error during registration:', error);
    }
  };

  //Return for theb front end #67
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f3f4f6' }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 32, fontWeight: 'bold', marginBottom: 20, color: '#1f2937' }}>Sign Up</Text>
        <TextInput
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={{ width: '100%', padding: 15, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 15 }}
        />
        <TextInput
          placeholder="Email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          style={{ width: '100%', padding: 15, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 15 }}
        />
        <TextInput
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={{ width: '100%', padding: 15, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 20 }}
        />
        <Pressable
          onPress={handleSignUp}
          style={{ backgroundColor: '#2563eb', width: '100%', paddingVertical: 15, borderRadius: 8, alignItems: 'center' }}
        >
          <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: 'bold' }}>Create Account</Text>
        </Pressable>
        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          style={{ marginTop: 20 }}
        >
          <Text style={{ color: '#4a90e2', textDecorationLine: 'underline' }}>Already have an account? Log In</Text>
        </Pressable>
      </View>
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(!modalVisible)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: 'white', padding: 20, borderRadius: 10, alignItems: 'center', width: '80%' }}>
            <Text style={{ fontSize: 18, marginBottom: 15, textAlign: 'center' }}>{modalMessage}</Text>
            <Button title="OK" onPress={() => setModalVisible(false)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default SignUpScreen;
