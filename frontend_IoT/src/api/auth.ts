import { apiRequest, clearTokens, setTokens } from "./client";
import type {
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  TokenPair,
  User,
  UserUpdatePayload,
} from "../types/api";

export async function login(payload: LoginPayload): Promise<TokenPair> {
  const tokens = await apiRequest<TokenPair>("/api/user/login/", {
    method: "POST",
    body: payload,
    auth: false,
  });
  setTokens(tokens.access, tokens.refresh);
  return tokens;
}

export async function register(payload: RegisterPayload): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>("/api/user/register/", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function logout(): void {
  clearTokens();
}

export async function getMe(): Promise<User> {
  return apiRequest<User>("/api/user/me/", { method: "GET" });
}

export async function updateMe(payload: UserUpdatePayload): Promise<User> {
  return apiRequest<User>("/api/user/me/", {
    method: "PATCH",
    body: payload,
  });
}
