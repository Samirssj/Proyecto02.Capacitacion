import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  ChartNoAxesCombined,
  BookOpen,
} from "lucide-react";
import { Artwork } from "../components/Artwork";
import { Cards } from "../components/Cards";
import { Offerings } from "../components/Offerings";
import { usePlatform } from "../contexts/Platform";
export function Home() {
  const { user, courses } = usePlatform();
  return (
    <main>
      <section className="hero">
        <div>
          <small className="eyebrow">Capacitación institucional</small>
          <h1>
            Aprende hoy.
            <br />
            <span>Crece siempre.</span>
          </h1>
          <p>
            Consulta los horarios y las vacantes, elige un curso y reserva tu
            lugar.
          </p>
          <div className="flex gap-4 flex-wrap">
            <Link className="primary" to={user ? "/panel" : "/registro"}>
              {user ? "Ir al panel" : "Crear cuenta"} <ArrowRight />
            </Link>
            <a href="#cursos">Explorar cursos</a>
          </div>
        </div>
        <Artwork />
      </section>
      <section id="cursos">
        <h2>Cursos disponibles</h2>
        <Offerings />
        {courses.some((c) => c.published) && (
          <>
            <h2>Aula virtual</h2>
            <Cards />
          </>
        )}
      </section>
      <section className="grid gap-5 md:grid-cols-3 benefits">
        <article>
          <Clock3 />
          <h3>A tu ritmo</h3>Retoma tus lecciones cuando quieras.
        </article>
        <article>
          <BookOpen />
          <h3>Contenido organizado</h3>Encuentra cada lección dentro de su
          curso.
        </article>
        <article>
          <ChartNoAxesCombined />
          <h3>Progreso visible</h3>Consulta cuánto te falta para terminar.
        </article>
      </section>
      <footer>© 2026 Capacitación</footer>
    </main>
  );
}
