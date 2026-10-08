import { cn } from '../../lib/utils';

const variants = {
  default: 'calm-button-primary', primary: 'calm-button-primary',
  secondary: 'calm-button-secondary', danger: 'calm-button-danger',
  super: 'calm-button-super', ghost: 'calm-button-ghost',
  locked: 'calm-button-locked', premium: 'calm-button-premium',
};

const sizes = {
  default: 'h-11 px-4 text-sm',
  sm:      'h-9 px-3 text-xs',
  lg:      'h-12 px-8 text-base',
  icon:    'h-10 w-10',
  rounded: 'rounded-full h-14 w-14',
};

export function Button({
  variant = 'default',
  size = 'default',
  className,
  children,
  disabled,
  ...props
}) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2',
        'calm-button',
        'transition-all duration-75',

        'disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
