import { apiClient } from "./client";
import type {
  AuthResponse,
  LoginRequest,
  MeResponse,
  RegisterRequest,
} from "../types/auth";

export const registerRequest = async (payload: RegisterRequest) => {
  const { data } = await apiClient.post<AuthResponse>("/api/auth/register", payload);
  return data;
};

export const loginRequest = async (payload: LoginRequest) => {
  const { data } = await apiClient.post<AuthResponse>("/api/auth/login", payload);
  return data;
};

export const meRequest = async () => {
  const { data } = await apiClient.get<MeResponse>("/api/auth/me");
  return data;
};