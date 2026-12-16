import React from "react";
import { useEffect, useState } from "react";
import { usePlatform } from "../contexts/Platform";
import { api } from "../services/api";
import { Link } from "react-router-dom";
export function Person({ record = null, after = () => {} }) {
  const { profile, run, busy, user } = usePlatform();
  const person = record || profile.person;
  const [dni, setDni] = useState(person.dni || ""),
    [first, setFirst] = useState(person.nombres || ""),
    [last, setLast] = useState(person.apellidos || ""),
    [notice, setNotice] = useState(""),
    [waiting, setWaiting] = useState(false),
    [consent, setConsent] = useState(false);
  const lookup = !record && !person.id && profile.lookup;
  useEffect(() => {
    setNotice("");
    setWaiting(false);
    if (!lookup || !consent || !/^\d{8}$/.test(dni)) return;
    const ctrl = new AbortController();
    setWaiting(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(
          "/participant/dni",
          { dni },
          { signal: ctrl.signal },
        );
        if (!ctrl.signal.aborted) {
          setFirst(data.nombres);
          setLast(data.apellidos);
          setNotice("Comprueba los datos recibidos.");
        }
      } catch {
        if (!ctrl.signal.aborted)
          setNotice("Consulta no disponible. Completa tus datos manualmente.");
      } finally {
        if (!ctrl.signal.aborted) setWaiting(false);
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [dni, lookup, consent]);
  if (!record && person.id)
    return (
      <>
        <h3>
          {person.nombres} {person.apellidos}
        </h3>
        <p>
          DNI ••••{person.dni.slice(-4)} · {person.institucion}
        </p>
        <Link to="/panel">Explorar cursos</Link>
      </>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const body = Object.fromEntries(new FormData(e.currentTarget));
        body.nacimiento ||= null;
        if (
          await run(
            () =>
              record
                ? api.put("/admin/participants/" + record.id, body)
                : api.post("/participant", body),
            "Ficha guardada",
          )
        )
          after();
      }}
    >
      <h3>{record ? "Editar participante" : "Ficha de participante"}</h3>
      <p>{record ? record.correo : user.email}</p>
      <label>
        DNI
        <input
          name="dni"
          inputMode="numeric"
          required
          pattern="[0-9]{8}"
          maxLength="8"
          value={dni}
          onChange={(e) => {
            setDni(e.target.value);
            if (consent) {
              setFirst("");
              setLast("");
            }
          }}
        />
      </label>
      {lookup && (
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />{" "}
          Autorizo la consulta automática de mi DNI al proveedor institucional
        </label>
      )}
      <div role="status">{waiting ? "Consultando…" : notice}</div>
      <div className="fields">
        <label>
          Nombres
          <input
            name="nombres"
            value={first}
            required
            maxLength="100"
            onChange={(e) => setFirst(e.target.value)}
          />
        </label>
        <label>
          Apellidos
          <input
            name="apellidos"
            value={last}
            required
            maxLength="150"
            onChange={(e) => setLast(e.target.value)}
          />
        </label>
        <label>
          Celular
          <input
            name="celular"
            type="tel"
            pattern="[0-9]{9,15}"
            required
            defaultValue={person.celular}
          />
        </label>
        <label>
          Fecha de nacimiento (opcional)
          <input
            name="nacimiento"
            type="date"
            defaultValue={person.nacimiento?.slice(0, 10)}
          />
        </label>
        <label>
          Institución (opcional)
          <input
            name="institucion"
            maxLength="200"
            defaultValue={person.institucion}
          />
        </label>
        <label>
          Profesión (opcional)
          <input
            name="profesion"
            maxLength="100"
            defaultValue={person.profesion}
          />
        </label>
      </div>
      <button className="primary" disabled={busy || waiting}>
        Guardar ficha
      </button>
    </form>
  );
}
