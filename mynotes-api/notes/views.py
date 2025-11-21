import os
import tempfile
from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status, permissions, viewsets
import openai
import json
from .models import Note
from .serializers import NoteSerializer
from django.utils import timezone

# Initialize OpenAI client once
try:
    openai_client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
except Exception:
    openai_client = None


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def create_note_from_audio(request):
    if not openai_client:
        return Response({'error': 'OpenAI service is unavailable'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    audio_file = request.FILES.get('audio')
    if not audio_file:
        return Response({'error': 'Audio file not provided'}, status=status.HTTP_400_BAD_REQUEST)

    print(f"Received audio file size: {audio_file.size} bytes")

    temp_audio_path = None
    transcript = ""

    try:
        # Save the uploaded file to a temporary location first
        with tempfile.NamedTemporaryFile(suffix=os.path.splitext(audio_file.name)[1], delete=False) as temp_audio:
            for chunk in audio_file.chunks():
                temp_audio.write(chunk)
            temp_audio_path = temp_audio.name

        print(f"✅✅✅ --- audio path: {temp_audio_path}. Now transcribing... --- ✅✅✅")

        # Transcribe audio
        with open(temp_audio_path, "rb") as audio_file_for_openai:
            transcript_response = openai_client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_file_for_openai,
                language="en"
            )

        print("✅✅✅ --- OpenAI API Response for transcript received! --- ✅✅✅")
        transcript = transcript_response.text
        print("Extracted Transcript:", transcript)

    except Exception as e:
        print("❌❌❌ --- Transcription failed! See error below: --- ❌❌❌")
        print(e)
        return Response({'error': f'Transcript failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    finally:
        if temp_audio_path and os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)

    # processing of transcript
    try:
        if not transcript:
            raise ValueError("Transcript is empty")

        print("✅✅✅ --- processing! --- ✅✅✅")

        system_message = {
            "role": "system",
            "content": "You are a helpful assistant. You will respond only with a JSON object."
        }

        user_message = {
            "role": "user",
            "content": f"""
            Based on the following transcript, generate a JSON object with only two keys "title" and "content".
            The "title" should be a concise and relevant title for the note (30 words or less).
            The "content" should be a well-structured summary of key points from the transcript as if you were the speaker but just saying the key points. DO NOT USE THIRD PERSON. NEVER USE THE WORDS "THE SPEAKER"
            Transcript: "{transcript}"
            """
        }
        print("✅✅✅ --- started processing ! --- ✅✅✅")

        completion = openai_client.chat.completions.create(
            model="gpt-4o-mini-2024-07-18",
            response_format={"type": "json_object"},
            messages=[system_message, user_message],
        )
        print("✅✅✅ --- past completion ! --- ✅✅✅")
        response_text = completion.choices[0].message.content
        note_data = json.loads(response_text)

        title = note_data.get('title', 'Untitled Note')
        content = note_data.get('content', transcript)
        print("we have gotten past note_data")
        print(title, content)

    except Exception as e:
        print(f"Exception Error has occurred during processing: {e}")
        title = "Note from Recording"
        content = transcript

    #Functionaility to append existing notes
    note_titles = list(
        Note.objects.filter(owner=request.user)
        .order_by("-updated_at")
        #get all the titles from all notes
        .values("id", "title")
    )

    #decision payload
    decision_payload = {
        "role": "user",
        "content": json.dumps({
            "candidate_note": {"title": title, "content": content},
            "transcript": transcript,
            "existing_note_titles": note_titles,
            "instructions": (
                "Return JSON with action=create|append. Base your decision on the transcript and the provided titles. "
                "If the transcript explicitly tells you to append to an existing note, you must choose append and supply the best-matching note_id. "
                "Otherwise, choose append only when a title clearly aligns; respond with create and note_id=null if no match fits."
            ),
        })
    }

    #System Prompt to decide

    system_message_for_decider = {
        "role": "system",
        "content": (
            "You decide whether a new note should be created or appended. "
            "You receive the original transcript text, the processed candidate note (title + summary), and a list of existing note titles (id + title). "
            "If the transcript explicitly instructs you to append to an existing note, you must return action='append' and include the best-matching note_id from the list. "
            "Absent an explicit instruction, select action='append' only when a title clearly matches the candidate note's topic; "
            "otherwise respond with action='create' and note_id=null. "
            "Always reply with JSON containing 'action' and, when action is 'append', 'note_id'."
        ),
    }

    #Should it append?
    decision = openai_client.chat.completions.create(
        model="gpt-4o-mini-2024-07-18",
        response_format={"type": "json_object"},
        messages=[system_message_for_decider, decision_payload]
    )
    try: 
        decision_data = json.loads(decision.choices[0].message.content)
    except Exception as e:
        print(f"Error raised when making decision_data: {e}")
        return Response({"error": f"Failed to save decision_data: {e}"}, status=status.HTTP_501_NOT_IMPLEMENTED)
    
    action = decision_data.get("action")
    note_id = decision_data.get("note_id")

    print(f"The action is: {action}")

    if action == "append" and not note_id:
        action = "create"

    print(f"The action is: {action}")

    #append/create functionality
    if action == "append":
        print("------ The System Has decided to append to an existing note--------")
        timestamp = timezone.now().strftime("%B %d, %Y")
        try:
            note = Note.objects.filter(
                owner=request.user,
                id=note_id
            ).first()
            if note:
                rewritten_content = content
                try:
                    rewrite_messages = [
                        {
                            "role": "system",
                            "content": (
                                "You extend an existing note. Respond only with JSON containing "
                                "'rewritten_content'. Keep the tone aligned with the existing note."
                                "Ensure that rewritten content aligns with that of the transcript and the original message."
                                "Dont add on anything else that is not said in the message."
                            ),
                        },
                        {
                            "role": "user",
                            "content": json.dumps({
                                "existing_note": note.content,
                                "candidate_title": title,
                                "candidate_summary": content,
                                "guidance": "Write a concise continuation suitable for appending. Ensure consiseness and precision."
                            }),
                        },
                    ]
                    rewrite_completion = openai_client.chat.completions.create(
                        model="gpt-4o-mini-2024-07-18",
                        response_format={"type": "json_object"},
                        messages=rewrite_messages,
                    )
                    rewrite_payload = json.loads(rewrite_completion.choices[0].message.content)
                    rewritten_content = rewrite_payload.get("rewritten_content", content)
                except Exception as rewrite_error:
                    print(f"Rewrite step failed: {rewrite_error}")

                note.content = (
                    f"{note.content}\n\n"
                    f"{timestamp}\n"
                    f"{rewritten_content}"
                )
                note.save(update_fields=["content", "updated_at"])
                serializer = NoteSerializer(note)
                print("------ The System has appended an existing note --------")
                return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"Failed to update note: {e}")
            return Response({"error": f"Failed to save note: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    else:
        try:
            new_note = Note.objects.create(
                owner=request.user,
                title=title,
                content=content
            )
            print(new_note)
            serializer = NoteSerializer(new_note)
            print(f"serializer data: {serializer.data}")
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            print(f"Failed to save note: {e}")
            return Response({'error': f'Failed to save note: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

#inheritance of ModelViewSet allows CRUD functionality
class NoteViewSet(viewsets.ModelViewSet):
    serializer_class = NoteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.request.user.notes.all().order_by('-updated_at')
    
    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if not instance.is_reviewed:
            instance.is_reviewed = True
            instance.save(update_fields=['is_reviewed'])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)
