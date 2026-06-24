import { useState } from "react";
import type { Appointment } from "../../services/api";
import { getInitials, formatSlotDate, STATUS_LABEL, STATUS_CLASS } from "../../types";

interface Props {
  request:   Appointment;
  onConfirm: (id: string) => Promise<void>;
  onReject:  (id: string) => Promise<void>;
  onCancel?: (id: string) => void;
}

export function RequestCard({ request: r, onConfirm, onReject, onCancel }: Props) {
  const { full, time } = formatSlotDate(r.scheduledAt);
  const initials   = r.user ? getInitials(r.user.name) : "?";
  const isPending  = r.status === "PENDING";
  const isConfirmed= r.status === "CONFIRMED";
  const [loading, setLoading] = useState<"confirm" | "reject" | null>(null);
  const [done,    setDone]    = useState<"confirmed" | "rejected" | null>(null);

  const handleConfirm = async () => {
    setLoading("confirm");
    try { await onConfirm(r.id); setDone("confirmed"); }
    finally { setLoading(null); }
  };

  const handleReject = async () => {
    setLoading("reject");
    try { await onReject(r.id); setDone("rejected"); }
    finally { setLoading(null); }
  };

  return (
    <div className={`request-card${isPending ? " new-req" : ""}`}>
      <div className="avatar" style={{ background: "var(--brand-accent)", flexShrink: 0 }}>
        {initials}
      </div>

      <div className="req-info">
        <h4>
          {r.user?.name}
          {isPending && !done && (
            <span style={{ background: "var(--brand-light)", color: "var(--brand-mid)", borderRadius: 20, padding: "1px 7px", fontSize: 10, marginLeft: 6 }}>
              Nuevo
            </span>
          )}
        </h4>
        <p>{full} · {time} hs</p>
        {r.reason && <p style={{ fontStyle: "italic" }}>{r.reason}</p>}

        {(done || !isPending) && (
          <div style={{ marginTop: 6 }}>
            <span className={`status-pill ${STATUS_CLASS[done === "confirmed" ? "CONFIRMED" : done === "rejected" ? "REJECTED" : r.status]}`}>
              {done === "confirmed" ? "✓ Confirmado" : done === "rejected" ? "✗ Rechazado" : STATUS_LABEL[r.status]}
            </span>
          </div>
        )}
      </div>

      {isPending && !done && (
        <div className="req-actions">
          <button className="btn-accept" onClick={handleConfirm} disabled={!!loading}>
            {loading === "confirm" ? "..." : "✓ Confirmar"}
          </button>
          <button className="btn-reject" onClick={handleReject} disabled={!!loading}>
            {loading === "reject" ? "..." : "✕ Rechazar"}
          </button>
        </div>
      )}

      {isConfirmed && onCancel && (
        <div className="req-actions">
          <button className="btn-sm danger" onClick={() => onCancel(r.id)}>Dar de baja</button>
        </div>
      )}
    </div>
  );
}
