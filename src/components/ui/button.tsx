import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

type ButtonVariant = "primary" | "secondary" | "secondaryLight" | "ghost" | "cyan" | "danger";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--cyan)] text-[var(--btn-action-text)] font-semibold shadow-[0_10px_28px_-14px_rgba(212,175,106,0.55)] hover:bg-[var(--cyan-hover)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]",
  cyan:
    "bg-[var(--cyan)] text-[var(--btn-action-text)] font-semibold shadow-[0_10px_28px_-14px_rgba(212,175,106,0.55)] hover:bg-[var(--cyan-hover)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]",
  secondary:
    "bg-transparent border border-[var(--control-border)] text-[var(--white)] font-medium hover:border-[var(--cyan)] hover:bg-[var(--cyan)]/10 hover:text-[var(--cyan)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]",
  secondaryLight:
    "bg-black/25 backdrop-blur-md border border-white/45 text-white font-medium hover:border-[#D4AF6A] hover:bg-black/40 hover:text-[#E6C78A] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A09]",
  ghost:
    "bg-transparent text-[var(--white)] font-medium hover:text-[var(--cyan)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]",
  danger:
    "bg-transparent border border-[var(--red)]/65 text-[var(--red)] font-medium hover:bg-[var(--red)] hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--red)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]",
};

const BASE_CLASSES =
  "font-ui inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-[12px] uppercase tracking-[0.12em] transition-[background-color,border-color,color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none";

export function Button({
  type = "button",
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      className={twMerge(BASE_CLASSES, VARIANT_CLASSES[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  className = "",
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: ButtonVariant;
  children: ReactNode;
}) {
  const isNativeLink =
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("tel:") ||
    href.startsWith("mailto:") ||
    href.startsWith("/api/") ||
    Boolean(props.download);

  const classes = twMerge(BASE_CLASSES, VARIANT_CLASSES[variant], className);

  if (isNativeLink) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...props}>
      {children}
    </Link>
  );
}
