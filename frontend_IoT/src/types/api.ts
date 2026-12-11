export type Gender = "M" | "F" | "O";

export interface UserProfile {
  birth_date: string | null;
  gender: Gender | null;
  weight_kg: string | null;
  height_cm: string | null;
  has_hypertension: boolean;
  updated_at: string;
}

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  profile: UserProfile;
  created_at: string;
}

export interface RegisterPayload {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
}

export interface RegisterResponse {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface UserUpdatePayload {
  first_name?: string;
  last_name?: string;
  profile?: {
    birth_date?: string | null;
    gender?: Gender | null;
    weight_kg?: string | number | null;
    height_cm?: string | number | null;
    has_hypertension?: boolean;
  };
}

export type Arm = "left" | "right";

export type Condition =
  | "rest"
  | "after_exercise"
  | "stress"
  | "after_coffee"
  | "after_medication"
  | "morning"
  | "evening";

export interface MeasurementListItem {
  id: number;
  sys: number;
  dia: number;
  map_pressure: number | null;
  pulse: number;
  pulse_pressure: number;
  arrhythmia_flag: boolean;
  arm: Arm;
  condition: Condition;
  symptoms: string[];
  measured_at: string;
}

export interface MeasurementDetail extends MeasurementListItem {
  notes: string;
  created_at: string;
  ppi_ms: number[];
  oscillation_wave: number[];
}

export interface MeasurementCreatePayload {
  sys: number;
  dia: number;
  map_pressure?: number | null;
  pulse: number;
  arrhythmia_flag?: boolean;
  arm?: Arm;
  condition?: Condition;
  symptoms?: string[];
  notes?: string;
  measured_at?: string;
  ppi_ms?: number[];
  oscillation_wave?: number[];
}

export type MeasurementUpdatePayload = Partial<
  Omit<MeasurementCreatePayload, "ppi_ms" | "oscillation_wave">
>;

export type BPCategory =
  | "hypotension"
  | "normal"
  | "elevated"
  | "hypertension_1"
  | "hypertension_2"
  | "crisis";

export type AIAnalysisStatus = "pending" | "completed" | "failed";

export interface AIAnalysis {
  id: number;
  measurement: number;
  status: AIAnalysisStatus;
  bp_category: BPCategory | "";
  ai_summary: string;
  trend_alert: boolean;
  created_at: string;
  updated_at: string;
}
