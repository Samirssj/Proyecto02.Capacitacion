import { Link } from "react-router-dom";
import { Layers } from "lucide-react";
import { usePlatform } from "../contexts/Platform";
import { progress } from "../types";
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
      {items.map((c) => (
        <article className="card" key={c.id}>
          <div className="cover">
            {c.image ? (
              <img src={c.image} referrerPolicy="no-referrer" alt="" />
            ) : (
              <Layers size={54} />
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
          <Link to={user ? "/panel/curso/" + c.id : "/ingreso"}>
            {c.enrolled ? "Continuar" : "Ver curso"} →
          </Link>
        </article>
      ))}
    </div>
  );
}
