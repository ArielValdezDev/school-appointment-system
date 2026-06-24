// frontend/src/pages/admin/InvitePage.tsx
// Panel de administrador para invitar tutores, uno por uno o en masa (CSV).

import { useState, useRef } from "react";
import { apiClient } from "../../services/api";

type Section = "KINDER" | "PRIMARIA" | "SECUNDARIA" | "ADMINISTRACION";

interface TutorRow {
  email:    string;
  name:     string;
  section:  Section;
  jobTitle: string;
}

interface Invitation {
  id:        string;
  email:     string;
  name:      string;
  section:   Section;
  jobTitle:  string;
  status:    "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  expiresAt: string;
  createdAt: string;
}

const SECTIONS: { value: Section; label: string }[] = [
  { value: "KINDER",         label: "Kinder"             },
  { value: "PRIMARIA",       label: "Escuela Primaria"   },
  { value: "SECUNDARIA",     label: "Escuela Secundaria" },
  { value: "ADMINISTRACION", label: "Administración"     },
];

const STATUS_LABEL: Record<string, string> = {
  PENDING:  "Pendiente",
  ACCEPTED: "Aceptada",
  EXPIRED:  "Expirada",
  REVOKED:  "Revocada",
};

const STATUS_CLASS: Record<string, string> = {
  PENDING:  "status-pending",
  ACCEPTED: "status-confirmed",
  EXPIRED:  "status-cancelled",
  REVOKED:  "status-rejected",
};

const EMPTY_ROW: TutorRow = { email: "", name: "", section: "PRIMARIA", jobTitle: "" };

