import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-white hover:brightness-110 active:brightness-95 disabled:opacity-40",
  secondary:
    "bg-[var(--surface)] text-[var(--text)] border border-[color-mix(in_oklab,var(--text)_18%,transparent)] hover:border-[color-mix(in_oklab,var(--text)_35%,transparent)] disabled:opacity-40",
  danger:
    "bg-[var(--danger)] text-white hover:brightness-110 active:brightness-95 disabled:opacity-40",
};

export function Button({
  variant = "primary",
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`min-h-14 w-full rounded-xl px-5 text-lg font-semibold tracking-wide transition disabled:cursor-not-allowed ${variantClass[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
