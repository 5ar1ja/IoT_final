from django.db.models import QuerySet
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, permissions

from apps.data_from_micro.models import Measurement
from apps.data_from_micro.serializers import (
    MeasurementDetailSerializer,
    MeasurementListSerializer,
)


@extend_schema_view(
    get=extend_schema(
        tags=["Measurements"],
        summary="List user measurements history",
        description="Returns lightweight list of past measurements for history and charts (without heavy signal wave).",
        responses={200: MeasurementListSerializer(many=True)},
    ),
    post=extend_schema(
        tags=["Measurements"],
        summary="Create new measurement (ESP8266 / App)",
        description="Saves a new blood pressure/pulse measurement and optional raw pulse wave / PPI telemetry.",
        request=MeasurementDetailSerializer,
        responses={201: MeasurementDetailSerializer},
    ),
)
class MeasurementListCreateView(generics.ListCreateAPIView[Measurement]):
    """GET / — история замеров; POST / — сохранение нового замера."""

    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self) -> QuerySet[Measurement]:
        return Measurement.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return MeasurementDetailSerializer
        return MeasurementListSerializer

    def perform_create(self, serializer: MeasurementDetailSerializer) -> None:
        serializer.save(user=self.request.user)


@extend_schema_view(
    get=extend_schema(
        tags=["Measurements"],
        summary="Get single measurement details",
        description="Returns complete measurement data including raw pulse wave (oscillation_wave) and pulse intervals (ppi_ms).",
    ),
    patch=extend_schema(
        tags=["Measurements"],
        summary="Update measurement details or notes",
        description="Partially updates measurement metadata (e.g. notes, condition, symptoms).",
    ),
    delete=extend_schema(
        tags=["Measurements"],
        summary="Delete a measurement record",
        description="Permanently deletes the measurement and its raw sensor telemetry.",
    ),
)
class MeasurementDetailView(generics.RetrieveUpdateDestroyAPIView[Measurement]):
    """GET / PATCH / DELETE /<id>/ — детальный замер с сырой волной."""

    serializer_class = MeasurementDetailSerializer
    permission_classes = (permissions.IsAuthenticated,)
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self) -> QuerySet[Measurement]:
        return Measurement.objects.filter(user=self.request.user).select_related("raw_data")
