import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  ChartNoAxesCombined,
  BookOpen,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Artwork } from "../components/Artwork";
import { Cards } from "../components/Cards";
import { Offerings } from "../components/Offerings";
import { Reveal } from "../components/Reveal";
import { usePlatform } from "../contexts/Platform";

const BENEFITS = [
  {
    Icon: Clock3,
    title: "A tu ritmo",
    copy: "Retoma tus lecciones cuando quieras.",
  },
  {
    Icon: BookOpen,
    title: "Contenido organizado",
    copy: "Encuentra cada lección dentro de su curso.",
  },
  {
    Icon: ChartNoAxesCombined,
    title: "Progreso visible",
    copy: "Consulta cuánto te falta para terminar.",
  },
];

export function Home() {
  const { user, courses } = usePlatform();
  const reduced = useReducedMotion();

  return (
    <main>
      <section className="hero">
        <motion.div
          initial={reduced ? false : { opacity: 0.01, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        >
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
            <Link
              className="primary action-link"
              to={user ? "/panel" : "/registro"}
            >
              {user ? "Ir al panel" : "Crear cuenta"}{" "}
              <ArrowRight className="action-arrow-x" size={18} />
            </Link>
            <a href="#cursos">Explorar cursos</a>
          </div>
        </motion.div>
        <Artwork />
      </section>
      <section id="cursos">
        <Reveal>
          <h2>Cursos disponibles</h2>
        </Reveal>
        <Offerings />
        {courses.some((c) => c.published) && (
          <>
            <Reveal>
              <h2>Aula virtual</h2>
            </Reveal>
            <Cards />
          </>
        )}
      </section>
      <section className="grid gap-5 md:grid-cols-3 benefits">
        {BENEFITS.map(({ Icon, title, copy }, idx) => (
          <Reveal key={title} delay={idx * 0.07}>
            <article className="benefit-card">
              <Icon className="benefit-icon" />
              <h3>{title}</h3>
              {copy}
            </article>
          </Reveal>
        ))}
      </section>
      <footer>© 2026 Capacitación</footer>
    </main>
  );
}