export function InvitePage() {
  const [tab,          setTab]          = useState<"single" | "bulk" | "list">("single");
  const [form,         setForm]         = useState<TutorRow>({ ...EMPTY_ROW });
  const [bulkRows,     setBulkRows]     = useState<TutorRow[]>([{ ...EMPTY_ROW }]);
  const [invitations,  setInvitations]  = useState<Invitation[]>([]);
  const [loading,      setLoading]      = useState(false);
  const [result,       setResult]       = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [bulkResult,   setBulkResult]   = useState<{ success: string[]; failed: { email: string; reason: string }[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Cargar lista de invitaciones ─────────────────────────────
  const loadInvitations = async () => {
    setLoading(true);
    try {
      const r = await apiClient.get("/invitations");
      setInvitations(r.data.data);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (t: "single" | "bulk" | "list") => {
    setTab(t);
    if (t === "list") loadInvitations();
    setResult(null);
    setBulkResult(null);
  };

  // ── Invitar uno ───────────────────────────────────────────────
  const handleSingleInvite = async () => {
    if (!form.email || !form.name || !form.jobTitle) {
      setResult({ type: "error", msg: "Completá todos los campos." });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      await apiClient.post("/invitations", form);
      setResult({ type: "success", msg: `✓ Invitación enviada a ${form.email}` });
      setForm({ ...EMPTY_ROW });
    } catch (err: any) {
      setResult({ type: "error", msg: err.response?.data?.error ?? "Error al enviar la invitación" });
    } finally {
      setLoading(false);
    }
  };

  // ── Invitar varios (tabla manual) ─────────────────────────────
  const handleBulkInvite = async () => {
    const valid = bulkRows.filter(r => r.email && r.name && r.jobTitle);
    if (!valid.length) {
      setResult({ type: "error", msg: "Completá al menos una fila." });
      return;
    }
    setLoading(true);
    setBulkResult(null);
    try {
      const r = await apiClient.post("/invitations/bulk", { tutors: valid });
      setBulkResult(r.data.data);
    } catch (err: any) {
      setResult({ type: "error", msg: err.response?.data?.error ?? "Error al enviar invitaciones" });
    } finally {
      setLoading(false);
    }
  };

  // ── Importar CSV ──────────────────────────────────────────────
  // Formato esperado: name,email,section,jobTitle (sin header o con header)
  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text  = ev.target?.result as string;
      const lines = text.trim().split("\n").filter(Boolean);
      const rows: TutorRow[] = [];

      for (const line of lines) {
        const parts = line.split(",").map(p => p.trim().replace(/^"|"$/g, ""));
        if (parts.length < 4) continue;
        // Saltar header si la primera columna no es un email
        if (!parts[1].includes("@")) continue;
        const [name, email, section, jobTitle] = parts;
        const sec = section.toUpperCase() as Section;
        if (!SECTIONS.find(s => s.value === sec)) continue;
        rows.push({ name, email, section: sec, jobTitle });
      }

      if (rows.length) {
        setBulkRows(rows);
        setResult({ type: "success", msg: `${rows.length} filas importadas del CSV` });
      } else {
        setResult({ type: "error", msg: "No se encontraron filas válidas. Verificá el formato." });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const updateBulkRow = (i: number, field: keyof TutorRow, value: string) =>
    setBulkRows(rows => rows.map((r, idx) => idx === i ? { ...r, [field]: value } : r));

  const addBulkRow    = () => setBulkRows(r => [...r, { ...EMPTY_ROW }]);
  const removeBulkRow = (i: number) => setBulkRows(r => r.filter((_, idx) => idx !== i));

  // ── Revocar / Reenviar ────────────────────────────────────────
  const handleRevoke = async (id: string) => {
    if (!confirm("¿Revocar esta invitación?")) return;
    await apiClient.patch(`/invitations/${id}/revoke`);
    loadInvitations();
  };

  const handleResend = async (id: string) => {
    await apiClient.patch(`/invitations/${id}/resend`);
    setResult({ type: "success", msg: "Invitación reenviada con nuevo link de 48hs" });
    loadInvitations();
  };

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Gestión de tutores</div>
        <div className="section-subtitle">
          Invitá docentes y administrativos. Recibirán un mail con un link para completar su registro.
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)", marginBottom: 24 }}>
        {(["single","bulk","list"] as const).map(t => (
          <button
            key={t}
            className={`nav-tab${tab === t ? " active" : ""}`}
            style={{ borderBottom: tab === t ? "2px solid var(--brand-mid)" : "2px solid transparent", marginBottom: -1 }}
            onClick={() => handleTabChange(t)}
          >
            {t === "single" ? "Invitar uno" : t === "bulk" ? "Invitar varios" : "Lista de invitaciones"}
          </button>
        ))}
      </div>

      {/* Alerta resultado */}
      {result && (
        <div style={{
          padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16, fontSize: 13,
          background: result.type === "success" ? "#e8f5ee" : "#fdf2f1",
          color:      result.type === "success" ? "#1a6640"  : "#c0392b",
          border:     `1px solid ${result.type === "success" ? "#b8dfc8" : "#f5c6c2"}`,
        }}>
          {result.msg}
        </div>
      )}

      {/* ── TAB: INVITAR UNO ─────────────────────────────────── */}
      {tab === "single" && (
        <div style={{ maxWidth: 480 }}>
          <div className="field">
            <label>Nombre completo</label>
            <input
              type="text" placeholder="Ana López"
              value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>Correo institucional</label>
            <input
              type="email" placeholder="ana.lopez@wellspring.edu"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>Sección</label>
            <select value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value as Section }))}>
              {SECTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Cargo / Materia</label>
            <input
              type="text" placeholder="Docente de Matemáticas"
              value={form.jobTitle} onChange={e => setForm(f => ({ ...f, jobTitle: e.target.value }))}
            />
          </div>
          <button className="btn-primary" onClick={handleSingleInvite} disabled={loading}>
            {loading ? "Enviando..." : "Enviar invitación"}
          </button>
        </div>
      )}

      {/* ── TAB: INVITAR VARIOS ──────────────────────────────── */}
      {tab === "bulk" && (
        <>
          {/* Botones de acción bulk */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            <button
              className="filter-btn"
              onClick={() => fileRef.current?.click()}
            >
              📂 Importar CSV
            </button>
            <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={handleCSV} />

            <a
              href="data:text/csv;charset=utf-8,name,email,section,jobTitle%0AJuan Pérez,j.perez@wellspring.edu.ar,PRIMARIA,Docente de Lengua"
              download="plantilla_tutores.csv"
              className="filter-btn"
              style={{ textDecoration: "none" }}
            >
              ⬇ Descargar plantilla CSV
            </a>

            <button className="filter-btn" onClick={addBulkRow}>+ Agregar fila</button>
          </div>

          {/* Formato CSV */}
          <div style={{
            padding: "10px 14px", background: "var(--brand-light)", borderRadius: "var(--radius-sm)",
            fontSize: 12, color: "var(--brand-mid)", marginBottom: 16,
          }}>
            <strong>Formato CSV:</strong> name, email, section, jobTitle<br />
            Secciones válidas: KINDER · PRIMARIA · SECUNDARIA · ADMINISTRACION
          </div>

          {/* Tabla de filas */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--border)" }}>
                  {["Nombre", "Email", "Sección", "Cargo"].map(h => (
                    <th key={h} style={{ padding: "8px 10px", textAlign: "left", color: "var(--text-2)", fontWeight: 600 }}>{h}</th>
                  ))}
                  <th style={{ width: 40 }}></th>
                </tr>
              </thead>
              <tbody>
                {bulkRows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "6px 4px" }}>
                      <input
                        value={row.name} placeholder="Nombre"
                        onChange={e => updateBulkRow(i, "name", e.target.value)}
                        style={{ width: "100%", padding: "5px 8px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 13, fontFamily: "inherit" }}
                      />
                    </td>
                    <td style={{ padding: "6px 4px" }}>
                      <input
                        value={row.email} placeholder="email@inst.edu" type="email"
                        onChange={e => updateBulkRow(i, "email", e.target.value)}
                        style={{ width: "100%", padding: "5px 8px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 13, fontFamily: "inherit" }}
                      />
                    </td>
                    <td style={{ padding: "6px 4px" }}>
                      <select
                        value={row.section}
                        onChange={e => updateBulkRow(i, "section", e.target.value)}
                        style={{ width: "100%", padding: "5px 8px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 13, fontFamily: "inherit" }}
                      >
                        {SECTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: "6px 4px" }}>
                      <input
                        value={row.jobTitle} placeholder="Cargo"
                        onChange={e => updateBulkRow(i, "jobTitle", e.target.value)}
                        style={{ width: "100%", padding: "5px 8px", border: "1px solid var(--border-mid)", borderRadius: 6, fontSize: 13, fontFamily: "inherit" }}
                      />
                    </td>
                    <td style={{ padding: "6px 4px", textAlign: "center" }}>
                      <button
                        onClick={() => removeBulkRow(i)}
                        style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: 16 }}
                      >✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            className="btn-primary"
            style={{ marginTop: 16, width: "auto", padding: "10px 24px" }}
            onClick={handleBulkInvite}
            disabled={loading}
          >
            {loading ? "Enviando..." : `Enviar ${bulkRows.filter(r => r.email).length} invitaciones`}
          </button>

          {/* Resultado bulk */}
          {bulkResult && (
            <div style={{ marginTop: 16 }}>
              {bulkResult.success.length > 0 && (
                <div style={{ padding: "10px 14px", background: "#e8f5ee", borderRadius: "var(--radius-sm)", marginBottom: 8, fontSize: 13, color: "#1a6640" }}>
                  ✓ {bulkResult.success.length} invitaciones enviadas correctamente
                </div>
              )}
              {bulkResult.failed.length > 0 && (
                <div style={{ padding: "10px 14px", background: "#fdf2f1", borderRadius: "var(--radius-sm)", fontSize: 13, color: "#c0392b" }}>
                  ✗ {bulkResult.failed.length} fallidas:<br />
                  {bulkResult.failed.map(f => <div key={f.email}>• {f.email}: {f.reason}</div>)}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ── TAB: LISTA ───────────────────────────────────────── */}
      {tab === "list" && (
        <>
          {loading ? (
            <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-3)" }}>Cargando...</div>
          ) : invitations.length === 0 ? (
            <div className="empty-state">
              <span style={{ fontSize: 36, display: "block", marginBottom: 12, opacity: 0.3 }}>📨</span>
              <p>No hay invitaciones enviadas aún</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--border)" }}>
                    {["Nombre", "Email", "Sección", "Cargo", "Estado", "Acciones"].map(h => (
                      <th key={h} style={{ padding: "8px 10px", textAlign: "left", color: "var(--text-2)", fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invitations.map(inv => (
                    <tr key={inv.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px" }}>{inv.name}</td>
                      <td style={{ padding: "10px", color: "var(--text-2)" }}>{inv.email}</td>
                      <td style={{ padding: "10px" }}>{SECTIONS.find(s => s.value === inv.section)?.label}</td>
                      <td style={{ padding: "10px", color: "var(--text-2)" }}>{inv.jobTitle}</td>
                      <td style={{ padding: "10px" }}>
                        <span className={`status-pill ${STATUS_CLASS[inv.status]}`}>
                          {STATUS_LABEL[inv.status]}
                        </span>
                      </td>
                      <td style={{ padding: "10px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          {inv.status === "PENDING" && (
                            <>
                              <button className="btn-sm" onClick={() => handleResend(inv.id)}>Reenviar</button>
                              <button className="btn-sm danger" onClick={() => handleRevoke(inv.id)}>Revocar</button>
                            </>
                          )}
                          {inv.status === "EXPIRED" && (
                            <button className="btn-sm" onClick={() => handleResend(inv.id)}>Renovar</button>
                          )}
                          {inv.status === "ACCEPTED" && (
                            <span style={{ fontSize: 12, color: "var(--text-3)" }}>—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
