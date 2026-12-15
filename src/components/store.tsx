"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase } from "@/lib/supabase";
import type { AppRole, Discipline, Person, WorkItem } from "@/lib/types";

const ACTOR_KEY = "weidert-works-actor";

type Store = {
  people: Person[];
  roles: AppRole[];
  disciplines: Discipline[];
  items: WorkItem[];
  actorId: string | null;
  actor: Person | null;
  loading: boolean;
  error: string | null;
  setActorId: (id: string | null) => void;
  refresh: () => Promise<void>;
  personName: (id: string | null | undefined) => string;
  disciplineName: (id: string | null | undefined) => string;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [items, setItems] = useState<WorkItem[]>([]);
  const [actorId, setActorIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  const refresh = useCallback(async () => {
    if (!supabase) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }
    if (!loaded.current) setLoading(true);
    const [peopleRes, roleRes, disciplineRes, itemRes] = await Promise.all([
      supabase.from("people").select("*").order("name"),
      supabase.from("roles").select("*").order("sort_order"),
      supabase.from("disciplines").select("*").order("sort_order"),
      supabase.from("work_items").select("*"),
    ]);
    const message =
      peopleRes.error?.message || roleRes.error?.message || disciplineRes.error?.message || itemRes.error?.message;
    if (message) {
      setError(message);
    } else {
      setError(null);
      setPeople((peopleRes.data || []) as Person[]);
      setRoles((roleRes.data || []) as AppRole[]);
      setDisciplines((disciplineRes.data || []) as Discipline[]);
      setItems((itemRes.data || []) as WorkItem[]);
      loaded.current = true;
    }
    setLoading(false);
  }, []);

  const setActorId = (id: string | null) => {
    setActorIdState(id);
    if (id) window.localStorage.setItem(ACTOR_KEY, id);
    else window.localStorage.removeItem(ACTOR_KEY);
  };

  const actor = people.find((person) => person.id === actorId) || null;

  const value = useMemo<Store>(
    () => ({
      people,
      roles,
      disciplines,
      items,
      actorId,
      actor,
      loading,
      error,
      setActorId,
      refresh,
      personName: (id) => people.find((person) => person.id === id)?.name || "Unassigned",
      disciplineName: (id) => disciplines.find((discipline) => discipline.id === id)?.name || "Unknown",
    }),
    [people, roles, disciplines, items, actorId, actor, loading, error, refresh],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
