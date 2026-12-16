import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { usePlatform } from "../contexts/Platform";
import { progress, type Course } from "../types";
import { AnimatedIcon, resolveCourseIcon } from "./AnimatedIcon";

function CourseCard({
  c,
  index,
  signedIn,
}: {
  c: Course;
  index: number;
  signedIn: boolean;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(false);

  return (
    <motion.article
      className="card"
      initial={reduced ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      whileHover={reduced ? undefined : { y: -3 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      transition={{
        opacity: {
          duration: 0.36,
          delay: Math.min(index * 0.06, 0.24),
          ease: [0.22, 1, 0.36, 1],
        },
        y: { type: "spring", stiffness: 320, damping: 26 },
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setActive(true);
      }}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setActive(false);
      }}
    >
      <div className="cover">
        {c.image ? (
          <img src={c.image} referrerPolicy="no-referrer" alt="" />
        ) : (
          <AnimatedIcon
            variant={resolveCourseIcon(c.title, c.category)}
            active={active}
            size={44}
          />
        )}
      </div>
      <small>{c.category}</small>
      <h3>{c.title}</h3>
      <p className="line-clamp-3">{c.description}</p>
      <p>
        {c.instructor} · {c.lessons.length} lecciones
      </p>
      {c.enrolled && (
        <p>
          <progress value={progress(c)} max="100" /> {progress(c)}%
        </p>
      )}
      <Link
        className="action-link"
        to={signedIn ? "/panel/curso/" + c.id : "/ingreso"}
      >
        {c.enrolled ? "Continuar" : "Ver curso"}{" "}
        <ArrowRight className="action-arrow-x" size={16} />
      </Link>
    </motion.article>
  );
}

export function Cards({ mine = false }: { mine?: boolean }) {
  const { courses, user, loading, error, reload } = usePlatform();
  const items = courses.filter((c) => c.published && (!mine || c.enrolled));
  if (loading) return <div className="skeleton" aria-label="Cargando cursos" />;
  if (error)
    return (
      <article role="alert">
        {error} <button onClick={reload}>Reintentar</button>
      </article>
    );
  if (!items.length)
    return (
      <article>
        {mine
          ? "Todavía no te has inscrito en ningún curso."
          : "Aún no hay cursos publicados."}
      </article>
    );
  return (
    <div className="cards">
      {items.map((c, index) => (
        <CourseCard key={c.id} c={c} index={index} signedIn={Boolean(user)} />
      ))}
    </div>
  );
}
