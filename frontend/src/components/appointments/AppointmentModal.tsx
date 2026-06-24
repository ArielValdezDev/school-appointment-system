// frontend/src/components/appointments/AppointmentModal.tsx
// Flujo en dos pasos: 1) elegir día → 2) elegir horario del día seleccionado

import { useState, useMemo } from "react";
import type { Tutor } from "../../services/api";
import { appointmentsApi } from "../../services/api";
import { useSlots, type GeneratedSlot } from "../../hooks";

type Step = "day" | "time" | "sending" | "done" | "error";

interface Props {
  tutor:     Tutor;
  onClose:   () => void;
  onSuccess: () => void;
}

const LOCALE = "es-AR";

function formatDayKey(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA");
}

function formatDayLabel(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function AppointmentModal({ tutor, onClose, onSuccess }: Props) {
  const { slots, loading: slotsLoading } = useSlots(tutor.id);

  const [step,        setStep]        = useState<Step>("day");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selected,    setSelected]    = useState<GeneratedSlot | null>(null);
  const [reason,      setReason]      = useState("");
  const [errorMsg,    setErrorMsg]    = useState("");

  const slotsByDay = useMemo(() => {
    const map = new Map<string, GeneratedSlot[]>();
    for (const s of slots) {
      const key = formatDayKey(s.datetime);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [slots]);

  const days = Array.from(slotsByDay.keys());
  const slotsForSelectedDay = selectedDay ? (slotsByDay.get(selectedDay) ?? []) : [];

  const handleSelectDay = (dayKey: string) => {
    setSelectedDay(dayKey);
    setSelected(null);
    setStep("time");
  };

  const handleBack = () => {
    setStep("day");
    setSelectedDay(null);
    setSelected(null);
  };

  const handleConfirm = async () => {
    if (!selected) return;
    setStep("sending");
    try {
      await new Promise(r => setTimeout(r, 1000));
      await appointmentsApi.create({
        tutorId:     tutor.id,
        scheduledAt: new Date(selected.datetime),
        reason:      reason || undefined,
      });
      setStep("done");
      setTimeout(onSuccess, 2500);
    } catch (err: any) {
      setErrorMsg(err ?? "Error al enviar la solicitud");
      setStep("error");
    }
  };

  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">

        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {step === "time" && (
              <button onClick={handleBack} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "var(--text-3)", padding: "0 4px", lineHeight: 1 }}>←</button>
            )}
            <div>
              <div className="modal-title">{tutor.name}</div>
              <div style={{ fontSize: 13, color: "var(--text-3)" }}>
                {step === "day"  ? "Elegí un día disponible" :
                 step === "time" && selectedDay ? formatDayLabel(slotsByDay.get(selectedDay)![0].datetime) : ""}
              </div>
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>

        {step === "day" && (
          <>
            {slotsLoading ? (
              <div style={{ textAlign: "center", padding: "32px", color: "var(--text-3)" }}>
                <div className="spinner" style={{ margin: "0 auto 12px" }} />
                Cargando días disponibles...
              </div>
            ) : days.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px", color: "var(--text-3)" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📅</div>
                Este docente no tiene horarios disponibles en los próximos 30 días.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {days.map(dayKey => {
                  const daySlots   = slotsByDay.get(dayKey)!;
                  const availCount = daySlots.filter(s => s.available).length;
                  const total      = daySlots.length;
                  const allTaken   = availCount === 0;
                  const label      = formatDayLabel(daySlots[0].datetime);
                  return (
                    <button key={dayKey} onClick={() => !allTaken && handleSelectDay(dayKey)} disabled={allTaken}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "14px 16px", border: `1px solid ${allTaken ? "var(--border)" : "var(--border-mid)"}`,
                        borderRadius: "var(--radius-md)", background: allTaken ? "var(--surface2)" : "var(--surface)",
                        cursor: allTaken ? "not-allowed" : "pointer", textAlign: "left", fontFamily: "inherit",
                        opacity: allTaken ? 0.5 : 1, transition: "all 0.15s",
                      }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-1)", textTransform: "capitalize" }}>{label}</div>
                        <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}>
                          {allTaken ? "Sin horarios disponibles" : `${availCount} de ${total} horario${total !== 1 ? "s" : ""} disponible${availCount !== 1 ? "s" : ""}`}
                        </div>
                      </div>
                      {!allTaken && <span style={{ fontSize: 18, color: "var(--brand-accent)" }}>→</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {step === "time" && (
          <>
            <div className="schedule-label" style={{ marginBottom: 10 }}>Horarios disponibles</div>
            <div className="slots-grid">
              {slotsForSelectedDay.map((s, i) => {
                const from       = formatTime(s.datetime);
                const to         = formatTime(s.endtime);
                const isSelected = selected?.datetime === s.datetime;
                return (
                  <div key={i}
                    className={`slot ${!s.available ? "taken" : ""} ${isSelected ? "selected" : ""}`}
                    onClick={() => s.available && setSelected(s)}
                    role="button" tabIndex={s.available ? 0 : -1} aria-pressed={isSelected}>
                    <div className="slot-day" style={{ fontSize: 14 }}>{from}</div>
                    <div className="slot-time">hasta {to}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 16 }}>
              <div className="schedule-label" style={{ marginBottom: 6 }}>Motivo (opcional)</div>
              <textarea value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Ej: Consulta sobre desempeño académico..." maxLength={500}
                style={{ width: "100%", padding: "10px", border: "1px solid var(--border-mid)", borderRadius: "var(--radius-sm)", fontFamily: "inherit", fontSize: 13, resize: "vertical", minHeight: 70, outline: "none" }}
              />
            </div>
            <button className="btn-confirmar" disabled={!selected} onClick={handleConfirm}>
              Confirmar solicitud
            </button>
          </>
        )}

        {step === "sending" && (
          <div className="sending-wrap">
            <div className="spinner" />
            <p style={{ color: "var(--text-2)", fontSize: 14 }}>Enviando solicitud...</p>
          </div>
        )}

        {step === "done" && selected && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div className="success-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>¡Solicitud enviada!</div>
            <div style={{ fontSize: 14, color: "var(--text-3)", marginBottom: 16 }}>
              {tutor.name} revisará tu solicitud y recibirás un mail cuando confirme.
            </div>
            <div style={{ background: "var(--brand-light)", borderRadius: "var(--radius-sm)", padding: "12px 16px", fontSize: 13, color: "var(--brand-mid)" }}>
              📅 {formatDayLabel(selected.datetime)} · {formatTime(selected.datetime)} – {formatTime(selected.endtime)} hs
            </div>
          </div>
        )}

        {step === "error" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: "var(--danger)" }}>No se pudo enviar la solicitud</div>
            <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 16 }}>{errorMsg}</div>
            <button className="btn-confirmar" onClick={() => setStep("day")}>Intentar nuevamente</button>
          </div>
        )}

      </div>
    </div>
  );
}
