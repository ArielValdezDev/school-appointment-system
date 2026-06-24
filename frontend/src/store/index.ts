// frontend/src/store/index.ts
// Estado global liviano con Zustand.
// Sin boilerplate, sin reducers, sin actions separadas.

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser, Appointment } from "../services/api";

// ── Auth store ───────────────────────────────────────────────────
interface AuthState {
  user:      AuthUser | null;
  isLoading: boolean;
  setUser:   (user: AuthUser | null) => void;
  setLoading:(loading: boolean) => void;
  logout:    () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user:      null,
      isLoading: false,
      setUser:   (user)    => set({ user }),
      setLoading:(loading) => set({ isLoading: loading }),
      logout:    ()        => set({ user: null }),
    }),
    {
      name:    "ws-auth",
      partialize: (state) => ({ user: state.user }),
    }
  )
);

// ── Appointments store ───────────────────────────────────────────
interface AppointmentsState {
  appointments:    Appointment[];
  pendingCount:    number;
  setAppointments: (appts: Appointment[]) => void;
  addAppointment:  (appt: Appointment)    => void;
  updateStatus:    (id: string, status: Appointment["status"]) => void;
}

export const useAppointmentsStore = create<AppointmentsState>((set, get) => ({
  appointments:    [],
  pendingCount:    0,

  setAppointments: (appointments) => set({
    appointments,
    pendingCount: appointments.filter(a => a.status === "PENDING").length,
  }),

  addAppointment: (appt) => set((state) => ({
    appointments: [appt, ...state.appointments],
    pendingCount: state.pendingCount + (appt.status === "PENDING" ? 1 : 0),
  })),

  updateStatus: (id, status) => set((state) => ({
    appointments: state.appointments.map(a => a.id === id ? { ...a, status } : a),
    pendingCount: state.appointments.filter(a =>
      a.id === id ? status === "PENDING" : a.status === "PENDING"
    ).length,
  })),
}));

// ── UI store ─────────────────────────────────────────────────────
interface UIState {
  selectedSection: string;
  searchQuery:     string;
  setSection:      (section: string) => void;
  setSearch:       (query: string)   => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedSection: "all",
  searchQuery:     "",
  setSection: (selectedSection) => set({ selectedSection }),
  setSearch:  (searchQuery)     => set({ searchQuery }),
}));
