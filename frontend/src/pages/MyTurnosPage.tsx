import { useAppointments } from "../hooks";
import { AppointmentCard } from "../components/appointments/AppointmentCard";

export function MyTurnosPage() {
  const { appointments, loading, refetch } = useAppointments();

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Mis turnos</div>
        <div className="section-subtitle">Historial y estado de tus solicitudes de reunión</div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: "var(--text-3)" }}>
          <div className="spinner" style={{ margin: "0 auto 12px" }} />
          Cargando...
        </div>
      ) : appointments.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>📅</span>
          <p>Todavía no tenés turnos solicitados</p>
          <p style={{ marginTop: 6 }}>
            <a href="/explorar" style={{ color: "var(--brand-mid)" }}>Explorar tutores →</a>
          </p>
        </div>
      ) : (
        <div className="appointment-list">
          {appointments.map(a => (
            <AppointmentCard key={a.id} appointment={a} onCancelled={refetch} />
          ))}
        </div>
      )}
    </div>
  );
}
