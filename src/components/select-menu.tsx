"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type SelectOption = {
  value: string;
  label: string;
  swatch?: string;
  hint?: string;
};

type Variant = "field" | "compact" | "pill";

function alphabetical(options: SelectOption[]) {
  const pinned = options.filter((option) => option.value === "");
  const names = options
    .filter((option) => option.value !== "")
    .sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base", numeric: true }));
  return [...pinned, ...names];
}

const trigger: Record<Variant, string> = {
  field:
    "w-full gap-3 rounded-lg border border-line bg-white px-3 py-2 text-sm hover:border-ink/25 focus-visible:border-copper focus-visible:ring-2 focus-visible:ring-copper/20",
  compact:
    "w-full gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs hover:border-ink/25 focus-visible:border-copper focus-visible:ring-2 focus-visible:ring-copper/20",
  pill: "gap-1 rounded-full py-1 pl-2.5 pr-2 text-xs font-medium focus-visible:ring-2 focus-visible:ring-copper/40",
};

export function SelectMenu({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "Select",
  disabled,
  variant = "field",
  className = "",
  buttonClassName = "",
  keepOrder = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  variant?: Variant;
  className?: string;
  buttonClassName?: string;
  keepOrder?: boolean;
}) {
  const listed = keepOrder ? options : alphabetical(options);
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [box, setBox] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const selected = options.find((option) => option.value === value);
  const shown = selected?.label || placeholder;

  function measure() {
    const node = buttonRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const width = Math.max(rect.width, variant === "pill" ? 180 : 200);
    const roomBelow = window.innerHeight - rect.bottom - 12;
    const roomAbove = rect.top - 12;
    const openUp = roomBelow < 180 && roomAbove > roomBelow;
    const available = Math.max(96, openUp ? roomAbove : roomBelow);
    const maxHeight = Math.min(280, available);
    const top = openUp ? Math.max(8, rect.top - 6 - maxHeight) : rect.bottom + 6;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setBox({ top, left, width, maxHeight });
  }

  const optionsRef = useRef(listed);
  optionsRef.current = listed;

  useEffect(() => {
    if (!open) return;
    measure();
    const selectedIndex = Math.max(
      0,
      optionsRef.current.findIndex((option) => option.value === value),
    );
    setActive(selectedIndex);

    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onScroll(event: Event) {
      if (menuRef.current && event.target instanceof Node && menuRef.current.contains(event.target)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      if (!open) {
        setOpen(true);
        return;
      }
      setActive((current) => {
        const delta = event.key === "ArrowDown" ? 1 : -1;
        return (current + delta + listed.length) % Math.max(listed.length, 1);
      });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      if (!open) setOpen(true);
      else if (listed[active]) choose(listed[active].value);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const menu =
    open && box
      ? createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className="menu-enter fixed z-[80] overflow-auto rounded-xl border border-line bg-card py-1 shadow-[0_18px_40px_rgba(17,39,33,0.16)]"
            style={{ top: box.top, left: box.left, width: box.width, maxHeight: box.maxHeight }}
          >
            {listed.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === active;
              return (
                <button
                  key={`${option.value}-${option.label}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition duration-150 ${
                    isActive ? "bg-[#FFF4EC]" : "hover:bg-paper"
                  } ${isSelected ? "font-medium" : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option.value)}
                >
                  {option.swatch && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${option.swatch}`} />}
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && <Check size={14} className="shrink-0 text-copper" aria-hidden />}
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      className={`${variant === "field" ? "w-full" : "inline-flex max-w-full"} ${className}`}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDragStart={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onKeyDown={onKeyDown}
        onClick={() => setOpen((current) => !current)}
        className={`inline-flex cursor-pointer items-center text-left outline-none transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${trigger[variant]} ${
          open && variant !== "pill" ? "border-copper ring-2 ring-copper/20" : ""
        } ${buttonClassName}`}
      >
        <span className={`min-w-0 flex-1 truncate ${selected && value ? "" : "text-muted"}`}>{shown}</span>
        <ChevronDown
          size={variant === "field" ? 16 : 13}
          className={`shrink-0 text-current opacity-70 transition duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {menu}
    </div>
  );
}

export function MultiSelectMenu({
  values,
  onToggle,
  options,
  ariaLabel,
  emptyLabel = "None",
  disabled,
  className = "",
}: {
  values: string[];
  onToggle: (value: string, selected: boolean) => void;
  options: SelectOption[];
  ariaLabel: string;
  emptyLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const listed = alphabetical(options);
  const selected = listed.filter((option) => values.includes(option.value));
  const shown = selected.length > 0 ? selected.map((option) => option.label).join(", ") : emptyLabel;

  function measure() {
    const node = buttonRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const width = Math.max(rect.width, 240);
    const roomBelow = window.innerHeight - rect.bottom - 12;
    const roomAbove = rect.top - 12;
    const openUp = roomBelow < 180 && roomAbove > roomBelow;
    const available = Math.max(96, openUp ? roomAbove : roomBelow);
    const maxHeight = Math.min(320, available);
    const top = openUp ? Math.max(8, rect.top - 6 - maxHeight) : rect.bottom + 6;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setBox({ top, left, width, maxHeight });
  }

  useEffect(() => {
    if (!open) return;
    measure();
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onScroll(event: Event) {
      if (menuRef.current && event.target instanceof Node && menuRef.current.contains(event.target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  const menu =
    open && box
      ? createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            aria-multiselectable="true"
            className="menu-enter fixed z-[80] overflow-auto rounded-xl border border-line bg-card py-1 shadow-[0_18px_40px_rgba(17,39,33,0.16)]"
            style={{ top: box.top, left: box.left, width: box.width, maxHeight: box.maxHeight }}
          >
            {listed.map((option) => {
              const isSelected = values.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm transition duration-150 hover:bg-paper"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onToggle(option.value, !isSelected)}
                >
                  <span
                    className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${
                      isSelected ? "border-brand bg-brand text-white" : "border-line bg-white"
                    }`}
                  >
                    {isSelected && <Check size={12} aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.hint && <span className="block truncate text-xs text-muted">{option.hint}</span>}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`inline-flex max-w-full ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={`inline-flex w-full cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5 text-left text-xs outline-none transition duration-200 hover:border-ink/25 focus-visible:border-copper focus-visible:ring-2 focus-visible:ring-copper/20 disabled:cursor-not-allowed disabled:opacity-60 ${
          open ? "border-copper ring-2 ring-copper/20" : ""
        }`}
      >
        <span className={`min-w-0 flex-1 truncate ${selected.length > 0 ? "" : "text-muted"}`}>{shown}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 text-current opacity-70 transition duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {menu}
    </div>
  );
}
