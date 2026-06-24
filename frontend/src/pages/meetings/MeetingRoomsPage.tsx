// frontend/src/pages/meetings/MeetingRoomsPage.tsx
// Panel del tutor: crear salas, agregar participantes, definir tipo de reunión.

import { useState, useEffect } from "react";
import { apiClient } from "../../services/api";

type MeetingType    = "VIRTUAL" | "PRESENCIAL" | "CANCELLED";
type RoomStatus     = "OPEN" | "SCHEDULED" | "CANCELLED";

interface Participant { id: string; user: { id: string; name: string; email: string }; cancelledAt: string | null; }
interface Room {
  id: string; name: string; status: RoomStatus;
  meetingType: MeetingType | null; meetingTitle: string | null;
  meetingDetail: string | null; cancelReason: string | null;
  participants: Participant[];
  createdAt: string;
}
interface OverflowRequest { id: string; user: { id: string; name: string; email: string }; scheduledAt: string; reason: string | null; }

const STATUS_LABEL: Record<RoomStatus, string> = { OPEN: "Abierta", SCHEDULED: "Programada", CANCELLED: "Cancelada" };
const STATUS_CLASS: Record<RoomStatus, string> = { OPEN: "status-pending", SCHEDULED: "status-confirmed", CANCELLED: "status-cancelled" };

