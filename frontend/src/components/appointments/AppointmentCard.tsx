import { useState } from "react";
import type { Appointment } from "../../services/api";
import { STATUS_LABEL, STATUS_CLASS, formatSlotDate } from "../../types";
import { apiClient } from "../../services/api";

interface Props {
  appointment: Appointment;
  onCancelled: () => void;
}

export function AppointmentCard({ appointment: a, onCancelled }: Props) {
  const { day, month, time, full } = formatSlotDate(a.scheduledAt);
  const canCancel = ["PENDING", "CONFIRMED"].includes(a.status);
  const [showModal, setShowModal] = useState(false);
  const [reason,    setReason]    = useState("");
  const [saving,    setSaving]    = useState(false);

  const handleCancel = async () => {
    setSaving(true);
    try {
      await apiClient.patch(`/meetings/appointments/${a.id}/cancel-user`, {
        reason: reason || undefined,
      });
      setShowModal(false);
      onCancelled();
    } catch {
      await apiClient.patch(`/appointments/${a.id}/cancel`);
      setShowModal(false);
      onCancelled();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="appt-card">
        <div className="appt-date-box">
          <div className="day">{day}</div>
          <div className="month">{month}</div>
        </div>
        <div className="appt-info">
          <h4>{a.tutor?.name}</h4>
          <p>{a.tutor?.jobTitle} · {full} a las {time} hs</p>
          {a.reason && <p style={{ marginTop: 2, fontStyle: "italic", color: "var(--text-3)" }}>{a.reason}</p>}
          <div className="appt-actions">
            <span className={`status-pill ${STATUS_CLASS[a.status]}`}>{STATUS_LABEL[a.status]}</span>
            {canCancel && (
              <button className="btn-sm danger" onClick={() => setShowModal(true)}>
                Cancelar
              </button>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <div className="modal-title">Cancelar turno</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <p style={{ fontSize: 14, color: "var(--text-2)", marginBottom: 14 }}>
              ¿Cancelás tu turno con <strong>{a.tutor?.name}</strong> el {full} a las {time} hs?
            </p>
            <div className="field">
              <label>Motivo (opcional)</label>
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Ej: No puedo asistir en ese horario..."
                style={{ resize: "vertical", minHeight: 80 }}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                style={{ flex: 1, padding: 10, border: "1.5px solid var(--border-mid)", borderRadius: "var(--radius-sm)", background: "none", cursor: "pointer", fontFamily: "inherit" }}
                onClick={() => setShowModal(false)}
              >
                Volver
              </button>
              <button
                style={{ flex: 1, padding: 10, border: "none", borderRadius: "var(--radius-sm)", background: "var(--danger)", color: "#fff", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}
                onClick={handleCancel}
                disabled={saving}
              >
                {saving ? "Cancelando..." : "Confirmar cancelación"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
