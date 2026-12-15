"use client";

import type { Person, WorkItem } from "@/lib/types";
import { SelectMenu } from "./select-menu";

export function OwnerSelect({
  item,
  people,
  disabled,
  onChange,
  variant = "compact",
  className,
}: {
  item: Pick<WorkItem, "title" | "owner_id">;
  people: Person[];
  disabled?: boolean;
  onChange: (ownerId: string | null) => void;
  variant?: "field" | "compact";
  className?: string;
}) {
  const options = [
    { value: "", label: "Unassigned" },
    ...people
      .filter((person) => person.active || person.id === item.owner_id)
      .map((person) => ({
        value: person.id,
        label: person.active ? person.name : `${person.name} (inactive)`,
      })),
  ];

  return (
    <SelectMenu
      ariaLabel={`Owner for ${item.title}`}
      value={item.owner_id || ""}
      options={options}
      disabled={disabled}
      variant={variant}
      className={className}
      onChange={(next) => onChange(next || null)}
    />
  );
}
