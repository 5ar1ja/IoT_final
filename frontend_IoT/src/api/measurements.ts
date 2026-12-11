import { apiRequest } from "./client";
import type {
  MeasurementCreatePayload,
  MeasurementDetail,
  MeasurementListItem,
  MeasurementUpdatePayload,
} from "../types/api";

export async function listMeasurements(): Promise<MeasurementListItem[]> {
  return apiRequest<MeasurementListItem[]>("/api/measurements/", { method: "GET" });
}

export async function getMeasurement(id: number): Promise<MeasurementDetail> {
  return apiRequest<MeasurementDetail>(`/api/measurements/${id}/`, { method: "GET" });
}

export async function createMeasurement(
  payload: MeasurementCreatePayload,
): Promise<MeasurementDetail> {
  return apiRequest<MeasurementDetail>("/api/measurements/", {
    method: "POST",
    body: payload,
  });
}

export async function updateMeasurement(
  id: number,
  payload: MeasurementUpdatePayload,
): Promise<MeasurementDetail> {
  return apiRequest<MeasurementDetail>(`/api/measurements/${id}/`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteMeasurement(id: number): Promise<void> {
  return apiRequest<void>(`/api/measurements/${id}/`, { method: "DELETE" });
}
