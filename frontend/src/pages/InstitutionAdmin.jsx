import React, { useState, useEffect } from "react";
import { api, message } from "../services/api";
import { usePlatform } from "../contexts/Platform";
import { Person } from "../components/Person";
import { reportFile } from "../services/reports";

const definitions = {
  Cursos: {
    codigo: "Código",
    nombre: "Curso",
    inicio: "Inicio",
    fin: "Fin",
    modalidad: "Modalidad",
    capacidad: "Capacidad",
    ocupadas: "Inscritos",
    disponibles: "Disponibles",
    estado: "Estado",
  },
  Participantes: {
    nombres: "Nombres",
    apellidos: "Apellidos",
    correo: "Correo",
    celular: "Celular",
    institucion: "Institución",
    profesion: "Profesión",
    inscripciones_activas: "Activas",
  },
  Inscripciones: {
    codigo: "Constancia",
    curso: "Código",
    titulo: "Curso",
    nombres: "Nombres",
    apellidos: "Apellidos",
    correo: "Correo",
    estado: "Estado",
    fecha: "Fecha",
  },
};

function formatDate(val) {
  if (!val) return "—";
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(s + "T12:00:00").toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function Editor({ item, close }) {
  const { run, busy } = usePlatform();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        data.capacidad = Number(data.capacidad);
        if (
          await run(() =>
            item.id
              ? api.put("/admin/offerings/" + item.id, data)
              : api.post("/admin/offerings", data),
          )
        )
          close();
      }}
    >
      <h3>{item.id ? "Editar curso" : "Nuevo curso"}</h3>
      <div className="fields">
        {[
          ["codigo", "Código *", "text", 20],
          ["nombre", "Nombre *", "text", 200],
          ["inicio", "Fecha de inicio *", "date"],
          ["fin", "Fecha de cierre *", "date"],
          ["horario", "Horario", "text", 100],
          ["capacidad", "Capacidad *", "number"],
        ].map(([key, label, type, max]) => (
          <label key={key}>
            {label}
            <input
              name={key}
              type={type}
              required={key !== "horario"}
              maxLength={max}
              min={type === "number" ? 1 : undefined}
              max={type === "number" ? 100000 : undefined}
              defaultValue={
                type === "date" ? item[key]?.slice(0, 10) : item[key]
              }
            />
          </label>
        ))}
        <label>
          Modalidad *
          <select name="modalidad" defaultValue={item.modalidad || "VIRTUAL"}>
            <option value="VIRTUAL">VIRTUAL</option>
            <option value="PRESENCIAL">PRESENCIAL</option>
            <option value="HIBRIDA">HIBRIDA</option>
          </select>
        </label>
        <label>
          Estado *
          <select name="estado" defaultValue={item.estado || "DISPONIBLE"}>
            <option value="DISPONIBLE">DISPONIBLE</option>
            <option value="CERRADO">CERRADO</option>
            <option value="FINALIZADO">FINALIZADO</option>
            {item.estado === "INACTIVO" && (
              <option value="INACTIVO">INACTIVO</option>
            )}
          </select>
        </label>
      </div>
      <label>
        Descripción
        <textarea
          name="descripcion"
          maxLength={3000}
          defaultValue={item.descripcion || ""}
        />
      </label>
      <div className="row">
        <button className="primary" disabled={busy}>
          Guardar curso
        </button>
        {item.id && item.estado !== "INACTIVO" && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (
                confirm(
                  "¿Desactivar lógicamente el curso " +
                    item.codigo +
                    "? Se conservará el historial de inscripciones.",
                ) &&
                (await run(
                  () => api.delete("/admin/offerings/" + item.id),
                  "Curso inactivado lógicamente",
                ))
              )
                close();
            }}
          >
            Eliminar lógicamente
          </button>
        )}
      </div>
    </form>
  );
}

