// app/(tabs)/notes.tsx
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react'; 
import { ActivityIndicator, Alert, FlatList, Pressable, SafeAreaView, Text, View, TextInput  } from 'react-native'; // Import ActivityIndicator, Alert
import { fetchWithAuth, getAccessToken } from '../../utils/auth'; 
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

interface NoteType {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  is_reviewed: boolean;
}

const Note = ({ id, title, content, is_reviewed }: { id: number, title: string, content: string, is_reviewed: boolean }) => {
  const router = useRouter();

  const handlePress = () => {
    router.push(`/notes/${id}`);
  };

  return (
    <Pressable
      className="rounded-3xl p-5 mb-3 bg-white shadow-sm"
      // If not revewed, show red border to flag. 
      style={is_reviewed? undefined: {
            borderWidth: 2,
            borderColor: 'rgba(248,113,113,0.4)',
            shadowColor: '#f87171',
            shadowOpacity: 0.25,
            shadowRadius: 8,
          }
      }
      onPress={handlePress}
    >
      <Text className='text-lg font-bold text-gray-800 mb-1'>{title}</Text>
      <Text className='text-base text-gray-600'>{content}</Text>
    </Pressable>
  );
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const NotesScreen = () => {
  const [notes, setNotes] = useState<NoteType[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter()

  const fetchNotes = async () => {
    setLoading(true);
    setError(null);
    try {
      // const accessToken = await getAccessToken();
      // if (!accessToken) {
      //   router.push(
      //     `/(auth)/login`,
      //   )
      //   setLoading(false);
      //   return;
      // }

      const response = await fetchWithAuth('/api/notes/');

      if (!response) {
        setLoading(false);
        return;
      }

      const data = await response.json();

      if (response.ok) {
        if (Array.isArray(data)) {
          setNotes(data);
        } else {
          throw new Error("API returned an unexpected data format")
        }
      } else {
        Alert.alert('Failed to Fetch Notes', JSON.stringify(data));
        setError(JSON.stringify(data));
        console.error('Fetch notes error:', data);
      }
    } catch (err) {
      Alert.alert('Error', 'Network error or server unavailable.');
      setError('Network error or server unavailable.');
      console.error('Network error during notes fetch:', err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
        fetchNotes();

        return () => {};
    }, [])
  );

  const trimmedQuery=searchTerm.trim();

  const displayedNotes = useMemo(() => {

    // If search empty, return notes
    if (!trimmedQuery) {
      return notes;
    }

    
    const escaped = escapeRegex(trimmedQuery)
    // create regex to match whole words then fallback on partial matches, both case-insensitive.
    const wordMatcher = new RegExp(`\\b${escaped}\\b`, 'i');
    const fallbackMatcher = new RegExp(escaped, 'i');

    // filter for exact whole word matches in title or content
    const exactMatches = notes.filter(
      (note) => wordMatcher.test(note.title) || wordMatcher.test(note.content)
    );

    // fallback to partials.
    const source = exactMatches.length > 0 ? exactMatches : notes.filter(
      (note) => fallbackMatcher.test(note.title) || fallbackMatcher.test(note.content)
    );

    // sort updated_at desc
    return [...source].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    }, [notes, trimmedQuery]
  );

  // Show loading state
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-100 justify-center items-center">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="mt-2 text-gray-600">Loading notes...</Text>
      </SafeAreaView>
    );
  }

  // Show errorr state
  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-gray-100 justify-center items-center">
        <Text className="text-red-500 text-lg">Error: {error}</Text>
        <Pressable onPress={fetchNotes} className="mt-4 bg-blue-500 p-3 rounded">
            <Text className="text-white">Retry</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <View className='justify-center items-center p-5 pt-8'>
        <Text className='text-4xl font-extrabold text-gray-900 pt-10'>All Notes</Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 12,
          marginHorizontal: 20,
          marginBottom: 16,
          borderRadius: 999,
          backgroundColor: 'rgba(255,255,255,0.85)',
          shadowColor: '#000',
          shadowOpacity: 0.5,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
          elevation: 4,
        }}
      >
        <Ionicons name="search" size={20} color="#9ca3af" style={{ marginRight: 8 }} />
        <TextInput
          style={{ flex: 1, color: '#1f2937', fontSize: 16 }}
          placeholder="search"
          placeholderTextColor="#9ca3af"
          value={searchTerm}
          onChangeText={setSearchTerm}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>
    
      <FlatList
        data={displayedNotes}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Note id={item.id} title={item.title} content={item.content} is_reviewed={item.is_reviewed} />
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
        ListEmptyComponent={() => (
          <View className="flex-1 justify-center items-center mt-20">
            <Text className="text-lg text-gray-500">
              {trimmedQuery ? 'No matching notes found.' : 'No notes yet. Start recording!'}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default NotesScreen;