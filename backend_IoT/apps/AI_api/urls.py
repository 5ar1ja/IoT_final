from django.urls import path

from apps.AI_api.views import MeasurementAIAnalysisView

app_name = "ai_api"

urlpatterns = [
    path(
        "measurements/<int:pk>/",
        MeasurementAIAnalysisView.as_view(),
        name="measurement-analysis",
    ),
]