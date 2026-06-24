// frontend/src/pages/admin/UsersPage.tsx
// Panel de gestión de usuarios para el administrador.

import { useState, useEffect, useCallback } from "react";
import { apiClient } from "../../services/api";

type Role    = "USER" | "TUTOR" | "ADMIN";
type Section = "KINDER" | "PRIMARIA" | "SECUNDARIA" | "ADMINISTRACION";

interface User {
  id:        string;
  name:      string;
  email:     string;
  role:      Role;
  section:   Section | null;
  jobTitle:  string | null;
  deletedAt: string | null;
  createdAt: string;
  _count:    { appointmentsAsUser: number; appointmentsAsTutor: number };
}

interface EditForm {
  name:     string;
  email:    string;
  role:     Role;
  section:  Section | "";
  jobTitle: string;
  password: string;
}

const ROLE_LABEL:    Record<Role, string>    = { USER: "Alumno/Padre", TUTOR: "Docente", ADMIN: "Administrador" };
const SECTION_LABEL: Record<Section, string> = { KINDER: "Kinder", PRIMARIA: "Primaria", SECUNDARIA: "Secundaria", ADMINISTRACION: "Administración" };
const SECTIONS: Section[] = ["KINDER","PRIMARIA","SECUNDARIA","ADMINISTRACION"];

const EMPTY_FORM: EditForm = { name: "", email: "", role: "USER", section: "", jobTitle: "", password: "" };

