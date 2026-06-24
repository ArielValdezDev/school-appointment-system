// frontend/src/pages/NotFoundPage.tsx

import { Link } from "react-router-dom";
import { useAuthStore } from "../store";

export function NotFoundPage() {
  const user = useAuthStore(s => s.user);
  const INST = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";
  const home = user
    ? user.role === "USER"  ? "/explorar"
    : user.role === "TUTOR" ? "/panel"
    : "/admin/invitar"
    : "/login";

  return (
    <div className="login-wrap">
      <div className="login-card" style={{ textAlign: "center" }}>
        <img
          src="/logo.png" alt={INST}
          style={{ height: 52, width: "auto", marginBottom: 20 }}
          onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
        <div style={{
          fontSize: 72, fontFamily: "'Playfair Display', serif",
          color: "var(--brand)", lineHeight: 1, marginBottom: 8,
        }}>
          404
        </div>
        <div style={{ fontWeight: 600, fontSize: 18, color: "var(--brand)", marginBottom: 8 }}>
          Página no encontrada
        </div>
        <div style={{ fontSize: 14, color: "var(--text-3)", marginBottom: 28 }}>
          La página que buscás no existe o fue movida.
        </div>
        <Link to={home} className="btn-primary" style={{ textDecoration: "none", display: "inline-block", width: "auto", padding: "10px 28px" }}>
          ← Volver al inicio
        </Link>
      </div>
    </div>
  );
}
