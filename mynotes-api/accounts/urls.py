from django.urls import path
from .views import RegisterView, UserProfileView, CustomTokenObtainPairView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('profile/', UserProfileView.as_view(), name='profile'),
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
]
