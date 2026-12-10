import type React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'outline' | 'white' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-teal text-white border border-teal hover:bg-teal-dark shadow-card',
  secondary:
    'bg-surface-alt text-ink border border-border hover:bg-border/50',
  tonal:
    'bg-teal-soft text-teal-dark border border-teal/20 hover:bg-mint-soft',
  outline:
    'bg-white text-ink border border-border hover:bg-surface shadow-sm',
  white:
    'bg-white text-teal-dark border border-white hover:bg-teal-soft shadow-elevated',
  danger:
    'bg-danger text-white border border-danger hover:bg-danger-dark shadow-sm',
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-semibold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
