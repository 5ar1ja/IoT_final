from django.urls import path

from apps.AI_api.views import ChatView, MeasurementAIAnalysisView

app_name = "ai_api"

urlpatterns = [
    path("chat/", ChatView.as_view(), name="chat"),
    path(
        "measurements/<int:pk>/",
        MeasurementAIAnalysisView.as_view(),
        name="measurement-analysis",
    ),
]