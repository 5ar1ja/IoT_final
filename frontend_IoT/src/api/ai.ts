import { apiRequest } from "./client";
import type { AIAnalysis } from "../types/api";

export interface ChatReply {
  reply: string;
}

export async function sendChatMessage(message: string): Promise<ChatReply> {
  return apiRequest<ChatReply>("/api/ai/chat/", {
    method: "POST",
    body: { message },
  });
}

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
