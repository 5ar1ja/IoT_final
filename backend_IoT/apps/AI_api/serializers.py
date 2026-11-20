from rest_framework import serializers

from apps.AI_api.models import AIAnalysis


class AIAnalysisSerializer(serializers.ModelSerializer[AIAnalysis]):
    class Meta:
        model = AIAnalysis
        fields = (
            "id",
            "measurement",
            "status",
            "bp_category",
            "ai_summary",
            "trend_alert",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields