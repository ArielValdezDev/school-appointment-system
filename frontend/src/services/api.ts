// frontend/src/services/api.ts

import axios, { AxiosError } from "axios";

// En Docker, el proxy de Vite redirige /api → backend:3000
// En producción se usa VITE_API_URL
const BASE_URL = "/api";

export const apiClient = axios.create({ baseURL: BASE_URL });

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("ws_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ error: string }>) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("ws_token");
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export type UserRole   = "USER" | "TUTOR" | "ADMIN";
export type Section    = "KINDER" | "PRIMARIA" | "SECUNDARIA" | "ADMINISTRACION";
export type ApptStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED_BY_USER" | "CANCELLED_BY_TUTOR";

export interface AuthUser {
  id:        string;
  name:      string;
  email:     string;
  role:      UserRole;
  section?:  Section;
  jobTitle?: string;
  avatarUrl?:string;
}

export interface Tutor extends AuthUser { role: "TUTOR"; }

export interface Appointment {
  id:          string;
  scheduledAt: string;
  duration:    number;
  reason:      string | null;
  status:      ApptStatus;
  user?:  { name: string; email: string; avatarUrl?: string };
  tutor?: { name: string; jobTitle?: string; section?: Section; avatarUrl?: string };
  createdAt:   string;
}

export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post<{ data: { token: string; user: AuthUser } }>("/auth/login", { email, password });
    localStorage.setItem("ws_token", data.data.token);
    return data.data;
  },
  logout: () => localStorage.removeItem("ws_token"),
  me: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<{ data: AuthUser }>("/auth/me");
    return data.data;
  },
};

export const tutorsApi = {
  list: async (params?: { section?: Section; search?: string }) => {
    const { data } = await apiClient.get<{ data: Tutor[] }>("/tutors", { params });
    return data.data;
  },
};

export const appointmentsApi = {
  create:       async (payload: { tutorId: string; scheduledAt: Date; reason?: string }) => {
    const { data } = await apiClient.post<{ data: Appointment }>("/appointments", payload);
    return data.data;
  },
  list:         async (status?: ApptStatus) => {
    const { data } = await apiClient.get<{ data: Appointment[] }>("/appointments", { params: { status } });
    return data.data;
  },
  confirm:      async (id: string) => (await apiClient.patch(`/appointments/${id}/confirm`)).data.data,
  reject:       async (id: string) => (await apiClient.patch(`/appointments/${id}/reject`)).data.data,
  cancelByUser: async (id: string) => (await apiClient.patch(`/appointments/${id}/cancel`)).data.data,
  cancelByTutor:async (id: string) => (await apiClient.patch(`/appointments/${id}/cancel-by-tutor`)).data.data,
};

export const calendarApi = {
  getAuthUrl:  async (): Promise<string> => (await apiClient.get<{ data: { url: string } }>("/calendar/auth-url")).data.data.url,
  isConnected: async (): Promise<boolean> => (await apiClient.get<{ data: { connected: boolean } }>("/calendar/status")).data.data.connected,
};
