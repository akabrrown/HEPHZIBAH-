import { ReactNode } from "react";

interface PageHeadingProps {
  title: string;
  ghostTitle?: string;
  eyebrow?: string;
  description?: ReactNode;
  lightMode?: boolean;
  onDark?: boolean;
  align?: "left" | "center";
  className?: string;
}

export function PageHeading({
  title,
  eyebrow,
  description,
  lightMode = false,
  onDark = false,
  align = "left",
  className = "",
}: PageHeadingProps) {
  return (
    <div
      className={`page-heading-container hm-fade-in-up ${onDark ? "page-heading-ondark" : ""} ${
        align === "center" ? "mx-auto text-center" : "text-left"
      } ${className}`}
    >
      {eyebrow && (
        <p
          className={`font-ui mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] ${
            lightMode ? "text-[var(--cyan-on-light)]" : "text-[var(--cyan)]"
          }`}
        >
          {eyebrow}
        </p>
      )}

      <h1 className="page-heading-foreground">{title}</h1>

      <div
        className={`mt-4 h-[1px] w-14 bg-[var(--cyan)]/70 ${
          align === "center" ? "mx-auto" : ""
        }`}
        aria-hidden="true"
      />

      {description && (
        <p
          className={`mt-4 max-w-2xl text-base leading-relaxed text-[var(--grey)] sm:text-lg ${
            align === "center" ? "mx-auto" : ""
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
