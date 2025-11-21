# mynotes-api/accounts/views.py

from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import UserSerializer, CustomTokenObtainPairSerializer
from .models import User

class RegisterView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class UserProfileView(generics.RetrieveAPIView):
    """
    API endpoint for retrieving a user's own profile.
    Requires authentication.
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        """
        Returns the User object for the authenticated user.
        """
        return self.request.user

#  Custom view for obtaining JWT tokens
class CustomTokenObtainPairView(TokenObtainPairView):
    """
    This custom view is used to return both the tokens and user details.
    """
    print("CustomTokenObtainPairView function called")
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        # Use the custom serializer to validate the request
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Get the validated user object
        user = serializer.user
        
        # Get the token response
        token_response = super().post(request, *args, **kwargs)
        
        # Add the user ID and username to the response
        response_data = {
            'access': token_response.data['access'],
            'refresh': token_response.data['refresh'],
            'user': {
                'id': user.id,
                'username': user.username
            }
        }
        
        return Response(response_data, status=status.HTTP_200_OK)
