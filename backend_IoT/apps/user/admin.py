from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.forms import UserChangeForm, UserCreationForm
from django.db.models import QuerySet
from django.http import HttpRequest

from apps.user.models import User, UserProfile


class CustomUserCreationForm(UserCreationForm):
    class Meta:
        model = User
        fields = ("email", "first_name", "last_name")


class CustomUserChangeForm(UserChangeForm):
    class Meta:
        model = User
        fields = "__all__"


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name = "Medical Profile"
    verbose_name_plural = "Medical Profile"
    readonly_fields = ("updated_at",)
    fields = (
        "birth_date",
        "gender",
        "weight_kg",
        "height_cm",
        "has_hypertension",
        "updated_at",
    )


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    form = CustomUserChangeForm
    add_form = CustomUserCreationForm
    inlines = [UserProfileInline]

    list_display = (
        "email",
        "full_name",
        "gender_display",
        "has_hypertension",
        "is_active",
        "is_staff",
    )
    list_filter = (
        "is_active",
        "is_staff",
        "profile__has_hypertension",
    )
    search_fields = ("email", "first_name", "last_name")
    ordering = ("email",)
    readonly_fields = ("last_login", "created_at")

    fieldsets = (
        (
            "Personal info",
            {
                "fields": ("email", "first_name", "last_name", "password"),
            },
        ),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                ),
            },
        ),
        (
            "Important dates",
            {
                "fields": ("last_login", "created_at"),
            },
        ),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "first_name",
                    "last_name",
                    "password1",
                    "password2",
                ),
            },
        ),
    )

    actions = ["activate_users", "deactivate_users"]

    def get_queryset(self, request: HttpRequest) -> QuerySet[User]:
        return super().get_queryset(request).select_related("profile")

    def get_inline_instances(
        self, request: HttpRequest, obj: User | None = None
    ) -> list[admin.StackedInline]:
        if obj is None:
            return []
        return super().get_inline_instances(request, obj)

    @admin.display(description="Full Name")
    def full_name(self, obj: User) -> str:
        return f"{obj.first_name} {obj.last_name}".strip() or "—"

    @admin.display(description="Gender", ordering="profile__gender")
    def gender_display(self, obj: User) -> str:
        if hasattr(obj, "profile") and obj.profile.gender:
            return obj.profile.get_gender_display()
        return "—"

    @admin.display(
        description="Hypertension",
        boolean=True,
        ordering="profile__has_hypertension",
    )
    def has_hypertension(self, obj: User) -> bool:
        if hasattr(obj, "profile"):
            return obj.profile.has_hypertension
        return False

    @admin.action(description="Activate selected users")
    def activate_users(
        self, request: HttpRequest, queryset: QuerySet[User]
    ) -> None:
        updated = queryset.update(is_active=True)
        self.message_user(request, f"{updated} users activated.")

    @admin.action(description="Deactivate selected users")
    def deactivate_users(
        self, request: HttpRequest, queryset: QuerySet[User]
    ) -> None:
        updated = queryset.update(is_active=False)
        self.message_user(request, f"{updated} users deactivated.")