// frontend/src/pages/ForgotPasswordPage.tsx

import { useState, FormEvent } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../services/api";

export function ForgotPasswordPage() {
  const [email,   setEmail]   = useState("");
  const [sent,    setSent]    = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const INST = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await apiClient.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err: any) {
      setError(err.response?.data?.error ?? "Error al enviar el mail");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo-wrap">
          <img src="/logo.png" alt={INST} onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <div>
            <div className="login-logo">{INST}</div>
            <div className="login-sub">Recuperar contraseña</div>
          </div>
        </div>

        {sent ? (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📧</div>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 8, color: "var(--brand)" }}>
              Mail enviado
            </div>
            <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 20 }}>
              Si ese correo existe en el sistema, recibirás un link para restablecer tu contraseña. Revisá también la carpeta de spam.
            </div>
            <Link to="/login" style={{ fontSize: 13, color: "var(--brand-mid)" }}>← Volver al login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ fontSize: 14, color: "var(--text-2)", marginBottom: 20 }}>
              Ingresá tu correo institucional y te enviaremos un link para restablecer tu contraseña.
            </div>
            <div className="field">
              <label>Correo electrónico</label>
              <input
                type="email" required autoComplete="email"
                placeholder="usuario@wellspring.edu.ar"
                value={email} onChange={e => setEmail(e.target.value)}
              />
            </div>
            {error && (
              <div style={{ padding: "8px 12px", background: "var(--danger-light)", color: "var(--danger)", borderRadius: 6, fontSize: 13, marginBottom: 12 }}>
                {error}
              </div>
            )}
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? "Enviando..." : "Enviar link de recuperación"}
            </button>
            <div style={{ textAlign: "center", marginTop: 14 }}>
              <Link to="/login" style={{ fontSize: 12, color: "var(--text-3)", textDecoration: "none" }}>
                ← Volver al login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