export function InstitutionAdmin() {
  const { offerings, run, busy } = usePlatform();
  const [tab, tabTo] = useState("Cursos");
  const [data, set] = useState([]);
  const [query, search] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [item, edit] = useState(null);
  const [error, fail] = useState("");
  const [loading, load] = useState(false);
  const [version, refresh] = useState(0);

  useEffect(() => {
    if (tab === "Cursos") return;
    let active = true;
    load(true);
    const endpoint =
      tab === "Participantes"
        ? courseFilter
          ? "/admin/participants?cursoId=" + encodeURIComponent(courseFilter)
          : "/admin/participants"
        : "/admin/enrollments";
    api
      .get(endpoint)
      .then((r) => {
        if (active) set(r.data);
      })
      .catch((e) => {
        if (active) {
          fail(message(e));
          if (e.response?.status === 401) void run(() => Promise.reject(e));
        }
      })
      .finally(() => {
        if (active) load(false);
      });
    return () => {
      active = false;
    };
  }, [tab, courseFilter, version]);

  const activeColumns =
    tab === "Participantes" && courseFilter
      ? {
          nombres: "Nombres",
          apellidos: "Apellidos",
          correo: "Correo",
          celular: "Celular",
          institucion: "Institución",
          estado_inscripcion: "Estado",
          fecha_inscripcion: "Fecha",
        }
      : definitions[tab];

  const rows = (tab === "Cursos" ? offerings : data).filter((r) =>
    Object.values(r)
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  async function download(format) {
    try {
      const formatted = rows.map((r) => {
        const copy = { ...r };
        for (const k of ["inicio", "fin", "fecha", "fecha_inscripcion"]) {
          if (copy[k] != null) copy[k] = formatDate(copy[k]);
        }
        return copy;
      });
      const file = await reportFile(tab, activeColumns, formatted, format);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = tab + "." + format;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      fail("No se pudo generar el archivo.");
    }
  }

  return (
    <article className="stack">
      <h2>Gestión institucional</h2>
      <div className="row">
        {Object.keys(definitions).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              if (tab === t) return;
              tabTo(t);
              search("");
              setCourseFilter("");
              fail("");
              set([]);
              edit(null);
              load(t !== "Cursos");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {item ? (
        <>
          <button onClick={() => edit(null)}>← Volver al listado</button>
          {tab === "Cursos" ? (
            <Editor item={item} close={() => edit(null)} />
          ) : (
            <Person
              key={item.id}
              record={item}
              after={() => {
                edit(null);
                refresh((v) => v + 1);
              }}
            />
          )}
        </>
      ) : (
        <>
          <div className="filters">
            <input
              type="search"
              aria-label="Buscar en el reporte"
              placeholder={
                tab === "Participantes"
                  ? "Buscar por DNI, nombres, apellidos o correo"
                  : "Buscar en el listado"
              }
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {tab === "Participantes" && (
              <select
                aria-label="Filtrar participantes por curso"
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
              >
                <option value="">Todos los cursos</option>
                {offerings.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} · {o.nombre}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="row">
            {tab === "Cursos" && (
              <button className="primary" onClick={() => edit({})}>
                Nuevo curso
              </button>
            )}
            <button
              disabled={loading || !rows.length}
              onClick={() => download("xlsx")}
            >
              Excel
            </button>
            <button
              disabled={loading || !rows.length}
              onClick={() => download("pdf")}
            >
              PDF
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {loading ? (
            <div className="skeleton" />
          ) : !rows.length ? (
            <p>Sin resultados</p>
          ) : (
            <div className="scroll" tabIndex={0}>
              <table>
                <caption>
                  {tab} · {rows.length}
                </caption>
                <thead>
                  <tr>
                    <th>Acción</th>
                    {Object.values(activeColumns).map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.inscripcion_id ?? r.id ?? r.codigo}>
                      <td>
                        {tab === "Inscripciones" ? (
                          r.estado === "ACTIVA" ? (
                            <button
                              disabled={busy}
                              onClick={async () => {
                                if (
                                  confirm(
                                    "¿Anular la inscripción " +
                                      r.codigo +
                                      "? La vacante se liberará automáticamente.",
                                  ) &&
                                  (await run(
                                    () =>
                                      api.put(
                                        "/admin/enrollments/" + r.id + "/cancel",
                                      ),
                                    "Inscripción anulada y vacante liberada",
                                  ))
                                )
                                  refresh((v) => v + 1);
                              }}
                            >
                              Anular
                            </button>
                          ) : (
                            <small className="status-anulada">Anulada</small>
                          )
                        ) : (
                          <button onClick={() => edit(r)}>Editar</button>
                        )}
                      </td>
                      {Object.keys(activeColumns).map((k) => (
                        <td key={k}>
                          {["inicio", "fin", "fecha", "fecha_inscripcion"].includes(k)
                            ? formatDate(r[k])
                            : (r[k] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </article>
  );
}
