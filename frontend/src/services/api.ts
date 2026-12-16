import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
  withCredentials: true,
  timeout: 12000,
});
api.interceptors.request.use(async (config) => {
  if (config.method !== "get")
    config.headers.set("X-XSRF-TOKEN", (await api.get("/csrf")).data.token);
  return config;
});
export function message(e: unknown) {
  if (!axios.isAxiosError(e) || !e.response)
    return "No se pudo conectar al servidor.";
  if (
    [400, 409].includes(e.response.status) &&
    typeof e.response.data?.error === "string"
  )
    return e.response.data.error;
  return (
    (
      {
        400: "Revisa los campos y sus longitudes.",
        401: "Sesión vencida o credenciales incorrectas.",
        403: "Acceso denegado. Actualiza la página.",
        409: "El registro ya existe.",
      } as Record<number, string>
    )[e.response.status] || "No se pudo completar la operación."
  );
}
