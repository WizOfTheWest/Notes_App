from rest_framework import serializers
from .models import Note

class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        
        #Fields to be sent to front end are..
        fields = ['id', 'title', 'content', 'created_at', 'updated_at', "is_reviewed"]