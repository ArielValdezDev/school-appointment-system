// frontend/src/components/tutors/TutorCard.tsx

import type { Tutor } from "../../services/api";
import { getInitials, SECTION_COLORS, SECTIONS } from "../../types";

interface Props {
  tutor:       Tutor;
  onSolicitar: (tutor: Tutor) => void;
}

export function TutorCard({ tutor, onSolicitar }: Props) {
  const initials     = getInitials(tutor.name);
  const color        = SECTION_COLORS[tutor.section ?? "KINDER"];
  const sectionLabel = SECTIONS.find(s => s.id === tutor.section)?.label ?? tutor.section;

  return (
    <div className="tutor-card">
      {/* Avatar — solo iniciales, no foto falsa */}
      <div
        className="avatar lg"
        style={{
          background:    color,
          width:         56,
          height:        56,
          minWidth:      56,
          minHeight:     56,
          borderRadius:  "50%",
          display:       "flex",
          alignItems:    "center",
          justifyContent:"center",
          fontSize:      18,
          fontWeight:    700,
          color:         "#fff",
          flexShrink:    0,
          boxShadow:     "0 2px 8px rgba(26,42,94,0.2)",
          border:        "2px solid rgba(255,255,255,0.3)",
        }}
      >
        {initials}
      </div>

      <div className="tutor-name">{tutor.name}</div>
      <div className="tutor-role">{tutor.jobTitle}</div>
      <div className="tutor-area-badge">{sectionLabel}</div>

      <button
        className="btn-solicitar"
        onClick={() => onSolicitar(tutor)}
        aria-label={`Solicitar turno con ${tutor.name}`}
      >
        Solicitar turno
      </button>
    </div>
  );
}
