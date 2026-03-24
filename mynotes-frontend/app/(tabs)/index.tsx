import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import React, { useRef, useState, useEffect, use } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio, InterruptionModeAndroid } from 'expo-av';
import { fetchWithAuth, getAccessToken } from '../../utils/auth';
import * as Sharing from 'expo-sharing';
import BottomIsland from '../../components/BottomIsland';

// my home screen 
const HomeScreen = () => {
  const router = useRouter();
  const [isRecording, setIsRecording] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Tap to Record');
  const recordingRef = useRef<Audio.Recording | null>(null);
  
  useEffect(() => {
    const configureAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,

          shouldDuckAndroid: true,
          interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
          playThroughEarpieceAndroid: false,
          staysActiveInBackground: true
        });
      } catch (error) {
        console.log('Error configuring audio:', error);
      }
    };
    configureAudio();

    return () => {
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync();
      }
    };
  }, []);

  // Ensure mic permission before recording..
  const ensureMicPermission = async (): Promise<boolean> => {
    const current = await Audio.getPermissionsAsync();
    if (current.status === 'granted') {
      return true;
    }

    const requested = await Audio.requestPermissionsAsync();
    if (requested.status === 'granted') {
      return true;
    }

    setStatusMessage('Microphone permission is required to record.');
    if (requested.canAskAgain) {
      Alert.alert(
        'Microphone Permission Needed',
        'Please allow access to continue recording.',
        [{ text: 'OK' }],
      );
    } else {
      // User permanently denied permission, guide to settings.
      Alert.alert(
        'Microphone Permission Needed',
        'Enable microphone access in Settings to record notes.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ],
      );
    }

    return false;
  };

  // handle record button press
  const handleRecordPress = async () => {
    if (isRecording) {
      setIsRecording(false);
      setStatusMessage('Transcribing...');
      
      try {
        if (recordingRef.current) {
          const uri = recordingRef.current.getURI();
          await recordingRef.current.stopAndUnloadAsync();
          recordingRef.current = null;

          console.log("Recording URI:", uri) // Check this!!!.

          if (uri) {
            await uploadAudio(uri);
          } else {
            setStatusMessage('Error: No audio file generated.');
            return;
          }
        }
      } catch (error) {
        console.log('Error stopping recording:', error);
        setStatusMessage('Error stopping recording.');
      }
      return;
    }

    try {
      const permissionGranted = await ensureMicPermission();
      if (!permissionGranted) return;

      // Safety: Ensure any previous recording is unloaded to free the mic
      if (recordingRef.current) {
        try {
          await recordingRef.current.stopAndUnloadAsync();
        } catch (err) {
          console.log('Cleanup of stuck recording failed:', err);
        }
        recordingRef.current = null;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
        interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
        playThroughEarpieceAndroid: false,
      });

      const {recording} = await Audio.Recording.createAsync( {...Audio.RecordingOptionsPresets.HIGH_QUALITY, isMeteringEnabled: true}
      );

      recordingRef.current = recording;

      //Log metering to debug when silence in recording process
      // If logs -160, mic is muted. if fluctuations, audio working.
      recording.setOnRecordingStatusUpdate((status) => {
        if (!status.canRecord) {
          console.log("Cannot record");
        }

        if (status.isRecording && status.metering) {
          console.log('Mic Level:', status.metering);
        }
      });

      setIsRecording(true);
      setStatusMessage('Listening... Tap to stop.');

    } catch (err) {
      console.log('Failed to start recording', err);
      setIsRecording(false);
      setStatusMessage('Recording Failed.');
    }
  };

  // for error handling
  const shareAudio = async (uri: string) => {
    try {
      await Sharing.shareAsync(uri, {
        mimeType: 'audio/m4a',
        dialogTitle: 'Share your voice note',
        UTI: 'public.m4a',
      });
    } catch (error) {
      console.log('Error sharing the audio file:', error);
      Alert.alert('Error', 'Could not share the audio file');
    }
  };

  // upload audio to create note by sending to backend
  const uploadAudio = async (uri: string) => {
    // shareAudio(uri); // for testing
    setStatusMessage('Generating Note...');
    const accessToken = await getAccessToken();
    if (!accessToken) {
      router.push('/(auth)/login')
      return;
    }

    // Create new form data obj and append audio file to it.
    const formData = new FormData();
    formData.append('audio', {
      uri,
      name: 'recording.m4a',
      type: 'audio/m4a',
    } as any);

    // send to backend with auth header.
    try {
      const response = await fetchWithAuth('/api/notes/create-from-audio/', {
        method: 'POST',
        body: formData,
      });

      if (!response) {
        console.error('FetchWithAuth returned null. User may have been logged out.');
        return;
      }

      // alert success if successful
      if (response.ok) {
        Alert.alert('Success!', 'Your new note has been created.', [
          { text: 'OK', onPress: () => router.push('/notes') },
        ]);
      } else {
        // else show error 
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create note.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not connect to server.');
    } finally {
      setIsRecording(false);
      setStatusMessage('Tap to Record');
    }
  };

  // UI of index page
  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <View className="flex-1 justify-center items-center bg-gray-100 p-5">
        <Text className="text-3xl font-bold text-gray-800">Voice Note</Text>
        <Text className="text-lg text-gray-500 mt-2 mb-16">
          Record a thought and we'll file it away
        </Text>
        <Pressable
          className={`w-52 h-52 rounded-full justify-center items-center shadow-lg ${
            isRecording ? 'bg-red-500' : 'bg-blue-500'
          }`}
          onPress={handleRecordPress}
        >
          {isRecording ? (
            <ActivityIndicator size="large" color="#fff" />
          ) : (
            <Ionicons name="mic" size={150} color="white" />
          )}
        </Pressable>
        <Text className="text-xl text-gray-600 mt-12 font-semibold">{statusMessage}</Text>
      </View>
    </SafeAreaView>
  );
};

export default HomeScreen;
