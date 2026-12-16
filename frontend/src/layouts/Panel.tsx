import { Navigate, NavLink, Routes, Route, useParams } from "react-router-dom";
import { BookOpen, Library, UserRound, Settings, LogOut } from "lucide-react";
import { motion } from "motion/react";
import { usePlatform } from "../contexts/Platform";
import { BrandLogo } from "../components/BrandLogo";
import { Cards } from "../components/Cards";
import { Admin } from "../pages/Admin";
import { InstitutionAdmin } from "../pages/InstitutionAdmin";
import { Offerings } from "../components/Offerings";
import { Person } from "../components/Person";
import { api } from "../services/api";
import { progress } from "../types";

function PanelNavItem({
  to,
  end,
  icon,
  label,
}: {
  to: string;
  end?: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <NavLink end={end} to={to} className="panel-nav-link">
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="panel-active-pill"
              className="panel-active-pill"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            />
          )}
          <span className="panel-nav-content">
            <span className="panel-nav-icon" aria-hidden="true">
              {icon}
            </span>
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

function Study() {
  const { id } = useParams(),
    { courses, run, busy } = usePlatform();
  const c = courses.find((x) => x.id === Number(id) && x.published);
  if (!c) return <p>Curso no disponible.</p>;
  return (
    <div className="stack">
      <article>
        <small>
          {c.category} · {c.instructor}
        </small>
        <h2>{c.title}</h2>
        <p>{c.description}</p>
        {c.enrolled ? (
          <p>Progreso · {progress(c)}%</p>
        ) : (
          <button
            className="primary"
            disabled={busy || c.available < 1}
            onClick={() =>
              run(() => api.put("/enroll/" + id), "Inscripción confirmada")
            }
          >
            {c.available
              ? "Inscribirme · " + c.available + " vacantes"
              : "Sin vacantes"}
          </button>
        )}
      </article>
      {!c.lessons.length && <p>Aún no hay lecciones.</p>}
      {c.lessons.map((l, i) => (
        <article key={l.id}>
          <h3>
            {i + 1}. {l.title}
          </h3>
          {c.enrolled && (
            <>
              <p className="whitespace-pre-wrap">{l.content}</p>
              <button
                disabled={busy || l.done}
                onClick={() => run(() => api.put("/enroll/" + id + "/" + l.id))}
              >
                {l.done ? "✓ Completada" : "Marcar como completada"}
              </button>
            </>
          )}
        </article>
      ))}
    </div>
  );
}

export function Panel() {
  const { user, run, error, reload, busy, courses, profile } = usePlatform();
  if (!user) return <Navigate to="/ingreso" replace />;
  const admin = user.role === "ADMIN";
  return (
    <main className="panel">
      <aside>
        <div className="panel-brand">
          <BrandLogo size={34} />
          <div>
            <strong>Capacitación</strong>
            <small>{admin ? "Administración" : "Participante"}</small>
          </div>
        </div>
        <PanelNavItem to="/panel" end icon={<Library size={18} />} label="Explorar" />
        <PanelNavItem
          to="/panel/mis-cursos"
          icon={<BookOpen size={18} />}
          label="Mis cursos"
        />
        <PanelNavItem
          to="/panel/perfil"
          icon={<UserRound size={18} />}
          label="Perfil"
        />
        {admin && (
          <PanelNavItem
            to="/panel/gestion"
            icon={<Settings size={18} />}
            label="Gestión y reportes"
          />
        )}
        {admin && (
          <PanelNavItem
            to="/panel/admin"
            icon={<Settings size={18} />}
            label="Aula y roles"
          />
        )}
        <button
          className="panel-logout"
          disabled={busy}
          onClick={() => run(() => api.post("/logout"), "Sesión cerrada")}
        >
          <LogOut size={18} />
          Salir
        </button>
      </aside>
      <div>
        {error ? (
          <article>
            {error}
            <button onClick={reload}>Reintentar</button>
          </article>
        ) : (
          <Routes>
            <Route
              index
              element={
                <>
                  <h2>Hola, {user.name}</h2>
                  {!profile.person.id && (
                    <article className="mb-6">
                      <Person />
                    </article>
                  )}
                  <h3>Capacitación institucional</h3>
                  <Offerings />
                  {courses.some((c) => c.published) && (
                    <>
                      <h2>Aula virtual</h2>
                      <Cards />
                    </>
                  )}
                </>
              }
            />
            <Route
              path="mis-cursos"
              element={
                <>
                  <h2>Mis cursos</h2>
                  <Offerings mine />
                  {courses.some((c) => c.enrolled) && (
                    <>
                      <h2>Aula virtual</h2>
                      <Cards mine />
                    </>
                  )}
                </>
              }
            />
            <Route path="curso/:id" element={<Study />} />
            <Route
              path="perfil"
              element={
                <article>
                  <h2>{user.name}</h2>
                  {user.email}
                  <p>{admin ? "Administrador" : "Estudiante"}</p>
                  <Person />
                </article>
              }
            />
            {admin && <Route path="admin" element={<Admin />} />}
            {admin && <Route path="gestion" element={<InstitutionAdmin />} />}
            <Route path="*" element={<Navigate to="/panel" />} />
          </Routes>
        )}
      </div>
    </main>
  );
}
