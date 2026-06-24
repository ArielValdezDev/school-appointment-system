// frontend/src/pages/ExplorePage.tsx
// Vista del usuario: elegir sección, buscar tutores y solicitar turno.

import { useState, useMemo } from "react";
import { useTutors }         from "../hooks";
import { TutorCard }         from "../components/tutors/TutorCard";
import { AppointmentModal }  from "../components/appointments/AppointmentModal";
import { SECTIONS }          from "../types";
import type { Tutor, Section } from "../services/api";

export function ExplorePage() {
  const [section,  setSection]  = useState<Section | undefined>(undefined);
  const [search,   setSearch]   = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [modalTutor,  setModalTutor]  = useState<Tutor | null>(null);

  const { tutors, loading } = useTutors(section, debouncedSearch);

  // Debounce del buscador
  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout((window as any)._searchTimer);
    (window as any)._searchTimer = setTimeout(() => setDebouncedSearch(val), 300);
  };

  // Roles únicos del listado actual (para filtros)
  const roles = useMemo(() => [...new Set(tutors.map(t => t.jobTitle ?? ""))].filter(Boolean), [tutors]);

  const filtered = roleFilter ? tutors.filter(t => t.jobTitle === roleFilter) : tutors;

  return (
    <div className="content">
      <div className="page-header">
        <div className="section-title">Equipo institucional</div>
        <div className="section-subtitle">
          Seleccioná un área y solicitá un turno con cualquier docente o administrativo
        </div>
      </div>

      {/* Secciones */}
      <div className="section-grid">
        {SECTIONS.map(s => (
          <div
            key={s.id}
            className={`section-card${(section ?? "all") === s.id ? " active" : ""}`}
            onClick={() => { setSection(s.id === "all" ? undefined : s.id as Section); setRoleFilter(null); }}
          >
            <div className="section-icon">{s.icon}</div>
            <div>
              <div className="section-name">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Buscador */}
      <div className="search-bar">
        <div className="search-input-wrap">
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: 0.4, pointerEvents: "none" }}>
            🔍
          </span>
          <input
            className="search-input"
            placeholder="Buscar por nombre, materia..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <button className="filter-btn" onClick={() => setShowFilters(v => !v)}>
          ⚙ Filtros
        </button>
      </div>

      {/* Chips de filtro por rol */}
      {showFilters && roles.length > 0 && (
        <div className="filter-chips">
          <button className={`chip${!roleFilter ? " active" : ""}`} onClick={() => setRoleFilter(null)}>
            Todos
          </button>
          {roles.map(r => (
            <button
              key={r}
              className={`chip${roleFilter === r ? " active" : ""}`}
              onClick={() => setRoleFilter(r)}
            >
              {r}
            </button>
          ))}
        </div>
      )}

      {/* Grid de tutores */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: "var(--text-3)" }}>
          Cargando profesionales...
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 40, display: "block", marginBottom: 12, opacity: 0.3 }}>👤</span>
          <p>No se encontraron profesionales con ese criterio</p>
        </div>
      ) : (
        <div className="tutors-grid">
          {filtered.map(t => (
            <TutorCard key={t.id} tutor={t} onSolicitar={setModalTutor} />
          ))}
        </div>
      )}

      {/* Modal de solicitud */}
      {modalTutor && (
        <AppointmentModal
          tutor={modalTutor}
          onClose={() => setModalTutor(null)}
          onSuccess={() => setModalTutor(null)}
        />
      )}
    </div>
  );
}
