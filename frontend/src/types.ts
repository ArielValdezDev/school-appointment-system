// frontend/src/types/index.ts

export const SECTIONS = [
  { id: "all",           label: "Todos",              icon: "◈" },
  { id: "KINDER",        label: "Kinder",             icon: "🌱" },
  { id: "PRIMARIA",      label: "Escuela Primaria",   icon: "✏️"  },
  { id: "SECUNDARIA",    label: "Escuela Secundaria", icon: "📚" },
  { id: "ADMINISTRACION",label: "Administración",     icon: "🏫" },
] as const;

export const STATUS_LABEL: Record<string, string> = {
  PENDING:            "Pendiente",
  CONFIRMED:          "Confirmado",
  REJECTED:           "Rechazado",
  CANCELLED_BY_USER:  "Cancelado",
  CANCELLED_BY_TUTOR: "Dado de baja",
};

export const STATUS_CLASS: Record<string, string> = {
  PENDING:            "status-pending",
  CONFIRMED:          "status-confirmed",
  REJECTED:           "status-rejected",
  CANCELLED_BY_USER:  "status-cancelled",
  CANCELLED_BY_TUTOR: "status-cancelled",
};

export function formatSlotDate(iso: string): { day: string; month: string; time: string; full: string } {
  const d = new Date(iso);
  const locale = "es-AR";
  return {
    day:   d.toLocaleDateString(locale, { day: "numeric" }),
    month: d.toLocaleDateString(locale, { month: "short" }).replace(".",""),
    time:  d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false }),
    full:  d.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }),
  };
}

export function getInitials(name: string): string {
  return name.split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase();
}

// Colores Wellspring por sección
export const SECTION_COLORS: Record<string, string> = {
  KINDER:         "#2d6fa5",
  PRIMARIA:       "#1a2a5e",
  SECUNDARIA:     "#2d3f8a",
  ADMINISTRACION: "#4a6fa5",
};
