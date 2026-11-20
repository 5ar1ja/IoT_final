from typing import Any

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.data_from_micro.models import Measurement, MeasurementRawData


class MeasurementListSerializer(serializers.ModelSerializer[Measurement]):
    """Лёгкий сериализатор для истории замеров и графиков (без тяжёлых массивов)."""

    class Meta:
        model = Measurement
        fields = (
            "id",
            "sys",
            "dia",
            "map_pressure",
            "pulse",
            "pulse_pressure",
            "arrhythmia_flag",
            "arm",
            "condition",
            "symptoms",
            "measured_at",
        )


class MeasurementDetailSerializer(serializers.ModelSerializer[Measurement]):
    """Полный сериализатор для создания замера (с ESP/аппки) и просмотра деталей."""

    ppi_ms = serializers.ListField(
        child=serializers.IntegerField(min_value=100, max_value=5000),
        required=False,
        default=list,
    )
    oscillation_wave = serializers.ListField(
        child=serializers.FloatField(),
        required=False,
        default=list,
    )
    measured_at = serializers.DateTimeField(default=timezone.now)

    class Meta:
        model = Measurement
        fields = (
            "id",
            "sys",
            "dia",
            "map_pressure",
            "pulse",
            "pulse_pressure",
            "arrhythmia_flag",
            "arm",
            "condition",
            "symptoms",
            "notes",
            "measured_at",
            "created_at",
            "ppi_ms",
            "oscillation_wave",
        )
        read_only_fields = ("id", "pulse_pressure", "created_at")

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        sys_val = attrs.get("sys", getattr(self.instance, "sys", None))
        dia_val = attrs.get("dia", getattr(self.instance, "dia", None))

        if sys_val is not None and dia_val is not None and sys_val <= dia_val:
            raise serializers.ValidationError(
                {"sys": "Систолическое (верхнее) давление должно быть выше диастолического."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data: dict[str, Any]) -> Measurement:
        ppi_ms = validated_data.pop("ppi_ms", [])
        oscillation_wave = validated_data.pop("oscillation_wave", [])

        measurement = Measurement.objects.create(**validated_data)
        MeasurementRawData.objects.create(
            measurement=measurement,
            ppi_ms=ppi_ms,
            oscillation_wave=oscillation_wave,
        )
        return measurement

    def to_representation(self, instance: Measurement) -> dict[str, Any]:
        data = super().to_representation(instance)
        raw = getattr(instance, "raw_data", None)
        data["ppi_ms"] = raw.ppi_ms if raw else []
        data["oscillation_wave"] = raw.oscillation_wave if raw else []
        return data