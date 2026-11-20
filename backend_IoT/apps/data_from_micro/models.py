from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Measurement(models.Model):
    """Итоговый замер артериального давления и пульса с устройства."""

    class Arm(models.TextChoices):
        LEFT = "left", "Left"
        RIGHT = "right", "Right"

    class Condition(models.TextChoices):
        REST = "rest", "Rest"
        AFTER_EXERCISE = "after_exercise", "After Exercise"
        STRESS = "stress", "Stress"
        AFTER_COFFEE = "after_coffee", "After Coffee"
        AFTER_MEDICATION = "after_medication", "After Medication"
        MORNING = "morning", "Morning"
        EVENING = "evening", "Evening"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="measurements",
    )

    # Показатели с ESP8266
    sys = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(40), MaxValueValidator(300)],
        help_text="Систолическое (верхнее) давление, мм рт. ст.",
    )
    dia = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(20), MaxValueValidator(200)],
        help_text="Диастолическое (нижнее) давление, мм рт. ст.",
    )
    map_pressure = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(30), MaxValueValidator(250)],
        help_text="Среднее артериальное давление (MAP), мм рт. ст.",
    )
    pulse = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(20), MaxValueValidator(250)],
        help_text="Пульс, уд/мин",
    )
    pulse_pressure = models.PositiveSmallIntegerField(
        blank=True,
        help_text="Пульсовое давление (SYS - DIA), мм рт. ст.",
    )
    arrhythmia_flag = models.BooleanField(default=False)

    # Контекст замера
    arm = models.CharField(
        max_length=10,
        choices=Arm.choices,
        default=Arm.LEFT,
    )
    condition = models.CharField(
        max_length=20,
        choices=Condition.choices,
        default=Condition.REST,
    )
    symptoms = models.JSONField(
        default=list,
        blank=True,
        help_text="Список симптомов: ['headache', 'dizziness']",
    )
    notes = models.TextField(blank=True, default="")

    # Время
    measured_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-measured_at"]
        indexes = [
            models.Index(fields=["user", "-measured_at"]),
        ]

    def save(self, *args, **kwargs) -> None:
        self.pulse_pressure = max(0, self.sys - self.dia)
        if self.map_pressure is None:
            self.map_pressure = round(self.dia + (self.sys - self.dia) / 3)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.user.email}: {self.sys}/{self.dia} ({self.pulse} bpm)"


class MeasurementRawData(models.Model):
    """Тяжелые сырые сигналы с датчика (интервалы пульса и волна)."""

    measurement = models.OneToOneField(
        Measurement,
        on_delete=models.CASCADE,
        related_name="raw_data",
    )
    ppi_ms = models.JSONField(default=list, blank=True)
    oscillation_wave = models.JSONField(default=list, blank=True)

    def __str__(self) -> str:
        return f"Raw data for measurement #{self.measurement_id}"