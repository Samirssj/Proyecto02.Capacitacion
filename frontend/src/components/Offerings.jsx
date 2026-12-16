import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock3,
  ArrowUpRight,
  CodeXml,
  ShieldCheck,
  Database,
  BookOpen,
  Search,
} from "lucide-react";
import { usePlatform } from "../contexts/Platform";
import { api } from "../services/api";

const date = (s) =>
  s
    ? new Date(String(s).slice(0, 10) + "T12:00:00").toLocaleDateString(
        "es-PE",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        },
      )
    : "—";

export function Offerings({ mine = false }) {
  const { user, profile, offerings, busy, run, error, reload } = usePlatform();
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("");

  const list = offerings.filter(
    (c) =>
      (mine ? c.comprobante : c.estado === "DISPONIBLE") &&
      (!mode || c.modalidad === mode) &&
      [c.nombre, c.codigo]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );

  if (error)
    return (
      <article role="alert">
        {error}
        <button onClick={reload}>Reintentar</button>
      </article>
    );

  return (
    <>
      {!mine && (
        <div className="filters">
          <label>
            <Search size={18} />
            <input
              aria-label="Buscar cursos"
              placeholder="Buscar por nombre o código"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Filtrar por modalidad"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="">Todas las modalidades</option>
            <option value="PRESENCIAL">Presencial</option>
            <option value="VIRTUAL">Virtual</option>
            <option value="HIBRIDA">Híbrida</option>
          </select>
        </div>
      )}
      {!list.length && (
        <p role="status">
          {mine
            ? "Todavía no tienes inscripciones institucionales."
            : "No se encontraron cursos."}
        </p>
      )}
      <div className="cards">
        {list.map((c) => {
          const left = Math.max(0, c.capacidad - c.ocupadas);
          const Icon = /seguridad/i.test(c.nombre)
            ? ShieldCheck
            : /datos/i.test(c.nombre)
              ? Database
              : /program/i.test(c.nombre)
                ? CodeXml
                : BookOpen;
          const closedOrFinished =
            c.vencido || c.estado === "FINALIZADO" || c.estado === "CERRADO";
          return (
            <article className="card offering" key={c.id}>
              <div className="row">
                <div className="tile">
                  <Icon size={30} />
                </div>
                <small>
                  {c.modalidad} · {c.codigo}
                </small>
              </div>
              <h3>{c.nombre}</h3>
              <p>{c.descripcion}</p>
              <div className="details">
                <div>
                  <CalendarDays />
                  {date(c.inicio)} – {date(c.fin)}
                </div>
                <div>
                  <Clock3 />
                  {c.horario || "Horario por confirmar"}
                </div>
              </div>
              <div className="row seats">
                <strong>
                  {left} de {c.capacidad} vacantes
                </strong>
                {c.comprobante ? (
                  <details>
                    <summary>Inscripción confirmada</summary>
                    <p>Código de inscripción · {c.comprobante}</p>
                  </details>
                ) : closedOrFinished || left <= 0 ? (
                  <small className={c.vencido || c.estado === "FINALIZADO" ? "status-finalizado" : "status-cerrado"}>
                    {c.vencido || c.estado === "FINALIZADO"
                      ? "Finalizado"
                      : c.estado === "CERRADO"
                        ? "Cerrado"
                        : "Sin vacantes"}
                  </small>
                ) : !user || !profile.person.id ? (
                  <Link to={user ? "/panel/perfil" : "/registro"}>
                    {user ? "Completar ficha" : "Inscribirme"}
                    <ArrowUpRight size={18} />
                  </Link>
                ) : (
                  <button
                    disabled={busy}
                    onClick={async () => {
                      if (
                        confirm(
                          "¿Confirmar inscripción en " + c.nombre + "?",
                        ) &&
                        !(await run(
                          () => api.put("/offerings/" + c.id + "/enrollment"),
                          "Inscripción confirmada",
                        ))
                      )
                        reload();
                    }}
                  >
                    Inscribirme <ArrowUpRight size={18} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
