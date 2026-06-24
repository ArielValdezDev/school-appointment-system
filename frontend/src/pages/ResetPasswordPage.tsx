// frontend/src/pages/ResetPasswordPage.tsx

import { useState, useEffect, FormEvent } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { apiClient } from "../services/api";

type Step = "loading" | "invalid" | "form" | "submitting" | "done";

export function ResetPasswordPage() {
  const [params]   = useSearchParams();
  const navigate   = useNavigate();
  const token      = params.get("token") ?? "";

  const [step,     setStep]     = useState<Step>("loading");
  const [userData, setUserData] = useState<{ name: string; email: string } | null>(null);
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [error,    setError]    = useState("");
  const INST = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";

  useEffect(() => {
    if (!token) { setStep("invalid"); return; }
    apiClient.get(`/auth/reset-password/verify/${token}`)
      .then(r => { setUserData(r.data.data); setStep("form"); })
      .catch(() => setStep("invalid"));
  }, [token]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm)  { setError("Las contraseñas no coinciden"); return; }
    if (password.length < 8)   { setError("Mínimo 8 caracteres"); return; }

    setStep("submitting");
    try {
      await apiClient.post("/auth/reset-password", { token, password });
      setStep("done");
      setTimeout(() => navigate("/login"), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error ?? "Error al restablecer");
      setStep("form");
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo-wrap">
          <img src="/logo.png" alt={INST} onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <div>
            <div className="login-logo">{INST}</div>
            <div className="login-sub">Nueva contraseña</div>
          </div>
        </div>

        {step === "loading" && (
          <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-3)" }}>
            <div className="spinner" style={{ margin: "0 auto 12px" }} />
            Verificando link...
          </div>
        )}

        {step === "invalid" && (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontWeight: 600, color: "var(--danger)", marginBottom: 8 }}>Link inválido o expirado</div>
            <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 16 }}>
              El link expiró (1 hora) o ya fue usado. Solicitá uno nuevo.
            </div>
            <Link to="/recuperar-password" style={{ color: "var(--brand-mid)", fontSize: 13 }}>
              Solicitar nuevo link →
            </Link>
          </div>
        )}

        {(step === "form" || step === "submitting") && userData && (
          <form onSubmit={handleSubmit}>
            <div style={{ padding: "10px 14px", background: "var(--brand-light)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--brand-mid)", marginBottom: 18 }}>
              <strong>{userData.name}</strong><br />
              <span style={{ opacity: 0.8 }}>{userData.email}</span>
            </div>
            <div className="field">
              <label>Nueva contraseña</label>
              <input type="password" required placeholder="Mínimo 8 caracteres" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="field">
              <label>Confirmar contraseña</label>
              <input type="password" required placeholder="Repetí la contraseña" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
            </div>
            {error && (
              <div style={{ padding: "8px 12px", background: "var(--danger-light)", color: "var(--danger)", borderRadius: 6, fontSize: 13, marginBottom: 12 }}>
                {error}
              </div>
            )}
            <button className="btn-primary" type="submit" disabled={step === "submitting"}>
              {step === "submitting" ? "Guardando..." : "Establecer nueva contraseña"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div className="success-icon" style={{ margin: "0 auto 16px" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>¡Contraseña actualizada!</div>
            <div style={{ fontSize: 13, color: "var(--text-3)" }}>Redirigiendo al login...</div>
          </div>
        )}
      </div>
    </div>
  );
}
