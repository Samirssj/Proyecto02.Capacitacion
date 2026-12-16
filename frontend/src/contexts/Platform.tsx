import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, message } from "../services/api";
import { BrandLogo } from "../components/BrandLogo";
import type { Course, User, Offering } from "../types";
import axios from "axios";
type Platform = {
  user: User | null;
  courses: Course[];
  offerings: Offering[];
  profile: { person: Record<string, string>; lookup: boolean };
  loading: boolean;
  error: string;
  busy: boolean;
  reload: () => void;
  run: (action: () => Promise<unknown>, success?: string) => Promise<boolean>;
};
const Context = createContext<Platform>(null!);
export const usePlatform = () => useContext(Context);
export function Provider({ children }: { children: ReactNode }) {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [profile, setProfile] = useState({
    person: {} as Record<string, string>,
    lookup: false,
  });
  const [user, setUser] = useState<User | null>(null),
    [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [toast, notify] = useState("");
  async function reload() {
    setError("");
    setLoading(true);
    try {
      const me = await api.get("/me").catch((e) => {
        if (e.response?.status === 401) return { data: null };
        throw e;
      });
      setUser(me.data);
      const [a, b, c] = await Promise.all([
        api.get("/courses"),
        api.get("/offerings"),
        me.data
          ? api.get("/participant")
          : Promise.resolve({ data: { person: {}, lookup: false } }),
      ]);
      setCourses(a.data);
      setOfferings(b.data);
      setProfile(c.data);
    } catch (e) {
      setCourses([]);
      setOfferings([]);
      setProfile({ person: {}, lookup: false });
      setError(message(e));
    } finally {
      setLoading(false);
      setReady(true);
    }
  }
  useEffect(() => {
    void reload();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => notify(""), 4200);
    return () => clearTimeout(t);
  }, [toast]);
  async function run(
    action: () => Promise<unknown>,
    success = "Cambios guardados",
  ) {
    setBusy(true);
    try {
      await action();
      await reload();
      notify(success);
      return true;
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 401) {
        setUser(null);
        setCourses([]);
        setOfferings([]);
        setProfile({ person: {}, lookup: false });
      }
      notify(message(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <Context.Provider
      value={{
        user,
        courses,
        offerings,
        profile,
        loading,
        error,
        busy,
        reload,
        run,
      }}
    >
      {ready ? (
        children
      ) : (
        <div className="app-splash" role="status" aria-live="polite">
          <BrandLogo size={56} animated />
          <strong>Capacitación</strong>
          <span>Cargando plataforma…</span>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
