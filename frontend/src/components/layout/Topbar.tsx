// frontend/src/components/layout/Topbar.tsx

import { Link, useLocation } from "react-router-dom";
import { useAuthStore }      from "../../store";
import { useAuth }           from "../../hooks";
import { getInitials }       from "../../types";

export function Topbar() {
  const user       = useAuthStore(s => s.user);
  const { logout } = useAuth();
  const location   = useLocation();
  const INST       = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";

  const navLinks =
    user?.role === "USER"  ? [
      { to: "/explorar",   label: "Explorar"       },
      { to: "/mis-turnos", label: "Mis turnos"     },
      { to: "/mis-salas",  label: "Mis salas"      },
    ]
    : user?.role === "TUTOR" ? [
      { to: "/panel",          label: "Solicitudes"   },
      { to: "/disponibilidad", label: "Disponibilidad"},
      { to: "/salas",          label: "Salas"         },
    ]
    : user?.role === "ADMIN" ? [
      { to: "/admin/invitar",  label: "Invitar"   },
      { to: "/admin/usuarios", label: "Usuarios"  },
      { to: "/admin/codigos",  label: "Códigos"   },
    ]
    : [];

  return (
    <>
      <header className="topbar">
        {/* Logo — solo la imagen que ya incluye el texto */}
        <Link to="/" className="topbar-logo">
          <img
            src="/logo.png"
            alt={INST}
            style={{ height: 34, width: "auto", filter: "brightness(0) invert(1)" }}
            onError={e => {
              const el = e.target as HTMLImageElement;
              el.style.display = "none";
            }}
          />
          <div className="topbar-logo-text" style={{ display: "none" }}>{INST}</div>
        </Link>

        <div className="topbar-right">
          {user && (
            <>
              {/* Avatar con iniciales — sin foto */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width:          32, height:         32,
                  borderRadius:   "50%",
                  background:     "rgba(255,255,255,0.2)",
                  border:         "1.5px solid rgba(255,255,255,0.4)",
                  display:        "flex",
                  alignItems:     "center",
                  justifyContent: "center",
                  fontSize:       12,
                  fontWeight:     700,
                  color:          "#fff",
                  flexShrink:     0,
                }}>
                  {getInitials(user.name)}
                </div>
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.85)" }} className="topbar-username">
                  {user.name.split(" ")[0]}
                </span>
              </div>
              <button className="btn-icon" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">
                ⎋
              </button>
            </>
          )}
        </div>
      </header>

      {user && navLinks.length > 0 && (
        <nav className="nav-tabs" aria-label="Navegación principal">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`nav-tab${location.pathname === link.to ? " active" : ""}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}

      {/* Footer oculto — aparece al hover desde el borde inferior */}
      <footer className="footer-hidden">
        <span>{INST}</span> · Sistema de Gestión de Turnos · Todos los derechos reservados
      </footer>
    </>
  );
}