export function MeetingRoomsPage() {
  const [rooms,     setRooms]     = useState<Room[]>([]);
  const [overflow,  setOverflow]  = useState<OverflowRequest[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [newName,   setNewName]   = useState("");
  const [creating,  setCreating]  = useState(false);
  const [activeRoom,setActiveRoom]= useState<Room | null>(null);
  const [modal,     setModal]     = useState<"type" | "add" | null>(null);

  // Form para tipo de reunión
  const [meetType,   setMeetType]   = useState<MeetingType>("VIRTUAL");
  const [meetTitle,  setMeetTitle]  = useState("");
  const [meetDetail, setMeetDetail] = useState("");
  const [meetReason, setMeetReason] = useState("");
  const [saving,     setSaving]     = useState(false);
  const [result,     setResult]     = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const [r1, r2] = await Promise.all([
      apiClient.get("/meetings/rooms"),
      apiClient.get("/meetings/overflow"),
    ]);
    setRooms(r1.data.data);
    setOverflow(r2.data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const createRoom = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    await apiClient.post("/meetings/rooms", { name: newName.trim() });
    setNewName("");
    setCreating(false);
    load();
  };

  const addToRoom = async (roomId: string, userId: string) => {
    try {
      await apiClient.post(`/meetings/rooms/${roomId}/participants`, { userId });
      setResult("✓ Participante agregado");
      load();
    } catch (err: any) {
      setResult("✗ " + (err.response?.data?.error ?? "Error"));
    }
  };

  const setType = async () => {
    if (!activeRoom) return;
    setSaving(true);
    try {
      await apiClient.patch(`/meetings/rooms/${activeRoom.id}/type`, {
        type:   meetType,
        title:  meetTitle  || undefined,
        detail: meetDetail || undefined,
        reason: meetReason || undefined,
      });
      setResult("✓ Reunión configurada. Participantes notificados por mail.");
      setModal(null);
      load();
    } catch (err: any) {
      setResult("✗ " + (err.response?.data?.error ?? "Error"));
    } finally {
      setSaving(false);
    }
  };

  const openTypeModal = (room: Room) => {
    setActiveRoom(room);
    setMeetType("VIRTUAL");
    setMeetTitle(""); setMeetDetail(""); setMeetReason("");
    setResult(null);
    setModal("type");
  };

  if (loading) return <div className="content" style={{ textAlign: "center", paddingTop: 48, color: "var(--text-3)" }}>Cargando...</div>;

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Salas de reunión</div>
        <div className="section-subtitle">Creá grupos para coordinar reuniones con múltiples familias a la vez.</div>
      </div>

      {result && (
        <div style={{ padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16, fontSize: 13,
          background: result.startsWith("✓") ? "var(--success-light)" : "var(--danger-light)",
          color:      result.startsWith("✓") ? "var(--success)"       : "var(--danger)" }}>
          {result}
        </div>
      )}

      {/* Crear nueva sala */}
      <div style={{ background: "var(--surface)", border: "1.5px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 20, marginBottom: 24, boxShadow: "var(--shadow-sm)" }}>
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: "var(--brand)" }}>Nueva sala</div>
        <div style={{ display: "flex", gap: 10 }}>
          <input
            value={newName} onChange={e => setNewName(e.target.value)}
            placeholder='Ej: "Consultas 3° Grado" o "Reunión de padres Kinder"'
            onKeyDown={e => e.key === "Enter" && createRoom()}
            style={{ flex: 1, padding: "9px 14px", border: "1.5px solid var(--border-mid)", borderRadius: "var(--radius-sm)", fontFamily: "inherit", fontSize: 14 }}
          />
          <button className="btn-primary" style={{ width: "auto", padding: "9px 20px" }} onClick={createRoom} disabled={creating || !newName.trim()}>
            {creating ? "Creando..." : "Crear sala"}
          </button>
        </div>
      </div>

      {/* Solicitudes en horarios ocupados */}
      {overflow.length > 0 && (
        <div style={{ background: "var(--warning-light)", border: "1.5px solid rgba(176,125,0,0.2)", borderRadius: "var(--radius-lg)", padding: 20, marginBottom: 24 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: "var(--warning)" }}>
            📋 Solicitudes en horarios ocupados ({overflow.length})
          </div>
          <div style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 14 }}>
            Estas personas solicitaron un turno que ya estaba tomado. Podés agregarlas a una sala grupal.
          </div>
          {overflow.map(req => (
            <div key={req.id} style={{ background: "var(--surface)", borderRadius: "var(--radius-md)", padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{req.user.name}</div>
                <div style={{ fontSize: 12, color: "var(--text-3)" }}>{req.user.email}</div>
                {req.reason && <div style={{ fontSize: 12, color: "var(--text-3)", fontStyle: "italic" }}>{req.reason}</div>}
              </div>
              {rooms.filter(r => r.status !== "CANCELLED").length > 0 ? (
                <select
                  onChange={e => { if (e.target.value) addToRoom(e.target.value, req.user.id); }}
                  defaultValue=""
                  style={{ padding: "6px 10px", border: "1.5px solid var(--border-mid)", borderRadius: 6, fontFamily: "inherit", fontSize: 12 }}
                >
                  <option value="">Agregar a sala...</option>
                  {rooms.filter(r => r.status !== "CANCELLED").map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              ) : (
                <span style={{ fontSize: 11, color: "var(--text-3)" }}>Creá una sala primero</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Lista de salas */}
      {rooms.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>🏛️</span>
          <p>No se encontraron salas disponibles</p>
        </div>
      ) : rooms.map(room => (
        <div key={room.id} style={{ background: "var(--surface)", border: "1.5px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 20, marginBottom: 16, boxShadow: "var(--shadow-sm)" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14, gap: 12 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: "var(--brand)", marginBottom: 4 }}>{room.name}</div>
              <span className={`status-pill ${STATUS_CLASS[room.status]}`}>{STATUS_LABEL[room.status]}</span>
              {room.meetingType === "VIRTUAL" && room.meetingDetail && (
                <div style={{ marginTop: 8, fontSize: 13 }}>
                  🔗 <a href={room.meetingDetail} target="_blank" rel="noreferrer" style={{ color: "var(--brand-mid)" }}>{room.meetingTitle || "Link de reunión"}</a>
                </div>
              )}
              {room.meetingType === "PRESENCIAL" && room.meetingDetail && (
                <div style={{ marginTop: 8, fontSize: 13, padding: "8px 12px", background: "var(--brand-light)", borderRadius: 6 }}>
                  📍 {room.meetingTitle && <strong>{room.meetingTitle}: </strong>}{room.meetingDetail}
                </div>
              )}
              {room.meetingType === "CANCELLED" && (
                <div style={{ marginTop: 8, fontSize: 13, color: "var(--danger)" }}>
                  ❌ Cancelada{room.cancelReason ? ` — ${room.cancelReason}` : ""}
                </div>
              )}
            </div>
            {room.status !== "CANCELLED" && (
              <button className="btn-sm" onClick={() => openTypeModal(room)} style={{ whiteSpace: "nowrap" }}>
                Configurar reunión
              </button>
            )}
          </div>

          {/* Participantes */}
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
            Participantes ({room.participants.filter(p => !p.cancelledAt).length})
          </div>
          {room.participants.length === 0 ? (
            <div style={{ fontSize: 13, color: "var(--text-3)", fontStyle: "italic" }}>Sin participantes aún. Agregá desde las solicitudes de arriba.</div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {room.participants.map(p => (
                <div key={p.id} style={{
                  padding: "4px 12px", borderRadius: 20, fontSize: 12,
                  background: p.cancelledAt ? "var(--surface3)" : "var(--brand-light)",
                  color:      p.cancelledAt ? "var(--text-3)"   : "var(--brand-mid)",
                  border:     "1px solid var(--border)",
                  textDecoration: p.cancelledAt ? "line-through" : "none",
                }}>
                  {p.user.name}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Modal: configurar tipo de reunión */}
      {modal === "type" && activeRoom && (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Configurar reunión</div>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16 }}>
              Sala: <strong>{activeRoom.name}</strong> · {activeRoom.participants.filter(p => !p.cancelledAt).length} participantes serán notificados por mail.
            </div>

            {/* Tipo */}
            <div className="field">
              <label>Tipo de reunión</label>
              <div style={{ display: "flex", gap: 8 }}>
                {(["VIRTUAL","PRESENCIAL","CANCELLED"] as MeetingType[]).map(t => (
                  <button key={t} onClick={() => setMeetType(t)} style={{
                    flex: 1, padding: "10px 8px", border: `2px solid ${meetType === t ? "var(--brand)" : "var(--border-mid)"}`,
                    borderRadius: "var(--radius-sm)", background: meetType === t ? "var(--brand-light)" : "var(--surface)",
                    cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: meetType === t ? 700 : 400,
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
                  <input value={meetTitle} onChange={e => setMeetTitle(e.target.value)} placeholder={meetType === "VIRTUAL" ? "Ej: Reunión de seguimiento académico" : "Ej: Encuentro en sala de profesores"} />
                </div>
                <div className="field">
                  <label>{meetType === "VIRTUAL" ? "Link de acceso a la reunión" : "Descripción y punto de encuentro"}</label>
                  {meetType === "VIRTUAL"
                    ? <input value={meetDetail} onChange={e => setMeetDetail(e.target.value)} placeholder="https://meet.google.com/..." type="url" />
                    : <textarea value={meetDetail} onChange={e => setMeetDetail(e.target.value)} placeholder="Ej: Sala 2, edificio principal. Traer boletín." style={{ resize: "vertical", minHeight: 80 }} />
                  }
                </div>
              </>
            )}

            {meetType === "CANCELLED" && (
              <div className="field">
                <label>Justificación (opcional)</label>
                <textarea value={meetReason} onChange={e => setMeetReason(e.target.value)} placeholder="Ej: Por razones institucionales se reprograma la reunión..." style={{ resize: "vertical", minHeight: 80 }} />
              </div>
            )}

            {result && (
              <div style={{ padding: "8px 12px", borderRadius: 6, fontSize: 13, marginBottom: 12,
                background: result.startsWith("✓") ? "var(--success-light)" : "var(--danger-light)",
                color:      result.startsWith("✓") ? "var(--success)"       : "var(--danger)" }}>
                {result}
              </div>
            )}

            <div style={{ display: "flex", gap: 8 }}>
              <button style={{ flex: 1, padding: 10, border: "1.5px solid var(--border-mid)", borderRadius: "var(--radius-sm)", background: "none", cursor: "pointer", fontFamily: "inherit" }} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={setType} disabled={saving}>
                {saving ? "Guardando..." : "Confirmar y notificar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
