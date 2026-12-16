import { Link, Navigate } from "react-router-dom";
import { BrandLogo } from "../components/BrandLogo";
import { api } from "../services/api";
import { usePlatform } from "../contexts/Platform";
export function Auth({ signup = false }) {
  const { user, run, busy } = usePlatform();
  if (user) return <Navigate to="/panel" replace />;
  return (
    <main>
      <article className="max-w-md mx-auto my-14">
        <div className="auth-brand">
          <BrandLogo size={54} animated />
          <small>Capacitación institucional</small>
        </div>
        <h2>{signup ? "Crea tu cuenta" : "Inicia sesión"}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            void run(
              () => api.post(signup ? "/register" : "/login", data),
              "Te damos la bienvenida",
            );
          }}
        >
          {signup && (
            <label>
              Nombre
              <input name="name" autoComplete="name" required maxLength={80} />
            </label>
          )}
          <label>
            Correo electrónico
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              maxLength={signup ? 150 : 200}
            />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={10}
              maxLength={72}
            />
          </label>
          {signup && (
            <p>
              Mínimo 10 caracteres y máximo 72 bytes. Después completa tu ficha
              de participante para inscribirte.
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Procesando…" : signup ? "Registrarme" : "Entrar"}
          </button>
          <Link to={signup ? "/ingreso" : "/registro"}>
            {signup ? "Ya tengo cuenta" : "Crear cuenta"}
          </Link>
        </form>
      </article>
    </main>
  );
}
