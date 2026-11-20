from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.AI_api.models import AIAnalysis
from apps.AI_api.serializers import AIAnalysisSerializer
from apps.AI_api.services import analyze_measurement
from apps.data_from_micro.models import Measurement


class MeasurementAIAnalysisView(APIView):
    """
    GET  /api/ai/measurements/<pk>/ — получить готовый анализ замера.
    POST /api/ai/measurements/<pk>/ — запустить (или перезапустить) анализ через DeepSeek.
    """

    permission_classes = (permissions.IsAuthenticated,)

    def _get_user_measurement(self, request: Request, pk: int) -> Measurement:
        return get_object_or_404(
            Measurement.objects.select_related("user__profile", "raw_data"),
            pk=pk,
            user=request.user,
        )

    def get(self, request: Request, pk: int) -> Response:
        measurement = self._get_user_measurement(request, pk)
        analysis = get_object_or_404(AIAnalysis, measurement=measurement)
        return Response(AIAnalysisSerializer(analysis).data)

    def post(self, request: Request, pk: int) -> Response:
        measurement = self._get_user_measurement(request, pk)
        analysis = analyze_measurement(measurement)

        http_status = (
            status.HTTP_200_OK
            if analysis.status == AIAnalysis.Status.COMPLETED
            else status.HTTP_502_BAD_GATEWAY
        )
        return Response(AIAnalysisSerializer(analysis).data, status=http_status)