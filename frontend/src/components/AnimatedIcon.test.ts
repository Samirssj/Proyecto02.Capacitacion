import { describe, expect, it } from "vitest";
import { resolveCourseIcon } from "./AnimatedIcon";

describe("resolveCourseIcon", () => {
  it("resuelve correctamente las 5 temáticas de cursos y el fallback general", () => {
    expect(resolveCourseIcon("Programación Web Moderna")).toBe("programming");
    expect(resolveCourseIcon("Fundamentos de Ciberseguridad")).toBe(
      "cybersecurity",
    );
    expect(resolveCourseIcon("Administración de Bases de Datos SQL")).toBe(
      "databases",
    );
    expect(resolveCourseIcon("Introducción a la Inteligencia Artificial")).toBe(
      "ai",
    );
    expect(resolveCourseIcon("Redes y Cloud Computing")).toBe("networks");
    expect(resolveCourseIcon("Gestión Administrativa Institucional")).toBe(
      "general",
    );
  });
});
