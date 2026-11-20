from django.db import models


class AIAnalysis(models.Model):
    """Результат анализа замера артериального давления и пульса от DeepSeek."""

    class BPCategory(models.TextChoices):
        HYPOTENSION = "hypotension", "Hypotension"
        NORMAL = "normal", "Normal"
        ELEVATED = "elevated", "Elevated"
        HYPERTENSION_1 = "hypertension_1", "Hypertension Stage 1"
        HYPERTENSION_2 = "hypertension_2", "Hypertension Stage 2"
        CRISIS = "crisis", "Hypertensive Crisis"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"

    measurement = models.OneToOneField(
        "data_from_micro.Measurement",
        on_delete=models.CASCADE,
        related_name="ai_analysis",
    )
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING,
    )
    bp_category = models.CharField(
        max_length=20,
        choices=BPCategory.choices,
        blank=True,
    )
    ai_summary = models.TextField(blank=True, default="")
    trend_alert = models.BooleanField(default=False)
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"AI Analysis for Measurement #{self.measurement_id} [{self.status}]"