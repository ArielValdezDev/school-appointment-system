// frontend/src/pages/TutorPanel.tsx

import { useState } from "react";
import { useAppointments } from "../hooks";
import { RequestCard }     from "../components/appointments/RequestCard";
import { formatSlotDate }  from "../types";
import { apiClient }       from "../services/api";
import type { Appointment } from "../services/api";

type Tab         = "solicitudes" | "agenda" | "historial";
type MeetingType = "VIRTUAL" | "PRESENCIAL" | "CANCELLED";

export function TutorPanel() {
  const { appointments, loading, confirm, reject } = useAppointments();
  const [tab,            setTab]            = useState<Tab>("solicitudes");
  const [meetingModal,   setMeetingModal]   = useState<Appointment | null>(null);
  const [meetType,       setMeetType]       = useState<MeetingType>("VIRTUAL");
  const [meetTitle,      setMeetTitle]      = useState("");
  const [meetDetail,     setMeetDetail]     = useState("");
  const [meetReason,     setMeetReason]     = useState("");
  const [saving,         setSaving]         = useState(false);
  const [result,         setResult]         = useState("");

  const pending   = appointments.filter(a => a.status === "PENDING");
  const confirmed = appointments.filter(a => a.status === "CONFIRMED");
  const history   = appointments.filter(a => !["PENDING","CONFIRMED"].includes(a.status));

  const openMeetingModal = (appt: Appointment) => {
    setMeetingModal(appt);
    setMeetType("VIRTUAL");
    setMeetTitle(""); setMeetDetail(""); setMeetReason("");
    setResult("");
  };

  const saveMeeting = async () => {
    if (!meetingModal) return;
    setSaving(true);
    try {
      if (meetType === "CANCELLED") {
        await apiClient.patch(`/meetings/appointments/${meetingModal.id}/cancel-tutor`, {
          reason: meetReason || undefined,
        });
        setResult("✓ Turno cancelado. El usuario fue notificado.");
      } else {
        // Guardar info de reunión en el appointment (extensión futura)
        // Por ahora notificamos via mail directamente
        await apiClient.post(`/meetings/notify-individual`, {
          appointmentId: meetingModal.id,
          type:   meetType,
          title:  meetTitle  || undefined,
          detail: meetDetail || undefined,
        });
        setResult("✓ Participante notificado por mail.");
      }
      setMeetingModal(null);
    } catch (err: any) {
      setResult("✗ " + (err.response?.data?.error ?? "Error"));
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
      {/* Stats */}
      <div className="tutor-stats">
        <div className="stat-card"><div className="stat-num">{pending.length}</div><div className="stat-label">Pendientes</div></div>
        <div className="stat-card"><div className="stat-num">{confirmed.length}</div><div className="stat-label">Confirmados</div></div>
        <div className="stat-card"><div className="stat-num">{appointments.length}</div><div className="stat-label">Total</div></div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 2, borderBottom: "2px solid var(--border)", marginBottom: 20 }}>
        {(["solicitudes","agenda","historial"] as Tab[]).map(t => (
          <button key={t} className={`nav-tab${tab === t ? " active" : ""}`}
            style={{ borderBottom: tab === t ? "3px solid var(--brand-gold)" : "3px solid transparent", marginBottom: -2 }}
            onClick={() => setTab(t)}>
            {t === "solicitudes" ? `Solicitudes${pending.length ? ` (${pending.length})` : ""}` :
             t === "agenda"      ? "Mi agenda" : "Historial"}
          </button>
        ))}
      </div>

      {result && (
        <div style={{ padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16, fontSize: 13,
          background: result.startsWith("✓") ? "var(--success-light)" : "var(--danger-light)",
          color:      result.startsWith("✓") ? "var(--success)"       : "var(--danger)" }}>
          {result}
        </div>
      )}

      {/* SOLICITUDES */}
      {tab === "solicitudes" && (
        pending.length === 0
          ? <div className="empty-state"><span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>📥</span><p>No hay solicitudes pendientes</p></div>
          : pending.map(r => (
            <RequestCard key={r.id} request={r} onConfirm={confirm} onReject={reject} />
          ))
      )}

      {/* AGENDA */}
      {tab === "agenda" && (
        <>
          <div style={{ padding: "12px 16px", background: "var(--brand-light)", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "var(--brand-mid)", marginBottom: 16 }}>
            <span style={{ fontSize: 20 }}>📅</span>
            <div><strong>Google Calendar integrado</strong><br /><span style={{ fontSize: 12, opacity: 0.8 }}>Turnos confirmados sincronizados automáticamente.</span></div>
          </div>

          {confirmed.length === 0
            ? <div className="empty-state"><span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>📆</span><p>No hay reuniones confirmadas</p></div>
            : confirmed.map(a => {
              const { full, time } = formatSlotDate(a.scheduledAt);
              return (
                <div key={a.id} className="appt-card">
                  <div className="appt-date-box">
                    <div className="day">{formatSlotDate(a.scheduledAt).day}</div>
                    <div className="month">{formatSlotDate(a.scheduledAt).month}</div>
                  </div>
                  <div className="appt-info">
                    <h4>{a.user?.name}</h4>
                    <p>{full} · {time} hs</p>
                    {a.reason && <p style={{ fontStyle: "italic" }}>{a.reason}</p>}
                    <div className="appt-actions" style={{ marginTop: 8 }}>
                      <button className="btn-sm" onClick={() => openMeetingModal(a)}>
                        Configurar reunión
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          }
        </>
      )}

      {/* HISTORIAL */}
      {tab === "historial" && (
        history.length === 0
          ? <div className="empty-state"><span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>🕐</span><p>El historial está vacío</p></div>
          : history.map(r => (
            <RequestCard key={r.id} request={r} onConfirm={() => {}} onReject={() => {}} />
          ))
      )}

      {/* Modal configurar reunión individual */}
      {meetingModal && (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && setMeetingModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div>
                <div className="modal-title">Configurar reunión</div>
                <div style={{ fontSize: 13, color: "var(--text-3)" }}>con {meetingModal.user?.name}</div>
              </div>
              <button className="modal-close" onClick={() => setMeetingModal(null)}>✕</button>
            </div>

            {/* Tipo */}
            <div className="field">
              <label>Tipo de reunión</label>
              <div style={{ display: "flex", gap: 8 }}>
                {(["VIRTUAL","PRESENCIAL","CANCELLED"] as MeetingType[]).map(t => (
                  <button key={t} onClick={() => setMeetType(t)} style={{
                    flex: 1, padding: "10px 6px",
                    border:      `2px solid ${meetType === t ? "var(--brand)" : "var(--border-mid)"}`,
                    borderRadius:"var(--radius-sm)",
                    background:  meetType === t ? "var(--brand-light)" : "var(--surface)",
                    cursor: "pointer", fontFamily: "inherit", fontSize: 12,
                    fontWeight: meetType === t ? 700 : 400,
                    color: meetType === t ? "var(--brand)" : "var(--text-2)",
                  }}>
                    {t === "VIRTUAL" ? "🖥️ Virtual" : t === "PRESENCIAL" ? "📍 Presencial" : "❌ Cancelar"}
                  </button>
                ))}
              </div>
            </div>

            {meetType !== "CANCELLED" && (
              <>
                <div className="field">
                  <label>Título / Encabezado</label>
                  <input value={meetTitle} onChange={e => setMeetTitle(e.target.value)}
                    placeholder={meetType === "VIRTUAL" ? "Ej: Reunión de seguimiento" : "Ej: Encuentro en sala de profesores"} />
                </div>
                <div className="field">
                  <label>{meetType === "VIRTUAL" ? "Link de acceso" : "Descripción y punto de encuentro"}</label>
                  {meetType === "VIRTUAL"
                    ? <input value={meetDetail} onChange={e => setMeetDetail(e.target.value)} placeholder="https://meet.google.com/..." type="url" />
                    : <textarea value={meetDetail} onChange={e => setMeetDetail(e.target.value)}
                        placeholder="Ej: Sala de reuniones, planta baja. Traer el boletín."
                        style={{ resize: "vertical", minHeight: 80 }} />
                  }
                </div>
              </>
            )}

            {meetType === "CANCELLED" && (
              <div className="field">
                <label>Justificación (opcional)</label>
                <textarea value={meetReason} onChange={e => setMeetReason(e.target.value)}
                  placeholder="Ej: Por inconvenientes de agenda se cancela la reunión..."
                  style={{ resize: "vertical", minHeight: 80 }} />
              </div>
            )}

            <div style={{ display: "flex", gap: 8 }}>
              <button style={{ flex: 1, padding: 10, border: "1.5px solid var(--border-mid)", borderRadius: "var(--radius-sm)", background: "none", cursor: "pointer", fontFamily: "inherit" }}
                onClick={() => setMeetingModal(null)}>
                Cancelar
              </button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={saveMeeting} disabled={saving}>
                {saving ? "Guardando..." : "Confirmar y notificar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
