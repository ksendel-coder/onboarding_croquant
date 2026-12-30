import type { AuthResponse, AuthUser, Credentials } from "../Types";
import { api } from "./api";

export const authAPI = {
  register: (credentials: Credentials) => api.post<AuthResponse>("/auth/register", credentials).then((r) => r.data),

  login: (credentials: Credentials) => api.post<AuthResponse>("/auth/login", credentials).then((r) => r.data),

  me: () => api.get<AuthUser>("/auth/me").then((r) => r.data),

  updateNames: (first_name: string, last_name: string) =>
    api.patch<AuthUser>("/auth/me", { first_name, last_name }).then((r) => r.data),

  deleteAccount: (password: string) => api.delete<void>("/auth/me", { data: { password } }),

  changePassword: (current_password: string, new_password: string) =>
    api.patch<void>("/auth/me/password", { current_password, new_password }).then(() => undefined),

  logout: () => api.post<void>("/auth/logout").then(() => undefined)
};