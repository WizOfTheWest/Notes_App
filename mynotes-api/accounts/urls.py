# mynotes-api/accounts/urls.py

from django.urls import path
# Import the new custom view
from .views import RegisterView, UserProfileView, CustomTokenObtainPairView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('profile/', UserProfileView.as_view(), name='profile'),
    # **NEW URL:** This is the URL for the custom login endpoint
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
]
