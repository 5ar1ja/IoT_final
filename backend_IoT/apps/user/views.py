from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, permissions
from rest_framework.request import Request
from rest_framework.views import View

from apps.user.models import User, UserProfile
from apps.user.serializers import (
    RegisterSerializer,
    UserProfileSerializer,
    UserSerializer,
)


class IsSelfOrAdmin(permissions.BasePermission):
    """Разрешает доступ только самому пользователю или администратору."""

    def has_object_permission(
        self, request: Request, view: View, obj: User | UserProfile
    ) -> bool:
        if request.user.is_staff:
            return True
        if isinstance(obj, User):
            return obj == request.user
        return obj.user == request.user


@extend_schema_view(
    post=extend_schema(
        tags=["Auth"],
        summary="Register a new user",
        description="Registers a new user and automatically creates an associated UserProfile.",
    )
)
class RegisterView(generics.CreateAPIView):
    """POST /register/ — регистрация нового пользователя."""

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = (permissions.AllowAny,)


@extend_schema_view(
    get=extend_schema(
        tags=["User Profile"],
        summary="Get current user account and profile",
        description="Retrieves authenticated user details and nested medical/biometric profile.",
    ),
    patch=extend_schema(
        tags=["User Profile"],
        summary="Update current user account or profile",
        description="Partially updates user details (e.g. name) and/or biometric profile fields.",
    ),
)
class MeView(generics.RetrieveUpdateAPIView):
    """GET /me/ и PATCH /me/ — просмотр и заполнение профиля текущего юзера."""

    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated,)
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self) -> User:
        return User.objects.select_related("profile").get(pk=self.request.user.pk)


@extend_schema_view(
    get=extend_schema(
        tags=["User Management"],
        summary="Get user by ID",
        description="View user information by ID (accessible by self or admin).",
    ),
    patch=extend_schema(
        tags=["User Management"],
        summary="Update user by ID",
        description="Update user information by ID (accessible by self or admin).",
    ),
)
class UserView(generics.RetrieveUpdateAPIView):
    """GET /users/<pk>/ и PATCH /users/<pk>/ — просмотр и редактирование юзера по id."""

    queryset = User.objects.select_related("profile")
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated, IsSelfOrAdmin)
    http_method_names = ["get", "patch", "head", "options"]


@extend_schema_view(
    get=extend_schema(
        tags=["User Profile"],
        summary="Get user biometric profile",
        description="Retrieves biometric and medical parameters (birth date, weight, height, hypertension).",
    ),
    patch=extend_schema(
        tags=["User Profile"],
        summary="Update user biometric profile",
        description="Partially updates biometric and medical parameters.",
    ),
)
class UserProfileView(generics.RetrieveUpdateAPIView):
    """GET /users/<pk>/profile/ и PATCH /users/<pk>/profile/ — работа напрямую с UserProfile."""

    serializer_class = UserProfileSerializer
    permission_classes = (permissions.IsAuthenticated, IsSelfOrAdmin)
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self) -> UserProfile:
        profile = generics.get_object_or_404(
            UserProfile.objects.select_related("user"),
            user_id=self.kwargs["pk"],
        )
        self.check_object_permissions(self.request, profile)
        return profile

