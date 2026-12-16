import { it, expect } from "vitest";
import { progress } from "./index";
it("un curso sin lecciones comienza en cero", () =>
  expect(progress({ lessons: [] })).toBe(0));
it("redondea el avance parcial", () =>
  expect(
    progress({
      lessons: [true, false, false].map((done, id) => ({
        done,
        id,
        content: null,
        title: "Tema",
      })),
    }),
  ).toBe(33));
it("reconoce un curso completado", () =>
  expect(
    progress({
      lessons: [{ done: true, id: 1, content: null, title: "Tema" }],
    }),
  ).toBe(100));
