import json
import logging
from datetime import date
from typing import Any

from django.conf import settings
from openai import OpenAI

from apps.AI_api.models import AIAnalysis
from apps.data_from_micro.models import Measurement

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """
Ты — медицинский AI-ассистент кардиологического профиля. Твоя задача — проанализировать замер артериального давления и пульса пользователя с учетом его профиля, контекста замера и истории предыдущих измерений.

Правила:
1. Классифицируй давление строго по одной из категорий (bp_category):
   - "hypotension" (SYS < 90 или DIA < 60)
   - "normal" (SYS 90-119 и DIA 60-79)
   - "elevated" (SYS 120-129 и DIA < 80)
   - "hypertension_1" (SYS 130-139 или DIA 80-89)
   - "hypertension_2" (SYS 140-179 или DIA 90-119)
   - "crisis" (SYS >= 180 или DIA >= 120)
2. Учитывай контекст: замер после кофе, стресса или тренировки закономерно выше состояния покоя.
3. Оцени тренд: если показатели резко выросли/упали относительно истории или это криз/выраженная аритмия — ставь trend_alert: true.
4. В ai_summary дай понятный, спокойный и структурированный комментарий на русском языке (2-4 предложения): оценка показателей, влияние контекста/симптомов и мягкая рекомендация (без постановки окончательных диагнозов).

Ответ верни СТРОГО в формате JSON:
{
  "bp_category": "normal",
  "ai_summary": "Текст расшифровки...",
  "trend_alert": false
}
""".strip()


def _calculate_age(birth_date: date | None) -> int | None:
    if not birth_date:
        return None
    today = date.today()
    return today.year - birth_date.year - (
        (today.month, today.day) < (birth_date.month, birth_date.day)
    )


def _build_prompt_payload(measurement: Measurement) -> dict[str, Any]:
    user = measurement.user
    profile = getattr(user, "profile", None)

    # Берем до 5 предыдущих замеров для анализа тренда
    recent_measurements = list(
        Measurement.objects.filter(user=user, measured_at__lt=measurement.measured_at)
        .order_by("-measured_at")[:5]
        .values("sys", "dia", "pulse", "arrhythmia_flag", "condition", "measured_at")
    )
    for item in recent_measurements:
        item["measured_at"] = item["measured_at"].isoformat()

    # Сводка по PPI (вместо отправки сырого массива)
    raw_data = getattr(measurement, "raw_data", None)
    ppi_summary = None
    if raw_data and raw_data.ppi_ms:
        ppi = raw_data.ppi_ms
        ppi_summary = {
            "beats_count": len(ppi),
            "min_ms": min(ppi),
            "max_ms": max(ppi),
            "spread_ms": max(ppi) - min(ppi),
        }

    return {
        "patient_profile": {
            "age": _calculate_age(profile.birth_date) if profile else None,
            "gender": profile.gender if profile else None,
            "weight_kg": float(profile.weight_kg) if (profile and profile.weight_kg) else None,
            "height_cm": float(profile.height_cm) if (profile and profile.height_cm) else None,
            "has_hypertension": profile.has_hypertension if profile else False,
        },
        "current_measurement": {
            "sys": measurement.sys,
            "dia": measurement.dia,
            "map_pressure": measurement.map_pressure,
            "pulse": measurement.pulse,
            "pulse_pressure": measurement.pulse_pressure,
            "arrhythmia_flag": measurement.arrhythmia_flag,
            "arm": measurement.arm,
            "condition": measurement.condition,
            "symptoms": measurement.symptoms,
            "notes": measurement.notes,
            "ppi_summary": ppi_summary,
        },
        "recent_history": recent_measurements,
    }


def analyze_measurement(measurement: Measurement) -> AIAnalysis:
    """Отправляет замер в DeepSeek и сохраняет структурированный результат."""
    analysis, _ = AIAnalysis.objects.get_or_create(measurement=measurement)

    client = OpenAI(
        api_key=settings.DEEPSEEK_API_KEY,
        base_url=settings.DEEPSEEK_BASE_URL,
    )

    payload = _build_prompt_payload(measurement)

    try:
        response = client.chat.completions.create(
            model=settings.DEEPSEEK_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
            ],
            response_format={"type": "json_object"},
            temperature=0.2,  # Низкая температура для стабильной медицинской классификации
            max_tokens=500,
        )

        raw_content = response.choices[0].message.content or "{}"
        parsed = json.loads(raw_content)

        # Валидируем категорию, чтобы не упасть при неожиданном значении
        valid_categories = {choice[0] for choice in AIAnalysis.BPCategory.choices}
        bp_category = parsed.get("bp_category", "")
        if bp_category not in valid_categories:
            bp_category = ""

        analysis.bp_category = bp_category
        analysis.ai_summary = parsed.get("ai_summary", "")
        analysis.trend_alert = bool(parsed.get("trend_alert", False))
        analysis.status = AIAnalysis.Status.COMPLETED
        analysis.error_message = ""
        analysis.save()

    except Exception as exc:
        logger.exception("DeepSeek analysis failed for measurement #%s", measurement.id)
        analysis.status = AIAnalysis.Status.FAILED
        analysis.error_message = str(exc)
        analysis.save()

    return analysis