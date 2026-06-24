import { useState, useEffect, useCallback } from "react";
import { appointmentsApi, tutorsApi, type Appointment, type ApptStatus, type Tutor, type Section } from "../services/api";
import { useAppointmentsStore, useAuthStore } from "../store";
import { apiClient } from "../services/api";
import { useNavigate } from "react-router-dom";

export function useAppointments(statusFilter?: ApptStatus) {
  const { appointments, setAppointments, updateStatus } = useAppointmentsStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await appointmentsApi.list(statusFilter);
      setAppointments(data);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "Error de red");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, setAppointments]);

  useEffect(() => { fetch(); }, [fetch]);

  const confirm       = async (id: string) => { await appointmentsApi.confirm(id);       updateStatus(id, "CONFIRMED");         };
  const reject        = async (id: string) => { await appointmentsApi.reject(id);        updateStatus(id, "REJECTED");          };
  const cancelByUser  = async (id: string) => { await appointmentsApi.cancelByUser(id);  updateStatus(id, "CANCELLED_BY_USER"); };
  const cancelByTutor = async (id: string) => { await appointmentsApi.cancelByTutor(id); updateStatus(id, "CANCELLED_BY_TUTOR");};

  return { appointments, loading, error, refetch: fetch, confirm, reject, cancelByUser, cancelByTutor };
}

export function useTutors(section?: Section, search?: string) {
  const [tutors, setTutors]   = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  useEffect(() => {
    setLoading(true);
    tutorsApi.list({ section, search })
      .then(setTutors)
      .catch((e: any) => setError(e?.response?.data?.error ?? "Error de red"))
      .finally(() => setLoading(false));
  }, [section, search]);
  return { tutors, loading, error };
}

export interface GeneratedSlot {
  datetime:  string;
  endtime:   string;
  available: boolean;
  duration:  number;
}

export function useSlots(tutorId: string | null) {
  const [slots, setSlots]     = useState<GeneratedSlot[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!tutorId) return;
    setLoading(true);
    apiClient.get<{ data: GeneratedSlot[] }>(`/tutors/${tutorId}/slots`)
      .then(r => setSlots(r.data.data))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [tutorId]);
  return { slots, loading };
}

export function useAuth() {
  const { user, isLoading, setUser, setLoading, logout: clearUser } = useAuthStore();
  const navigate = useNavigate();

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data } = await apiClient.post<{ data: { token: string; user: any } }>("/auth/login", { email, password });
      localStorage.setItem("ws_token", data.data.token);
      setUser(data.data.user);
      const role = data.data.user.role;
      navigate(role === "USER" ? "/explorar" : role === "TUTOR" ? "/panel" : "/admin/invitar");
    } catch (err: any) {
      throw err?.response?.data?.error ?? "Error de red. Verificá tu conexión.";
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("ws_token");
    clearUser();
    navigate("/login");
  };

  return { user, isLoading, login, logout };
}
