import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuthStore }         from "./store";
import { useEffect, useState }  from "react";
import { apiClient }            from "./services/api";
import { LoadingScreen }        from "./components/ui/LoadingScreen";
import { LoginPage }            from "./pages/LoginPage";
import { RegisterUserPage }     from "./pages/RegisterUserPage";
import { RegisterPage }         from "./pages/RegisterPage";
import { ForgotPasswordPage }   from "./pages/ForgotPasswordPage";
import { ResetPasswordPage }    from "./pages/ResetPasswordPage";
import { NotFoundPage }         from "./pages/NotFoundPage";
import { ExplorePage }          from "./pages/ExplorePage";
import { MyTurnosPage }         from "./pages/MyTurnosPage";
import { MyRoomsPage }          from "./pages/meetings/MyRoomsPage";
import { TutorPanel }           from "./pages/TutorPanel";
import { AvailabilityPage }     from "./pages/AvailabilityPage";
import { MeetingRoomsPage }     from "./pages/meetings/MeetingRoomsPage";
import { InvitePage }           from "./pages/admin/InvitePage";
import { UsersPage }            from "./pages/admin/UsersPage";
import { CodesPage }            from "./pages/admin/CodesPage";
import { Topbar }               from "./components/layout/Topbar";
import type { UserRole }        from "./services/api";

function RequireAuth({ role }: { role?: UserRole }) {
  const user = useAuthStore(s => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

function AppLayout() {
  return (<><Topbar /><Outlet /></>);
}

export default function App() {
  const { user, setUser } = useAuthStore();
  const [booting, setBooting] = useState(true);

  // Al iniciar: verificar token guardado y restaurar sesión
  useEffect(() => {
    const token = localStorage.getItem("ws_token");
    if (!token) { setBooting(false); return; }
    apiClient.get<{ data: any }>("/auth/me")
      .then(r => setUser(r.data.data))
      .catch(() => localStorage.removeItem("ws_token"))
      .finally(() => setBooting(false));
  }, [setUser]);

  if (booting) return <LoadingScreen />;

  const defaultRoute = !user ? "/login"
    : user.role === "USER"  ? "/explorar"
    : user.role === "TUTOR" ? "/panel"
    : "/admin/invitar";

  return (
    <BrowserRouter>
      <Routes>
        {/* Públicas */}
        <Route path="/login"              element={user ? <Navigate to={defaultRoute} /> : <LoginPage />} />
        <Route path="/registro"           element={<RegisterPage />} />
        <Route path="/registro-familia"   element={<RegisterUserPage />} />
        <Route path="/recuperar-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password"     element={<ResetPasswordPage />} />

        {/* Autenticadas */}
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>

            <Route element={<RequireAuth role="USER" />}>
              <Route path="/explorar"   element={<ExplorePage />} />
              <Route path="/mis-turnos" element={<MyTurnosPage />} />
              <Route path="/mis-salas"  element={<MyRoomsPage />} />
            </Route>

            <Route element={<RequireAuth role="TUTOR" />}>
              <Route path="/panel"          element={<TutorPanel />} />
              <Route path="/disponibilidad" element={<AvailabilityPage />} />
              <Route path="/salas"          element={<MeetingRoomsPage />} />
            </Route>

            <Route element={<RequireAuth role="ADMIN" />}>
              <Route path="/admin/invitar"  element={<InvitePage />} />
              <Route path="/admin/usuarios" element={<UsersPage />} />
              <Route path="/admin/codigos"  element={<CodesPage />} />
            </Route>

          </Route>
        </Route>

        <Route path="/"   element={<Navigate to={defaultRoute} replace />} />
        <Route path="*"   element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
