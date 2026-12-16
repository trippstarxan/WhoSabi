import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type Variant = 'primary' | 'secondary' | 'outline' | 'quiet';

export function btnClass(
  variant: Variant = 'primary',
  opts: { size?: 'sm' | 'md' | 'lg'; block?: boolean; className?: string } = {},
) {
  const classes = ['btn', `btn--${variant}`];
  if (opts.size === 'sm') classes.push('btn--sm');
  if (opts.size === 'lg') classes.push('btn--lg');
  if (opts.block) classes.push('btn--block');
  if (opts.className) classes.push(opts.className);
  return classes.join(' ');
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  children: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', block, className, children, ...rest }: Props) {
  return (
    <button type="button" className={btnClass(variant, { size, block, className })} {...rest}>
      {children}
    </button>
  );
}
