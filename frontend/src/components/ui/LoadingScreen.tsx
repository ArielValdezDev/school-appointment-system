export function LoadingScreen() {
  const INST = import.meta.env.VITE_INSTITUTION_NAME ?? "Wellspring School";
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "linear-gradient(150deg, var(--brand) 0%, var(--brand-mid) 60%, var(--brand-accent) 100%)",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, zIndex: 9999,
    }}>
      <img src="/logo.png" alt={INST}
        style={{ height: 60, width: "auto", filter: "brightness(0) invert(1)", opacity: 0.95 }}
        onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
      />
      <div style={{
        width: 36, height: 36,
        border: "3px solid rgba(255,255,255,0.25)", borderTopColor: "#fff",
        borderRadius: "50%", animation: "spin 0.8s linear infinite",
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
