from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from django.urls import path
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework_simplejwt.views import (
    TokenObtainPairView as BaseTokenObtainPairView,
    TokenRefreshView as BaseTokenRefreshView,
)

from apps.user.views import MeView, RegisterView, UserProfileView, UserView


@extend_schema_view(
    post=extend_schema(
        tags=["Auth"],
        summary="Obtain JWT token pair (login)",
        description="Authenticates with email and password, returning access and refresh JWT tokens.",
    )
)
class TokenObtainPairView(BaseTokenObtainPairView):
    pass


@extend_schema_view(
    post=extend_schema(
        tags=["Auth"],
        summary="Refresh JWT access token",
        description="Generates a new access token using a valid refresh token.",
    )
)
class TokenRefreshView(BaseTokenRefreshView):
    pass


urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("users/<int:pk>/", UserView.as_view(), name="user-detail"),
    path("users/<int:pk>/profile/", UserProfileView.as_view(), name="user-profile"),
]