export function UsersPage() {
  const [users,      setUsers]      = useState<User[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">("ALL");
  const [showActive, setShowActive] = useState<"all" | "active" | "inactive">("active");
  const [editUser,   setEditUser]   = useState<User | null>(null);
  const [form,       setForm]       = useState<EditForm>(EMPTY_FORM);
  const [saving,     setSaving]     = useState(false);
  const [result,     setResult]     = useState<{ type: "success"|"error"; msg: string } | null>(null);
  const [stats,      setStats]      = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search)                       params.set("search", search);
      if (roleFilter !== "ALL")         params.set("role", roleFilter);
      if (showActive === "active")      params.set("active", "true");
      if (showActive === "inactive")    params.set("active", "false");

      const [usersRes, statsRes] = await Promise.all([
        apiClient.get(`/admin/users?${params}`),
        apiClient.get("/admin/stats"),
      ]);
      setUsers(usersRes.data.data);
      setStats(statsRes.data.data);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, showActive]);

  useEffect(() => { load(); }, [load]);

  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({
      name:     u.name,
      email:    u.email,
      role:     u.role,
      section:  u.section ?? "",
      jobTitle: u.jobTitle ?? "",
      password: "",
    });
    setResult(null);
  };

  const handleSave = async () => {
    if (!editUser) return;
    setSaving(true);
    setResult(null);
    try {
      const payload: any = {
        name:     form.name,
        email:    form.email,
        role:     form.role,
        section:  form.section || null,
        jobTitle: form.jobTitle || null,
      };
      if (form.password) payload.password = form.password;

      await apiClient.patch(`/admin/users/${editUser.id}`, payload);
      setResult({ type: "success", msg: "Usuario actualizado correctamente" });
      setEditUser(null);
      load();
    } catch (err: any) {
      setResult({ type: "error", msg: err.response?.data?.error ?? "Error al guardar" });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (u: User) => {
    if (!confirm(`¿Dar de baja a ${u.name}? No podrá iniciar sesión.`)) return;
    try {
      await apiClient.patch(`/admin/users/${u.id}/deactivate`);
      load();
    } catch (err: any) {
      alert(err.response?.data?.error ?? "Error");
    }
  };

  const handleReactivate = async (u: User) => {
    if (!confirm(`¿Reactivar a ${u.name}?`)) return;
    try {
      await apiClient.patch(`/admin/users/${u.id}/reactivate`);
      load();
    } catch (err: any) {
      alert(err.response?.data?.error ?? "Error");
    }
  };

  const handleDelete = async (u: User) => {
    if (!confirm(`¿Eliminar PERMANENTEMENTE a ${u.name}? Esta acción no se puede deshacer.`)) return;
    try {
      await apiClient.delete(`/admin/users/${u.id}`);
      load();
    } catch (err: any) {
      alert(err.response?.data?.error ?? "Error");
    }
  };

  return (
    <div className="content">
      <div className="page-header">
        <div class="section-title">Gestión de usuarios</div>
        <div className="section-subtitle">Editá, activá o dá de baja cualquier cuenta del sistema</div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="tutor-stats" style={{ marginBottom: 20 }}>
          <div className="stat-card"><div className="stat-num">{stats.totalUsers}</div><div className="stat-label">Alumnos</div></div>
          <div className="stat-card"><div className="stat-num">{stats.totalTutors}</div><div className="stat-label">Docentes</div></div>
          <div className="stat-card"><div className="stat-num">{stats.totalAppointments}</div><div className="stat-label">Turnos totales</div></div>
        </div>
      )}

      {/* Resultado */}
      {result && (
        <div style={{
          padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16, fontSize: 13,
          background: result.type === "success" ? "#e8f5ee" : "#fdf2f1",
          color:      result.type === "success" ? "#1a6640"  : "#c0392b",
        }}>
          {result.msg}
        </div>
      )}

      {/* Filtros */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div className="search-input-wrap" style={{ flex: 1, minWidth: 200 }}>
          <input
            className="search-input"
            placeholder="Buscar por nombre, email o cargo..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 14 }}
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value as any)}
          style={{ padding: "8px 12px", border: "1px solid var(--border-mid)", borderRadius: "var(--radius-sm)", fontFamily: "inherit", fontSize: 13 }}
        >
          <option value="ALL">Todos los roles</option>
          <option value="USER">Alumnos/Padres</option>
          <option value="TUTOR">Docentes</option>
          <option value="ADMIN">Administradores</option>
        </select>
        <select
          value={showActive}
          onChange={e => setShowActive(e.target.value as any)}
          style={{ padding: "8px 12px", border: "1px solid var(--border-mid)", borderRadius: "var(--radius-sm)", fontFamily: "inherit", fontSize: 13 }}
        >
          <option value="active">Solo activos</option>
          <option value="inactive">Solo inactivos</option>
          <option value="all">Todos</option>
        </select>
      </div>

      {/* Tabla */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-3)" }}>Cargando...</div>
      ) : users.length === 0 ? (
        <div className="empty-state"><p>No se encontraron usuarios con ese criterio</p></div>
      ) : (
        <div style={{ overflowX: "auto" }} className="admin-table-wrap">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid var(--border)" }}>
                {["Nombre", "Email", "Rol", "Sección / Cargo", "Estado", "Acciones"].map(h => (
                  <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: "var(--text-2)", fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: "1px solid var(--border)", opacity: u.deletedAt ? 0.5 : 1 }}>
                  <td style={{ padding: "12px" }}>
                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                  </td>
                  <td style={{ padding: "12px", color: "var(--text-2)" }}>{u.email}</td>
                  <td style={{ padding: "12px" }}>
                    <span style={{
                      padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 600,
                      background: u.role === "ADMIN" ? "#1a3a2a" : u.role === "TUTOR" ? "var(--brand-light)" : "var(--surface3)",
                      color:      u.role === "ADMIN" ? "#fff"    : u.role === "TUTOR" ? "var(--brand-mid)"   : "var(--text-2)",
                    }}>
                      {ROLE_LABEL[u.role]}
                    </span>
                  </td>
                  <td style={{ padding: "12px", color: "var(--text-2)" }}>
                    {u.section  ? SECTION_LABEL[u.section] : "—"}
                    {u.jobTitle ? <div style={{ fontSize: 11, color: "var(--text-3)" }}>{u.jobTitle}</div> : null}
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span className={`status-pill ${u.deletedAt ? "status-cancelled" : "status-confirmed"}`}>
                      {u.deletedAt ? "Inactivo" : "Activo"}
                    </span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button className="btn-sm" onClick={() => openEdit(u)}>Editar</button>
                      {u.deletedAt
                        ? <button className="btn-sm" onClick={() => handleReactivate(u)}>Reactivar</button>
                        : <button className="btn-sm danger" onClick={() => handleDeactivate(u)}>Dar de baja</button>
                      }
                      <button
                        className="btn-sm danger"
                        onClick={() => handleDelete(u)}
                        title="Eliminar permanentemente"
                        style={{ opacity: 0.7 }}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de edición */}
      {editUser && (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && setEditUser(null)}>
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="modal-title">Editar usuario</div>
              <button className="modal-close" onClick={() => setEditUser(null)}>✕</button>
            </div>

            {result && (
              <div style={{
                padding: "8px 12px", borderRadius: 6, fontSize: 13, marginBottom: 12,
                background: result.type === "success" ? "#e8f5ee" : "#fdf2f1",
                color:      result.type === "success" ? "#1a6640"  : "#c0392b",
              }}>
                {result.msg}
              </div>
            )}

            <div className="field">
              <label>Nombre completo</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="field">
              <label>Rol</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as Role }))}>
                <option value="USER">Alumno / Padre</option>
                <option value="TUTOR">Docente / Administrativo</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>
            {(form.role === "TUTOR" || form.role === "ADMIN") && (
              <>
                <div className="field">
                  <label>Sección</label>
                  <select value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value as Section | "" }))}>
                    <option value="">Sin sección</option>
                    {SECTIONS.map(s => <option key={s} value={s}>{SECTION_LABEL[s]}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Cargo / Materia</label>
                  <input value={form.jobTitle} onChange={e => setForm(f => ({ ...f, jobTitle: e.target.value }))} placeholder="Ej: Docente de Matemáticas" />
                </div>
              </>
            )}
            <div className="field">
              <label>Nueva contraseña (dejar vacío para no cambiar)</label>
              <input
                type="password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
              />
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button
                style={{ flex: 1, padding: "10px", border: "1px solid var(--border-mid)", borderRadius: "var(--radius-sm)", background: "none", cursor: "pointer", fontFamily: "inherit" }}
                onClick={() => setEditUser(null)}
              >
                Cancelar
              </button>
              <button className="btn-primary" style={{ flex: 1 }} onClick={handleSave} disabled={saving}>
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
