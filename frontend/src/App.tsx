import { Link, Routes, Route, Navigate } from "react-router-dom";
import { SunMoon, GraduationCap } from "lucide-react";
import { Provider, usePlatform } from "./contexts/Platform";
import { Home } from "./pages/Home";
import { Auth } from "./pages/Auth";
import { Panel } from "./layouts/Panel";
import { useTheme } from "./hooks/useTheme";
function Navigation() {
  const { user } = usePlatform();
  const toggle = useTheme();
  return (
    <header>
      <nav>
        <Link className="brand" to="/">
          <GraduationCap /> Capacitación
        </Link>
        <button aria-label="Cambiar tema" onClick={toggle}>
          <SunMoon size={20} />
        </button>
        {user ? (
          <Link to="/panel">Mi panel</Link>
        ) : (
          <>
            <Link to="/ingreso">Iniciar sesión</Link>
            <Link className="primary" to="/registro">
              Registrarse
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
export default function App() {
  return (
    <Provider>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/registro" element={<Auth signup />} />
        <Route path="/ingreso" element={<Auth />} />
        <Route path="/panel/*" element={<Panel />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Provider>
  );
}
