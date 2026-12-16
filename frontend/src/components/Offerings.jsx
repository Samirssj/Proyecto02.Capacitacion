import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock3, ArrowUpRight, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { usePlatform } from "../contexts/Platform";
import { api } from "../services/api";
import { AnimatedIcon, resolveCourseIcon } from "./AnimatedIcon";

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

function OfferingCard({ c, index, user, profile, busy, run, reload }) {
  const reduced = useReducedMotion();
  const cardRef = useRef(null);
  const introTimer = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [introActive, setIntroActive] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    return () => {
      if (introTimer.current) clearTimeout(introTimer.current);
    };
  }, []);

  const left = Math.max(0, c.capacidad - c.ocupadas);
  const variant = resolveCourseIcon(c.nombre, c.codigo);
  const closedOrFinished =
    c.vencido || c.estado === "FINALIZADO" || c.estado === "CERRADO";
  const iconActive = hovered || focused || introActive;

  function handlePointerMove(e) {
    if (reduced || e.pointerType !== "mouse" || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    cardRef.current.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    setTilt({
      rx: (0.5 - py) * 4.2,
      ry: (px - 0.5) * 4.8,
    });
  }

  function handlePointerLeave() {
    setHovered(false);
    setTilt({ rx: 0, ry: 0 });
  }

  return (
    <motion.article
      ref={cardRef}
      className="card offering"
      initial={reduced ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      onViewportEnter={() => {
        if (reduced) return;
        setIntroActive(true);
        if (introTimer.current) clearTimeout(introTimer.current);
        introTimer.current = setTimeout(() => setIntroActive(false), 780);
      }}
      animate={
        reduced
          ? undefined
          : {
              rotateX: tilt.rx,
              rotateY: tilt.ry,
              y: hovered ? -3 : 0,
            }
      }
      whileTap={reduced ? undefined : { scale: 0.99 }}
      transition={{
        opacity: { duration: 0.36, delay: Math.min(index * 0.06, 0.24), ease: [0.22, 1, 0.36, 1] },
        y: { type: "spring", stiffness: 320, damping: 26 },
        rotateX: { type: "spring", stiffness: 260, damping: 24 },
        rotateY: { type: "spring", stiffness: 260, damping: 24 },
        scale: { duration: 0.14 },
      }}
      style={reduced ? undefined : { transformPerspective: 920 }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <div className="row">
        <div className="tile">
          <AnimatedIcon variant={variant} active={iconActive} size={26} />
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
          <small
            className={
              c.vencido || c.estado === "FINALIZADO"
                ? "status-finalizado"
                : "status-cerrado"
            }
          >
            {c.vencido || c.estado === "FINALIZADO"
              ? "Finalizado"
              : c.estado === "CERRADO"
                ? "Cerrado"
                : "Sin vacantes"}
          </small>
        ) : !user || !profile.person.id ? (
          <Link
            className="action-link"
            to={user ? "/panel/perfil" : "/registro"}
          >
            {user ? "Completar ficha" : "Inscribirme"}
            <ArrowUpRight className="action-arrow" size={18} />
          </Link>
        ) : (
          <button
            className="action-link"
            disabled={busy}
            onClick={async () => {
              if (
                confirm("¿Confirmar inscripción en " + c.nombre + "?") &&
                !(await run(
                  () => api.put("/offerings/" + c.id + "/enrollment"),
                  "Inscripción confirmada",
                ))
              )
                reload();
            }}
          >
            Inscribirme <ArrowUpRight className="action-arrow" size={18} />
          </button>
        )}
      </div>
    </motion.article>
  );
}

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
        {list.map((c, index) => (
          <OfferingCard
            key={c.id}
            c={c}
            index={index}
            user={user}
            profile={profile}
            busy={busy}
            run={run}
            reload={reload}
          />
        ))}
      </div>
    </>
  );
}
