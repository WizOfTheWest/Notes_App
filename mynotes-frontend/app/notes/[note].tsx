import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import BottomIsland from '../../components/BottomIsland';
import { fetchWithAuth } from '../../utils/auth';

interface NoteType {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  is_reviewed: boolean;
}

const NoteDetails = () => {
  const { note: noteId } = useLocalSearchParams<{ note: string }>();

  const [note, setNote] = useState<NoteType | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedContent, setEditedContent] = useState('');

  const navigateBackToNotes = () => {
    router.replace('/(tabs)/notes');
  };

  const handleDelete = async () => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to permanently delete this note?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetchWithAuth(`/api/notes/${noteId}/`, {
                method: 'DELETE',
              });

              if (!response) {
                return;
              }

              if (response.ok) {
                Alert.alert('Deleted!', 'Your note has been deleted.');
                navigateBackToNotes();
              } else {
                throw new Error('Failed to delete note.');
              }
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    const fetchNoteDetails = async () => {
      if (!noteId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const response = await fetchWithAuth(`/api/notes/${noteId}/`);

        if (!response) {
          setLoading(false);
          return;
        }

        const data = await response.json();

        if (response.ok) {
          setNote(data);
          setEditedTitle(data.title);
          setEditedContent(data.content);
          console.log(`Note ${noteId} automatically marked as reviewed.`);
        } else {
          Alert.alert('Failed to Fetch Note', JSON.stringify(data));
        }
      } catch (err) {
        Alert.alert('Error', 'Network error or server unavailable.');
      } finally {
        setLoading(false);
      }
    };

    fetchNoteDetails();
  }, [noteId]);

  const handleUpdate = async () => {
    try {
      const response = await fetchWithAuth(`/api/notes/${noteId}/`, {
        method: 'PATCH',
        headers: {
          'Content-type': 'application/json',
        },
        body: JSON.stringify({ title: editedTitle, content: editedContent }),
      });

      if (!response) {
        return;
      }

      const updatedNote = await response.json();
      if (response.ok) {
        setNote(updatedNote);
        setIsEditing(false);
        Alert.alert('Success', 'Note updated.');
      } else {
        throw new Error('Failed to update note.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const actions = isEditing
    ? [
        {
          key: 'back',
          label: 'Back',
          icon: 'arrow-back-circle-outline' as const,
          iconColor: '#CBD5F5',
          onPress: navigateBackToNotes,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'trash-outline' as const,
          iconColor: '#F87171',
          onPress: handleDelete,
        },
        {
          key: 'save',
          label: 'Save',
          icon: 'save-outline' as const,
          iconColor: '#34D399',
          onPress: handleUpdate,
        },
      ]
    : [
        {
          key: 'back',
          label: 'Back',
          icon: 'arrow-back-circle-outline' as const,
          iconColor: '#CBD5F5',
          onPress: navigateBackToNotes,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'trash-outline' as const,
          iconColor: '#F87171',
          onPress: handleDelete,
        },
        {
          key: 'edit',
          label: 'Edit',
          icon: 'create-outline' as const,
          iconColor: '#FCD34D',
          onPress: () => setIsEditing(true),
        },
      ];

  if (loading || !noteId) {
    return (
      <SafeAreaView className='flex-1 bg-gray-100 justify-center items-center'>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  if (!note) {
    return (
      <SafeAreaView className='flex-1 bg-gray-100 justify-center items-center'>
        <Text className='text-red-500'>Note not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className='flex-1 bg-gray-100' style={{ paddingBottom: 120, paddingTop: 20 }}>
      <View className='flex-1 px-6 pt-10'>
        {isEditing ? (
          <TextInput
            value={editedTitle}
            onChangeText={setEditedTitle}
            className='text-3xl font-extrabold text-gray-900 text-center'
          />
        ) : (
          <Text className='text-3xl font-extrabold text-gray-900 text-center'>
            {note.title}
          </Text>
        )}

        <ScrollView
          className='flex-1 mt-6'
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 140 }}
        >
          {isEditing ? (
            <TextInput
              value={editedContent}
              onChangeText={setEditedContent}
              multiline
              className='bg-white p-5 text-base text-gray-700 leading-relaxed rounded-3xl'
              style={{ minHeight: 220 }}
            />
          ) : (
            <View className='bg-white p-5 rounded-3xl shadow-sm'>
              <Text className='text-base text-gray-700 leading-relaxed'>{note.content}</Text>
            </View>
          )}
        </ScrollView>
      </View>

      <BottomIsland mode="actions" actions={actions} />
    </SafeAreaView>
  );
};

export default NoteDetails;