from datetime import date
from decimal import Decimal
from typing import Any

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.user.models import User, UserProfile


class RegisterSerializer(serializers.ModelSerializer[User]):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        validators=[validate_password],
    )

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "password")
        read_only_fields = ("id",)

    def create(self, validated_data: dict[str, Any]) -> User:
        return User.objects.create_user(**validated_data)


class UserProfileSerializer(serializers.ModelSerializer[UserProfile]):
    class Meta:
        model = UserProfile
        fields = (
            "birth_date",
            "gender",
            "weight_kg",
            "height_cm",
            "has_hypertension",
            "updated_at",
        )
        read_only_fields = ("updated_at",)

    def validate_birth_date(self, value: date | None) -> date | None:
        if value and value > date.today():
            raise serializers.ValidationError("Birth date cannot be in the future.")
        return value

    def validate_weight_kg(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("20") <= value <= Decimal("400")):
            raise serializers.ValidationError("Weight must be between 20 and 400 kg.")
        return value

    def validate_height_cm(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("50") <= value <= Decimal("270")):
            raise serializers.ValidationError("Height must be between 50 and 270 cm.")
        return value


class UserSerializer(serializers.ModelSerializer[User]):
    profile = UserProfileSerializer(required=False)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "profile",
            "created_at",
        )
        read_only_fields = ("id", "email", "created_at")

    def update(self, instance: User, validated_data: dict[str, Any]) -> User:
        profile_data = validated_data.pop("profile", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if profile_data is not None:
            profile, _ = UserProfile.objects.get_or_create(user=instance)
            for attr, value in profile_data.items():
                setattr(profile, attr, value)
            profile.save()

        return instance