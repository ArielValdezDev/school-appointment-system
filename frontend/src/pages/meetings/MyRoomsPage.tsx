// frontend/src/pages/meetings/MyRoomsPage.tsx
// Vista del usuario: salas en las que participa y opción de cancelar con justificación.

import { useState, useEffect } from "react";
import { apiClient } from "../../services/api";

type MeetingType = "VIRTUAL" | "PRESENCIAL" | "CANCELLED";
type RoomStatus  = "OPEN" | "SCHEDULED" | "CANCELLED";

interface Room {
  id: string; name: string; status: RoomStatus;
  meetingType: MeetingType | null;
  meetingTitle: string | null; meetingDetail: string | null;
  tutor: { name: string; jobTitle: string | null };
  participants: { cancelledAt: string | null; cancelReason: string | null }[];
}

export function MyRoomsPage() {
  const [rooms,       setRooms]       = useState<Room[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [leavingRoom, setLeavingRoom] = useState<string | null>(null);
  const [reason,      setReason]      = useState("");
  const [saving,      setSaving]      = useState(false);

  const load = async () => {
    setLoading(true);
    const r = await apiClient.get("/meetings/my-rooms");
    setRooms(r.data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const leave = async () => {
    if (!leavingRoom) return;
    setSaving(true);
    await apiClient.patch(`/meetings/my-rooms/${leavingRoom}/leave`, { reason: reason || undefined });
    setLeavingRoom(null);
    setReason("");
    setSaving(false);
    load();
  };

  if (loading) return <div className="content" style={{ textAlign: "center", paddingTop: 48, color: "var(--text-3)" }}>Cargando...</div>;

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Mis salas de reunión</div>
        <div className="section-subtitle">Reuniones grupales en las que participás.</div>
      </div>

      {rooms.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>🏛️</span>
          <p>No estás en ninguna sala de reunión</p>
        </div>
      ) : rooms.map(room => {
        const myParticipation = room.participants[0];
        const cancelled       = !!myParticipation?.cancelledAt;

        return (
          <div key={room.id} style={{
            background: "var(--surface)", border: "1.5px solid var(--border)",
            borderRadius: "var(--radius-lg)", padding: 20, marginBottom: 16,
            boxShadow: "var(--shadow-sm)", opacity: cancelled ? 0.6 : 1,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: "var(--brand)", marginBottom: 4 }}>{room.name}</div>
                <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 10 }}>
                  {room.tutor.name}{room.tutor.jobTitle ? ` — ${room.tutor.jobTitle}` : ""}
                </div>

                {/* Estado de la reunión */}
                {room.status === "OPEN" && (
                  <div style={{ padding: "10px 14px", background: "var(--warning-light)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--warning)" }}>
                    ⏳ El docente aún no definió el formato de la reunión.
                  </div>
                )}

                {room.meetingType === "VIRTUAL" && (
                  <div style={{ padding: "12px 16px", background: "var(--brand-light)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--brand)", marginBottom: 6 }}>
                      🖥️ {room.meetingTitle || "Reunión virtual"}
                    </div>
                    {room.meetingDetail && (
                      <a href={room.meetingDetail} target="_blank" rel="noreferrer"
                        style={{ display: "inline-block", padding: "8px 18px", background: "var(--brand)", color: "#fff", borderRadius: "var(--radius-sm)", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                        Unirse a la reunión →
                      </a>
                    )}
                  </div>
                )}

                {room.meetingType === "PRESENCIAL" && (
                  <div style={{ padding: "12px 16px", background: "var(--brand-light)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--brand)", marginBottom: 4 }}>
                      📍 {room.meetingTitle || "Reunión presencial"}
                    </div>
                    {room.meetingDetail && <div style={{ fontSize: 13, color: "var(--text-2)" }}>{room.meetingDetail}</div>}
                  </div>
                )}

                {room.meetingType === "CANCELLED" && (
                  <div style={{ padding: "10px 14px", background: "var(--danger-light)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--danger)" }}>
                    ❌ Reunión cancelada por el docente
                  </div>
                )}

                {cancelled && (
                  <div style={{ marginTop: 8, padding: "8px 12px", background: "var(--surface3)", borderRadius: 6, fontSize: 12, color: "var(--text-3)" }}>
                    Cancelaste tu participación{myParticipation.cancelReason ? `: "${myParticipation.cancelReason}"` : ""}
                  </div>
                )}
              </div>

              {!cancelled && room.status !== "CANCELLED" && (
                <button className="btn-sm danger" onClick={() => { setLeavingRoom(room.id); setReason(""); }}>
                  Cancelar
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Modal cancelar participación */}
      {leavingRoom && (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && setLeavingRoom(null)}>
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <div className="modal-title">Cancelar participación</div>
              <button className="modal-close" onClick={() => setLeavingRoom(null)}>✕</button>
            </div>
            <p style={{ fontSize: 14, color: "var(--text-2)", marginBottom: 14 }}>
              ¿Cancelás tu participación en esta sala? El docente será notificado.
            </p>
            <div className="field">
              <label>Motivo (opcional)</label>
              <textarea
                value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Ej: No puedo asistir en ese horario..."
                style={{ resize: "vertical", minHeight: 80 }}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button style={{ flex: 1, padding: 10, border: "1.5px solid var(--border-mid)", borderRadius: "var(--radius-sm)", background: "none", cursor: "pointer", fontFamily: "inherit" }} onClick={() => setLeavingRoom(null)}>
                Volver
              </button>
              <button style={{ flex: 1, padding: 10, border: "none", borderRadius: "var(--radius-sm)", background: "var(--danger)", color: "#fff", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }} onClick={leave} disabled={saving}>
                {saving ? "Cancelando..." : "Confirmar cancelación"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
