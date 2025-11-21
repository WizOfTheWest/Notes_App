from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import NoteViewSet, create_note_from_audio

router = DefaultRouter()
router.register(r'notes', NoteViewSet, basename='note')

urlpatterns = [
    path('notes/create-from-audio/', create_note_from_audio, name='create-note-from-audio'),

    path('', include(router.urls)),
    
]