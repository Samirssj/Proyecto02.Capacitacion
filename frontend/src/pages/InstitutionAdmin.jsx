import React, { useState, useEffect } from "react";
import { api, message } from "../services/api";
import { usePlatform } from "../contexts/Platform";
import { Person } from "../components/Person";
import { StateIllustration } from "../components/StateIllustration";
import { formatReportDate, reportFile } from "../services/reports";

const DATE_FIELDS = new Set([
  "inicio",
  "fin",
  "fecha",
  "fecha_inscripcion",
  "ultima_inscripcion",
]);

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

export const OFFICIAL_REPORTS = [
  {
    id: "participants-enrolled",
    label: "1. General de participantes inscritos",
    filePrefix: "reporte-participantes-inscritos",
    endpoint: "/admin/reports/participants-enrolled",
    columns: {
      nombres: "Nombres",
      apellidos: "Apellidos",
      correo: "Correo",
      celular: "Celular",
      institucion: "Institución",
      profesion: "Profesión",
      cursos_activos: "Cursos activos",
      ultima_inscripcion: "Última inscripción",
    },
    totals: (rows) => ({
      nombres: "TOTALES",
      apellidos: rows.length + " participantes",
      cursos_activos: rows.reduce(
        (acc, r) => acc + Number(r.cursos_activos || 0),
        0,
      ),
    }),
  },
  {
    id: "participants-by-course",
    label: "2. Participantes por curso",
    filePrefix: "reporte-participantes-por-curso",
    endpoint: "/admin/reports/participants-by-course",
    columns: {
      codigo: "Constancia",
      curso_codigo: "Código",
      curso_nombre: "Curso",
      nombres: "Nombres",
      apellidos: "Apellidos",
      correo: "Correo",
      institucion: "Institución",
      estado: "Estado",
      fecha: "Fecha",
    },
    totals: (rows) => ({
      codigo: "TOTALES",
      curso_codigo: rows.length + " registros",
      estado:
        rows.filter((r) => r.estado === "ACTIVA").length +
        " activas / " +
        rows.filter((r) => r.estado === "ANULADA").length +
        " anuladas",
    }),
  },
  {
    id: "enrollments-by-date",
    label: "3. Inscripciones por rango de fechas",
    filePrefix: "reporte-inscripciones-por-fechas",
    endpoint: "/admin/reports/enrollments-by-date",
    columns: {
      codigo: "Constancia",
      curso_codigo: "Código",
      curso_nombre: "Curso",
      nombres: "Nombres",
      apellidos: "Apellidos",
      correo: "Correo",
      institucion: "Institución",
      estado: "Estado",
      fecha: "Fecha",
    },
    totals: (rows) => ({
      codigo: "TOTALES",
      curso_codigo: rows.length + " inscripciones",
      estado: rows.filter((r) => r.estado === "ACTIVA").length + " activas",
    }),
  },
  {
    id: "top-courses",
    label: "4. Cursos con mayor número de participantes",
    filePrefix: "reporte-cursos-mayor-demanda",
    endpoint: "/admin/reports/top-courses",
    columns: {
      codigo: "Código",
      nombre: "Curso",
      modalidad: "Modalidad",
      estado: "Estado",
      capacidad: "Capacidad",
      inscritos: "Inscritos",
      disponibles: "Disponibles",
      ocupacion_pct: "Ocupación (%)",
    },
    totals: (rows) => {
      const cap = rows.reduce((a, r) => a + Number(r.capacidad || 0), 0);
      const ins = rows.reduce((a, r) => a + Number(r.inscritos || 0), 0);
      const disp = rows.reduce((a, r) => a + Number(r.disponibles || 0), 0);
      return {
        codigo: "TOTALES",
        nombre: rows.length + " cursos",
        capacidad: cap,
        inscritos: ins,
        disponibles: disp,
        ocupacion_pct: cap > 0 ? Math.round((ins * 1000) / cap) / 10 : 0,
      };
    },
  },
  {
    id: "available-seats",
    label: "5. Vacantes disponibles",
    filePrefix: "reporte-vacantes-disponibles",
    endpoint: "/admin/reports/available-seats",
    columns: {
      codigo: "Código",
      nombre: "Curso",
      modalidad: "Modalidad",
      inicio: "Inicio",
      fin: "Fin",
      estado: "Estado",
      capacidad: "Capacidad",
      ocupadas: "Ocupadas",
      disponibles: "Disponibles",
    },
    totals: (rows) => ({
      codigo: "TOTALES",
      nombre: rows.length + " cursos",
      capacidad: rows.reduce((a, r) => a + Number(r.capacidad || 0), 0),
      ocupadas: rows.reduce((a, r) => a + Number(r.ocupadas || 0), 0),
      disponibles: rows.reduce((a, r) => a + Number(r.disponibles || 0), 0),
    }),
  },
];

