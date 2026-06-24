// frontend/src/pages/AvailabilityPage.tsx
// El tutor configura: rangos horarios por día + duración de reunión + tiempo libre.
// La config global aplica a todos los días. Cada día puede sobreescribirla.

import { useState, useEffect } from "react";
import { apiClient } from "../services/api";

const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

interface SlotRow {
  dayOfWeek:          number;
  startTime:          string;
  endTime:            string;
  meetingDuration:    number | null;   // null = usar global
  breakBetweenSlots:  number | null;   // null = usar global
  useCustomConfig:    boolean;         // toggle para mostrar override
}

interface GlobalConfig {
  meetingDuration:   number;
  breakBetweenSlots: number;
}

const DEFAULT_GLOBAL: GlobalConfig = { meetingDuration: 30, breakBetweenSlots: 0 };
const EMPTY_ROW: SlotRow = {
  dayOfWeek: 1, startTime: "09:00", endTime: "17:00",
  meetingDuration: null, breakBetweenSlots: null, useCustomConfig: false,
};

// Genera preview de slots dado un rango y config
function previewSlots(start: string, end: string, duration: number, gap: number): string[] {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const startMin = sh * 60 + sm;
  const endMin   = eh * 60 + em;
  const result: string[] = [];
  let cursor = startMin;
  while (true) {
    const slotEnd = cursor + duration;
    if (slotEnd > endMin) break;
    const fmt = (m: number) => `${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`;
    result.push(`${fmt(cursor)} – ${fmt(slotEnd)}`);
    cursor += duration + gap;
    if (result.length >= 5) { result.push("..."); break; }
  }
  return result;
}

