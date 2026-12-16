export type User = {
  id: number;
  name: string;
  email: string;
  role: "ADMIN" | "STUDENT";
};
export type Lesson = {
  id: number;
  title: string;
  content: string | null;
  done: boolean;
};
export type Course = {
  capacity: number;
  available: number;
  id: number;
  title: string;
  description: string;
  category: string;
  instructor: string;
  image: string;
  published: boolean;
  enrolled: boolean;
  lessons: Lesson[];
};
export type Offering = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  inicio: string;
  fin: string;
  horario: string;
  modalidad: string;
  capacidad: number;
  ocupadas: number;
  comprobante: string | null;
  estado: string;
  vencido: boolean;
};
export const progress = (course: Pick<Course, "lessons">) =>
  course.lessons.length
    ? Math.round(
        (100 * course.lessons.filter((l) => l.done).length) /
          course.lessons.length,
      )
    : 0;
