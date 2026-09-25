import { cn } from '../../lib/utils';

const variants = {
  default:              'bg-duo-greenBright text-white hover:brightness-105 border-b-4 border-green-700',
  primary:              'bg-duo-green text-white hover:brightness-105 border-b-4 border-duo-greenDark',
  secondary:            'bg-white text-ink border-2 border-line border-b-4 hover:bg-paper',
  danger:               'bg-duo-red text-white border-b-4 border-duo-redDark hover:brightness-105',
  super:                'bg-indigo-500 text-white border-b-4 border-indigo-700',
  ghost:                'bg-transparent text-slate hover:bg-line2',
  locked:               'bg-line text-slate2 border-b-4 border-line cursor-not-allowed',
  premium:              'bg-gradient-to-b from-amber-400 to-amber-500 text-white border-b-4 border-amber-600',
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
        'rounded-2xl font-extrabold uppercase tracking-wide',
        'transition-all duration-75',
        'active:translate-y-0.5 active:border-b-0 active:mt-0.5',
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
