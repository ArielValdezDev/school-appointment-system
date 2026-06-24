// frontend/src/pages/admin/CodesPage.tsx
// El admin gestiona los códigos de acceso para el registro de familias.

import { useState, useEffect } from "react";
import { apiClient } from "../../services/api";

interface RegCode {
  id:         string;
  code:       string;
  active:     boolean;
  expiresAt:  string | null;
  usageCount: number;
  createdAt:  string;
  createdBy:  { name: string };
}

export function CodesPage() {
  const [codes,      setCodes]      = useState<RegCode[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [generating, setGenerating] = useState(false);
  const [expDays,    setExpDays]    = useState<string>("");
  const [copied,     setCopied]     = useState<string | null>(null);
  const INST = (import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School");
  const FRONTEND_URL = window.location.origin;

  const load = async () => {
    setLoading(true);
    try {
      const r = await apiClient.get("/registration/codes");
      setCodes(r.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const generate = async () => {
    setGenerating(true);
    try {
      await apiClient.post("/registration/codes", {
        expiresInDays: expDays ? Number(expDays) : undefined,
      });
      setExpDays("");
      load();
    } finally {
      setGenerating(false);
    }
  };

  const toggle = async (id: string, active: boolean) => {
    await apiClient.patch(`/registration/codes/${id}/toggle`, { active });
    load();
  };

  const deleteCode = async (id: string, code: string) => {
    if (!confirm(`¿Eliminar el código ${code}?`)) return;
    await apiClient.delete(`/registration/codes/${id}`);
    load();
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const registrationLink = (code: string) => `${FRONTEND_URL}/registro-familia?code=${code}`;

  const isExpired = (expiresAt: string | null) =>
    expiresAt ? new Date(expiresAt) < new Date() : false;

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Códigos de acceso</div>
        <div className="section-subtitle">
          Generá códigos para que las familias puedan registrarse. Compartí el link directo o solo el código.
        </div>
      </div>

      {/* Generar nuevo código */}
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: "20px", marginBottom: 24,
      }}>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Generar nuevo código</div>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
              Expira en (días) — opcional
            </label>
            <input
              type="number" min={1} max={365}
              placeholder="Sin vencimiento"
              value={expDays}
              onChange={e => setExpDays(e.target.value)}
              style={{ width: 180, padding: "8px 12px", border: "1px solid var(--border-mid)", borderRadius: "var(--radius-sm)", fontFamily: "inherit", fontSize: 13 }}
            />
          </div>
          <button
            className="btn-primary"
            style={{ width: "auto", padding: "10px 24px" }}
            onClick={generate}
            disabled={generating}
          >
            {generating ? "Generando..." : "Generar código"}
          </button>
        </div>
      </div>

      {/* Lista de códigos */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-3)" }}>Cargando...</div>
      ) : codes.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 36, display: "block", marginBottom: 12, opacity: 0.3 }}>🔑</span>
          <p>No hay códigos generados aún</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {codes.map(c => {
            const expired = isExpired(c.expiresAt);
            const status  = !c.active ? "Desactivado" : expired ? "Expirado" : "Activo";
            const statusClass = !c.active || expired ? "status-cancelled" : "status-confirmed";

            return (
              <div key={c.id} style={{
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--radius-lg)", padding: "18px",
                opacity: (!c.active || expired) ? 0.7 : 1,
              }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ flex: 1 }}>
                    {/* Código grande */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                      <span style={{
                        fontFamily: "monospace", fontSize: 22, fontWeight: 700,
                        color: "var(--brand)", letterSpacing: "0.1em",
                      }}>
                        {c.code}
                      </span>
                      <span className={`status-pill ${statusClass}`}>{status}</span>
                    </div>

                    {/* Metadata */}
                    <div style={{ fontSize: 12, color: "var(--text-3)", display: "flex", gap: 16, flexWrap: "wrap" }}>
                      <span>Usos: <strong>{c.usageCount}</strong></span>
                      {c.expiresAt && (
                        <span>Vence: <strong>{new Date(c.expiresAt).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" })}</strong></span>
                      )}
                      <span>Creado por: <strong>{c.createdBy.name}</strong></span>
                    </div>

                    {/* Link de registro */}
                    {c.active && !expired && (
                      <div style={{
                        marginTop: 10, padding: "8px 12px", background: "var(--surface2)",
                        borderRadius: "var(--radius-sm)", fontSize: 12, color: "var(--text-2)",
                        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
                      }}>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                          🔗 {registrationLink(c.code)}
                        </span>
                        <button
                          onClick={() => copyToClipboard(registrationLink(c.code), c.id + "_link")}
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--brand-mid)", whiteSpace: "nowrap", fontFamily: "inherit" }}
                        >
                          {copied === c.id + "_link" ? "✓ Copiado" : "Copiar link"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Acciones */}
                  <div style={{ display: "flex", gap: 6, flexDirection: "column", minWidth: 110 }}>
                    <button
                      className="btn-sm"
                      onClick={() => copyToClipboard(c.code, c.id)}
                    >
                      {copied === c.id ? "✓ Copiado" : "Copiar código"}
                    </button>
                    {!expired && (
                      <button
                        className="btn-sm"
                        onClick={() => toggle(c.id, !c.active)}
                      >
                        {c.active ? "Desactivar" : "Activar"}
                      </button>
                    )}
                    <button
                      className="btn-sm danger"
                      onClick={() => deleteCode(c.id, c.code)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Info de uso */}
      <div style={{
        marginTop: 24, padding: "14px 16px", background: "var(--brand-light)",
        borderRadius: "var(--radius-md)", fontSize: 13, color: "var(--brand-mid)",
      }}>
        <strong>¿Cómo compartirlo?</strong><br />
        <span style={{ opacity: 0.85 }}>
          Podés compartir el <strong>link directo</strong> (ya tiene el código incluido) o solo el <strong>código</strong> para que las familias lo ingresen manualmente en la pantalla de registro. El link de registro es: <strong>{FRONTEND_URL}/registro-familia</strong>
        </span>
      </div>
    </div>
  );
}
