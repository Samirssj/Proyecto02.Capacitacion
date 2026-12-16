import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatform } from "../contexts/Platform";
import { api } from "../services/api";
import { StateIllustration } from "./StateIllustration";

function maxBirthDate() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function formatDateEs(iso) {
  if (!iso) return "—";
  return new Date(String(iso).slice(0, 10) + "T12:00:00").toLocaleDateString(
    "es-PE",
    { day: "2-digit", month: "2-digit", year: "numeric" },
  );
}

export function Person({ record = null, after = () => {} }) {
  const { profile, run, busy, user } = usePlatform();
  const person = record || profile.person;
  const [editingSelf, setEditingSelf] = useState(false);
  const [dni, setDni] = useState(person.dni || "");
  const [first, setFirst] = useState(person.nombres || "");
  const [last, setLast] = useState(person.apellidos || "");
  const [notice, setNotice] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [consent, setConsent] = useState(false);
  const lastQueriedDni = useRef("");

  useEffect(() => {
    setDni(person.dni || "");
    setFirst(person.nombres || "");
    setLast(person.apellidos || "");
    setNotice("");
    lastQueriedDni.current = "";
  }, [person.id, person.dni, person.nombres, person.apellidos, editingSelf]);

  const lookup = !record && !person.id && profile.lookup;

  useEffect(() => {
    if (!lookup || !consent) {
      setWaiting(false);
      return;
    }
    if (!/^\d{8}$/.test(dni)) {
      setWaiting(false);
      setNotice(
        dni.length > 0 && dni.length < 8
          ? "Ingresa exactamente 8 dígitos numéricos para consultar."
          : "",
      );
      return;
    }
    if (lastQueriedDni.current === dni) return;

    const ctrl = new AbortController();
    setWaiting(true);
    setNotice("");
    const timer = setTimeout(async () => {
      try {
        lastQueriedDni.current = dni;
        const { data } = await api.post(
          "/participant/dni",
          { dni },
          { signal: ctrl.signal },
        );
        if (!ctrl.signal.aborted) {
          setFirst(data.nombres);
          setLast(data.apellidos);
          setNotice("Datos recuperados. Comprueba nombres y apellidos antes de guardar.");
        }
      } catch (err) {
        if (!ctrl.signal.aborted) {
          const status = err?.response?.status;
          if (status === 404) {
            setNotice("DNI no encontrado en el proveedor. Completa tus datos manualmente.");
          } else if (status === 429) {
            setNotice("Límite temporal de consultas alcanzado. Espera unos segundos o ingresa los datos manualmente.");
            lastQueriedDni.current = "";
          } else if (status === 503) {
            setNotice("Consulta automática de DNI no habilitada. Completa tus datos manualmente.");
          } else {
            setNotice("Proveedor de identidad no disponible. Completa tus datos manualmente.");
            lastQueriedDni.current = "";
          }
        }
      } finally {
        if (!ctrl.signal.aborted) setWaiting(false);
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [dni, lookup, consent]);

  if (!record && person.id && !editingSelf) {
    return (
      <div className="stack">
        <div className="row">
          <div>
            <h3>
              {person.nombres} {person.apellidos}
            </h3>
            <p>
              DNI ••••{String(person.dni || "").slice(-4)}
              {person.institucion ? " · " + person.institucion : ""}
              {person.profesion ? " · " + person.profesion : ""}
            </p>
          </div>
          <button type="button" onClick={() => setEditingSelf(true)}>
            Editar mi ficha
          </button>
        </div>
        <div className="fields">
          <div>
            <small>Correo</small>
            <p>{person.correo || user.email}</p>
          </div>
          <div>
            <small>Celular</small>
            <p>{person.celular || "—"}</p>
          </div>
          <div>
            <small>Fecha de nacimiento</small>
            <p>{formatDateEs(person.nacimiento)}</p>
          </div>
          <div>
            <small>Institución</small>
            <p>{person.institucion || "No registrada"}</p>
          </div>
        </div>
        <Link to="/panel">Explorar cursos</Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const body = Object.fromEntries(new FormData(e.currentTarget));
        body.nacimiento ||= null;
        const ok = await run(
          () =>
            record
              ? api.put("/admin/participants/" + record.id, body)
              : editingSelf
                ? api.put("/participant", body)
                : api.post("/participant", body),
          editingSelf ? "Ficha actualizada" : "Ficha guardada",
        );
        if (ok) {
          setEditingSelf(false);
          after();
        }
      }}
    >
      <div className="row">
        <h3>
          {record
            ? "Editar participante"
            : editingSelf
              ? "Actualizar ficha de participante"
              : "Ficha de participante"}
        </h3>
        {editingSelf && (
          <button type="button" onClick={() => setEditingSelf(false)}>
            Cancelar
          </button>
        )}
      </div>
      <p>{record ? record.correo : user.email}</p>
      {!record && !person.id && (
        <StateIllustration
          kind="profile-empty"
          compact
          title="Completa tu ficha institucional"
          description="Necesitas registrar tus datos personales una sola vez para inscribirte en los cursos disponibles."
        />
      )}
      <label>
        DNI *
        <input
          name="dni"
          inputMode="numeric"
          required
          pattern="[0-9]{8}"
          maxLength={8}
          value={dni}
          onChange={(e) => {
            const val = e.target.value.replace(/\D/g, "").slice(0, 8);
            setDni(val);
            if (consent && val !== lastQueriedDni.current) {
              setFirst("");
              setLast("");
            }
          }}
        />
      </label>
      {lookup ? (
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (!e.target.checked) lastQueriedDni.current = "";
            }}
          />{" "}
          Autorizo la consulta automática de mi DNI al proveedor institucional
        </label>
      ) : (
        !record &&
        !person.id && (
          <p role="note">
            Consulta automática de DNI pendiente de proveedor autorizado. Ingresa tus nombres y apellidos manualmente.
          </p>
        )
      )}
      <div role="status" aria-live="polite">
        {waiting ? "Consultando identidad…" : notice}
      </div>
      <div className="fields">
        <label>
          Nombres *
          <input
            name="nombres"
            value={first}
            required
            maxLength={100}
            onChange={(e) => setFirst(e.target.value)}
          />
        </label>
        <label>
          Apellidos *
          <input
            name="apellidos"
            value={last}
            required
            maxLength={150}
            onChange={(e) => setLast(e.target.value)}
          />
        </label>
        <label>
          Celular *
          <input
            name="celular"
            type="tel"
            pattern="[0-9]{9,15}"
            required
            defaultValue={person.celular || ""}
          />
        </label>
        <label>
          Fecha de nacimiento (opcional)
          <input
            name="nacimiento"
            type="date"
            max={maxBirthDate()}
            defaultValue={person.nacimiento?.slice(0, 10) || ""}
          />
        </label>
        <label>
          Institución (opcional)
          <input
            name="institucion"
            maxLength={200}
            defaultValue={person.institucion || ""}
          />
        </label>
        <label>
          Profesión (opcional)
          <input
            name="profesion"
            maxLength={100}
            defaultValue={person.profesion || ""}
          />
        </label>
      </div>
      <button className="primary" disabled={busy || waiting}>
        {editingSelf ? "Guardar cambios" : "Guardar ficha"}
      </button>
    </form>
  );
}
