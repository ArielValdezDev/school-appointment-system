import { useState, FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks";

export function LoginPage() {
  const { login, isLoading } = useAuth();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const INST = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try { await login(email, password); }
    catch (err: any) { setError(err ?? "Credenciales incorrectas"); }
  };

  const quickFill = (preset: "user" | "tutor" | "admin") => {
    const map = {
      user:  { e: "maria.gomez@alumnos.wellspring.edu", p: "wellspring123" },
      tutor: { e: "ana.lopez@wellspring.edu",           p: "wellspring123" },
      admin: { e: "admin@wellspring.edu",               p: "wellspring123" },
    };
    setEmail(map[preset].e); setPassword(map[preset].p);
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div style={{ textAlign: "center", marginBottom: 20, paddingBottom: 20, borderBottom: "1px solid var(--border)" }}>
          <img src="/logo.png" alt={INST}
            style={{ height: 60, width: "auto", maxWidth: "100%" }}
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
        </div>
        <div className="login-sub" style={{ marginBottom: 20, textAlign: "center" }}>Sistema de Turnos Institucional</div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" type="email" required autoComplete="email"
              placeholder="usuario@wellspring.edu.ar"
              value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input id="password" type="password" required autoComplete="current-password"
              placeholder="••••••••"
              value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && (
            <div style={{ padding: "8px 12px", background: "var(--danger-light)", color: "var(--danger)", borderRadius: 6, fontSize: 13, marginBottom: 12, borderLeft: "3px solid var(--danger)" }}>
              {error}
            </div>
          )}
          <button className="btn-primary" type="submit" disabled={isLoading}>
            {isLoading ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <div style={{ marginTop: 20, padding: "14px 16px", background: "var(--brand-light)", borderRadius: "var(--radius-md)", textAlign: "center", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 13, color: "var(--brand-mid)", marginBottom: 8, fontWeight: 500 }}>
            ¿Sos una familia nueva?
          </div>
          <Link to="/registro-familia" style={{ display: "inline-block", padding: "8px 20px", background: "var(--brand)", color: "#fff", borderRadius: "var(--radius-sm)", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
            Crear cuenta con código de acceso →
          </Link>
        </div>

        <div style={{ textAlign: "center", marginTop: 12 }}>
          <Link to="/recuperar-password" style={{ fontSize: 12, color: "var(--text-3)", textDecoration: "none" }}>
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {import.meta.env.DEV && (
          <div className="demo-accounts">
            <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 8, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>Accesos demo</div>
            <button className="demo-chip" type="button" onClick={() => quickFill("user")}>👤 Padre/Alumno</button>
            <button className="demo-chip" type="button" onClick={() => quickFill("tutor")}>🎓 Docente</button>
            <button className="demo-chip" type="button" onClick={() => quickFill("admin")}>🏫 Admin</button>
          </div>
        )}
      </div>
    </div>
  );
}
