import { AlertCircle } from "lucide-react";
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

export function FormField({
  id,
  label,
  required = false,
  helpText,
  error,
  light = false,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  helpText?: string;
  error?: string;
  light?: boolean;
  children: ReactNode;
}) {
  const describedBy = error ? `${id}-error` : helpText ? `${id}-help` : undefined;
  let enhancedChildren = children;
  if (isValidElement(children)) {
    const child = children as ReactElement<{
      className?: string;
      "aria-invalid"?: boolean;
      "aria-describedby"?: string;
    }>;
    const tag = typeof child.type === "string" ? child.type : "";
    if (tag === "input" || tag === "select" || tag === "textarea") {
      const errorBorder = error
        ? light
          ? " !border-[var(--red-on-light)] focus:!border-[var(--red-on-light)] focus:!ring-[var(--red-on-light)]/25"
          : " !border-[var(--red)] focus:!border-[var(--red)] focus:!ring-[var(--red)]/25"
        : "";
      enhancedChildren = cloneElement(child, {
        "aria-invalid": child.props["aria-invalid"] ?? (error ? true : undefined),
        "aria-describedby": child.props["aria-describedby"] ?? describedBy,
        className: `${child.props.className ?? ""}${errorBorder}`.trim(),
      });
    }
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="font-ui flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--white)]/90"
      >
        <span>
          {label}
          {required && (
            <span className="ml-1 font-mono-meta text-[var(--cyan)]" aria-hidden="true">
              *
            </span>
          )}
        </span>
        {!required && (
          <span className="text-[11px] font-normal normal-case tracking-normal text-[var(--muted-text)]">
            Optional
          </span>
        )}
      </label>
      {enhancedChildren}
      {helpText && !error && (
        <p id={`${id}-help`} className="text-xs leading-relaxed text-[var(--grey)]">
          {helpText}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className={`flex items-center gap-1.5 text-xs font-medium ${
            light ? "text-[var(--red-on-light)]" : "text-[var(--red)]"
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export const INPUT_CLASSES =
  "w-full min-h-[48px] rounded-xl bg-[var(--ink-2)] border border-[var(--control-border)] hover:border-[var(--cyan)]/60 px-4 py-3 text-base sm:text-sm text-[var(--white)] placeholder:text-[var(--muted-text)] focus:outline-none focus:border-[var(--cyan)] focus:ring-2 focus:ring-[var(--cyan)]/25 transition-[border-color,box-shadow,background-color] duration-200";

export const SELECT_CLASSES =
  "w-full min-h-[48px] rounded-xl bg-[var(--ink-2)] border border-[var(--control-border)] hover:border-[var(--cyan)]/60 px-4 py-3 text-base sm:text-sm text-[var(--white)] focus:outline-none focus:border-[var(--cyan)] focus:ring-2 focus:ring-[var(--cyan)]/25 transition-[border-color,box-shadow,background-color] duration-200";

export const TEXTAREA_CLASSES =
  "w-full rounded-xl bg-[var(--ink-2)] border border-[var(--control-border)] hover:border-[var(--cyan)]/60 px-4 py-3 text-base sm:text-sm text-[var(--white)] placeholder:text-[var(--muted-text)] focus:outline-none focus:border-[var(--cyan)] focus:ring-2 focus:ring-[var(--cyan)]/25 transition-[border-color,box-shadow,background-color] duration-200";
