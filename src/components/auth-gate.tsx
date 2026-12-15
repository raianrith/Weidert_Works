"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { isWeidertEmail } from "@/lib/email";
import { supabase } from "@/lib/supabase";
import { useStore } from "./store";
import { SetupAccount } from "./setup-account";
import { SignInScreen } from "./sign-in-screen";

type AuthValue = {
  email: string;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthGate");
  return auth;
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { people, refresh, setActorId, error } = useStore();
  const [email, setEmail] = useState<string | null>(null);
  const [phase, setPhase] = useState<"loading" | "signed-out" | "ready">("loading");
  const [blocked, setBlocked] = useState(false);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setPhase("signed-out");
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) applySession(data.session?.user.email ?? null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user.email ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  function applySession(nextEmail: string | null) {
    if (!nextEmail) {
      setEmail(null);
      setActorId(null);
      setBooted(false);
      setPhase("signed-out");
      return;
    }
    if (!isWeidertEmail(nextEmail)) {
      setEmail(null);
      setActorId(null);
      setBooted(false);
      setBlocked(true);
      setPhase("signed-out");
      void supabase?.auth.signOut();
      return;
    }
    setBlocked(false);
    setEmail(nextEmail);
    setPhase("ready");
  }

  useEffect(() => {
    if (phase !== "ready" || !email) return;
    let cancelled = false;
    refresh().finally(() => {
      if (!cancelled) setBooted(true);
    });
    return () => {
      cancelled = true;
    };
  }, [phase, email, refresh]);

  const match = people.find((person) => person.email?.toLowerCase() === email?.toLowerCase()) || null;

  useEffect(() => {
    if (match) setActorId(match.id);
  }, [match, setActorId]);

  const personId = match?.id ?? null;

  useEffect(() => {
    if (!personId || !supabase) return;
    const client = supabase;
    let stopped = false;
    const beat = async () => {
      const { error: beatError } = await client
        .from("people")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", personId);
      if (stopped || beatError) return;
      await refresh();
    };
    void beat();
    const timer = window.setInterval(() => void beat(), 45_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void beat();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [personId, refresh]);

  async function signOut() {
    if (match && supabase) {
      await supabase.from("people").update({ last_seen_at: null }).eq("id", match.id);
    }
    await supabase?.auth.signOut();
    setActorId(null);
  }

  if (phase === "loading" || (phase === "ready" && !booted)) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-muted">
        Loading…
      </div>
    );
  }

  if (phase !== "ready" || !email) {
    return <SignInScreen rejected={blocked} />;
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center px-4 text-sm text-copper">
        Couldn’t open the portal. {error}
      </div>
    );
  }

  if (!match) {
    return <SetupAccount email={email} onDone={refresh} />;
  }

  return <AuthContext.Provider value={{ email, signOut }}>{children}</AuthContext.Provider>;
}
