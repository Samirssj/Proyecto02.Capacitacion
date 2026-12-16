import { describe, expect, it } from "vitest";
import { resolveCourseCover } from "./CourseCover";

describe("resolveCourseCover", () => {
  it("resuelve portadas exactas por código real CUR001-CUR003 y por temática", () => {
    expect(resolveCourseCover("CUR001", "Introducción a la Programación").src).toBe(
      "/covers/cur001-programacion.webp",
    );
    expect(resolveCourseCover("CUR002", "Ciberseguridad Básica").src).toBe(
      "/covers/cur002-ciberseguridad.webp",
    );
    expect(resolveCourseCover("CUR003", "Base de Datos MySQL").src).toBe(
      "/covers/cur003-bases-de-datos.webp",
    );
    expect(resolveCourseCover("CUR099", "Taller de Gestión Institucional").src).toBe(
      "/covers/cover-default.webp",
    );
    expect(resolveCourseCover("CUR099", "Taller de Gestión Institucional").fallback).toBe(
      "/covers/cover-default.webp",
    );
  });
});
