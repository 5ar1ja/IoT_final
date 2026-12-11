import { apiRequest } from "./client";
import type { AIAnalysis } from "../types/api";

export async function getMeasurementAIAnalysis(measurementId: number): Promise<AIAnalysis> {
  return apiRequest<AIAnalysis>(`/api/ai/measurements/${measurementId}/`, {
    method: "GET",
  });
}

export async function runMeasurementAIAnalysis(measurementId: number): Promise<AIAnalysis> {
  return apiRequest<AIAnalysis>(`/api/ai/measurements/${measurementId}/`, {
    method: "POST",
  });
}
