// frontend/src/pages/RegisterUserPage.tsx
// Registro público para padres/alumnos.
// Requiere mail institucional + código de acceso provisto por la institución.

import { useState, useEffect, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../services/api";

type Step = "form" | "submitting" | "done";

export function RegisterUserPage() {
  const navigate  = useNavigate();
  const INST      = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";
  const DOMAIN    = import.meta.env.VITE_INSTITUTION_DOMAIN ?? "wellspring.edu.ar";

  const [step,         setStep]         = useState<Step>("form");
  const [name,         setName]         = useState("");
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [confirmPass,  setConfirmPass]  = useState("");
  const [code,         setCode]         = useState("");
  const [codeValid,    setCodeValid]    = useState<boolean | null>(null);
  const [codeChecking, setCodeChecking] = useState(false);
  const [error,        setError]        = useState("");

  // Verificar código en tiempo real con debounce
  useEffect(() => {
    if (code.length < 4) { setCodeValid(null); return; }
    const timer = setTimeout(async () => {
      setCodeChecking(true);
      try {
        const r = await apiClient.get(`/registration/verify/${code.toUpperCase().trim()}`);
        setCodeValid(r.data.data.valid);
      } catch {
        setCodeValid(false);
      } finally {
        setCodeChecking(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [code]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPass) { setError("Las contraseñas no coinciden"); return; }
    if (password.length < 8)      { setError("La contraseña debe tener al menos 8 caracteres"); return; }
    if (!codeValid)               { setError("El código de acceso no es válido"); return; }

    setStep("submitting");
    try {
      await apiClient.post("/registration/register", { name, email, password, code: code.toUpperCase().trim() });
      setStep("done");
      setTimeout(() => navigate("/login"), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error ?? "Error al registrarse");
      setStep("form");
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">{INST.split(" ")[0]}</div>
        <div className="login-sub">Crear cuenta de familia</div>

        {step === "done" ? (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div className="success-icon" style={{ margin: "0 auto 16px" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>¡Cuenta creada!</div>
            <div style={{ fontSize: 13, color: "var(--text-3)" }}>Redirigiendo al login...</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Nombre completo</label>
              <input
                type="text" required autoComplete="name"
                placeholder="Ej: María Gómez"
                value={name} onChange={e => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Correo institucional</label>
              <input
                type="email" required autoComplete="email"
                placeholder={`usuario@${DOMAIN}`}
                value={email} onChange={e => setEmail(e.target.value)}
              />
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                Debe ser un correo @{DOMAIN}
              </div>
            </div>

            <div className="field">
              <label>Contraseña</label>
              <input
                type="password" required autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                value={password} onChange={e => setPassword(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Confirmar contraseña</label>
              <input
                type="password" required autoComplete="new-password"
                placeholder="Repetí la contraseña"
                value={confirmPass} onChange={e => setConfirmPass(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Código de acceso institucional</label>
              <div style={{ position: "relative" }}>
                <input
                  type="text" required
                  placeholder="Ej: WELLS-A3F2"
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  style={{
                    width: "100%", padding: "10px 36px 10px 14px",
                    border: `1px solid ${codeValid === true ? "var(--brand-accent)" : codeValid === false ? "var(--danger)" : "var(--border-mid)"}`,
                    borderRadius: "var(--radius-sm)", fontFamily: "inherit", fontSize: 14,
                    outline: "none", letterSpacing: "0.1em", fontWeight: 600,
                  }}
                />
                <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", fontSize: 16 }}>
                  {codeChecking ? "⏳" : codeValid === true ? "✅" : codeValid === false ? "❌" : ""}
                </span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                Pedí este código a la administración de {INST}
              </div>
            </div>

            {error && (
              <div style={{ padding: "8px 12px", background: "#fdf2f1", color: "#c0392b", borderRadius: 6, fontSize: 13, marginBottom: 12 }}>
                {error}
              </div>
            )}

            <button
              className="btn-primary"
              type="submit"
              disabled={step === "submitting" || !name || !email || !password || !confirmPass || !codeValid}
            >
              {step === "submitting" ? "Creando cuenta..." : "Crear cuenta"}
            </button>

            <div style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "var(--text-3)" }}>
              ¿Ya tenés cuenta? <Link to="/login" style={{ color: "var(--brand-mid)" }}>Iniciá sesión</Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
