// frontend/src/pages/RegisterPage.tsx
// Página pública donde el tutor completa su registro usando el token del mail.

import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { apiClient } from "../services/api";

const SECTION_LABEL: Record<string, string> = {
  KINDER:         "Kinder",
  PRIMARIA:       "Escuela Primaria",
  SECUNDARIA:     "Escuela Secundaria",
  ADMINISTRACION: "Administración",
};

type Step = "loading" | "invalid" | "form" | "submitting" | "done";

export function RegisterPage() {
  const [params]   = useSearchParams();
  const navigate   = useNavigate();
  const token      = params.get("token") ?? "";

  const [step,     setStep]     = useState<Step>("loading");
  const [tutorData,setTutorData]= useState<{ name: string; email: string; section: string; jobTitle: string } | null>(null);
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [error,    setError]    = useState("");

  const INST = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";

  // Verificar token al cargar
  useEffect(() => {
    if (!token) { setStep("invalid"); return; }

    apiClient.get(`/invitations/verify/${token}`)
      .then(r => { setTutorData(r.data.data); setStep("form"); })
      .catch(() => setStep("invalid"));
  }, [token]);

  const handleSubmit = async () => {
    setError("");
    if (password.length < 8) { setError("La contraseña debe tener al menos 8 caracteres"); return; }
    if (password !== confirm) { setError("Las contraseñas no coinciden"); return; }

    setStep("submitting");
    try {
      await apiClient.post("/invitations/accept", { token, password });
      setStep("done");
      setTimeout(() => navigate("/login"), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error ?? "Error al completar el registro");
      setStep("form");
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">{INST.split(" ")[0]}</div>
        <div className="login-sub">Completar registro de tutor</div>

        {/* Cargando */}
        {step === "loading" && (
          <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-3)" }}>
            <div className="spinner" style={{ margin: "0 auto 12px" }} />
            Verificando invitación...
          </div>
        )}

        {/* Token inválido */}
        {step === "invalid" && (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontWeight: 600, marginBottom: 8, color: "var(--danger)" }}>
              Invitación inválida o expirada
            </div>
            <div style={{ fontSize: 13, color: "var(--text-3)" }}>
              El link puede haber expirado (48hs) o ya fue usado. Contactá al administrador para recibir una nueva invitación.
            </div>
          </div>
        )}

        {/* Formulario */}
        {(step === "form" || step === "submitting") && tutorData && (
          <>
            {/* Datos preasignados (solo lectura) */}
            <div style={{
              background: "var(--brand-light)", borderRadius: "var(--radius-sm)",
              padding: "12px 14px", marginBottom: 20, fontSize: 13, color: "var(--brand-mid)",
            }}>
              <div><strong>👤 {tutorData.name}</strong></div>
              <div>{tutorData.email}</div>
              <div>{tutorData.jobTitle} · {SECTION_LABEL[tutorData.section] ?? tutorData.section}</div>
            </div>

            <div className="field">
              <label>Elegí tu contraseña</label>
              <input
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={step === "submitting"}
              />
            </div>

            <div className="field">
              <label>Confirmá tu contraseña</label>
              <input
                type="password"
                placeholder="Repetí la contraseña"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                disabled={step === "submitting"}
              />
            </div>

            {error && (
              <div style={{
                padding: "8px 12px", background: "#fdf2f1", color: "#c0392b",
                borderRadius: 6, fontSize: 13, marginBottom: 12,
              }}>
                {error}
              </div>
            )}

            <button
              className="btn-primary"
              onClick={handleSubmit}
              disabled={step === "submitting" || !password || !confirm}
            >
              {step === "submitting" ? "Creando cuenta..." : "Completar registro"}
            </button>
          </>
        )}

        {/* Éxito */}
        {step === "done" && (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div className="success-icon" style={{ margin: "0 auto 16px" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>¡Registro completado!</div>
            <div style={{ fontSize: 13, color: "var(--text-3)" }}>
              Redirigiendo al login en unos segundos...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