export function AvailabilityPage() {
  const [slots,        setSlots]        = useState<SlotRow[]>([]);
  const [globalConfig, setGlobalConfig] = useState<GlobalConfig>(DEFAULT_GLOBAL);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [saved,        setSaved]        = useState(false);
  const [activePreview,setActivePreview]= useState<number | null>(null);

  useEffect(() => {
    apiClient.get("/availability/mine").then(r => {
      const { globalConfig: gc, availabilities } = r.data.data;
      if (gc) setGlobalConfig({ meetingDuration: gc.meetingDuration, breakBetweenSlots: gc.breakBetweenSlots });
      if (availabilities?.length) {
        setSlots(availabilities.map((a: any) => ({
          dayOfWeek:         a.dayOfWeek,
          startTime:         a.startTime,
          endTime:           a.endTime,
          meetingDuration:   a.meetingDuration,
          breakBetweenSlots: a.breakBetweenSlots,
          useCustomConfig:   a.meetingDuration !== null || a.breakBetweenSlots !== null,
        })));
      }
    }).finally(() => setLoading(false));
  }, []);

  const addSlot    = () => setSlots(s => [...s, { ...EMPTY_ROW }]);
  const removeSlot = (i: number) => setSlots(s => s.filter((_, idx) => idx !== i));
  const updateSlot = (i: number, field: keyof SlotRow, value: any) =>
    setSlots(s => s.map((r, idx) => idx === i ? { ...r, [field]: value } : r));

  const toggleCustomConfig = (i: number) => {
    setSlots(s => s.map((r, idx) => idx === i
      ? { ...r, useCustomConfig: !r.useCustomConfig, meetingDuration: null, breakBetweenSlots: null }
      : r
    ));
  };

  const save = async () => {
    setSaving(true);
    try {
      // Guardar config global primero
      await apiClient.patch("/availability/config", globalConfig);

      // Guardar rangos horarios
      if (slots.length > 0) {
        await apiClient.put("/availability/mine", {
          slots: slots.map(s => ({
            dayOfWeek:         s.dayOfWeek,
            startTime:         s.startTime,
            endTime:           s.endTime,
            ...(s.useCustomConfig && s.meetingDuration   !== null ? { meetingDuration:   s.meetingDuration   } : {}),
            ...(s.useCustomConfig && s.breakBetweenSlots !== null ? { breakBetweenSlots: s.breakBetweenSlots } : {}),
          })),
        });
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="content" style={{ textAlign: "center", paddingTop: 48, color: "var(--text-3)" }}>
      Cargando...
    </div>
  );

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Mi disponibilidad</div>
        <div className="section-subtitle">
          Configurá tus rangos horarios y cómo se dividen las reuniones.
        </div>
      </div>

      {/* ── CONFIG GLOBAL ───────────────────────────────────── */}
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: "20px", marginBottom: 24,
      }}>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
          Configuración general de reuniones
        </div>
        <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 16 }}>
          Aplica a todos los días. Podés sobreescribirla día por día más abajo.
        </div>

        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
              Duración de cada reunión
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number" min={5} max={180} step={5}
                value={globalConfig.meetingDuration}
                onChange={e => setGlobalConfig(c => ({ ...c, meetingDuration: Number(e.target.value) }))}
                style={{ width: 80, padding: "8px 10px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 14, fontFamily: "inherit", textAlign: "center" }}
              />
              <span style={{ fontSize: 13, color: "var(--text-3)" }}>minutos</span>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
              Tiempo libre entre reuniones
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number" min={0} max={120} step={5}
                value={globalConfig.breakBetweenSlots}
                onChange={e => setGlobalConfig(c => ({ ...c, breakBetweenSlots: Number(e.target.value) }))}
                style={{ width: 80, padding: "8px 10px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 14, fontFamily: "inherit", textAlign: "center" }}
              />
              <span style={{ fontSize: 13, color: "var(--text-3)" }}>minutos</span>
            </div>
          </div>
        </div>

        {/* Preview global */}
        <div style={{ marginTop: 14, padding: "10px 14px", background: "var(--brand-light)", borderRadius: "var(--radius-sm)", fontSize: 12, color: "var(--brand-mid)" }}>
          <strong>Vista previa (ej. desde 09:00 a 11:00):</strong>{" "}
          {previewSlots("09:00", "11:00", globalConfig.meetingDuration, globalConfig.breakBetweenSlots).join(" · ")}
        </div>
      </div>

      {/* ── RANGOS HORARIOS ─────────────────────────────────── */}
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12, color: "var(--text-1)" }}>
        Rangos horarios por día
      </div>

      {slots.length === 0 && (
        <div className="empty-state" style={{ padding: "20px 0" }}>
          <p>No tenés rangos cargados. Agregá al menos uno.</p>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
        {slots.map((s, i) => {
          const effDuration = s.useCustomConfig && s.meetingDuration   !== null ? s.meetingDuration   : globalConfig.meetingDuration;
          const effGap      = s.useCustomConfig && s.breakBetweenSlots !== null ? s.breakBetweenSlots : globalConfig.breakBetweenSlots;
          const preview     = previewSlots(s.startTime, s.endTime, effDuration, effGap);

          return (
            <div key={i} style={{
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)", padding: "16px",
            }}>
              {/* Fila principal */}
              <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", marginBottom: 4 }}>Día</label>
                  <select
                    value={s.dayOfWeek}
                    onChange={e => updateSlot(i, "dayOfWeek", Number(e.target.value))}
                    style={{ padding: "7px 10px", border: "1px solid var(--border-mid)", borderRadius: 6, fontFamily: "inherit", fontSize: 13 }}
                  >
                    {DAYS.map((d, idx) => <option key={idx} value={idx}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", marginBottom: 4 }}>Desde</label>
                  <input type="time" value={s.startTime}
                    onChange={e => updateSlot(i, "startTime", e.target.value)}
                    style={{ padding: "7px 10px", border: "1px solid var(--border-mid)", borderRadius: 6, fontFamily: "inherit", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", marginBottom: 4 }}>Hasta</label>
                  <input type="time" value={s.endTime}
                    onChange={e => updateSlot(i, "endTime", e.target.value)}
                    style={{ padding: "7px 10px", border: "1px solid var(--border-mid)", borderRadius: 6, fontFamily: "inherit", fontSize: 13 }}
                  />
                </div>

                <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
                  <button
                    onClick={() => setActivePreview(activePreview === i ? null : i)}
                    style={{ padding: "7px 12px", border: "1px solid var(--border-mid)", borderRadius: 6, background: "none", cursor: "pointer", fontSize: 12, color: "var(--brand-mid)", fontFamily: "inherit" }}
                  >
                    {activePreview === i ? "Ocultar preview" : "Ver slots"}
                  </button>
                  <button
                    onClick={() => removeSlot(i)}
                    style={{ padding: "7px 10px", border: "1px solid rgba(192,57,43,0.3)", borderRadius: 6, background: "none", cursor: "pointer", fontSize: 13, color: "var(--danger)", fontFamily: "inherit" }}
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Override por día */}
              <div style={{ marginTop: 12 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "var(--text-2)" }}>
                  <input
                    type="checkbox"
                    checked={s.useCustomConfig}
                    onChange={() => toggleCustomConfig(i)}
                  />
                  Configuración diferente para este día
                </label>

                {s.useCustomConfig && (
                  <div style={{ display: "flex", gap: 20, marginTop: 10, padding: "12px 14px", background: "var(--surface2)", borderRadius: "var(--radius-sm)", flexWrap: "wrap" }}>
                    <div>
                      <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", marginBottom: 4 }}>
                        Duración reunión (min)
                      </label>
                      <input
                        type="number" min={5} max={180} step={5}
                        placeholder={String(globalConfig.meetingDuration)}
                        value={s.meetingDuration ?? ""}
                        onChange={e => updateSlot(i, "meetingDuration", e.target.value ? Number(e.target.value) : null)}
                        style={{ width: 80, padding: "6px 8px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 13, fontFamily: "inherit", textAlign: "center" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", marginBottom: 4 }}>
                        Tiempo libre (min)
                      </label>
                      <input
                        type="number" min={0} max={120} step={5}
                        placeholder={String(globalConfig.breakBetweenSlots)}
                        value={s.breakBetweenSlots ?? ""}
                        onChange={e => updateSlot(i, "breakBetweenSlots", e.target.value ? Number(e.target.value) : null)}
                        style={{ width: 80, padding: "6px 8px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 13, fontFamily: "inherit", textAlign: "center" }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Preview de slots */}
              {activePreview === i && (
                <div style={{ marginTop: 12, padding: "10px 14px", background: "var(--brand-light)", borderRadius: "var(--radius-sm)" }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--brand-mid)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
                    Slots que se generarán — {DAYS[s.dayOfWeek]}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {preview.map((p, pi) => (
                      <span key={pi} style={{
                        padding: "3px 10px", background: "var(--surface)", borderRadius: 20,
                        fontSize: 12, color: "var(--brand-mid)", border: "1px solid var(--brand-accent)",
                      }}>
                        {p}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--brand-mid)", marginTop: 6, opacity: 0.7 }}>
                    Duración: {effDuration} min · Tiempo libre: {effGap} min
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Acciones */}
      <div style={{ display: "flex", gap: 10 }}>
        <button
          onClick={addSlot}
          style={{
            padding: "10px 16px", border: "1px dashed var(--border-mid)", borderRadius: "var(--radius-sm)",
            background: "none", cursor: "pointer", fontSize: 13, color: "var(--text-2)", fontFamily: "inherit",
          }}
        >
          + Agregar rango horario
        </button>

        <button
          className="btn-primary"
          style={{ width: "auto", padding: "10px 24px" }}
          onClick={save}
          disabled={saving}
        >
          {saving ? "Guardando..." : saved ? "✓ Guardado" : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}
