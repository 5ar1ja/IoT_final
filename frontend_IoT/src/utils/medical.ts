import type { Arm, BPCategory, Condition, Gender } from "../types/api";

export interface BPCategoryMeta {
  code: BPCategory;
  label: string;
  shortLabel: string;
  description: string;
  tone: "info" | "success" | "warning" | "orange" | "danger" | "critical";
}

export const BP_CATEGORIES: Record<BPCategory, BPCategoryMeta> = {
  hypotension: {
    code: "hypotension",
    label: "Гипотония",
    shortLabel: "Пониженное",
    description: "SYS < 90 или DIA < 60 мм рт. ст.",
    tone: "info",
  },
  normal: {
    code: "normal",
    label: "Норма",
    shortLabel: "Норма",
    description: "SYS 90–119 и DIA 60–79 мм рт. ст.",
    tone: "success",
  },
  elevated: {
    code: "elevated",
    label: "Повышенное",
    shortLabel: "Повышенное",
    description: "SYS 120–129 и DIA < 80 мм рт. ст.",
    tone: "warning",
  },
  hypertension_1: {
    code: "hypertension_1",
    label: "Гипертензия 1 ст.",
    shortLabel: "Гиперт. 1 ст.",
    description: "SYS 130–139 или DIA 80–89 мм рт. ст.",
    tone: "orange",
  },
  hypertension_2: {
    code: "hypertension_2",
    label: "Гипертензия 2 ст.",
    shortLabel: "Гиперт. 2 ст.",
    description: "SYS 140–179 или DIA 90–119 мм рт. ст.",
    tone: "danger",
  },
  crisis: {
    code: "crisis",
    label: "Гипертонический криз",
    shortLabel: "Криз",
    description: "SYS ≥ 180 или DIA ≥ 120 мм рт. ст.",
    tone: "critical",
  },
};

export function classifyBloodPressure(sys: number, dia: number): BPCategory {
  if (sys >= 180 || dia >= 120) {
    return "crisis";
  }
  if (sys >= 140 || dia >= 90) {
    return "hypertension_2";
  }
  if (sys >= 130 || dia >= 80) {
    return "hypertension_1";
  }
  if (sys < 90 || dia < 60) {
    return "hypotension";
  }
  if (sys >= 120 && sys <= 129 && dia < 80) {
    return "elevated";
  }
  return "normal";
}

export function calculateMap(sys: number, dia: number): number {
  return Math.round(dia + (sys - dia) / 3);
}

export function calculatePulsePressure(sys: number, dia: number): number {
  return Math.max(0, sys - dia);
}

export const CONDITION_LABELS: Record<Condition, string> = {
  rest: "В покое",
  morning: "Утром",
  evening: "Вечером",
  after_exercise: "После нагрузки",
  stress: "Стресс",
  after_coffee: "После кофе",
  after_medication: "После лекарств",
};

export const ARM_LABELS: Record<Arm, string> = {
  left: "Левая рука",
  right: "Правая рука",
};

export const GENDER_LABELS: Record<Gender, string> = {
  M: "Мужской",
  F: "Женский",
  O: "Другой",
};

export const COMMON_SYMPTOMS: Array<{ id: string; label: string }> = [
  { id: "headache", label: "Головная боль" },
  { id: "dizziness", label: "Головокружение" },
  { id: "chest_pain", label: "Боль/дискомфорт в груди" },
  { id: "palpitations", label: "Сердцебиение" },
  { id: "shortness_of_breath", label: "Одышка" },
  { id: "fatigue", label: "Слабость" },
  { id: "nausea", label: "Тошнота" },
  { id: "tinnitus", label: "Шум в ушах" },
];

export function formatSymptomLabel(symptom: string): string {
  const found = COMMON_SYMPTOMS.find((item) => item.id === symptom);
  return found ? found.label : symptom;
}

export function calculateAge(birthDate: string | null | undefined): number | null {
  if (!birthDate) {
    return null;
  }
  const parsed = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function calculateBmi(
  weightKg: string | number | null | undefined,
  heightCm: string | number | null | undefined,
): number | null {
  const w = typeof weightKg === "string" ? Number(weightKg) : weightKg;
  const h = typeof heightCm === "string" ? Number(heightCm) : heightCm;
  if (!w || !h || w <= 0 || h <= 0) {
    return null;
  }
  const heightM = h / 100;
  return Number((w / (heightM * heightM)).toFixed(1));
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatShortDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function toLocalDateTimeInputValue(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function summarizePpi(ppi: number[]) {
  if (!ppi.length) {
    return null;
  }
  const minMs = Math.min(...ppi);
  const maxMs = Math.max(...ppi);
  const avgMs = Math.round(ppi.reduce((acc, v) => acc + v, 0) / ppi.length);
  return {
    beatsCount: ppi.length,
    minMs,
    maxMs,
    avgMs,
    spreadMs: maxMs - minMs,
  };
}

/**
 * Генерирует реалистичную демо-телеметрию ESP8266 (PPI интервалы и осциллометрическую волну)
 * для тестирования визуализации и AI-анализа без подключённого микроконтроллера.
 */
export function generateEspTelemetrySample(pulse: number, arrhythmia: boolean) {
  const baseInterval = Math.round(60000 / Math.max(35, Math.min(200, pulse || 72)));
  const ppi_ms: number[] = [];
  for (let i = 0; i < 24; i += 1) {
    const jitter = arrhythmia
      ? (i % 5 === 2 ? 190 : Math.round(Math.sin(i * 1.4) * 55))
      : Math.round(Math.sin(i * 0.7) * 18);
    const val = Math.max(300, Math.min(2000, baseInterval + jitter));
    ppi_ms.push(val);
  }

  const oscillation_wave: number[] = [];
  const totalSamples = 96;
  for (let i = 0; i < totalSamples; i += 1) {
    const progress = i / totalSamples;
    // Огибающая осциллометрического колокола при стравливании манжеты
    const envelope = Math.exp(-Math.pow((progress - 0.48) / 0.24, 2));
    const pulseWave = Math.sin(i * 0.65) * 0.8 + Math.sin(i * 1.3) * 0.25;
    const value = Number((envelope * (1.2 + pulseWave) * 18).toFixed(2));
    oscillation_wave.push(value);
  }

  return { ppi_ms, oscillation_wave };
}
