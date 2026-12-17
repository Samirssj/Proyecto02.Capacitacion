import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { usePlatform } from "../contexts/Platform";
import { api, message } from "../services/api";
import { StateIllustration } from "./StateIllustration";
import { validatePeruvianPhone } from "../utils/phoneValidation";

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
  const [phone, setPhone] = useState(person.celular || "");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [consent, setConsent] = useState(false);
  const [lookupState, setLookupState] = useState("idle"); // idle | loading | success | error | unavailable
  const [notice, setNotice] = useState("");
  const [lookupFilled, setLookupFilled] = useState(false);
  const [confirmedData, setConfirmedData] = useState(false);
  const lastQueriedDni = useRef("");
  const abortRef = useRef(null);

  useEffect(() => {
    setDni(person.dni || "");
    setFirst(person.nombres || "");
    setLast(person.apellidos || "");
    setPhone(person.celular || "");
    setPhoneTouched(false);
    setNotice("");
    setLookupState("idle");
    setLookupFilled(false);
    setConfirmedData(false);
    lastQueriedDni.current = "";
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [
    person.id,
    person.dni,
    person.nombres,
    person.apellidos,
    person.celular,
    editingSelf,
  ]);

  const phoneCheck = validatePeruvianPhone(phone, phoneTouched);
  const formInvalid =
    !/^\d{8}$/.test(dni) ||
    !first.trim() ||
    !last.trim() ||
    !phoneCheck.isValid;

  const canQueryDni = !record && !person.id;
  const providerEnabled = canQueryDni && Boolean(profile.lookup);
  const waiting = lookupState === "loading";

  async function handleLookupDni() {
    if (!canQueryDni || waiting) return;
    if (!providerEnabled) {
      setLookupState("unavailable");
      setNotice(
        "El proveedor externo de consulta DNI no está habilitado. Completa tus nombres y apellidos manualmente.",
      );
      return;
    }
    if (!/^\d{8}$/.test(dni)) {
      setLookupState("error");
      setNotice("Ingresa exactamente 8 dígitos numéricos para consultar el DNI.");
      return;
    }
    if (!consent) {
      setLookupState("error");
      setNotice(
        "Marca la autorización del titular antes de realizar la consulta.",
      );
      return;
    }
    if (lastQueriedDni.current === dni && lookupState === "success") {
      setNotice(
        "Este DNI ya fue consultado. Revisa tus datos o continúa con el registro.",
      );
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLookupState("loading");
    setNotice("Consultando proveedor externo autorizado…");

    try {
      const { data } = await api.post(
        "/participant/dni",
        { dni, consent: true },
        { signal: ctrl.signal },
      );
      if (ctrl.signal.aborted) return;

      const hasManualInput = Boolean(first.trim() || last.trim());
      if (
        hasManualInput &&
        (first.trim() !== data.nombres || last.trim() !== data.apellidos)
      ) {
        const replace = confirm(
          "Ya escribiste nombres o apellidos en el formulario. ¿Deseas reemplazarlos con los datos recuperados (" +
            data.nombres +
            " " +
            data.apellidos +
            ")?",
        );
        if (!replace) {
          setLookupState("idle");
          setNotice(
            "Se conservaron los datos que escribiste manualmente.",
          );
          return;
        }
      }

      lastQueriedDni.current = dni;
      setFirst(data.nombres);
      setLast(data.apellidos);
      setLookupFilled(true);
      setConfirmedData(false);
      setLookupState("success");
      setNotice(
        "Datos recuperados desde proveedor externo (sin integración directa con RENIEC). Confirma nombres y apellidos antes de guardar.",
      );
    } catch (err) {
      if (ctrl.signal.aborted) return;
      const status = err?.response?.status;
      if (status === 404) {
        lastQueriedDni.current = dni;
        setLookupState("error");
        setNotice(
          "No se encontraron datos para este DNI. Completa tus nombres y apellidos manualmente.",
        );
      } else if (status === 429) {
        setLookupState("error");
        setNotice(
          "Límite de consultas alcanzado. Espera unos segundos o ingresa tus datos manualmente.",
        );
      } else if (status === 503) {
        setLookupState("unavailable");
        setNotice(
          "Servicio de consulta DNI temporalmente no disponible. Puedes continuar con el registro manual.",
        );
      } else {
        setLookupState("error");
        setNotice(
          message(err) + " Puedes continuar ingresando tus datos manualmente.",
        );
      }
    }
  }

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
        setPhoneTouched(true);
        const submitPhoneCheck = validatePeruvianPhone(phone, true);
        if (!submitPhoneCheck.isValid) {
          return;
        }
        if (lookupFilled && !confirmedData) {
          setLookupState("error");
          setNotice(
            "Confirma que revisaste tus nombres y apellidos antes de guardar la ficha.",
          );
          return;
        }
        const body = Object.fromEntries(new FormData(e.currentTarget));
        body.celular = phone;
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
          setLookupFilled(false);
          setConfirmedData(false);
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
      {canQueryDni && (
        <StateIllustration
          kind="profile-empty"
          compact
          title="Completa tu ficha institucional"
          description="Necesitas registrar tus datos personales una sola vez para inscribirte en los cursos disponibles."
        />
      )}

      <div className="dni-field">
        <label htmlFor="participant-dni-input">DNI *</label>
        <div className="dni-row">
          <input
            id="participant-dni-input"
            name="dni"
            inputMode="numeric"
            required
            pattern="[0-9]{8}"
            maxLength={8}
            placeholder="8 dígitos"
            value={dni}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "").slice(0, 8);
              setDni(val);
              if (val !== lastQueriedDni.current && lookupState !== "idle") {
                setLookupState("idle");
                setNotice("");
              }
            }}
          />
          {canQueryDni && (
            <button
              type="button"
              className="dni-query-btn"
              disabled={busy || waiting || !providerEnabled || dni.length !== 8}
              onClick={handleLookupDni}
              aria-busy={waiting}
            >
              {waiting ? (
                <Loader2 size={17} className="spin-icon" />
              ) : (
                <Search size={17} />
              )}
              {waiting ? "Consultando…" : "Consultar"}
            </button>
          )}
        </div>
      </div>

      {canQueryDni &&
        (providerEnabled ? (
          <label className="consent-check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Autorizo consultar mi DNI en el proveedor externo autorizado solo
              para prellenar nombres y apellidos (sin integración directa con
              RENIEC ni validación oficial de identidad).
            </span>
          </label>
        ) : (
          <div className="dni-status dni-status-unavailable" role="note">
            <Info size={16} />
            <span>
              Consulta automática de DNI no habilitada (sin integración directa
              con RENIEC). Puedes registrar tus nombres y apellidos manualmente.
            </span>
          </div>
        ))}

      {notice && (
        <div
          className={`dni-status dni-status-${lookupState}`}
          role={lookupState === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {lookupState === "loading" && (
            <Loader2 size={16} className="spin-icon" />
          )}
          {lookupState === "success" && <CheckCircle2 size={16} />}
          {lookupState === "error" && <AlertCircle size={16} />}
          {(lookupState === "unavailable" || lookupState === "idle") && (
            <Info size={16} />
          )}
          <span>{notice}</span>
        </div>
      )}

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
        <label className="phone-field">
          Celular *
          <input
            id="participant-phone-input"
            name="celular"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="9XXXXXXXX"
            pattern="^9[0-9]{8}$"
            required
            value={phone}
            aria-invalid={phoneCheck.status === "invalid"}
            aria-describedby={
              phoneCheck.status !== "idle"
                ? "participant-phone-feedback"
                : undefined
            }
            className={
              phoneCheck.status === "invalid"
                ? "field-input-invalid"
                : phoneCheck.status === "valid"
                  ? "field-input-valid"
                  : undefined
            }
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => setPhoneTouched(true)}
          />
          {phoneCheck.status === "invalid" && (
            <span
              id="participant-phone-feedback"
              className="field-feedback field-feedback-error"
              role="alert"
            >
              <AlertCircle size={14} aria-hidden="true" />
              <span>{phoneCheck.message}</span>
            </span>
          )}
          {phoneCheck.status === "valid" && (
            <span
              id="participant-phone-feedback"
              className="field-feedback field-feedback-valid"
              role="status"
              aria-live="polite"
            >
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Formato válido</span>
            </span>
          )}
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

      {lookupFilled && (
        <label className="consent-check">
          <input
            type="checkbox"
            checked={confirmedData}
            onChange={(e) => setConfirmedData(e.target.checked)}
            required
          />
          <span>
            Confirmo que revisé los nombres y apellidos obtenidos y que son
            correctos para guardar mi ficha.
          </span>
        </label>
      )}

      <button
        className="primary"
        disabled={
          busy || waiting || (lookupFilled && !confirmedData) || formInvalid
        }
      >
        {editingSelf ? "Guardar cambios" : "Guardar ficha"}
      </button>
    </form>
  );
}
