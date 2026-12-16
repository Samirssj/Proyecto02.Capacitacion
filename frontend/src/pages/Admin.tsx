import { useState, useEffect } from "react";
import { api, message } from "../services/api";
import { usePlatform } from "../contexts/Platform";
import type { User, Lesson } from "../types";
export function Admin() {
  const { user, courses, run, busy } = usePlatform();
  const [id, select] = useState(0),
    [lesson, setLesson] = useState<Lesson>(),
    [users, setUsers] = useState<User[]>([]),
    [error, setError] = useState("");
  const c = courses.find((x) => x.id === id);
  const url = "/admin/courses";
  function loadUsers() {
    api
      .get("/admin/users")
      .then((r) => setUsers(r.data))
      .catch((e) => setError(message(e)));
  }
  useEffect(loadUsers, []);
  return (
    <div className="stack">
      <h2>Administración</h2>
      <article>
        <label>
          Curso
          <select
            value={id}
            onChange={(e) => {
              select(Number(e.target.value));
              setLesson(undefined);
            }}
          >
            <option value={0}>Nuevo curso</option>
            {courses.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} {x.published ? "" : "(borrador)"}
              </option>
            ))}
          </select>
        </label>
        <form
          className="mt-5"
          key={id}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget),
              data = {
                ...Object.fromEntries(form),
                capacity: Number(form.get("capacity")),
                published: form.has("published"),
              };
            let saved = id;
            if (
              await run(async () => {
                saved = (
                  await (id
                    ? api.put(url + "/" + id, data)
                    : api.post(url, data))
                ).data;
              })
            )
              select(saved);
          }}
        >
          <label>
            Título
            <input
              required
              maxLength={120}
              name="title"
              defaultValue={c?.title}
            />
          </label>
          <label>
            Descripción
            <textarea
              required
              maxLength={2000}
              name="description"
              defaultValue={c?.description}
            />
          </label>
          <label>
            Categoría
            <input
              required
              maxLength={80}
              name="category"
              defaultValue={c?.category}
            />
          </label>
          <label>
            Instructor
            <input
              required
              maxLength={100}
              name="instructor"
              defaultValue={c?.instructor}
            />
          </label>
          <label>
            Vacantes del aula
            <input
              name="capacity"
              type="number"
              min="1"
              max="100000"
              required
              defaultValue={c?.capacity ?? 30}
            />
          </label>
          <label>
            Imagen HTTPS opcional
            <input
              type="url"
              pattern="https://.*"
              maxLength={1000}
              name="image"
              defaultValue={c?.image}
            />
          </label>
          <label>
            <input
              type="checkbox"
              name="published"
              defaultChecked={c?.published}
            />{" "}
            Publicado
          </label>
          <button className="primary" disabled={busy}>
            Guardar curso
          </button>
          {c && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (
                  confirm("¿Retirar este curso del catálogo y archivarlo?") &&
                  (await run(() => api.delete(url + "/" + id)))
                ) {
                  select(0);
                  setLesson(undefined);
                }
              }}
            >
              Eliminar curso
            </button>
          )}
        </form>
      </article>
      {c && (
        <article>
          <h3>Lecciones</h3>
          {c.lessons.map((l) => (
            <button key={l.id} onClick={() => setLesson(l)}>
              Editar · {l.title}
            </button>
          ))}
          <form
            key={id + "-" + lesson?.id}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                data = Object.fromEntries(new FormData(form)),
                path = url + "/" + id + "/lessons";
              if (
                await run(() =>
                  lesson
                    ? api.put(path + "/" + lesson.id, data)
                    : api.post(path, data),
                )
              ) {
                form.reset();
                setLesson(undefined);
              }
            }}
          >
            <label>
              Título de la lección
              <input
                required
                name="title"
                maxLength={150}
                defaultValue={lesson?.title}
              />
            </label>
            <label>
              Contenido
              <textarea
                required
                name="content"
                maxLength={12000}
                defaultValue={lesson?.content ?? ""}
              />
            </label>
            <button disabled={busy}>
              {lesson ? "Guardar lección" : "Añadir lección"}
            </button>
            {lesson && (
              <button type="button" onClick={() => setLesson(undefined)}>
                Cancelar
              </button>
            )}
          </form>
        </article>
      )}
      <article>
        <h3>Usuarios</h3>
        {error}
        {users.map((u) => (
          <div className="row" key={u.id}>
            <p>
              {u.name} · {u.email} · {u.role}
            </p>
            {u.id !== user?.id && (
              <button
                disabled={busy}
                onClick={async () => {
                  const next = u.role === "ADMIN" ? "STUDENT" : "ADMIN";
                  if (
                    confirm("¿Asignar " + next + " a " + u.email + "?") &&
                    (await run(() =>
                      api.put("/admin/users/" + u.id + "/" + next),
                    ))
                  )
                    loadUsers();
                }}
              >
                Cambiar rol
              </button>
            )}
          </div>
        ))}
      </article>
    </div>
  );
}