const TABS = ["Cursos", "Participantes", "Inscripciones", "Reportes"];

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
  const [reportId, setReportId] = useState(OFFICIAL_REPORTS[0].id);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, set] = useState([]);
  const [query, search] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [item, edit] = useState(null);
  const [error, fail] = useState("");
  const [loading, load] = useState(false);
  const [version, refresh] = useState(0);

  const selectedReport =
    OFFICIAL_REPORTS.find((r) => r.id === reportId) || OFFICIAL_REPORTS[0];

  useEffect(() => {
    if (tab === "Cursos") return;
    if (
      tab === "Reportes" &&
      reportId === "enrollments-by-date" &&
      dateFrom &&
      dateTo &&
      dateTo < dateFrom
    ) {
      fail("La fecha final no puede ser anterior a la fecha inicial.");
      set([]);
      load(false);
      return;
    }

    let active = true;
    load(true);
    fail("");

    let endpoint = "/admin/enrollments";
    if (tab === "Participantes") {
      endpoint = courseFilter
        ? "/admin/participants?cursoId=" + encodeURIComponent(courseFilter)
        : "/admin/participants";
    } else if (tab === "Reportes") {
      const params = new URLSearchParams();
      if (reportId === "participants-by-course" && courseFilter) {
        params.set("cursoId", courseFilter);
      }
      if (reportId === "enrollments-by-date") {
        if (dateFrom) params.set("desde", dateFrom);
        if (dateTo) params.set("hasta", dateTo);
      }
      const qs = params.toString();
      endpoint = selectedReport.endpoint + (qs ? "?" + qs : "");
    }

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
  }, [tab, reportId, courseFilter, dateFrom, dateTo, version]);

  const activeColumns =
    tab === "Reportes"
      ? selectedReport.columns
      : tab === "Participantes" && courseFilter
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

  const reportTotals =
    tab === "Reportes" && rows.length ? selectedReport.totals(rows) : null;

  function buildSubtitle() {
    const parts = [];
    if (
      (tab === "Participantes" ||
        (tab === "Reportes" && reportId === "participants-by-course")) &&
      courseFilter
    ) {
      const found = offerings.find((o) => String(o.id) === String(courseFilter));
      if (found) parts.push("Curso: " + found.codigo + " · " + found.nombre);
    }
    if (tab === "Reportes" && reportId === "enrollments-by-date") {
      if (dateFrom || dateTo) {
        parts.push(
          "Rango: " +
            (dateFrom ? formatReportDate(dateFrom) : "Inicio") +
            " al " +
            (dateTo ? formatReportDate(dateTo) : "Actual"),
        );
      } else {
        parts.push("Rango: todas las fechas");
      }
    }
    if (query.trim()) parts.push("Filtro: " + query.trim());
    return parts.join(" · ") || "Datos en tiempo real (TiDB Cloud)";
  }

  async function download(format) {
    try {
      const formatted = rows.map((r) => {
        const copy = { ...r };
        for (const k of DATE_FIELDS) {
          if (copy[k] != null) copy[k] = formatReportDate(copy[k]);
        }
        return copy;
      });
      const title = tab === "Reportes" ? selectedReport.label : tab;
      const filename =
        (tab === "Reportes" ? selectedReport.filePrefix : tab.toLowerCase()) +
        "." +
        format;
      const file = await reportFile(title, activeColumns, formatted, format, {
        subtitle: buildSubtitle(),
        totals: reportTotals,
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      fail("No se pudo generar el archivo.");
    }
  }

  const showActionColumn = tab !== "Reportes";

  return (
    <article className="stack">
      <h2>Gestión institucional</h2>
      <div className="row">
        {TABS.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              if (tab === t) return;
              tabTo(t);
              search("");
              setCourseFilter("");
              setDateFrom("");
              setDateTo("");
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
          {tab === "Reportes" && (
            <div className="row" role="group" aria-label="Tipo de reporte">
              {OFFICIAL_REPORTS.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  aria-pressed={reportId === rep.id}
                  onClick={() => {
                    setReportId(rep.id);
                    search("");
                    fail("");
                  }}
                >
                  {rep.label}
                </button>
              ))}
            </div>
          )}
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
            {(tab === "Participantes" ||
              (tab === "Reportes" && reportId === "participants-by-course")) && (
              <select
                aria-label="Filtrar por curso"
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
            {tab === "Reportes" && reportId === "enrollments-by-date" && (
              <>
                <label>
                  Desde
                  <input
                    type="date"
                    aria-label="Fecha inicial"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </label>
                <label>
                  Hasta
                  <input
                    type="date"
                    aria-label="Fecha final"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </label>
              </>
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
              Exportar Excel (.xlsx)
            </button>
            <button
              disabled={loading || !rows.length}
              onClick={() => download("pdf")}
            >
              Exportar PDF (.pdf)
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {loading ? (
            <StateIllustration
              kind="loading"
              compact
              title="Cargando datos desde TiDB Cloud"
              description="Consultando registros actualizados…"
            />
          ) : !rows.length ? (
            <StateIllustration
              kind="empty-report"
              title="Sin registros para mostrar"
              description={
                query || courseFilter || dateFrom || dateTo
                  ? "No hay coincidencias con los filtros aplicados actualmente."
                  : "Todavía no existen registros en esta vista."
              }
              action={
                query || courseFilter || dateFrom || dateTo ? (
                  <button
                    type="button"
                    onClick={() => {
                      search("");
                      setCourseFilter("");
                      setDateFrom("");
                      setDateTo("");
                    }}
                  >
                    Limpiar filtros
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="scroll" tabIndex={0}>
              <table>
                <caption>
                  {tab === "Reportes" ? selectedReport.label : tab} ·{" "}
                  {rows.length} registros
                </caption>
                <thead>
                  <tr>
                    {showActionColumn && <th>Acción</th>}
                    {Object.values(activeColumns).map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => (
                    <tr
                      key={
                        r.inscripcion_id ??
                        r.participante_id ??
                        r.id ??
                        r.codigo ??
                        idx
                      }
                    >
                      {showActionColumn && (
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
                                          "/admin/enrollments/" +
                                            r.id +
                                            "/cancel",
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
                      )}
                      {Object.keys(activeColumns).map((k) => (
                        <td key={k}>
                          {DATE_FIELDS.has(k)
                            ? formatReportDate(r[k])
                            : (r[k] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {reportTotals && (
                  <tfoot>
                    <tr>
                      {Object.keys(activeColumns).map((k) => (
                        <th key={k} scope="row">
                          {reportTotals[k] ?? ""}
                        </th>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </>
      )}
    </article>
  );
}
