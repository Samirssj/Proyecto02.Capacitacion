import { useEffect, useState } from "react";
import { Link, NavLink, Routes, Route, Navigate } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { BrandLogo } from "./components/BrandLogo";
import { Provider, usePlatform } from "./contexts/Platform";
import { Home } from "./pages/Home";
import { Auth } from "./pages/Auth";
import { Panel } from "./layouts/Panel";
import { useTheme } from "./hooks/useTheme";

function HeaderLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink to={to} className="nav-item">
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="header-active-pill"
              className="nav-active-pill"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            />
          )}
          <span className="nav-label">{children}</span>
        </>
      )}
    </NavLink>
  );
}

function Navigation() {
  const { user } = usePlatform();
  const { theme, toggle } = useTheme();
  const reduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header data-scrolled={scrolled ? "true" : undefined}>
      <nav>
        <Link className="brand" to="/">
          <span className="brand-icon" aria-hidden="true">
            <BrandLogo size={38} />
          </span>
          Capacitación
        </Link>
        <button
          type="button"
          className="theme-toggle"
          aria-label={
            theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
          }
          onClick={toggle}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              className="theme-icon"
              initial={reduced ? false : { rotate: -35, scale: 0.72, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={reduced ? undefined : { rotate: 35, scale: 0.72, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </motion.span>
          </AnimatePresence>
        </button>
        {user ? (
          <HeaderLink to="/panel">Mi panel</HeaderLink>
        ) : (
          <>
            <HeaderLink to="/ingreso">Iniciar sesión</HeaderLink>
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
    <MotionConfig reducedMotion="user">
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
    </MotionConfig>
  );
}
