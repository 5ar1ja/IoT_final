from django.urls import path

from apps.data_from_micro.views import (
    MeasurementDetailView,
    MeasurementListCreateView,
)

app_name = "measurements"

urlpatterns = [
    path("", MeasurementListCreateView.as_view(), name="measurement-list-create"),
    path("<int:pk>/", MeasurementDetailView.as_view(), name="measurement-detail"),
]