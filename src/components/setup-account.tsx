"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { btnBrand } from "@/lib/type-style";
import { SelectMenu } from "./select-menu";
import { useStore } from "./store";

const field =
  "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-copper";

export function SetupAccount({ email, onDone }: { email: string; onDone: () => Promise<void> }) {
  const { people } = useStore();
  const unclaimed = people.filter((person) => !person.email);
  const suggested = email.split("@")[0]?.replace(/[._]/g, " ") || "";
  const pretty = suggested.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const [choice, setChoice] = useState("");
  const [name, setName] = useState(pretty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (!choice) {
      setError("Choose who you are.");
      return;
    }
    if (!name.trim()) {
      setError("Add the name people should see.");
      return;
    }
    setBusy(true);
    setError(null);
    const result =
      choice === "new"
        ? await supabase.from("people").insert({ name: name.trim(), email, role: "staff", active: true })
        : await supabase.from("people").update({ name: name.trim(), email }).eq("id", choice);
    setBusy(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    await onDone();
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={save} className="page-enter w-full max-w-md rounded-2xl border border-line bg-card/95 p-8 shadow-card backdrop-blur-sm">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">First sign-in</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">Set up your account</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {email} is new here. Claim the person record that is already on the list, or add yourself.
        </p>
        <label className="mt-6 block text-sm font-medium">
          Name
          <input className={field} value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Who are you?
          <SelectMenu
            ariaLabel="Who are you?"
            className="mt-2"
            placeholder="Choose"
            value={choice}
            onChange={(next) => {
              setChoice(next);
              const person = unclaimed.find((row) => row.id === next);
              setName(person?.name || pretty);
            }}
            options={[
              ...unclaimed.map((person) => ({ value: person.id, label: person.name })),
              { value: "new", label: "I’m not on the list yet" },
            ]}
          />
        </label>
        {error && <p className="mt-4 text-sm text-copper">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className={`mt-6 w-full ${btnBrand}`}
        >
          {busy ? "Saving…" : "Save and continue"}
        </button>
      </form>
    </div>
  );
}
