"use client";

import { cn } from "@/lib/utils";

const CHOICES = [
  {
    adhesive3m: true,
    label: "3M adhesive backing (included)",
    hint: "Peel-and-stick backing is part of the plate.",
  },
  {
    adhesive3m: false,
    label: "No adhesive",
    hint: "Plain plate with a bare back.",
  },
] as const;

export function BackingChoice({
  name,
  value,
  onChange,
  legend = "Backing",
  description,
  density = "full",
}: {
  name: string;
  /** "mixed" leaves both options clear until the customer picks one for every plate. */
  value: boolean | "mixed";
  onChange: (adhesive3m: boolean) => void;
  legend?: string;
  description?: string;
  density?: "full" | "compact";
}) {
  const descriptionId = description ? `${name}-backing-note` : undefined;
  const compact = density === "compact";

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={descriptionId}>
      <legend
        className={cn(
          "font-mono tracking-[0.18em] text-paper/50 uppercase",
          compact ? "text-[10px]" : "mb-1 text-[10px]"
        )}
      >
        {legend}
      </legend>
      {description ? (
        <p id={descriptionId} className="text-sm leading-relaxed text-paper/70">
          {description}
        </p>
      ) : null}
      <div className={cn("grid gap-2", compact ? "grid-cols-2" : "grid-cols-1")}>
        {CHOICES.map((choice) => {
          const selected = value === choice.adhesive3m;
          return (
            <label
              key={choice.label}
              className={cn(
                "flex cursor-pointer items-start gap-3 border transition-colors",
                compact ? "px-2.5 py-2" : "px-3 py-3",
                selected
                  ? "border-laser bg-laser/15"
                  : "border-white/10 bg-charcoal/60 hover:border-white/25"
              )}
            >
              <input
                type="radio"
                name={name}
                value={choice.adhesive3m ? "included" : "plain"}
                checked={selected}
                onChange={() => onChange(choice.adhesive3m)}
                className="mt-0.5 size-4 shrink-0 accent-[#fee100]"
              />
              <span className="min-w-0">
                <span className={cn("block text-paper", compact ? "text-xs" : "text-sm")}>
                  {choice.label}
                </span>
                {compact ? null : (
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-paper/50">
                    {choice.hint}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
