"use client";

import { useEffect, useState } from "react";
import { evaluate } from "mathjs";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Campo de texto que confirma el valor al salir del campo o con Enter (Esc lo descarta). */
export function CommitTextInput({
  value,
  onCommit,
  className,
  ariaLabel,
}: {
  value: string;
  onCommit: (value: string) => void;
  className?: string;
  ariaLabel?: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    if (draft.trim() && draft !== value) onCommit(draft.trim());
    else setDraft(value);
  };
  return (
    <Input
      aria-label={ariaLabel}
      value={draft}
      className={cn("h-10", className)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") setDraft(value);
      }}
    />
  );
}

/**
 * Campo numérico para celular y PC: abre el teclado decimal, acepta expresiones
 * (`3*4.5`, `2.4e6`) y confirma al salir del campo o con Enter.
 */
export function NumberField({
  value,
  onCommit,
  className,
  ariaLabel,
  disabled,
  unit,
}: {
  value: number;
  onCommit: (value: number) => void;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  unit?: string;
}) {
  const show = (v: number) => (Number.isFinite(v) ? String(Number(v.toPrecision(10))) : "");
  const [draft, setDraft] = useState(show(value));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    setDraft(show(value));
    setInvalid(false);
  }, [value]);

  const commit = () => {
    const text = draft.trim().replace(",", ".");
    if (text === show(value)) return;
    if (text === "") {
      setDraft(show(value));
      return;
    }
    try {
      const result = Number(evaluate(text));
      if (!Number.isFinite(result)) throw new Error("no finito");
      setInvalid(false);
      onCommit(result);
      setDraft(show(result));
    } catch {
      setInvalid(true);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <Input
        aria-label={ariaLabel}
        inputMode="decimal"
        disabled={disabled}
        value={draft}
        aria-invalid={invalid}
        className={cn("h-10 font-mono", unit && "pr-10", invalid && "border-red-500 focus-visible:ring-red-500")}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") setDraft(show(value));
        }}
      />
      {unit && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
          {unit}
        </span>
      )}
    </div>
  );
}
