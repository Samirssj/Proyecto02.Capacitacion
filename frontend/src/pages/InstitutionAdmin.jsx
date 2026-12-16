import React from "react";
import { useState, useEffect } from "react";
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
    estado: "Estado",
  },
  Participantes: {
    nombres: "Nombres",
    apellidos: "Apellidos",
    correo: "Correo",
    institucion: "Institución",
    profesion: "Profesión",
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
          ["codigo", "Código", "text", 20],
          ["nombre", "Nombre", "text", 200],
          ["inicio", "Fecha de inicio", "date"],
          ["fin", "Fecha de cierre", "date"],
          ["horario", "Horario", "text", 100],
          ["capacidad", "Capacidad", "number"],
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
          Modalidad
          <select name="modalidad" defaultValue={item.modalidad}>
            <option>VIRTUAL</option>
            <option>PRESENCIAL</option>
            <option>HIBRIDA</option>
          </select>
        </label>
        <label>
          Estado
          <select name="estado" defaultValue={item.estado}>
            <option>DISPONIBLE</option>
            <option>CERRADO</option>
          </select>
        </label>
      </div>
      <label>
        Descripción
        <textarea
          name="descripcion"
          maxLength="3000"
          defaultValue={item.descripcion}
        />
      </label>
      <button className="primary" disabled={busy}>
        Guardar curso
      </button>
    </form>
  );
}
export function InstitutionAdmin() {
  const { offerings, run } = usePlatform();
  const [tab, tabTo] = useState("Cursos"),
    [data, set] = useState([]),
    [query, search] = useState(""),
    [item, edit] = useState(null),
    [error, fail] = useState(""),
    [loading, load] = useState(false),
    [version, refresh] = useState(0);
  useEffect(() => {
    if (tab === "Cursos") return;
    let active = true;
    load(true);
    api
      .get(
        tab === "Participantes" ? "/admin/participants" : "/admin/enrollments",
      )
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
  }, [tab, version]);
  const rows = (tab === "Cursos" ? offerings : data).filter((r) =>
    Object.values(r)
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  async function download(format) {
    try {
      const file = await reportFile(tab, definitions[tab], rows, format);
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
          <input
            type="search"
            aria-label="Buscar en el reporte"
            placeholder="Buscar en el listado"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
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
                    {tab !== "Inscripciones" && <th>Acción</th>}
                    {Object.values(definitions[tab]).map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id ?? r.codigo}>
                      {tab !== "Inscripciones" && (
                        <td>
                          <button onClick={() => edit(r)}>Editar</button>
                        </td>
                      )}
                      {Object.keys(definitions[tab]).map((k) => (
                        <td key={k}>
                          {["inicio", "fin"].includes(k)
                            ? r[k].slice(0, 10)
                            : r[k]}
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
